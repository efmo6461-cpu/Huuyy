import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CategoryId,
  ColorOption,
  GarmentKind,
  GarmentSize,
  Product,
  PRODUCTS,
} from '../data/catalog';

import {
  generateDisplayOrderNumber,
  isReasonableText,
  isValidEmail,
  isValidPhone,
  sanitizeSingleLine,
  sanitizeText,
} from '../utils/spamProtection';

const FREE_SHIPPING_THRESHOLD = 100000;
const SHIPPING_FEE = 5000;

export const VALID_CATEGORIES = new Set<Exclude<CategoryId, 'all'>>([
  'outerwear',
  'hoodies',
  'knitwear',
  'trousers',
  'shirts',
]);
const VALID_KINDS = new Set<GarmentKind>([
  'bomber',
  'overcoat',
  'cardigan',
  'sweater',
  'trousers',
  'shirt',
]);
const VALID_SIZES = new Set<GarmentSize>(['S', 'M', 'L', 'XL']);

export const CATEGORY_AR_LABELS: Record<Exclude<CategoryId, 'all'>, string> = {
  outerwear: 'المعاطف والجاكيتات',
  hoodies: 'الهوديات والبجامات',
  knitwear: 'التريكو والكنزات',
  trousers: 'البناطيل',
  shirts: 'القمصان والأساسيات',
};

const CATEGORY_DEFAULT_KIND: Record<Exclude<CategoryId, 'all'>, GarmentKind> = {
  outerwear: 'bomber',
  hoodies: 'sweater',
  knitwear: 'cardigan',
  trousers: 'trousers',
  shirts: 'shirt',
};

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return sanitizeSingleLine(value, maxLen);
}

/**
 * Allows only relative root paths ("/assets/...") and http(s) URLs.
 * Blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function generateOrderNumber(): string {
  return generateDisplayOrderNumber();
}

function mapDocToProduct(docId: string, data: Partial<Product> & { id?: string }): Product | null {
  const category =
    data.category && VALID_CATEGORIES.has(data.category)
      ? data.category
      : 'outerwear';
  const kind =
    data.kind && VALID_KINDS.has(data.kind)
      ? data.kind
      : CATEGORY_DEFAULT_KIND[category];
  const price = Number(data.price);
  const name = cleanString(data.name, 120);

  if (!name || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  const fallbackMatch = PRODUCTS.find((p) => p.id === (data.id || docId));
  const sizes = Array.isArray(data.sizes)
    ? data.sizes.filter((s): s is GarmentSize => VALID_SIZES.has(s))
    : fallbackMatch?.sizes ?? (['S', 'M', 'L', 'XL'] as GarmentSize[]);

  const safePhoto = sanitizeImageUrl(data.photoUrl) ?? fallbackMatch?.photoUrl;

  const colors: ColorOption[] =
    Array.isArray(data.colors) && data.colors.length > 0
      ? data.colors
          .map((c, idx) => {
            if (typeof c === 'string') {
              const colorName = cleanString(c, 40);
              if (!colorName) return null;
              return {
                id: `color-${idx}`,
                name: colorName,
                hex: '#2F2F33',
                strokeHex: '#18181B',
                ...(idx === 0 && safePhoto ? { usesPhoto: true, photoUrl: safePhoto } : {}),
              } as ColorOption;
            }
            if (c && typeof c === 'object' && typeof c.name === 'string') {
              const hex =
                typeof c.hex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c.hex.trim())
                  ? c.hex.trim()
                  : '#2F2F33';
              const strokeHex =
                typeof c.strokeHex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c.strokeHex.trim())
                  ? c.strokeHex.trim()
                  : hex;
              const colPhoto = sanitizeImageUrl(c.photoUrl);
              return {
                id: cleanString(c.id, 40) || `color-${idx}`,
                name: cleanString(c.name, 50),
                hex,
                strokeHex,
                usesPhoto: Boolean(c.usesPhoto || (idx === 0 && (colPhoto || safePhoto))),
                ...(colPhoto ? { photoUrl: colPhoto } : idx === 0 && safePhoto ? { photoUrl: safePhoto } : {}),
              } as ColorOption;
            }
            return null;
          })
          .filter((c): c is ColorOption => Boolean(c && c.name))
      : fallbackMatch?.colors ?? [
          {
            id: 'black',
            name: 'أسود',
            hex: '#18181A',
            strokeHex: '#0C0C0D',
            ...(safePhoto ? { usesPhoto: true, photoUrl: safePhoto } : {}),
          },
        ];

  return {
    id: cleanString(data.id, 80) || docId,
    name,
    category,
    categoryLabel:
      cleanString(data.categoryLabel, 80) || CATEGORY_AR_LABELS[category],
    price: Math.round(price),
    kind,
    subtitle: cleanString(data.subtitle, 160) || fallbackMatch?.subtitle || '',
    description:
      cleanString(data.description, 1000) || fallbackMatch?.description || '',
    composition:
      cleanString(data.composition, 240) || fallbackMatch?.composition || '',
    care: cleanString(data.care, 240) || fallbackMatch?.care || '',
    fit: cleanString(data.fit, 240) || fallbackMatch?.fit || '',
    sizes: sizes.length > 0 ? sizes : ['S', 'M', 'L', 'XL'],
    colors:
      colors.length > 0
        ? colors
        : [{ id: 'black', name: 'أسود', hex: '#18181A', strokeHex: '#0C0C0D' }],
    photoUrl: safePhoto,
    photoFit: data.photoFit ?? fallbackMatch?.photoFit ?? 'contain',
    photoCropClass: data.photoCropClass ?? fallbackMatch?.photoCropClass,
    photoAlt: data.photoAlt ?? name,
    featuredTag: data.featuredTag ?? fallbackMatch?.featuredTag,
  };
}

/**
 * Loads products from Firestore `products` collection (bounded with limit).
 * Returns null if the collection is empty so the storefront cleanly keeps
 * displaying the bundled catalog without blank states.
 */
