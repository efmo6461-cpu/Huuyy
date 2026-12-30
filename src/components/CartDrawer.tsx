import { FormEvent, useEffect, useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import { GarmentSize, Product, PRODUCTS } from '../data/catalog';
import { createOrderInFirestore } from '../services/firestoreService';
import {
  generateDisplayOrderNumber,
  getCooldownMessage,
  getCooldownRemainingSeconds,
  HONEYPOT_WRAPPER_CLASS,
  isReasonableText,
  isValidPhone,
  recordFormSubmission,
  sanitizeSingleLine,
  sanitizeText,
} from '../utils/spamProtection';
import {
  CITIES,
  COLOR_LABELS_EN,
  formatCurrency,
  Language,
  PRODUCT_EN,
  UI_TEXT,
} from '../i18n/translations';
import { GarmentPlate } from './GarmentPlate';

export interface CartItem {
  key: string;
  productId: string;
  colorId: string;
  colorName: string;
  colorHex: string;
  colorStroke: string;
  usesPhoto?: boolean;
  photoUrl?: string;
  size: GarmentSize;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products?: Product[];
  lang: Language;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

const FREE_SHIPPING_THRESHOLD = 100000;
const SHIPPING_FEE = 5000;

export function CartDrawer({
  open,
  items,
  products = PRODUCTS,
  lang,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [confirmedTotal, setConfirmedTotal] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('بغداد');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');
  const [giftEnabled, setGiftEnabled] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [companyFax, setCompanyFax] = useState('');

  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(() => {
        if (step === 'confirmed') setStep('bag');
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const t = UI_TEXT[lang];
  const detailedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { ...item, product };
    })
    .filter(Boolean) as Array<CartItem & { product: Product }>;

  const subtotal = detailedItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0;
  const shipping = qualifiesFreeShipping ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const cityLabel =
    CITIES.find((c) => c.value === city)?.[lang] ?? city;

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (detailedItems.length === 0) {
      setSubmitError(
        lang === 'ar'
          ? 'حقيبة التسوق فارغة، أضف منتجاً واحداً على الأقل.'
          : 'Your bag is empty. Please add at least one item.'
      );
      return;
    }

    // 1. Honeypot: silently succeed without saving anything to Firestore.
    if (companyFax.trim().length > 0) {
      setOrderNumber(generateDisplayOrderNumber());
      setConfirmedTotal(total);
      setCompanyFax('');
      onClearBag();
      setStep('confirmed');
      return;
    }

    // 2. Cooldown: prevent repeated submissions within 30 seconds.
    const waitSeconds = getCooldownRemainingSeconds('order');
    if (waitSeconds > 0) {
      setSubmitError(getCooldownMessage(waitSeconds, lang));
      return;
    }

    // 3. Sanitize and validate fields before calling Firestore.
    const cleanName = sanitizeSingleLine(fullName, 120);
    const cleanPhone = sanitizeSingleLine(phone, 32);
    const cleanCity = sanitizeSingleLine(city, 60);
    const cleanAddress = sanitizeSingleLine(address, 240);
    const cleanGiftNote = giftEnabled ? sanitizeText(giftMessage, 180) : '';

    if (!isReasonableText(cleanName, 2, 120)) {
      setSubmitError(
        lang === 'ar'
          ? 'يرجى إدخال اسم كامل صحيح (حرفان على الأقل).'
          : 'Please enter a valid full name (at least 2 characters).'
      );
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      setSubmitError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح (7 إلى 15 رقماً).'
          : 'Please enter a valid phone number (7 to 15 digits).'
      );
      return;
    }
    if (!isReasonableText(cleanAddress, 5, 240)) {
      setSubmitError(
        lang === 'ar'
          ? 'يرجى إدخال عنوان توصيل واضح (5 أحرف على الأقل).'
          : 'Please enter a clear delivery address (at least 5 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createOrderInFirestore({
        fullName: cleanName,
        phone: cleanPhone,
        city: cleanCity,
        address: cleanAddress,
        paymentMethod,
        giftNote: cleanGiftNote,
        items: detailedItems.map((it) => ({
          productId: it.product.id,
          productName: it.product.name,
          colorName: it.colorName,
          size: it.size,
          quantity: it.quantity,
          unitPriceIqd: it.product.price,
        })),
      });
      recordFormSubmission('order');
      setCompanyFax('');
      setOrderNumber(created.orderNumber);
      setConfirmedTotal(created.totalIqd);
      onClearBag();
      setStep('confirmed');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
        setSubmitError(
          lang === 'ar'
            ? 'تعذّر حفظ الطلب بسبب صلاحيات قاعدة البيانات (Firestore Rules).'
            : 'Unable to save order due to Firestore security rules.'
        );
      } else {
        setSubmitError(
          raw ||
            (lang === 'ar'
              ? 'تعذّر حفظ الطلب حالياً. يرجى المحاولة مرة أخرى.'
              : 'Unable to save your order right now. Please try again.')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px] dark:bg-black/65"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F7F8F9] text-[#141414] shadow-2xl dark:bg-[#111214] dark:text-[#F2F3F4]">
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/[0.06] px-6 dark:border-white/[0.08]">
          <h2 id="cart-title" className="text-[15px] font-medium">
            {step === 'bag' && t.bagTitle}
            {step === 'checkout' && t.checkoutTitle}
            {step === 'confirmed' && t.confirmedTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-current"
          >
            <X className="h-5 w-5 stroke-[1.4]" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {step === 'confirmed' ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-current/20">
              <Check className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
            </div>
            <h3 className="mt-6 text-xl font-medium">{t.orderReceived}</h3>
            <p className="tabular-nums mt-2 text-[13px] text-[#5C6166] dark:text-[#9BA0A6]">
              {t.orderNumberLabel} <span dir="ltr">{orderNumber}</span> — {t.preparingShipment}
            </p>

            <div className="mt-8 w-full space-y-3 border-y border-black/[0.06] py-5 text-[13px] dark:border-white/[0.08]">
              <div className="flex justify-between">
                <span className="text-[#5C6166] dark:text-[#9BA0A6]">{t.fullName}</span>
                <span>{fullName || t.customerFallback}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6166] dark:text-[#9BA0A6]">{t.city}</span>
                <span>{cityLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6166] dark:text-[#9BA0A6]">{t.paymentMethod}</span>
                <span>{paymentMethod === 'cod' ? t.cod : t.card}</span>
              </div>
              <div className="flex justify-between pt-2 font-medium">
                <span>{t.total}</span>
                <span className="tabular-nums">{formatCurrency(confirmedTotal, lang)}</span>
              </div>
              {giftEnabled && giftMessage.trim() && (
                <div className="border-t border-black/[0.06] pt-3 text-start dark:border-white/[0.08]">
                  <p className="text-[11px] text-[#5C6166] dark:text-[#9BA0A6]">
                    {t.giftNotePreview}
                  </p>
                  <p className="mt-1 text-[13px] italic leading-relaxed">
                    “{giftMessage.trim()}”
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setStep('bag');
                onClose();
              }}
              className="mt-8 flex h-11 w-full items-center justify-center bg-[#141414] text-[13px] text-[#FAF9F7] transition-colors hover:bg-[#281F1B] dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
            >
              {t.returnToStore}
            </button>
          </div>
        ) : step === 'checkout' ? (
          <form onSubmit={handleCheckoutSubmit} className="flex flex-1 flex-col overflow-y-auto px-6 py-6">
            <div className={HONEYPOT_WRAPPER_CLASS} aria-hidden="true">
              <label htmlFor="checkout-company-fax">Company Fax</label>
              <input
                id="checkout-company-fax"
                name="company_fax"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                data-lpignore="true"
                value={companyFax}
                onChange={(e) => setCompanyFax(e.target.value)}
              />
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="checkout-name" className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.fullName}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  className="mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4]"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.phone}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  dir="ltr"
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="077X XXX XXXX"
                  className={`mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4] ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-city" className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                    {t.city}
                  </label>
                  <select
                    id="checkout-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:bg-[#111214] dark:focus:border-[#F2F3F4]"
                  >
                    {CITIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="checkout-payment" className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                    {t.paymentMethod}
                  </label>
                  <select
                    id="checkout-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cod' | 'card')}
                    className="mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:bg-[#111214] dark:focus:border-[#F2F3F4]"
                  >
                    <option value="cod">{t.cod}</option>
                    <option value="card">{t.card}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.address}
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  maxLength={240}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.addressPlaceholder}
                  className="mt-1.5 h-11 w-full border-b border-black/20 bg-transparent text-[14px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4]"
                />
              </div>

              {/* Optional Quiet Gift Note */}
              <div className="border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                  <input
                    type="checkbox"
                    checked={giftEnabled}
                    onChange={(e) => setGiftEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#141414] dark:accent-[#F2F3F4]"
                  />
                  <span>{t.giftNoteToggle}</span>
                </label>

                {giftEnabled && (
                  <div className="mt-3 space-y-3">
                    <textarea
                      rows={2}
                      maxLength={140}
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value)}
                      placeholder={t.giftNotePlaceholder}
                      className="w-full resize-none border-b border-black/20 bg-transparent py-2 text-[13px] placeholder:text-[#9BA0A6] focus:border-[#141414] focus:outline-none dark:border-white/20 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4]"
                    />
                    {giftMessage.trim() && (
                      <div className="border border-black/[0.08] bg-[#FAF9F7] px-5 py-4 text-center dark:border-white/[0.1] dark:bg-[#17191C]">
                        <p
                          className="font-display text-[13px] tracking-[0.18em] text-[#5C6166] dark:text-[#9BA0A6]"
                          dir="ltr"
                        >
                          TAMAYUZ
                        </p>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#141414] dark:text-[#F2F3F4]">
                          {giftMessage}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-auto pt-8">
              <div className="space-y-2 border-t border-black/[0.06] pt-4 text-[13px] dark:border-white/[0.08]">
                <div className="flex justify-between text-[#5C6166] dark:text-[#9BA0A6]">
                  <span>{t.subtotal}</span>
                  <span className="tabular-nums">{formatCurrency(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-[#5C6166] dark:text-[#9BA0A6]">
                  <span>{t.shipping}</span>
                  <span className="tabular-nums">
                    {shipping === 0 ? t.free : formatCurrency(shipping, lang)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-[15px] font-medium">
                  <span>{t.total}</span>
                  <span className="tabular-nums">{formatCurrency(total, lang)}</span>
                </div>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-4 border border-red-600/25 bg-red-500/8 px-4 py-3 text-[13px] text-red-700 dark:text-red-300"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 flex h-12 w-full items-center justify-center bg-[#141414] text-[14px] text-[#FAF9F7] transition-colors hover:bg-[#281F1B] disabled:opacity-50 dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
              >
                {submitting
                  ? lang === 'ar'
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : t.confirmOrder}
              </button>
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="mt-2 h-10 w-full text-[13px] text-[#5C6166] transition-colors hover:text-[#141414] dark:text-[#9BA0A6] dark:hover:text-[#F2F3F4]"
              >
                {t.backToBag}
              </button>
            </div>
          </form>
        ) : detailedItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="text-[15px]">{t.emptyBagTitle}</p>
            <p className="mt-2 text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
              {t.emptyBagSub}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-7 border-b border-current pb-1 text-[13px] transition-opacity hover:opacity-60"
            >
              {t.browseCollection}
            </button>
          </div>
        ) : (
          <>
            {/* Free shipping note */}
            <div className="border-b border-black/[0.06] px-6 py-3 text-[12px] text-[#5C6166] dark:border-white/[0.08] dark:text-[#9BA0A6]">
              {qualifiesFreeShipping ? (
                <span>{t.freeShippingQualified}</span>
              ) : (
                <span className="tabular-nums">
                  {t.freeShippingPrefix} {formatCurrency(remainingForFree, lang)}{' '}
                  {t.freeShippingSuffix}
                </span>
              )}
            </div>

            {/* Itemized List */}
            <div className="flex-1 divide-y divide-black/[0.06] overflow-y-auto px-6 dark:divide-white/[0.08]">
              {detailedItems.map((item) => {
                const itemName =
                  lang === 'en'
                    ? PRODUCT_EN[item.product.id]?.name ?? item.product.name
                    : item.product.name;
                const itemColor =
                  lang === 'en'
                    ? COLOR_LABELS_EN[item.colorId] ?? item.colorName
                    : item.colorName;
                return (
                  <div key={item.key} className="flex gap-4 py-5">
                    <div className="h-28 w-22 shrink-0 overflow-hidden bg-[#F2F3F4] dark:bg-[#1C1F23]">
                      <GarmentPlate
                        usePhoto={Boolean(
                          item.usesPhoto &&
                            (item.photoUrl ||
                              item.product.photoUrl ||
                              item.product.photoCropClass)
                        )}
                        photoUrl={item.photoUrl ?? item.product.photoUrl}
                        photoFit={item.product.photoFit ?? 'cover'}
                        photoCropClass={item.product.photoCropClass}
                        photoAlt={itemName}
                        kind={item.product.kind}
                        color={item.colorHex}
                        stroke={item.colorStroke}
                        backdropClass={
                          item.product.photoFit === 'contain' ? 'bg-[#F2F3F4]' : 'bg-[#E9ECEF]'
                        }
                        label={itemName}
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[14px] font-medium">{itemName}</h3>
                          <p className="mt-0.5 text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                            {itemColor} <span aria-hidden="true">·</span> {t.sizePrefix}{' '}
                            {item.size}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={itemName}
                          className="p-1 text-[#5C6166] transition-colors hover:text-[#141414] dark:text-[#9BA0A6] dark:hover:text-[#F2F3F4]"
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-3">
                        <div className="flex items-center border border-black/12 dark:border-white/15">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="-"
                            className="flex h-8 w-8 items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="tabular-nums w-7 text-center text-[12px]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            disabled={item.quantity >= 50}
                            aria-label="+"
                            className="flex h-8 w-8 items-center justify-center transition-colors hover:bg-black/5 disabled:opacity-35 dark:hover:bg-white/10"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="tabular-nums text-[13px] font-medium">
                          {formatCurrency(item.product.price * item.quantity, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Summary */}
            <div className="border-t border-black/[0.06] px-6 py-5 dark:border-white/[0.08]">
              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between text-[#5C6166] dark:text-[#9BA0A6]">
                  <span>{t.subtotal}</span>
                  <span className="tabular-nums">{formatCurrency(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-[#5C6166] dark:text-[#9BA0A6]">
                  <span>{t.shipping}</span>
                  <span className="tabular-nums">
                    {shipping === 0 ? t.free : formatCurrency(shipping, lang)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-[15px] font-medium">
                  <span>{t.total}</span>
                  <span className="tabular-nums">{formatCurrency(total, lang)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="mt-5 flex h-12 w-full items-center justify-center bg-[#141414] text-[14px] text-[#FAF9F7] transition-colors hover:bg-[#281F1B] dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
              >
                {t.continueCheckout}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
