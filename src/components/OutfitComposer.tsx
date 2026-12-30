import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle } from 'lucide-react';
import { Product, PRODUCTS } from '../data/catalog';
import {
  COLOR_LABELS_EN,
  formatCurrency,
  Language,
  PRODUCT_EN,
  UI_TEXT,
} from '../i18n/translations';
import { GarmentPlate } from './GarmentPlate';

interface OutfitComposerProps {
  lang: Language;
  products?: Product[];
  onOpenProduct: (product: Product) => void;
  onAddLook: (top: Product, bottom: Product) => void;
}

const TOP_IDS = [
  'navy-wool-zip-jacket',
  'black-cropped-zip-jacket',
  'suede-shearling-jacket',
  'navy-wool-peacoat',
  'navy-ribbed-half-zip',
  'black-oversized-zip-hoodie',
  'grey-zip-hoodie',
  'patterned-grey-knit-sweater',
];

const BOTTOM_IDS = [
  'ecru-tailored-trousers',
  'grey-wide-lounge-pants',
  'plaid-lounge-pants',
  'grey-zip-hem-sweatpants',
];

function getHarmonyNote(topId: string, bottomId: string, lang: Language): string {
  const isWarmTop = topId === 'suede-shearling-jacket' || topId === 'wool-bomber-espresso';
  const isNavyTop = topId.includes('navy');
  const isEcruBottom = bottomId === 'ecru-tailored-trousers';
  const isPlaidBottom = bottomId === 'plaid-lounge-pants';

  if (lang === 'en') {
    if (isWarmTop && isEcruBottom) return 'Warm espresso suede anchored by crisp natural ecru.';
    if (isNavyTop && isEcruBottom) return 'Classic maritime contrast between deep navy and quiet ecru.';
    if (isPlaidBottom) return 'Soft checked monochrome balancing a solid structured top.';
    return 'Tonal harmony designed for calm, unhurried layering.';
  }

  if (isWarmTop && isEcruBottom) return 'دفء البني الإسبريسو يتوازن مع نقاء العاجي الطبيعي.';
  if (isNavyTop && isEcruBottom) return 'تباين كلاسيكي هادئ بين عمق الكحلي ونعومة العاجي.';
  if (isPlaidBottom) return 'نقشة مربعات هادئة تكسر سادة القطعة العلوية بذوق متزن.';
  return 'انسجام لوني مدروس يمنحك إطلالة يومية مرتبة دون تكلف.';
}

