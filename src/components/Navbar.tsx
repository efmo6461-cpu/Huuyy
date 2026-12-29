import { useEffect, useState } from 'react';
import { ChevronDown, ShoppingBag } from 'lucide-react';
import { Language, UI_TEXT } from '../i18n/translations';

interface NavbarProps {
  bagCount: number;
  sectionsOpen: boolean;
  lang: Language;
  onToggleSections: () => void;
  onOpenBag: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  bagCount,
  sectionsOpen,
  lang,
  onToggleSections,
  onOpenBag,
  onNavigate,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const t = UI_TEXT[lang];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled
          ? 'border-b border-black/[0.06] bg-[#F7F8F9]/92 text-[#141414] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0F1011]/92 dark:text-[#F2F3F4]'
          : 'border-b border-transparent bg-transparent text-[#141414] dark:text-[#F2F3F4]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 md:px-10">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('top')}
          className="font-display shrink-0 whitespace-nowrap text-2xl font-medium tracking-[0.14em] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          dir="ltr"
        >
          Tamayuz
        </button>

        {/* Zone 2: Single unified Sections trigger */}
        <nav aria-label={t.sections}>
          <button
            type="button"
            onClick={onToggleSections}
            aria-expanded={sectionsOpen}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 text-[13px] font-normal transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          >
            <span>{t.sections}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 stroke-[1.5] transition-transform duration-200 ${
                sectionsOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onOpenBag}
          aria-label={t.openBagAria}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap px-2 py-2 text-[13px] font-normal transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          <ShoppingBag className="h-[17px] w-[17px] stroke-[1.4]" aria-hidden="true" />
          <span>{t.bag}</span>
          {bagCount > 0 && (
            <span className="tabular-nums text-[12px] opacity-70" dir="ltr">
              ({bagCount})
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
