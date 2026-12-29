import { useEffect, useState } from 'react';
import { Bookmark, Check, Ruler, X } from 'lucide-react';
import { ColorOption, GarmentSize, Product } from '../data/catalog';
import {
  CATEGORY_LABELS,
  COLOR_LABELS_EN,
  formatCurrency,
  Language,
  PRODUCT_EN,
  UI_TEXT,
} from '../i18n/translations';
import { GarmentPlate } from './GarmentPlate';

interface ProductDrawerProps {
  product: Product | null;
  initialColorId?: string;
  lang: Language;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onClose: () => void;
  onAddToBag: (product: Product, color: ColorOption, size: GarmentSize) => void;
}

export function ProductDrawer({
  product,
  initialColorId,
  lang,
  isSaved,
  onToggleSave,
  onClose,
  onAddToBag,
}: ProductDrawerProps) {
  const [selectedColorId, setSelectedColorId] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [justAdded, setJustAdded] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [heightCm, setHeightCm] = useState(176);
  const [weightKg, setWeightKg] = useState(74);

  useEffect(() => {
    if (product) {
      setSelectedColorId(initialColorId ?? product.colors[0].id);
      setSelectedSize('M');
      setJustAdded(false);
    }
  }, [product, initialColorId]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const t = UI_TEXT[lang];
  const en = lang === 'en' ? PRODUCT_EN[product.id] : undefined;
  const displayName = en?.name ?? product.name;
  const displaySubtitle = en?.subtitle ?? product.subtitle;
  const displayDescription = en?.description ?? product.description;
  const displayComposition = en?.composition ?? product.composition;
  const displayCare = en?.care ?? product.care;
  const displayFit = en?.fit ?? product.fit;
  const displayCategory = CATEGORY_LABELS[lang][product.category];

  const activeColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];
  const activeColorName =
    lang === 'en'
      ? COLOR_LABELS_EN[activeColor.id] ?? activeColor.name
      : activeColor.name;

  const handleAdd = () => {
    onAddToBag(product, activeColor, selectedSize);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const recommendedSize: GarmentSize = (() => {
    const score = heightCm - 100 + (weightKg - 60) * 0.9;
    if (score < 76) return 'S';
    if (score < 92) return 'M';
    if (score < 108) return 'L';
    return 'XL';
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      {/* Calm translucent backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px] transition-opacity dark:bg-black/65"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#F7F8F9] text-[#141414] shadow-2xl dark:bg-[#111214] dark:text-[#F2F3F4]">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between border-b border-black/[0.06] bg-[#F7F8F9]/95 px-6 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#111214]/95">
          <span className="text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
            {displayCategory}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              aria-label={isSaved ? t.unsaveAria : t.saveAria}
              aria-pressed={isSaved}
              className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-current"
            >
              <Bookmark
                className={`h-[18px] w-[18px] stroke-[1.4] ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-current"
            >
              <X className="h-5 w-5 stroke-[1.4]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Garment Visual */}
        <div className="aspect-[4/4.2] w-full shrink-0 overflow-hidden bg-[#F2F3F4] dark:bg-[#1C1F23]">
          <GarmentPlate
            usePhoto={Boolean(
              activeColor.usesPhoto &&
                (activeColor.photoUrl || product.photoUrl || product.photoCropClass)
            )}
            photoUrl={activeColor.photoUrl ?? product.photoUrl}
            photoFit={product.photoFit ?? 'cover'}
            photoCropClass={product.photoCropClass}
            photoAlt={displayName}
            kind={product.kind}
            color={activeColor.hex}
            stroke={activeColor.strokeHex}
            backdropClass={product.photoFit === 'contain' ? 'bg-[#F2F3F4]' : 'bg-[#E9ECEF]'}
            label={displayName}
          />
        </div>

        {/* Contiguous Purchase Module */}
        <div className="flex flex-1 flex-col px-6 py-8 md:px-8">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 id="pdp-title" className="text-2xl font-medium">
                {displayName}
              </h2>
              <p className="mt-1 text-[13px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                {displaySubtitle}
              </p>
            </div>
            <p className="tabular-nums shrink-0 text-lg font-medium">
              {formatCurrency(product.price, lang)}
            </p>
          </div>

          <p className="mt-5 text-[14px] leading-relaxed text-[#3B3E42] dark:text-[#C5C8CC]">
            {displayDescription}
          </p>

          {/* Color Selector */}
          <div className="mt-7 border-t border-black/[0.06] pt-6 dark:border-white/[0.08]">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#5C6166] dark:text-[#9BA0A6]">{t.color}</span>
              <span className="font-medium">{activeColorName}</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              {product.colors.map((color) => {
                const isSelected = color.id === activeColor.id;
                const swatchName =
                  lang === 'en' ? COLOR_LABELS_EN[color.id] ?? color.name : color.name;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setSelectedColorId(color.id)}
                    aria-label={swatchName}
                    aria-pressed={isSelected}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
                      isSelected
                        ? 'ring-1 ring-[#141414] ring-offset-2 ring-offset-[#F7F8F9] dark:ring-[#F2F3F4] dark:ring-offset-[#111214]'
                        : 'hover:opacity-80'
                    }`}
                  >
                    <span
                      className="block h-6 w-6 rounded-full border border-black/15 dark:border-white/25"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-4 text-[13px]">
              <span className="text-[#5C6166] dark:text-[#9BA0A6]">{t.size}</span>
              <span className="text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
                {displayFit}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2" dir="ltr">
              {product.sizes.map((size) => {
                const isSelected = size === selectedSize;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={isSelected}
                    className={`h-11 text-[13px] font-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
                      isSelected
                        ? 'bg-[#141414] text-[#FAF9F7] dark:bg-[#F2F3F4] dark:text-[#111214]'
                        : 'border border-black/12 bg-transparent hover:border-black/40 dark:border-white/15 dark:hover:border-white/45'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {/* Quiet Size Advisor */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setAdvisorOpen((prev) => !prev)}
                className="flex items-center gap-2 text-[12px] text-[#5C6166] underline decoration-black/20 underline-offset-4 transition-colors hover:text-[#141414] dark:text-[#9BA0A6] dark:decoration-white/25 dark:hover:text-[#F2F3F4]"
              >
                <Ruler className="h-3.5 w-3.5 stroke-[1.4]" aria-hidden="true" />
                <span>{t.sizeAdvisorToggle}</span>
              </button>

              {advisorOpen && (
                <div className="mt-4 space-y-4 border-y border-black/[0.08] py-4 dark:border-white/[0.08]">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[12px]">
                      <label htmlFor="advisor-height" className="text-[#5C6166] dark:text-[#9BA0A6]">
                        {t.sizeAdvisorHeight}
                      </label>
                      <span className="tabular-nums font-medium">
                        {heightCm} {t.cmUnit}
                      </span>
                    </div>
                    <input
                      id="advisor-height"
                      type="range"
                      min={155}
                      max={200}
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="w-full accent-[#141414] dark:accent-[#F2F3F4]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[12px]">
                      <label htmlFor="advisor-weight" className="text-[#5C6166] dark:text-[#9BA0A6]">
                        {t.sizeAdvisorWeight}
                      </label>
                      <span className="tabular-nums font-medium">
                        {weightKg} {t.kgUnit}
                      </span>
                    </div>
                    <input
                      id="advisor-weight"
                      type="range"
                      min={50}
                      max={115}
                      value={weightKg}
                      onChange={(e) => setWeightKg(Number(e.target.value))}
                      className="w-full accent-[#141414] dark:accent-[#F2F3F4]"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[13px]">
                    <span className="text-[#5C6166] dark:text-[#9BA0A6]">
                      {t.sizeAdvisorRec}:{' '}
                      <strong className="font-medium text-[#141414] dark:text-[#F2F3F4]">
                        {recommendedSize}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSize(recommendedSize);
                        setAdvisorOpen(false);
                      }}
                      className="border-b border-current pb-0.5 text-[12px] transition-opacity hover:opacity-65"
                    >
                      {t.sizeAdvisorApply}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Primary Add to Bag Action */}
          <button
            type="button"
            onClick={handleAdd}
            className="mt-8 flex h-12 w-full items-center justify-center gap-2 bg-[#141414] px-6 text-[14px] font-normal text-[#FAF9F7] transition-colors hover:bg-[#281F1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:bg-[#F2F3F4] dark:text-[#111214] dark:hover:bg-white"
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4 stroke-[1.6]" aria-hidden="true" />
                <span>{t.addedToBag}</span>
              </>
            ) : (
              <span>
                {t.addToBag} — {formatCurrency(product.price, lang)}
              </span>
            )}
          </button>

          {/* Quiet Fabric & Care Notes */}
          <dl className="mt-8 space-y-4 border-t border-black/[0.06] pt-6 text-[13px] dark:border-white/[0.08]">
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-[#5C6166] dark:text-[#9BA0A6]">
                {t.composition}
              </dt>
              <dd className="text-end">{displayComposition}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-[#5C6166] dark:text-[#9BA0A6]">{t.care}</dt>
              <dd className="text-end">{displayCare}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
