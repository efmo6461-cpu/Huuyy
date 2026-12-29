import { useState } from 'react';
import { HERO_IMAGE } from '../data/catalog';
import { Language, UI_TEXT } from '../i18n/translations';

interface HeroProps {
  lang: Language;
  onExploreSections: () => void;
}

export function Hero({ lang, onExploreSections }: HeroProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const t = UI_TEXT[lang];

  return (
    <section
      id="top"
      aria-label="Hero"
      className="relative flex h-[100svh] min-h-[600px] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#E7EAED] via-[#E1E5E8] to-[#D8DDE1] dark:from-[#16181B] dark:via-[#121417] dark:to-[#0F1011]"
    >
      {/* Full-screen seamless studio portrait */}
      {!imgFailed ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <img
            src={HERO_IMAGE}
            alt="Tamayuz — Distinction"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="hero-portrait-mask h-full w-full object-cover object-[50%_18%] transition-[filter] duration-300 md:w-auto md:max-w-none md:object-contain md:object-center dark:brightness-[0.82] dark:contrast-[1.04]"
          />
        </div>
      ) : (
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#3B2F2A_0%,#CBD2D7_70%)] dark:bg-[radial-gradient(ellipse_at_center,#2B211D_0%,#0F1011_75%)]"
          aria-hidden="true"
        />
      )}

      {/* Subtle dark top edge gradient in dark mode so light header text stays crisp */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-28 bg-gradient-to-b from-black/60 to-transparent dark:block"
        aria-hidden="true"
      />

      {/* Calm measured atmospheric scrim strictly behind the central typography */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 52% 40% at 50% 50%, rgba(20, 16, 14, 0.44) 0%, rgba(20, 16, 14, 0.16) 55%, rgba(20, 16, 14, 0) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Centered focal anchor: English word "Distinction" + calm translucent clickable line */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <h1
          dir="ltr"
          className="font-display select-none text-[clamp(3.25rem,8.8vw,6.75rem)] font-normal leading-none tracking-[0.14em] text-[#FAF9F7] drop-shadow-[0_2px_20px_rgba(0,0,0,0.28)]"
        >
          Distinction
        </h1>

        <button
          type="button"
          onClick={onExploreSections}
          aria-label={t.exploreSectionsAria}
          className="group mt-7 flex min-h-[44px] min-w-[160px] items-center justify-center px-6 py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80"
        >
          {/* The calm translucent clickable line */}
          <span className="relative block h-[1.5px] w-28 overflow-hidden rounded-full bg-white/45 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:w-40 group-hover:bg-white/80">
            <span className="block h-full w-full bg-white/25" />
          </span>
        </button>
      </div>
    </section>
  );
}
