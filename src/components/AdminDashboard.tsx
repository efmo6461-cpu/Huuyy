import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  Check,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { CategoryId, ColorOption } from '../data/catalog';
import { formatCurrency } from '../i18n/translations';
import {
  AdminMessageRecord,
  AdminOrderRecord,
  AdminProductRecord,
  CATEGORY_AR_LABELS,
  createProductInFirestore,
  deleteMessageInFirestore,
  deleteProductInFirestore,
  importCatalogProductsToFirestore,
  listMessagesForAdmin,
  listOrdersForAdmin,
  listProductsForAdmin,
  markMessageReadInFirestore,
  OrderStatus,
  sanitizeImageUrl,
  updateOrderStatusInFirestore,
  updateProductInFirestore,
} from '../services/firestoreService';

interface AdminDashboardProps {
  onBackToStore: () => void;
  onCatalogChanged: () => void;
}

type AdminTab = 'products' | 'orders' | 'messages';

interface DraftColor {
  name: string;
  hex: string;
}

const CATEGORY_OPTIONS: Array<Exclude<CategoryId, 'all'>> = [
  'outerwear',
  'hoodies',
  'knitwear',
  'trousers',
  'shirts',
];

function mapAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (code === 'auth/invalid-email') {
    return 'صيغة البريد الإلكتروني غير صالحة.';
  }
  if (code === 'auth/too-many-requests') {
    return 'تم إيقاف المحاولات مؤقتاً لكثرة الطلبات. يرجى الانتظار قليلاً.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication → Sign-in method).';
  }
  return 'تعذّر إتمام تسجيل الدخول. تأكد من الإعدادات وحاول مجدداً.';
}

function mapFirestoreError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
    return 'تم رفض العملية بسبب صلاحيات Firestore Rules. يرجى نشر قواعد الأمان المحدّثة في Firebase Console.';
  }
  return msg || 'حدث خطأ أثناء الاتصال بقاعدة البيانات.';
}