export function OutfitComposer({
  lang,
  products = PRODUCTS,
  onOpenProduct,
  onAddLook,
}: OutfitComposerProps) {
  const tops = useMemo(
    () =>
      TOP_IDS.map((id) => products.find((p) => p.id === id)).filter(
        Boolean
      ) as Product[],
    [products]
  );
  const bottoms = useMemo(
    () =>
      BOTTOM_IDS.map((id) => products.find((p) => p.id === id)).filter(
        Boolean
      ) as Product[],
    [products]
  );

  const [topIdx, setTopIdx] = useState(0);
  const [bottomIdx, setBottomIdx] = useState(0);

  if (tops.length === 0 || bottoms.length === 0) return null;

  const safeTopIdx = topIdx % tops.length;
  const safeBottomIdx = bottomIdx % bottoms.length;
  const activeTop = tops[safeTopIdx];
  const activeBottom = bottoms[safeBottomIdx];
  const topColor = activeTop.colors[0];
  const bottomColor = activeBottom.colors[0];
  const totalPrice = activeTop.price + activeBottom.price;
  const t = UI_TEXT[lang];

  const getProductName = (p: Product) =>
    lang === 'en' ? PRODUCT_EN[p.id]?.name ?? p.name : p.name;
  const getColorName = (c: Product['colors'][number]) =>
    lang === 'en' ? COLOR_LABELS_EN[c.id] ?? c.name : c.name;

  const stepTop = (dir: number) =>
    setTopIdx((prev) => (prev + dir + tops.length) % tops.length);
  const stepBottom = (dir: number) =>
    setBottomIdx((prev) => (prev + dir + bottoms.length) % bottoms.length);

  const shuffleLook = () => {
    let nextTop = Math.floor(Math.random() * tops.length);
    let nextBottom = Math.floor(Math.random() * bottoms.length);
    if (nextTop === topIdx) nextTop = (nextTop + 1) % tops.length;
    if (nextBottom === bottomIdx) nextBottom = (nextBottom + 1) % bottoms.length;
    setTopIdx(nextTop);
    setBottomIdx(nextBottom);
  };

  return (
    <section
      id="studio"
      className="scroll-mt-16 border-t border-black/[0.06] bg-[#F7F8F9] dark:border-white/[0.08] dark:bg-[#0F1011]"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10 md:py-28">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Interactive Vertical Outfit Canvas */}
          <div className="mx-auto flex w-full max-w-md flex-col gap-3 lg:col-span-6">
            {/* Top Layer Frame */}
            <div className="group relative flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepTop(-1)}
                aria-label="Previous top"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/10 text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
              >
                <ChevronRight className="h-4 w-4 stroke-[1.4] ltr:rotate-180" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenProduct(activeTop)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2F3F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                <GarmentPlate
                  usePhoto={Boolean(topColor.usesPhoto && (topColor.photoUrl || activeTop.photoUrl))}
                  photoUrl={topColor.photoUrl ?? activeTop.photoUrl}
                  photoFit={activeTop.photoFit ?? 'contain'}
                  photoCropClass={activeTop.photoCropClass}
                  photoAlt={getProductName(activeTop)}
                  kind={activeTop.kind}
                  color={topColor.hex}
                  stroke={topColor.strokeHex}
                  backdropClass="bg-[#F2F3F4]"
                  label={getProductName(activeTop)}
                />
              </button>

              <button
                type="button"
                onClick={() => stepTop(1)}
                aria-label="Next top"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/10 text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
              >
                <ChevronLeft className="h-4 w-4 stroke-[1.4] ltr:rotate-180" aria-hidden="true" />
              </button>
            </div>

            {/* Bottom Layer Frame */}
            <div className="group relative flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepBottom(-1)}
                aria-label="Previous bottom"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/10 text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
              >
                <ChevronRight className="h-4 w-4 stroke-[1.4] ltr:rotate-180" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenProduct(activeBottom)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2F3F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                <GarmentPlate
                  usePhoto={Boolean(
                    bottomColor.usesPhoto &&
                      (bottomColor.photoUrl || activeBottom.photoUrl || activeBottom.photoCropClass)
                  )}
                  photoUrl={bottomColor.photoUrl ?? activeBottom.photoUrl}
                  photoFit={activeBottom.photoFit ?? 'cover'}
                  photoCropClass={activeBottom.photoCropClass}
                  photoAlt={getProductName(activeBottom)}
                  kind={activeBottom.kind}
                  color={bottomColor.hex}
                  stroke={bottomColor.strokeHex}
                  backdropClass={activeBottom.photoFit === 'contain' ? 'bg-[#F2F3F4]' : 'bg-[#EAECEE]'}
                  label={getProductName(activeBottom)}
                />
              </button>

              <button
                type="button"
                onClick={() => stepBottom(1)}
                aria-label="Next bottom"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/10 text-[#141414] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F2F3F4] dark:hover:border-white/40"
              >
                <ChevronLeft className="h-4 w-4 stroke-[1.4] ltr:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Editorial Styling Controls & Harmony Summary */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <h2 className="text-2xl font-medium md:text-3xl">
              {t.studioHeading}
            </h2>
            <p className="mt-3 max-w-lg text-[14px] leading-relaxed font-light text-[#5C6166] dark:text-[#9BA0A6]">
              {t.studioSub}
            </p>

            {/* Color Harmony Strip */}
            <div className="mt-8 flex items-center gap-4 border-y border-black/[0.08] py-5 dark:border-white/[0.08]">
              <div className="flex items-center">
                <span
                  className="block h-8 w-8 rounded-full border border-black/15 dark:border-white/25"
                  style={{ backgroundColor: topColor.hex }}
                  title={getColorName(topColor)}
                />
                <span
                  className="-ms-2.5 block h-8 w-8 rounded-full border border-black/15 dark:border-white/25"
                  style={{ backgroundColor: bottomColor.hex }}
                  title={getColorName(bottomColor)}
                />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] text-[#5C6166] dark:text-[#9BA0A6]">
                  {t.studioPaletteNote}
                </p>
                <p className="mt-0.5 text-[13px] font-normal">
                  {getHarmonyNote(activeTop.id, activeBottom.id, lang)}
                </p>
              </div>
            </div>

            {/* Selected Pair Summary */}
            <dl className="mt-6 space-y-4 text-[14px]">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#5C6166] dark:text-[#9BA0A6]">{t.studioTop}</dt>
                <dd className="flex items-baseline gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(activeTop)}
                    className="font-medium transition-opacity hover:opacity-65"
                  >
                    {getProductName(activeTop)}
                  </button>
                  <span className="tabular-nums text-[13px] text-[#5C6166] dark:text-[#9BA0A6]">
                    {formatCurrency(activeTop.price, lang)}
                  </span>
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#5C6166] dark:text-[#9BA0A6]">{t.studioBottom}</dt>
                <dd className="flex items-baseline gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(activeBottom)}
                    className="font-medium transition-opacity hover:opacity-65"
                  >
                    {getProductName(activeBottom)}
                  </button>
                  <span className="tabular-nums text-[13px] text-[#5C6166] dark:text-[#9BA0A6]">
                    {formatCurrency(activeBottom.price, lang)}
                  </span>
                </dd>
              </div>

              <div className="flex items-baseline justify-between border-t border-black/[0.08] pt-4 text-[15px] font-medium dark:border-white/[0.08]">
                <dt>{t.total}</dt>
                <dd className="tabular-nums">{formatCurrency(totalPrice, lang)}</dd>
              </div>
            </dl>

            {/* Primary Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onAddLook(activeTop, activeBottom)}
                className="flex h-12 flex-1 items-center justify-center bg-[#141414] px-6 text-[13px] font-normal text-[#FAF9F7] transition-colors hover:bg-[#281F1B] sm:flex-none sm:px-9 dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
              >
                {t.studioAddLook}
              </button>

              <button
                type="button"
                onClick={shuffleLook}
                className="flex h-12 items-center justify-center gap-2 border border-black/15 px-5 text-[13px] font-normal transition-colors hover:border-black/40 dark:border-white/15 dark:hover:border-white/45"
              >
                <Shuffle className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                <span>{t.studioShuffle}</span>
              </button>
            </div>
            <p className="mt-3 text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
              {t.studioSizeNote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
