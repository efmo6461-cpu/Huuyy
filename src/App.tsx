import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, Moon, Sun } from 'lucide-react';
import {
  CategoryId,
  ColorOption,
  FILTER_TABS,
  GarmentSize,
  HERO_IMAGE,
  LOOKBOOK_ITEMS,
  Product,
  PRODUCTS,
} from './data/catalog';
import {
  CATEGORY_LABELS,
  formatCurrency,
  Language,
  LOOKBOOK_LABELS_EN,
  PRODUCT_EN,
  Theme,
  UI_TEXT,
} from './i18n/translations';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SectionsMenu } from './components/SectionsMenu';
import { ProductCard } from './components/ProductCard';
import { ProductDrawer } from './components/ProductDrawer';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { OutfitComposer } from './components/OutfitComposer';
import { ContactDrawer } from './components/ContactDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import {
  fetchProductsFromFirestore,
  saveContactMessageInFirestore,
} from './services/firestoreService';
import {
  getCooldownMessage,
  getCooldownRemainingSeconds,
  HONEYPOT_WRAPPER_CLASS,
  isValidEmail,
  recordFormSubmission,
  sanitizeSingleLine,
} from './utils/spamProtection';

const STORAGE_KEY = 'tamayuz_bag_v1';
const SAVED_KEY = 'tamayuz_saved_v1';
const THEME_KEY = 'tamayuz_theme_v1';
const LANG_KEY = 'tamayuz_lang_v1';

type SortOption = 'curated' | 'price-asc' | 'price-desc';
type ToneFilter = 'all' | 'espresso' | 'navy' | 'black' | 'grey' | 'ecru';