export async function fetchProductsFromFirestore(): Promise<Product[] | null> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;

    const loaded: Product[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapDocToProduct(
        docSnap.id,
        docSnap.data() as Partial<Product> & { id?: string }
      );
      if (mapped) loaded.push(mapped);
    });

    return loaded.length > 0 ? loaded : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AdminProductRecord extends Product {
  docId: string;
}

export async function listProductsForAdmin(): Promise<AdminProductRecord[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items: AdminProductRecord[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapDocToProduct(
        docSnap.id,
        docSnap.data() as Partial<Product> & { id?: string }
      );
      if (mapped) {
        items.push({ ...mapped, docId: docSnap.id });
      }
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ProductUpsertInput {
  name: string;
  price: number;
  category: Exclude<CategoryId, 'all'>;
  description: string;
  subtitle?: string;
  photoUrl?: string;
  colors: ColorOption[];
  sizes?: GarmentSize[];
}

export async function createProductInFirestore(
  input: ProductUpsertInput
): Promise<AdminProductRecord> {
  const path = 'products';
  const name = cleanString(input.name, 120);
  const price = Math.round(Number(input.price));
  const category = VALID_CATEGORIES.has(input.category)
    ? input.category
    : 'outerwear';
  const description = cleanString(input.description, 1000);
  const subtitle = cleanString(input.subtitle ?? '', 160);
  const safePhoto = sanitizeImageUrl(input.photoUrl);

  if (!name) throw new Error('يرجى إدخال اسم المنتج.');
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('يرجى إدخال سعر صحيح أكبر من صفر.');
  }

  const colors: ColorOption[] = (input.colors.length > 0
    ? input.colors
    : [{ id: 'black', name: 'أسود', hex: '#18181A', strokeHex: '#0C0C0D' }]
  ).map((c, idx) => ({
    id: cleanString(c.id, 40) || `color-${idx}`,
    name: cleanString(c.name, 50) || 'أسود',
    hex: /^#[0-9a-fA-F]{3,8}$/.test(c.hex) ? c.hex : '#2F2F33',
    strokeHex: /^#[0-9a-fA-F]{3,8}$/.test(c.strokeHex) ? c.strokeHex : '#18181B',
    ...(idx === 0 && safePhoto ? { usesPhoto: true, photoUrl: safePhoto } : {}),
  }));

  const sizes: GarmentSize[] =
    input.sizes && input.sizes.length > 0 ? input.sizes : ['S', 'M', 'L', 'XL'];

  const payload = {
    name,
    price,
    category,
    categoryLabel: CATEGORY_AR_LABELS[category],
    kind: CATEGORY_DEFAULT_KIND[category],
    subtitle: subtitle || CATEGORY_AR_LABELS[category],
    description,
    composition: 'خامة مختارة بعناية',
    care: 'غسيل لطيف أو تنظيف جاف',
    fit: 'قصّة مريحة متوازنة',
    sizes,
    colors,
    photoUrl: safePhoto ?? null,
    photoFit: 'contain' as const,
    photoAlt: name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, path), payload);
    return {
      docId: docRef.id,
      id: docRef.id,
      name,
      price,
      category,
      categoryLabel: CATEGORY_AR_LABELS[category],
      kind: CATEGORY_DEFAULT_KIND[category],
      subtitle: payload.subtitle,
      description,
      composition: payload.composition,
      care: payload.care,
      fit: payload.fit,
      sizes,
      colors,
      photoUrl: safePhoto,
      photoFit: 'contain',
      photoAlt: name,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductInFirestore(
  docId: string,
  input: ProductUpsertInput
): Promise<void> {
  const path = `products/${docId}`;
  const name = cleanString(input.name, 120);
  const price = Math.round(Number(input.price));
  const category = VALID_CATEGORIES.has(input.category)
    ? input.category
    : 'outerwear';
  const description = cleanString(input.description, 1000);
  const subtitle = cleanString(input.subtitle ?? '', 160);
  const safePhoto = sanitizeImageUrl(input.photoUrl);

  if (!name) throw new Error('يرجى إدخال اسم المنتج.');
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('يرجى إدخال سعر صحيح أكبر من صفر.');
  }

  const colors: ColorOption[] = (input.colors.length > 0
    ? input.colors
    : [{ id: 'black', name: 'أسود', hex: '#18181A', strokeHex: '#0C0C0D' }]
  ).map((c, idx) => ({
    id: cleanString(c.id, 40) || `color-${idx}`,
    name: cleanString(c.name, 50) || 'أسود',
    hex: /^#[0-9a-fA-F]{3,8}$/.test(c.hex) ? c.hex : '#2F2F33',
    strokeHex: /^#[0-9a-fA-F]{3,8}$/.test(c.strokeHex) ? c.strokeHex : '#18181B',
    ...(idx === 0 && safePhoto ? { usesPhoto: true, photoUrl: safePhoto } : {}),
  }));

  try {
    await updateDoc(doc(db, 'products', docId), {
      name,
      price,
      category,
      categoryLabel: CATEGORY_AR_LABELS[category],
      kind: CATEGORY_DEFAULT_KIND[category],
      subtitle: subtitle || CATEGORY_AR_LABELS[category],
      description,
      colors,
      photoUrl: safePhoto ?? null,
      photoAlt: name,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductInFirestore(docId: string): Promise<void> {
  const path = `products/${docId}`;
  try {
    await deleteDoc(doc(db, 'products', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importCatalogProductsToFirestore(): Promise<number> {
  const path = 'products';
  try {
    for (const p of PRODUCTS) {
      await setDoc(doc(db, path, p.id), {
        id: p.id,
        name: p.name,
        category: p.category,
        categoryLabel: p.categoryLabel,
        price: p.price,
        kind: p.kind,
        subtitle: p.subtitle,
        description: p.description,
        composition: p.composition,
        care: p.care,
        fit: p.fit,
        sizes: p.sizes,
        colors: p.colors,
        photoUrl: p.photoUrl ?? null,
        photoFit: p.photoFit ?? 'contain',
        photoCropClass: p.photoCropClass ?? null,
        photoAlt: p.photoAlt ?? p.name,
        featuredTag: p.featuredTag ?? null,
        updatedAt: serverTimestamp(),
      });
    }
    return PRODUCTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CreateFirestoreOrderItem {
  productId: string;
  productName: string;
  colorName: string;
  size: GarmentSize;
  quantity: number;
  unitPriceIqd: number;
}

export interface CreateFirestoreOrderPayload {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: 'cod' | 'card';
  giftNote?: string;
  items: CreateFirestoreOrderItem[];
}

export interface CreatedFirestoreOrder {
  id: string;
  orderNumber: string;
  totalIqd: number;
  subtotalIqd: number;
  shippingIqd: number;
}

export type OrderStatus = 'pending' | 'processing' | 'delivered';

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: string;
  giftNote: string | null;
  items: CreateFirestoreOrderItem[];
  subtotalIqd: number;
  shippingIqd: number;
  totalIqd: number;
  status: string;
  createdAtMs: number;
}

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof ts.toMillis === 'function') {
    return ts.toMillis() as number;
  }
  if (ts instanceof Date) return ts.getTime();
  return Date.now();
}

export async function listOrdersForAdmin(): Promise<AdminOrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        orderNumber: String(data.orderNumber ?? docSnap.id),
        fullName: String(data.fullName ?? ''),
        phone: String(data.phone ?? ''),
        city: String(data.city ?? ''),
        address: String(data.address ?? ''),
        paymentMethod: String(data.paymentMethod ?? 'cod'),
        giftNote: typeof data.giftNote === 'string' && data.giftNote ? data.giftNote : null,
        items: Array.isArray(data.items) ? (data.items as CreateFirestoreOrderItem[]) : [],
        subtotalIqd: Number(data.subtotalIqd ?? 0),
        shippingIqd: Number(data.shippingIqd ?? 0),
        totalIqd: Number(data.totalIqd ?? 0),
        status: String(data.status ?? 'pending'),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Validates and creates an order document in Firestore `orders` collection.
 */
export async function createOrderInFirestore(
  payload: CreateFirestoreOrderPayload
): Promise<CreatedFirestoreOrder> {
  const path = 'orders';
  const fullName = cleanString(payload.fullName, 120);
  const phone = cleanString(payload.phone, 32);
  const city = cleanString(payload.city, 60);
  const address = cleanString(payload.address, 240);
  const giftNote =
    typeof payload.giftNote === 'string'
      ? sanitizeText(payload.giftNote, 180)
      : '';

  if (!isReasonableText(fullName, 2, 120)) {
    throw new Error('يرجى إدخال اسم كامل صحيح (حرفان على الأقل).');
  }
  if (!isValidPhone(phone)) {
    throw new Error('يرجى إدخال رقم جوال صحيح.');
  }
  if (!isReasonableText(city, 1, 60)) {
    throw new Error('يرجى اختيار المدينة.');
  }
  if (!isReasonableText(address, 5, 240)) {
    throw new Error('يرجى إدخال عنوان توصيل واضح (5 أحرف على الأقل).');
  }
  if (payload.paymentMethod !== 'cod' && payload.paymentMethod !== 'card') {
    throw new Error('طريقة الدفع غير صالحة.');
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0 || payload.items.length > 30) {
    throw new Error('سلة الطلب فارغة أو تتجاوز الحد المسموح.');
  }

  const sanitizedItems = payload.items.map((item) => {
    const qty = Math.round(Number(item.quantity));
    const unitPrice = Math.round(Number(item.unitPriceIqd));
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new Error('الكمية غير صالحة.');
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error('سعر المنتج غير صالح.');
    }
    if (!VALID_SIZES.has(item.size)) {
      throw new Error('المقاس غير صالح.');
    }
    return {
      productId: cleanString(item.productId, 80),
      productName: cleanString(item.productName, 120),
      colorName: cleanString(item.colorName, 60),
      size: item.size,
      quantity: qty,
      unitPriceIqd: unitPrice,
    };
  });

  const subtotalIqd = sanitizedItems.reduce(
    (sum, item) => sum + item.unitPriceIqd * item.quantity,
    0
  );
  const shippingIqd = subtotalIqd >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const totalIqd = subtotalIqd + shippingIqd;
  const orderNumber = generateOrderNumber();

  try {
    const docRef = await addDoc(collection(db, path), {
      orderNumber,
      fullName,
      phone,
      city,
      address,
      paymentMethod: payload.paymentMethod,
      giftNote: giftNote || '',
      items: sanitizedItems,
      subtotalIqd,
      shippingIqd,
      totalIqd,
      currency: 'IQD',
      status: 'pending',
      createdAt: serverTimestamp(),
    });

    return {
      id: docRef.id,
      orderNumber,
      subtotalIqd,
      shippingIqd,
      totalIqd,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface SaveMessagePayload {
  email: string;
  fullName?: string;
  phone?: string;
  message?: string;
  source: 'newsletter' | 'contact';
}

export interface AdminMessageRecord {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  message: string | null;
  source: string;
  status: string;
  createdAtMs: number;
}

export async function listMessagesForAdmin(): Promise<AdminMessageRecord[]> {
  const path = 'messages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        email: String(data.email ?? ''),
        fullName: typeof data.fullName === 'string' && data.fullName ? data.fullName : null,
        phone: typeof data.phone === 'string' && data.phone ? data.phone : null,
        message: typeof data.message === 'string' && data.message ? data.message : null,
        source: String(data.source ?? 'contact'),
        status: String(data.status ?? 'new'),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markMessageReadInFirestore(
  messageId: string,
  status: 'read' | 'new' = 'read'
): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'messages', messageId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessageInFirestore(messageId: string): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Validates and saves a contact message or newsletter signup in Firestore `messages` collection.
 */
export async function saveContactMessageInFirestore(
  payload: SaveMessagePayload
): Promise<string> {
  const path = 'messages';
  const email = cleanString(payload.email, 160).toLowerCase();
  const fullName = cleanString(payload.fullName ?? '', 120);
  const phone = cleanString(payload.phone ?? '', 32);
  const message =
    typeof payload.message === 'string'
      ? sanitizeText(payload.message, 1000)
      : '';
  const source: 'newsletter' | 'contact' =
    payload.source === 'contact' ? 'contact' : 'newsletter';

  if (source === 'contact' && !isReasonableText(fullName, 2, 120)) {
    throw new Error('يرجى إدخال اسم كامل صحيح (حرفان على الأقل).');
  }
  if (!isValidEmail(email)) {
    throw new Error('يرجى إدخال بريد إلكتروني صحيح.');
  }
  if (phone && !isValidPhone(phone)) {
    throw new Error('يرجى إدخال رقم جوال صحيح.');
  }
  if (source === 'contact' && !isReasonableText(message, 5, 1000)) {
    throw new Error('يرجى كتابة رسالة واضحة (5 أحرف على الأقل).');
  }

  try {
    const docData =
      source === 'newsletter'
        ? {
            email,
            source,
            status: 'new' as const,
            createdAt: serverTimestamp(),
          }
        : {
            email,
            fullName,
            phone,
            message,
            source,
            status: 'new' as const,
            createdAt: serverTimestamp(),
          };
    const docRef = await addDoc(collection(db, path), docData);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