function formatDateAr(ms: number): string {
  return new Date(ms).toLocaleDateString('ar-IQ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeStatus(raw: string): OrderStatus {
  if (raw === 'processing' || raw === 'confirmed') return 'processing';
  if (raw === 'delivered' || raw === 'shipped') return 'delivered';
  return 'pending';
}

export function AdminDashboard({
  onBackToStore,
  onCatalogChanged,
}: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [messages, setMessages] = useState<AdminMessageRecord[]>([]);

  // Inline delete confirm IDs (avoids window.confirm inside iframe)
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [confirmDeleteMessageId, setConfirmDeleteMessageId] = useState<string | null>(null);
  const [importingCatalog, setImportingCatalog] = useState(false);

  // Product Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState<Exclude<CategoryId, 'all'>>('outerwear');
  const [prodSubtitle, setProdSubtitle] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodPhotoUrl, setProdPhotoUrl] = useState('');
  const [prodColors, setProdColors] = useState<DraftColor[]>([
    { name: 'أسود', hex: '#18181A' },
  ]);
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Tamayuz — لوحة الإدارة';
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => {
      document.title = prevTitle;
      unsubscribe();
    };
  }, []);

  const flashSuccess = (msg: string) => {
    setBannerSuccess(msg);
    window.setTimeout(() => {
      setBannerSuccess((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setBannerError(null);
    try {
      const [prods, ords, msgs] = await Promise.all([
        listProductsForAdmin(),
        listOrdersForAdmin(),
        listMessagesForAdmin(),
      ]);
      setProducts(prods);
      setOrders(ords);
      setMessages(msgs);
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void loadAll();
    }
  }, [authReady, user, loadAll]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginError(null);
    try {
      await signInWithEmailAndPassword(
        auth,
        loginEmail.trim(),
        loginPassword
      );
      setLoginPassword('');
    } catch (err) {
      setLoginError(mapAuthError(err));
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProducts([]);
    setOrders([]);
    setMessages([]);
    setBannerError(null);
    setBannerSuccess(null);
  };

  const openNewProductEditor = () => {
    setEditingDocId(null);
    setProdName('');
    setProdPrice('50000');
    setProdCategory('outerwear');
    setProdSubtitle('');
    setProdDescription('');
    setProdPhotoUrl('');
    setProdColors([{ name: 'أسود', hex: '#18181A' }]);
    setEditorOpen(true);
    setBannerError(null);
  };

  const openEditProductEditor = (p: AdminProductRecord) => {
    setEditingDocId(p.docId);
    setProdName(p.name);
    setProdPrice(String(p.price));
    setProdCategory(p.category);
    setProdSubtitle(p.subtitle);
    setProdDescription(p.description);
    setProdPhotoUrl(p.photoUrl ?? '');
    setProdColors(
      p.colors.length > 0
        ? p.colors.map((c) => ({ name: c.name, hex: c.hex }))
        : [{ name: 'أسود', hex: '#18181A' }]
    );
    setEditorOpen(true);
    setBannerError(null);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (savingProduct) return;
    setSavingProduct(true);
    setBannerError(null);
    try {
      const priceNum = Number(prodPrice);
      const colorsPayload: ColorOption[] = prodColors
        .filter((c) => c.name.trim().length > 0)
        .map((c, idx) => ({
          id: `color-${idx}-${Date.now().toString(36)}`,
          name: c.name.trim(),
          hex: /^#[0-9a-fA-F]{3,8}$/.test(c.hex) ? c.hex : '#2F2F33',
          strokeHex: /^#[0-9a-fA-F]{3,8}$/.test(c.hex) ? c.hex : '#18181B',
        }));

      if (editingDocId) {
        await updateProductInFirestore(editingDocId, {
          name: prodName,
          price: priceNum,
          category: prodCategory,
          subtitle: prodSubtitle,
          description: prodDescription,
          photoUrl: prodPhotoUrl,
          colors: colorsPayload,
        });
        flashSuccess('تم تحديث المنتج بنجاح.');
      } else {
        await createProductInFirestore({
          name: prodName,
          price: priceNum,
          category: prodCategory,
          subtitle: prodSubtitle,
          description: prodDescription,
          photoUrl: prodPhotoUrl,
          colors: colorsPayload,
        });
        flashSuccess('تمت إضافة المنتج الجديد بنجاح.');
      }

      setEditorOpen(false);
      await loadAll();
      onCatalogChanged();
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (docId: string) => {
    setBannerError(null);
    try {
      await deleteProductInFirestore(docId);
      setProducts((prev) => prev.filter((p) => p.docId !== docId));
      setConfirmDeleteProductId(null);
      flashSuccess('تم حذف المنتج.');
      onCatalogChanged();
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    }
  };

  const handleImportCatalog = async () => {
    if (importingCatalog) return;
    setImportingCatalog(true);
    setBannerError(null);
    try {
      const count = await importCatalogProductsToFirestore();
      await loadAll();
      onCatalogChanged();
      flashSuccess(`تم استيراد ${count} منتجاً إلى قاعدة البيانات.`);
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    } finally {
      setImportingCatalog(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    setBannerError(null);
    try {
      await updateOrderStatusInFirestore(orderId, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      flashSuccess('تم تحديث حالة الطلب.');
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    }
  };

  const handleToggleMessageRead = async (msg: AdminMessageRecord) => {
    const nextStatus: 'read' | 'new' = msg.status === 'read' ? 'new' : 'read';
    setBannerError(null);
    try {
      await markMessageReadInFirestore(msg.id, nextStatus);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, status: nextStatus } : m))
      );
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setBannerError(null);
    try {
      await deleteMessageInFirestore(messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      setConfirmDeleteMessageId(null);
      flashSuccess('تم حذف الرسالة.');
    } catch (err) {
      setBannerError(mapFirestoreError(err));
    }
  };

  const unreadCount = messages.filter((m) => m.status !== 'read').length;
  const newOrdersCount = orders.filter((o) => normalizeStatus(o.status) === 'pending').length;
  const previewImageUrl = sanitizeImageUrl(prodPhotoUrl);

  // Loading auth gate
  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#0F1011] text-[14px] text-[#9BA0A6]"
      >
        جارٍ التحقق من الجلسة...
      </div>
    );
  }

  // Calm dark login screen (Email / Password)
  if (!user) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col bg-[#0F1011] text-[#F2F3F4]"
      >
        <header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-6 md:px-10">
          <span
            className="font-display text-2xl font-medium tracking-[0.14em]"
            dir="ltr"
          >
            Tamayuz
          </span>
          <button
            type="button"
            onClick={onBackToStore}
            className="flex items-center gap-2 text-[13px] text-[#9BA0A6] transition-colors hover:text-[#F2F3F4]"
          >
            <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>العودة للمتجر</span>
          </button>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-sm border border-white/[0.08] bg-[#141618] p-8 md:p-10">
            <h1 className="text-xl font-medium tracking-tight">لوحة الإدارة</h1>
            <p className="mt-2 text-[13px] font-light leading-relaxed text-[#9BA0A6]">
              سجّل الدخول بحساب الإدارة لإدارة المنتجات والطلبات ورسائل العملاء.
            </p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[12px] text-[#9BA0A6]"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  dir="ltr"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-right text-[14px] text-[#F2F3F4] placeholder:text-[#5F646B] focus:border-[#F2F3F4] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[12px] text-[#9BA0A6]"
                >
                  كلمة المرور
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-right text-[14px] text-[#F2F3F4] focus:border-[#F2F3F4] focus:outline-none"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="border border-red-400/25 bg-red-500/10 px-4 py-3 text-[12px] leading-relaxed text-red-200"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="mt-2 flex h-12 w-full items-center justify-center bg-[#F2F3F4] text-[14px] font-medium text-[#111214] transition-colors hover:bg-white disabled:opacity-50"
              >
                {loginBusy ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#0F1011] text-[#F2F3F4]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0F1011]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 md:px-10">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onBackToStore}
              className="font-display text-2xl font-medium tracking-[0.14em] transition-opacity hover:opacity-75"
              dir="ltr"
            >
              Tamayuz
            </button>
            <span className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />
            <span className="hidden text-[13px] font-light text-[#9BA0A6] sm:block">
              لوحة الإدارة
            </span>
          </div>

          <div className="flex items-center gap-4 text-[13px]">
            <span
              className="hidden max-w-[200px] truncate text-[12px] text-[#9BA0A6] md:block"
              dir="ltr"
            >
              {user.email}
            </span>
            <button
              type="button"
              onClick={onBackToStore}
              className="flex h-9 items-center gap-1.5 border border-white/15 px-3 text-[12px] text-[#D7DADF] transition-colors hover:border-white/40 hover:text-white"
            >
              <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              <span>المتجر</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-9 items-center gap-1.5 bg-[#F2F3F4] px-3.5 text-[12px] font-medium text-[#111214] transition-colors hover:bg-white"
            >
              <LogOut className="h-3.5 w-3.5 stroke-[1.6]" aria-hidden="true" />
              <span>تسجيل خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-6 py-10 md:px-10 md:py-14">
        {/* Summary & Controls */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-medium md:text-3xl">إدارة المتجر</h1>
            <p className="mt-2 text-[13px] font-light text-[#9BA0A6]">
              تحكم بالمنتجات والطلبات ورسائل التواصل مباشرةً عبر قاعدة البيانات.
            </p>
          </div>

          <div className="flex items-center gap-8 text-[13px]">
            <div>
              <p className="text-[11px] text-[#9BA0A6]">المنتجات</p>
              <p className="tabular-nums mt-0.5 text-xl font-medium">{products.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#9BA0A6]">طلبات جديدة</p>
              <p className="tabular-nums mt-0.5 text-xl font-medium">{newOrdersCount}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#9BA0A6]">رسائل غير مقروءة</p>
              <p className="tabular-nums mt-0.5 text-xl font-medium">{unreadCount}</p>
            </div>
          </div>
        </div>

        {/* Calm Underline Navigation Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-7" role="tablist">
            {(
              [
                ['products', 'المنتجات', products.length],
                ['orders', 'الطلبات', orders.length],
                ['messages', 'الرسائل', messages.length],
              ] as Array<[AdminTab, string, number]>
            ).map(([id, label, count]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`relative pb-3 text-[14px] transition-colors ${
                    active
                      ? 'font-medium text-[#F2F3F4]'
                      : 'font-light text-[#9BA0A6] hover:text-[#F2F3F4]'
                  }`}
                >
                  <span>{label}</span>
                  <span className="tabular-nums ms-1.5 text-[12px] opacity-70" dir="ltr">
                    ({count})
                  </span>
                  {active && (
                    <span
                      className="absolute inset-x-0 -bottom-[13px] h-[1.5px] bg-[#F2F3F4]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="flex h-9 items-center gap-2 border border-white/15 px-3 text-[12px] text-[#D7DADF] transition-colors hover:border-white/40 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 stroke-[1.5] ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث</span>
            </button>

            {activeTab === 'products' && (
              <button
                type="button"
                onClick={openNewProductEditor}
                className="flex h-9 items-center gap-2 bg-[#F2F3F4] px-4 text-[12px] font-medium text-[#111214] transition-colors hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                <span>إضافة منتج</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Banners */}
        {bannerError && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between gap-4 border border-red-400/25 bg-red-500/10 px-4 py-3 text-[13px] text-red-200"
          >
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="إغلاق التنبيه"
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {bannerSuccess && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2 border border-white/15 bg-[#141618] px-4 py-3 text-[13px] text-[#F2F3F4]"
          >
            <Check className="h-4 w-4 stroke-[1.6]" aria-hidden="true" />
            <span>{bannerSuccess}</span>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <section className="mt-8">
            {editorOpen && (
              <form
                onSubmit={handleSaveProduct}
                className="mb-10 border border-white/[0.1] bg-[#141618] p-6 md:p-8"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <h2 className="text-[16px] font-medium">
                    {editingDocId ? 'تعديل المنتج' : 'إضافة منتج جديد'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    aria-label="إغلاق"
                    className="p-1 text-[#9BA0A6] hover:text-white"
                  >
                    <X className="h-5 w-5 stroke-[1.4]" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label htmlFor="p-name" className="block text-[12px] text-[#9BA0A6]">
                      اسم المنتج
                    </label>
                    <input
                      id="p-name"
                      type="text"
                      required
                      maxLength={120}
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="مثال: جاكيت الصوف الكحلي"
                      className="mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-[14px] focus:border-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="p-price" className="block text-[12px] text-[#9BA0A6]">
                        السعر (د.ع)
                      </label>
                      <input
                        id="p-price"
                        type="number"
                        required
                        min={1000}
                        step={500}
                        dir="ltr"
                        value={prodPrice}
                        onChange={(e) => setProdPrice(e.target.value)}
                        className="tabular-nums mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-right text-[14px] focus:border-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="p-cat" className="block text-[12px] text-[#9BA0A6]">
                        القسم
                      </label>
                      <select
                        id="p-cat"
                        value={prodCategory}
                        onChange={(e) =>
                          setProdCategory(e.target.value as Exclude<CategoryId, 'all'>)
                        }
                        className="mt-1.5 h-11 w-full border-b border-white/20 bg-[#141618] text-[14px] focus:border-white focus:outline-none"
                      >
                        {CATEGORY_OPTIONS.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_AR_LABELS[c]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="p-sub" className="block text-[12px] text-[#9BA0A6]">
                      وصف مختصر (اختياري)
                    </label>
                    <input
                      id="p-sub"
                      type="text"
                      maxLength={160}
                      value={prodSubtitle}
                      onChange={(e) => setProdSubtitle(e.target.value)}
                      placeholder="مثال: صوف طبيعي بسحاب معدني"
                      className="mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-[14px] focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="p-img" className="block text-[12px] text-[#9BA0A6]">
                      رابط الصورة
                    </label>
                    <input
                      id="p-img"
                      type="text"
                      dir="ltr"
                      value={prodPhotoUrl}
                      onChange={(e) => setProdPhotoUrl(e.target.value)}
                      placeholder="https://... أو /assets/..."
                      className="mt-1.5 h-11 w-full border-b border-white/20 bg-transparent text-right text-[14px] placeholder:text-[#5F646B] focus:border-white focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="p-desc" className="block text-[12px] text-[#9BA0A6]">
                      الوصف
                    </label>
                    <textarea
                      id="p-desc"
                      rows={3}
                      maxLength={1000}
                      value={prodDescription}
                      onChange={(e) => setProdDescription(e.target.value)}
                      className="mt-1.5 w-full resize-none border-b border-white/20 bg-transparent py-2 text-[14px] leading-relaxed focus:border-white focus:outline-none"
                    />
                  </div>

                  {/* Colors Editor */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-[#9BA0A6]">الألوان المتوفرة</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProdColors((prev) => [...prev, { name: '', hex: '#3D4044' }])
                        }
                        className="text-[12px] text-[#D7DADF] underline underline-offset-4 hover:text-white"
                      >
                        + إضافة لون
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {prodColors.map((col, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-3 border border-white/10 bg-[#0F1011] px-3 py-2"
                        >
                          <input
                            type="color"
                            value={col.hex}
                            onChange={(e) =>
                              setProdColors((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, hex: e.target.value } : item
                                )
                              )
                            }
                            aria-label="درجة اللون"
                            className="h-7 w-7 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            placeholder="اسم اللون"
                            value={col.name}
                            onChange={(e) =>
                              setProdColors((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item
                                )
                              )
                            }
                            className="flex-1 bg-transparent text-[13px] focus:outline-none"
                          />
                          {prodColors.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setProdColors((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="حذف اللون"
                              className="text-[#9BA0A6] hover:text-red-300"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {previewImageUrl && (
                    <div className="md:col-span-2">
                      <span className="block text-[12px] text-[#9BA0A6]">معاينة الصورة</span>
                      <div className="mt-2 flex h-32 w-28 items-center justify-center overflow-hidden bg-[#F2F3F4] p-2">
                        <img
                          src={previewImageUrl}
                          alt={prodName || 'معاينة'}
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="flex h-11 items-center justify-center bg-[#F2F3F4] px-8 text-[13px] font-medium text-[#111214] transition-colors hover:bg-white disabled:opacity-50"
                  >
                    {savingProduct
                      ? 'جارٍ الحفظ...'
                      : editingDocId
                      ? 'حفظ التعديلات'
                      : 'إضافة المنتج'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="h-11 px-4 text-[13px] text-[#9BA0A6] transition-colors hover:text-white"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <p className="py-16 text-center text-[13px] text-[#9BA0A6]">
                جارٍ تحميل المنتجات...
              </p>
            ) : products.length === 0 ? (
              <div className="border border-white/[0.08] bg-[#141618] px-6 py-16 text-center">
                <p className="text-[15px] font-medium">لا توجد منتجات في Firestore بعد</p>
                <p className="mx-auto mt-2 max-w-md text-[13px] font-light leading-relaxed text-[#9BA0A6]">
                  يمكنك إضافة منتج جديد يدوياً أو استيراد منتجات المتجر الحالية بنقرة واحدة لتبدأ إدارتها مباشرةً من هنا.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={openNewProductEditor}
                    className="flex h-11 items-center gap-2 bg-[#F2F3F4] px-6 text-[13px] font-medium text-[#111214] hover:bg-white"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>إضافة منتج جديد</span>
                  </button>
                  <button
                    type="button"
                    disabled={importingCatalog}
                    onClick={() => void handleImportCatalog()}
                    className="flex h-11 items-center border border-white/20 px-6 text-[13px] text-[#E6E8EA] transition-colors hover:border-white/50 disabled:opacity-50"
                  >
                    {importingCatalog ? 'جارٍ الاستيراد...' : 'استيراد منتجات المتجر الافتراضية'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto border border-white/[0.08]">
                <table className="w-full min-w-[760px] text-right text-[13px]">
                  <thead className="border-b border-white/[0.08] bg-[#141618] text-[12px] text-[#9BA0A6]">
                    <tr>
                      <th className="px-4 py-3.5 font-normal">المنتج</th>
                      <th className="px-4 py-3.5 font-normal">القسم</th>
                      <th className="px-4 py-3.5 font-normal">السعر</th>
                      <th className="px-4 py-3.5 font-normal">الألوان</th>
                      <th className="px-4 py-3.5 font-normal">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {products.map((p) => (
                      <tr key={p.docId} className="transition-colors hover:bg-white/[0.02]">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-4">
                            <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden bg-[#F2F3F4] p-1">
                              {p.photoUrl ? (
                                <img
                                  src={p.photoUrl}
                                  alt={p.name}
                                  className="h-full w-full object-contain mix-blend-multiply"
                                />
                              ) : (
                                <span
                                  className="h-5 w-5 rounded-full"
                                  style={{ backgroundColor: p.colors[0]?.hex ?? '#2F2F33' }}
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#F2F3F4]">{p.name}</p>
                              {p.subtitle && (
                                <p className="mt-0.5 truncate text-[12px] font-light text-[#9BA0A6]">
                                  {p.subtitle}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-[#9BA0A6]">
                          {CATEGORY_AR_LABELS[p.category] ?? p.categoryLabel}
                        </td>
                        <td className="tabular-nums px-4 py-4 font-medium">
                          {formatCurrency(p.price, 'ar')}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1.5">
                            {p.colors.map((c, idx) => (
                              <span
                                key={`${c.id}-${idx}`}
                                title={c.name}
                                className="h-3.5 w-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: c.hex }}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {confirmDeleteProductId === p.docId ? (
                            <div className="flex items-center gap-2 text-[12px]">
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p.docId)}
                                className="bg-red-500/20 px-2.5 py-1 text-red-200 hover:bg-red-500/30"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-2 py-1 text-[#9BA0A6] hover:text-white"
                              >
                                تراجع
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => openEditProductEditor(p)}
                                className="flex items-center gap-1 text-[12px] text-[#D7DADF] hover:text-white"
                              >
                                <Pencil className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                                <span>تعديل</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(p.docId)}
                                className="flex items-center gap-1 text-[12px] text-[#9BA0A6] hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                                <span>حذف</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <section className="mt-8">
            {loading ? (
              <p className="py-16 text-center text-[13px] text-[#9BA0A6]">
                جارٍ تحميل الطلبات...
              </p>
            ) : orders.length === 0 ? (
              <div className="border border-white/[0.08] bg-[#141618] px-6 py-16 text-center">
                <p className="text-[15px]">لا توجد طلبات واردة حتى الآن</p>
                <p className="mt-2 text-[13px] font-light text-[#9BA0A6]">
                  ستظهر هنا جميع الطلبات التي يرسلها العملاء من حقيبة التسوق.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#141618]">
                {orders.map((order) => {
                  const status = normalizeStatus(order.status);
                  return (
                    <article key={order.id} className="p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex flex-wrap items-center gap-4">
                          <span
                            className="tabular-nums text-[15px] font-medium text-[#F2F3F4]"
                            dir="ltr"
                          >
                            {order.orderNumber}
                          </span>
                          <span className="text-[12px] text-[#9BA0A6]">
                            {formatDateAr(order.createdAtMs)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <label htmlFor={`status-${order.id}`} className="text-[12px] text-[#9BA0A6]">
                            الحالة:
                          </label>
                          <select
                            id={`status-${order.id}`}
                            value={status}
                            onChange={(e) =>
                              void handleOrderStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="border border-white/15 bg-[#0F1011] px-3 py-1.5 text-[12px] text-[#F2F3F4] focus:border-white focus:outline-none"
                          >
                            <option value="pending">جديد</option>
                            <option value="processing">قيد التجهيز</option>
                            <option value="delivered">تم التوصيل</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-6 text-[13px] md:grid-cols-12">
                        <div className="space-y-1 md:col-span-5">
                          <p className="font-medium text-[#F2F3F4]">{order.fullName}</p>
                          <p className="text-[#9BA0A6]" dir="ltr">
                            {order.phone}
                          </p>
                          <p className="text-[#9BA0A6]">
                            {order.city} — {order.address}
                          </p>
                          <p className="text-[12px] text-[#7D838A]">
                            طريقة الدفع:{' '}
                            {order.paymentMethod === 'card'
                              ? 'بطاقة بنكية'
                              : 'الدفع عند الاستلام'}
                          </p>
                          {order.giftNote && (
                            <p className="pt-1 text-[12px] italic text-[#C2C6CB]">
                              رسالة إهداء: “{order.giftNote}”
                            </p>
                          )}
                        </div>

                        <div className="md:col-span-5">
                          <p className="text-[11px] text-[#9BA0A6]">المنتجات</p>
                          <ul className="mt-1.5 space-y-1 text-[#D7DADF]">
                            {order.items.map((it, idx) => (
                              <li key={`${order.id}-${idx}`} className="flex justify-between gap-3">
                                <span>
                                  {it.productName} ({it.colorName} / {it.size}) × {it.quantity}
                                </span>
                                <span className="tabular-nums shrink-0 text-[#9BA0A6]">
                                  {formatCurrency(it.unitPriceIqd * it.quantity, 'ar')}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex flex-col justify-end md:col-span-2 md:items-end">
                          <span className="text-[11px] text-[#9BA0A6]">الإجمالي</span>
                          <span className="tabular-nums mt-0.5 text-lg font-medium text-[#F2F3F4]">
                            {formatCurrency(order.totalIqd, 'ar')}
                          </span>
                          <span className="tabular-nums text-[11px] text-[#7D838A]">
                            {order.shippingIqd === 0
                              ? 'شحن مجاني'
                              : `يتضمن شحن ${formatCurrency(order.shippingIqd, 'ar')}`}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <section className="mt-8">
            {loading ? (
              <p className="py-16 text-center text-[13px] text-[#9BA0A6]">
                جارٍ تحميل الرسائل...
              </p>
            ) : messages.length === 0 ? (
              <div className="border border-white/[0.08] bg-[#141618] px-6 py-16 text-center">
                <p className="text-[15px]">لا توجد رسائل حالياً</p>
                <p className="mt-2 text-[13px] font-light text-[#9BA0A6]">
                  ستظهر هنا رسائل «تواصل معنا» واشتراكات النشرة البريدية.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#141618]">
                {messages.map((msg) => {
                  const isRead = msg.status === 'read';
                  return (
                    <article
                      key={msg.id}
                      className={`p-6 transition-colors ${isRead ? 'opacity-65' : ''}`}
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="text-[14px] font-medium text-[#F2F3F4]">
                              {msg.fullName || msg.email}
                            </p>
                            <span className="text-[11px] text-[#9BA0A6]">
                              {msg.source === 'newsletter' ? 'نشرة بريدية' : 'تواصل معنا'}
                            </span>
                            {!isRead && (
                              <span className="text-[11px] font-medium text-[#F2F3F4]">
                                · غير مقروءة
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#9BA0A6]" dir="ltr">
                            {msg.email}
                            {msg.phone ? ` · ${msg.phone}` : ''}
                          </p>
                          <p className="text-[11px] text-[#7D838A]">
                            {formatDateAr(msg.createdAtMs)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-4 text-[12px]">
                          <button
                            type="button"
                            onClick={() => void handleToggleMessageRead(msg)}
                            className="flex items-center gap-1.5 border border-white/15 px-3 py-1.5 text-[#D7DADF] transition-colors hover:border-white/40 hover:text-white"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[1.6]" aria-hidden="true" />
                            <span>{isRead ? 'تحديد كغير مقروءة' : 'تحديد كمقروءة'}</span>
                          </button>

                          {confirmDeleteMessageId === msg.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleDeleteMessage(msg.id)}
                                className="bg-red-500/20 px-2.5 py-1.5 text-red-200 hover:bg-red-500/30"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMessageId(null)}
                                className="px-2 py-1.5 text-[#9BA0A6] hover:text-white"
                              >
                                تراجع
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMessageId(msg.id)}
                              className="flex items-center gap-1 text-[#9BA0A6] hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                              <span>حذف</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {msg.message && (
                        <p className="mt-4 max-w-2xl border-r border-white/15 pr-4 text-[13px] font-light leading-relaxed text-[#E2E5E9]">
                          {msg.message}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