const TONE_SWATCHES: { id: ToneFilter; hex: string; matchKeys: string[] }[] = [
  { id: 'all', hex: 'transparent', matchKeys: [] },
  { id: 'espresso', hex: '#382B24', matchKeys: ['espresso'] },
  { id: 'navy', hex: '#1A2240', matchKeys: ['navy', 'deep-navy', 'charcoal-navy'] },
  { id: 'black', hex: '#171719', matchKeys: ['black', 'ink', 'obsidian'] },
  { id: 'grey', hex: '#8A8E93', matchKeys: ['grey', 'charcoal', 'mist', 'slate', 'ash', 'stone', 'warm-grey', 'deep-slate', 'heather-grey', 'light-grey', 'medium-grey', 'grey-black'] },
  { id: 'ecru', hex: '#EAE6DF', matchKeys: ['ecru', 'chalk', 'off-white', 'taupe'] },
];

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage failures
    }
    return 'light';
  });

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // Ignore storage failures
    }
    return 'ar';
  });

  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [toneFilter, setToneFilter] = useState<ToneFilter>('all');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('curated');
  const [cardColors, setCardColors] = useState<Record<string, string>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.id, p.colors[0].id]))
  );
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_KEY);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // Ignore storage read failures
    }
    return [];
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // Ignore storage read failures
    }
    return [];
  });

  const [catalogProducts, setCatalogProducts] = useState<Product[]>(PRODUCTS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const themeClickTimestampsRef = useRef<number[]>([]);
  const themeResetTimerRef = useRef<number | null>(null);
  const adminNavTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (themeResetTimerRef.current !== null) {
        window.clearTimeout(themeResetTimerRef.current);
      }
      if (adminNavTimerRef.current !== null) {
        window.clearTimeout(adminNavTimerRef.current);
      }
    };
  }, []);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterWebsite, setNewsletterWebsite] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [lookbookImgFailed, setLookbookImgFailed] = useState(false);

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin'
  );

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.replace(/\/+$/, '') === '/admin');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToPath = useCallback((path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const loadFirestoreProducts = useCallback(async () => {
    try {
      const remote = await fetchProductsFromFirestore();
      if (!remote || remote.length === 0) {
        setCatalogProducts(PRODUCTS);
        return;
      }
      setCatalogProducts(remote);
      setCardColors((prev) => {
        const next = { ...prev };
        for (const p of remote) {
          if (!next[p.id] && p.colors[0]) {
            next[p.id] = p.colors[0].id;
          }
        }
        return next;
      });
    } catch {
      // Keep bundled catalog when Firestore products collection is unreadable or empty
    }
  }, []);

  // Load products from Firestore once on mount; gracefully keep local catalog if empty or blocked
  useEffect(() => {
    void loadFirestoreProducts();
  }, [loadFirestoreProducts]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Sync language & text direction on <html>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bagItems));
    } catch {
      // Ignore storage write failures
    }
  }, [bagItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage write failures
    }
  }, [savedIds]);

  const t = UI_TEXT[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const arrowHover =
    lang === 'ar' ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const scrollToSection = (sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleChooseSection = (category: CategoryId) => {
    setShowSavedOnly(false);
    setActiveCategory(category);
    scrollToSection('collection');
  };

  const handleOpenSaved = () => {
    setShowSavedOnly(true);
    setToneFilter('all');
    scrollToSection('collection');
  };

  const handleToggleSave = (productId: string) => {
    setSavedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectColor = (productId: string, colorId: string) => {
    setCardColors((prev) => ({ ...prev, [productId]: colorId }));
  };

  const handleAddToBag = (product: Product, color: ColorOption, size: GarmentSize) => {
    const key = `${product.id}__${color.id}__${size}`;
    setBagItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          colorId: color.id,
          colorName: color.name,
          colorHex: color.hex,
          colorStroke: color.strokeHex,
          usesPhoto: color.usesPhoto,
          photoUrl: color.photoUrl ?? product.photoUrl,
          size,
          quantity: 1,
        },
      ];
    });
    const displayName =
      lang === 'en' ? PRODUCT_EN[product.id]?.name ?? product.name : product.name;
    showToast(t.toastAdded(displayName));
  };

  const handleQuickAdd = (product: Product, color: ColorOption) => {
    handleAddToBag(product, color, product.sizes[1] ?? 'M');
  };

  const handleAddLook = (top: Product, bottom: Product) => {
    const appendItem = (list: CartItem[], product: Product): CartItem[] => {
      const color = product.colors[0];
      const size: GarmentSize = 'M';
      const key = `${product.id}__${color.id}__${size}`;
      const existing = list.find((item) => item.key === key);
      if (existing) {
        return list.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...list,
        {
          key,
          productId: product.id,
          colorId: color.id,
          colorName: color.name,
          colorHex: color.hex,
          colorStroke: color.strokeHex,
          usesPhoto: color.usesPhoto,
          photoUrl: color.photoUrl ?? product.photoUrl,
          size,
          quantity: 1,
        },
      ];
    };
    setBagItems((prev) => appendItem(appendItem(prev, top), bottom));
    showToast(t.toastLookAdded);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(50, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearBag = () => {
    setBagItems([]);
  };

  const totalBagCount = useMemo(
    () =>
      bagItems.reduce(
        (sum, item) =>
          catalogProducts.some((p) => p.id === item.productId)
            ? sum + item.quantity
            : sum,
        0
      ),
    [bagItems, catalogProducts]
  );

  const visibleProducts = useMemo(() => {
    let base = showSavedOnly
      ? catalogProducts.filter((p) => savedIds.includes(p.id))
      : activeCategory === 'all'
      ? catalogProducts
      : catalogProducts.filter((p) => p.category === activeCategory);

    if (toneFilter !== 'all') {
      const swatch = TONE_SWATCHES.find((s) => s.id === toneFilter);
      if (swatch) {
        base = base.filter((p) =>
          p.colors.some((c) => swatch.matchKeys.includes(c.id))
        );
      }
    }

    if (sortBy === 'price-asc') return [...base].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...base].sort((a, b) => b.price - a.price);
    return base;
  }, [catalogProducts, activeCategory, showSavedOnly, savedIds, toneFilter, sortBy]);

  const toneLabel = (id: ToneFilter) => {
    if (id === 'all') return t.paletteAll;
    if (id === 'espresso') return t.paletteEspresso;
    if (id === 'navy') return t.paletteNavy;
    if (id === 'black') return t.paletteBlack;
    if (id === 'grey') return t.paletteGrey;
    return t.paletteEcru;
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newsletterBusy) return;
    setNewsletterError(null);

    // 1. Honeypot: silently succeed without saving anything to Firestore.
    if (newsletterWebsite.trim().length > 0) {
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
      setNewsletterWebsite('');
      return;
    }

    // 2. Cooldown: prevent repeated submissions within 30 seconds.
    const waitSeconds = getCooldownRemainingSeconds('newsletter');
    if (waitSeconds > 0) {
      setNewsletterError(getCooldownMessage(waitSeconds, lang));
      return;
    }

    // 3. Sanitize and validate email before calling Firestore.
    const email = sanitizeSingleLine(newsletterEmail, 160).toLowerCase();
    if (!isValidEmail(email)) {
      setNewsletterError(
        lang === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    setNewsletterBusy(true);
    try {
      await saveContactMessageInFirestore({ email, source: 'newsletter' });
      recordFormSubmission('newsletter');
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
      setNewsletterWebsite('');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
        setNewsletterError(
          lang === 'ar'
            ? 'تعذّر الحفظ بسبب صلاحيات قاعدة البيانات (Firestore Rules).'
            : 'Unable to save due to Firestore security rules.'
        );
      } else {
        setNewsletterError(
          raw ||
            (lang === 'ar'
              ? 'تعذّر حفظ البريد الإلكتروني، حاول مرة أخرى.'
              : 'Could not save your email. Please try again.')
        );
      }
    } finally {
      setNewsletterBusy(false);
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

    const now = Date.now();
    const WINDOW_MS = 3000;
    const TARGET_CLICKS = 5;

    const recentClicks = themeClickTimestampsRef.current.filter(
      (ts) => now - ts <= WINDOW_MS
    );
    recentClicks.push(now);
    themeClickTimestampsRef.current = recentClicks;

    if (themeResetTimerRef.current !== null) {
      window.clearTimeout(themeResetTimerRef.current);
      themeResetTimerRef.current = null;
    }

    if (recentClicks.length >= TARGET_CLICKS) {
      themeClickTimestampsRef.current = [];
      showToast(
        lang === 'ar' ? 'جاري فتح لوحة الإدارة...' : 'Opening admin dashboard...'
      );
      if (adminNavTimerRef.current !== null) {
        window.clearTimeout(adminNavTimerRef.current);
      }
      adminNavTimerRef.current = window.setTimeout(() => {
        adminNavTimerRef.current = null;
        navigateToPath('/admin');
      }, 550);
      return;
    }

    themeResetTimerRef.current = window.setTimeout(() => {
      themeClickTimestampsRef.current = [];
      themeResetTimerRef.current = null;
    }, WINDOW_MS);
  };
  const toggleLang = () =>
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

  if (isAdminRoute) {
    return (
      <AdminDashboard
        onBackToStore={() => navigateToPath('/')}
        onCatalogChanged={() => void loadFirestoreProducts()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F9] text-[#141414] transition-colors duration-300 dark:bg-[#0F1011] dark:text-[#F2F3F4]">
      <Navbar
        bagCount={totalBagCount}
        sectionsOpen={sectionsOpen}
        lang={lang}
        onToggleSections={() => setSectionsOpen((prev) => !prev)}
        onOpenBag={() => setBagOpen(true)}
        onNavigate={scrollToSection}
      />

      <main>
        {/* Full-screen Hero with centered "Distinction" & calm translucent clickable line */}
        <Hero lang={lang} onExploreSections={() => setSectionsOpen(true)} />

        {/* Section 1: Collection Grid */}
        <section
          id="collection"
          className="scroll-mt-16 border-t border-black/[0.06] bg-[#FAFBFB] dark:border-white/[0.08] dark:bg-[#141618]"
        >
          <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10 md:py-28">
            <div className="flex flex-col justify-between gap-6 border-b border-black/[0.08] pb-5 lg:flex-row lg:items-end dark:border-white/[0.08]">
              {/* Calm Underline Filter Tabs */}
              <div
                className="flex items-center gap-6 overflow-x-auto pb-1 md:gap-8"
                role="tablist"
                aria-label={t.sections}
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = !showSavedOnly && activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setShowSavedOnly(false);
                        setActiveCategory(tab.id);
                      }}
                      className={`relative shrink-0 whitespace-nowrap pb-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
                        isActive
                          ? 'font-medium text-[#141414] dark:text-[#F2F3F4]'
                          : 'font-light text-[#5C6166] hover:text-[#141414] dark:text-[#9BA0A6] dark:hover:text-[#F2F3F4]'
                      }`}
                    >
                      {CATEGORY_LABELS[lang][tab.id]}
                      {isActive && (
                        <span
                          className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#141414] dark:bg-[#F2F3F4]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="tab"
                  aria-selected={showSavedOnly}
                  onClick={() => setShowSavedOnly(true)}
                  className={`relative shrink-0 whitespace-nowrap pb-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
                    showSavedOnly
                      ? 'font-medium text-[#141414] dark:text-[#F2F3F4]'
                      : 'font-light text-[#5C6166] hover:text-[#141414] dark:text-[#9BA0A6] dark:hover:text-[#F2F3F4]'
                  }`}
                >
                  {t.savedLabel}
                  {savedIds.length > 0 && (
                    <span className="tabular-nums ms-1 text-[12px] opacity-70" dir="ltr">
                      ({savedIds.length})
                    </span>
                  )}
                  {showSavedOnly && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#141414] dark:bg-[#F2F3F4]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>

              {/* Subtle Inline Sort Selector */}
              <div className="flex shrink-0 items-center gap-3 text-[13px]">
                <label
                  htmlFor="sort-select"
                  className="text-[#5C6166] dark:text-[#9BA0A6]"
                >
                  {t.sortLabel}
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent py-1 text-[13px] font-normal text-[#141414] focus:outline-none dark:bg-[#141618] dark:text-[#F2F3F4]"
                >
                  <option value="curated">{t.sortCurated}</option>
                  <option value="price-asc">{t.sortAsc}</option>
                  <option value="price-desc">{t.sortDesc}</option>
                </select>
              </div>
            </div>

            {/* Quiet Color Palette Mood Filter */}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
              <span>{t.paletteLabel}</span>
              <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label={t.paletteLabel}>
                {TONE_SWATCHES.map((swatch) => {
                  const isActive = toneFilter === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => setToneFilter(swatch.id)}
                      aria-pressed={isActive}
                      className={`flex h-7 items-center gap-1.5 px-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
                        isActive
                          ? 'text-[#141414] underline decoration-current underline-offset-4 dark:text-[#F2F3F4]'
                          : 'hover:text-[#141414] dark:hover:text-[#F2F3F4]'
                      }`}
                    >
                      {swatch.id !== 'all' && (
                        <span
                          className="block h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
                          style={{ backgroundColor: swatch.hex }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{toneLabel(swatch.id)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleProducts.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-[15px] text-[#141414] dark:text-[#F2F3F4]">
                  {showSavedOnly
                    ? t.noSavedTitle
                    : lang === 'ar'
                    ? 'لا توجد قطع مطابقة للاختيار الحالي.'
                    : 'No matching pieces found.'}
                </p>
                <p className="mt-2 text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                  {showSavedOnly
                    ? t.noSavedSub
                    : lang === 'ar'
                    ? 'جرّب تغيير القسم أو لوحة الألوان.'
                    : 'Try switching the category or color palette.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowSavedOnly(false);
                    setToneFilter('all');
                    setActiveCategory('all');
                  }}
                  className="mt-6 border-b border-current pb-1 text-[13px] transition-opacity hover:opacity-65"
                >
                  {t.viewAllPieces}
                </button>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    selectedColorId={cardColors[product.id] ?? product.colors[0].id}
                    lang={lang}
                    isSaved={savedIds.includes(product.id)}
                    onToggleSave={handleToggleSave}
                    onSelectColor={handleSelectColor}
                    onOpenDetail={(p) => setSelectedProduct(p)}
                    onQuickAdd={handleQuickAdd}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Interactive Styling Studio (Outfit Composer) */}
        <OutfitComposer
          lang={lang}
          products={catalogProducts}
          onOpenProduct={(p) => setSelectedProduct(p)}
          onAddLook={handleAddLook}
        />

        {/* Section 3: Editorial Lookbook & Story */}
        <section
          id="lookbook"
          className="scroll-mt-16 mx-auto max-w-[1440px] px-6 py-24 md:px-10 md:py-28"
        >
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Editorial Lookbook Photo */}
            <div className="overflow-hidden bg-[#E1E5E8] lg:col-span-6 dark:bg-[#1C1F23]">
              {!lookbookImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt={t.lookbookHeading}
                  referrerPolicy="no-referrer"
                  onError={() => setLookbookImgFailed(true)}
                  className="h-full min-h-[440px] w-full object-cover object-[50%_22%]"
                />
              ) : (
                <div className="flex h-full min-h-[440px] items-center justify-center bg-[#DCE1E5] text-[14px] text-[#5C6166] dark:bg-[#1C1F23] dark:text-[#9BA0A6]">
                  {t.lookbookHeading}
                </div>
              )}
            </div>

            {/* Interactive Outfit Breakdown & Quiet Brand Story */}
            <div className="flex flex-col justify-between gap-12 lg:col-span-6 lg:py-4">
              <div>
                <h2 className="text-2xl font-medium md:text-3xl">
                  {t.lookbookHeading}
                </h2>
                <p className="mt-3 max-w-lg text-[14px] leading-relaxed font-light text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.lookbookBody}
                </p>

                <ul className="mt-8 divide-y divide-black/[0.08] border-y border-black/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
                  {LOOKBOOK_ITEMS.map((entry, idx) => {
                    const product = catalogProducts.find((p) => p.id === entry.productId);
                    if (!product) return null;
                    const label =
                      lang === 'en' ? LOOKBOOK_LABELS_EN[idx]?.label ?? entry.label : entry.label;
                    const note =
                      lang === 'en' ? LOOKBOOK_LABELS_EN[idx]?.note ?? entry.note : entry.note;
                    return (
                      <li key={entry.productId}>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="group flex w-full items-center justify-between gap-4 py-5 text-start transition-colors hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:outline-current dark:hover:bg-white/[0.03]"
                        >
                          <div>
                            <p className="text-[15px] font-medium">{label}</p>
                            <p className="mt-0.5 text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                              {note}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-4">
                            <span className="tabular-nums text-[14px]">
                              {formatCurrency(product.price, lang)}
                            </span>
                            <ArrowIcon
                              className={`h-4 w-4 stroke-[1.4] text-[#5C6166] transition-transform duration-200 group-hover:text-[#141414] dark:text-[#9BA0A6] dark:group-hover:text-[#F2F3F4] ${arrowHover}`}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div id="story" className="scroll-mt-24 pt-2">
                <h3 className="text-lg font-medium">{t.storyHeading}</h3>
                <p className="mt-3 max-w-lg text-[14px] leading-relaxed font-light text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.storyBody}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                  <span>{t.pill1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.pill2}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.pill3}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Calm Minimal Footer */}
      <footer className="border-t border-black/[0.08] bg-[#F7F8F9] dark:border-white/[0.08] dark:bg-[#0F1011]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 md:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-4">
              <p
                className="font-display text-2xl font-medium tracking-[0.14em]"
                dir="ltr"
              >
                Tamayuz
              </p>
              <p className="mt-3 max-w-xs text-[13px] leading-relaxed font-light text-[#5C6166] dark:text-[#9BA0A6]">
                {t.footerTagline}
              </p>

              {/* Accessible Theme & Language toggles */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex h-9 items-center gap-2 border border-black/12 px-3 text-[12px] transition-colors hover:border-black/35 dark:border-white/15 dark:hover:border-white/40"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                      <span>{t.light}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                      <span>{t.dark}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="flex h-9 items-center gap-2 border border-black/12 px-3 text-[12px] transition-colors hover:border-black/35 dark:border-white/15 dark:hover:border-white/40"
                >
                  <Globe className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                  <span>{lang === 'ar' ? t.english : t.arabic}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 text-[13px] text-[#5C6166] md:col-span-3 dark:text-[#9BA0A6]">
              <span className="font-medium text-[#141414] dark:text-[#F2F3F4]">
                {t.linksHeading}
              </span>
              <button
                type="button"
                onClick={() => setSectionsOpen(true)}
                className="w-fit transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.sections}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('collection')}
                className="w-fit transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.selectedCollection}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('story')}
                className="w-fit transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.storyNav}
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="w-fit transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {lang === 'ar' ? 'تواصل معنا' : 'Contact'}
              </button>
            </div>

            <div className="md:col-span-5">
              <p className="text-[13px] font-medium">{t.newsletterHeading}</p>
              <p className="mt-1.5 text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                {t.newsletterSub}
              </p>
              {newsletterSubscribed ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-4 space-y-2 text-[13px]"
                >
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 stroke-[1.6]" aria-hidden="true" />
                    <span>{t.subscribedMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewsletterSubscribed(false);
                      setNewsletterError(null);
                    }}
                    className="text-[11px] text-[#5C6166] underline-offset-4 transition-colors hover:text-[#141414] hover:underline dark:text-[#9BA0A6] dark:hover:text-[#F2F3F4]"
                  >
                    {lang === 'ar' ? 'إضافة بريد آخر' : 'Use another email'}
                  </button>
                </div>
              ) : (
                <div>
                  <form
                    onSubmit={handleNewsletterSubmit}
                    className="mt-4 flex max-w-sm items-end gap-3"
                  >
                    <div className={HONEYPOT_WRAPPER_CLASS} aria-hidden="true">
                      <label htmlFor="newsletter-website">Website</label>
                      <input
                        id="newsletter-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        data-lpignore="true"
                        value={newsletterWebsite}
                        onChange={(e) => setNewsletterWebsite(e.target.value)}
                      />
                    </div>
                    <label htmlFor="newsletter-email" className="sr-only">
                      {t.emailPlaceholder}
                    </label>
                    <input
                      id="newsletter-email"
                      type="email"
                      required
                      dir="ltr"
                      maxLength={160}
                      value={newsletterEmail}
                      onChange={(e) => {
                        setNewsletterEmail(e.target.value);
                        if (newsletterError) setNewsletterError(null);
                      }}
                      placeholder={t.emailPlaceholder}
                      className={`h-10 flex-1 border-b border-black/25 bg-transparent text-[13px] placeholder:text-[#8E949A] focus:border-[#141414] focus:outline-none dark:border-white/25 dark:placeholder:text-[#666A70] dark:focus:border-[#F2F3F4] ${
                        lang === 'ar' ? 'text-right' : 'text-left'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={newsletterBusy}
                      className="h-10 shrink-0 whitespace-nowrap border-b border-current px-2 text-[13px] transition-opacity hover:opacity-65 disabled:opacity-45"
                    >
                      {newsletterBusy
                        ? lang === 'ar'
                          ? 'جارٍ الحفظ...'
                          : 'Saving...'
                        : t.subscribe}
                    </button>
                  </form>
                  {newsletterError && (
                    <p
                      role="alert"
                      className="mt-2 text-[12px] text-[#7A352A] dark:text-[#E5988A]"
                    >
                      {newsletterError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-black/[0.06] pt-6 text-[12px] text-[#5C6166] sm:flex-row sm:items-center dark:border-white/[0.08] dark:text-[#9BA0A6]">
            <p>{t.copyright}</p>
            <p>{t.shippingFooter}</p>
          </div>
        </div>
      </footer>

      {/* Unified Text-Only Sections Top Sheet */}
      <SectionsMenu
        open={sectionsOpen}
        activeCategory={activeCategory}
        products={catalogProducts}
        savedCount={savedIds.length}
        lang={lang}
        theme={theme}
        onClose={() => setSectionsOpen(false)}
        onSelectCategory={handleChooseSection}
        onOpenSaved={handleOpenSaved}
        onNavigate={scrollToSection}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
      />

      {/* Product Detail Slide-Over */}
      <ProductDrawer
        product={selectedProduct}
        initialColorId={
          selectedProduct ? cardColors[selectedProduct.id] : undefined
        }
        lang={lang}
        isSaved={selectedProduct ? savedIds.includes(selectedProduct.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      {/* Shopping Bag & Checkout Slide-Over */}
      <CartDrawer
        open={bagOpen}
        items={bagItems}
        products={catalogProducts}
        lang={lang}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearBag={handleClearBag}
      />

      {/* Contact Messages Slide-Over */}
      <ContactDrawer
        open={contactOpen}
        lang={lang}
        onClose={() => setContactOpen(false)}
      />

      {/* Subtle Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 bg-[#141414] px-5 py-3 text-[13px] text-[#FAF9F7] shadow-lg dark:bg-[#F2F3F4] dark:text-[#111214]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
