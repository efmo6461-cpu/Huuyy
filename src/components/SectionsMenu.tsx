import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Globe, Moon, Sun, X } from 'lucide-react';
import { CATEGORIES, CategoryId, Product, PRODUCTS } from '../data/catalog';
import {
  CATEGORY_LABELS,
  CATEGORY_SUBTITLES,
  Language,
  Theme,
  UI_TEXT,
} from '../i18n/translations';

interface SectionsMenuProps {
  open: boolean;
  activeCategory: CategoryId;
  products?: Product[];
  savedCount: number;
  lang: Language;
  theme: Theme;
  onClose: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenSaved: () => void;
  onNavigate: (sectionId: string) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
}

export function SectionsMenu({
  open,
  activeCategory,
  products = PRODUCTS,
  savedCount,
  lang,
  theme,
  onClose,
  onSelectCategory,
  onOpenSaved,
  onNavigate,
  onToggleTheme,
  onToggleLang,
}: SectionsMenuProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const t = UI_TEXT[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const arrowHover =
    lang === 'ar' ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={t.sections}
    >
      {/* Calm translucent backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label={t.closeMenuAria}
        className="absolute inset-0 bg-black/30 backdrop-blur-[3px] transition-opacity dark:bg-black/60"
      />

      {/* Unified Text-Only Top Sheet */}
      <div className="relative z-10 max-h-[88svh] w-full overflow-y-auto border-b border-black/[0.08] bg-[#F7F8F9]/98 text-[#141414] shadow-xl backdrop-blur-md dark:border-white/[0.08] dark:bg-[#111214]/98 dark:text-[#F2F3F4]">
        {/* Header */}
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between border-b border-black/[0.06] px-6 md:px-10 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('top');
            }}
            className="font-display shrink-0 whitespace-nowrap text-2xl font-medium tracking-[0.14em] transition-opacity hover:opacity-70"
            dir="ltr"
          >
            Tamayuz
          </button>

          <span className="text-[13px] font-medium">{t.sections}</span>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-[#141414] dark:focus-visible:outline-[#F2F3F4]"
          >
            <X className="h-5 w-5 stroke-[1.4]" aria-hidden="true" />
          </button>
        </div>

        {/* Pure Typographic Text-Only Sections List */}
        <div className="mx-auto max-w-[960px] px-6 py-8 md:px-10 md:py-12">
          <ul className="divide-y divide-black/[0.07] border-y border-black/[0.07] dark:divide-white/[0.08] dark:border-white/[0.08]">
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category.id;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(category.id);
                      onClose();
                    }}
                    className="group flex w-full items-center justify-between gap-6 py-5 text-start transition-colors hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:outline-[#141414] md:py-6 dark:hover:bg-white/[0.03] dark:focus-visible:outline-[#F2F3F4]"
                  >
                    <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-5">
                      <span
                        className={`text-xl font-normal tracking-tight md:text-2xl ${
                          isSelected
                            ? 'font-medium text-[#141414] dark:text-[#FFFFFF]'
                            : 'text-[#1E2022] dark:text-[#E6E8EA]'
                        }`}
                      >
                        {CATEGORY_LABELS[lang][category.id]}
                      </span>
                      <span className="text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                        {CATEGORY_SUBTITLES[lang][category.id]}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <span className="tabular-nums text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                        {products.filter((p) => p.category === category.id).length}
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

            {/* View all pieces row */}
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  onClose();
                }}
                className="group flex w-full items-center justify-between gap-6 py-5 text-start transition-colors hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:outline-[#141414] md:py-6 dark:hover:bg-white/[0.03] dark:focus-visible:outline-[#F2F3F4]"
              >
                <span className="text-xl font-normal text-[#141414] md:text-2xl dark:text-[#F2F3F4]">
                  {t.viewAllPieces}
                </span>
                <div className="flex shrink-0 items-center gap-4">
                  <span className="tabular-nums text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                    {products.length}
                  </span>
                  <ArrowIcon
                    className={`h-4 w-4 stroke-[1.4] text-[#5C6166] transition-transform duration-200 group-hover:text-[#141414] dark:text-[#9BA0A6] dark:group-hover:text-[#F2F3F4] ${arrowHover}`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            </li>
          </ul>

          {/* Quiet Footer Row: Studio, Lookbook, Story, Saved + Theme/Language */}
          <div className="mt-8 flex flex-col items-start justify-between gap-6 text-[13px] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[#5C6166] dark:text-[#9BA0A6]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('studio');
                }}
                className="transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.studioNav}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSaved();
                }}
                className="transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.savedLabel}
                {savedCount > 0 && (
                  <span className="tabular-nums ms-1" dir="ltr">
                    ({savedCount})
                  </span>
                )}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('lookbook');
                }}
                className="transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.lookbookNav}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('story');
                }}
                className="transition-colors hover:text-[#141414] dark:hover:text-[#F2F3F4]"
              >
                {t.storyNav}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              {/* Theme Switch */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={t.appearance}
                className="flex h-9 items-center gap-2 border border-black/12 px-3.5 text-[12px] text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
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

              {/* Language Switch */}
              <button
                type="button"
                onClick={onToggleLang}
                aria-label={t.language}
                className="flex h-9 items-center gap-2 border border-black/12 px-3.5 text-[12px] text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
              >
                <Globe className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                <span>{lang === 'ar' ? t.english : t.arabic}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
