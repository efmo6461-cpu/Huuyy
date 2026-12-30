import { Bookmark, Plus } from 'lucide-react';
import { ColorOption, Product } from '../data/catalog';
import {
  CATEGORY_LABELS,
  COLOR_LABELS_EN,
  formatCurrency,
  Language,
  PRODUCT_EN,
  UI_TEXT,
} from '../i18n/translations';
import { GarmentPlate } from './GarmentPlate';

interface ProductCardProps {
  product: Product;
  selectedColorId: string;
  lang: Language;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onSelectColor: (productId: string, colorId: string) => void;
  onOpenDetail: (product: Product) => void;
  onQuickAdd: (product: Product, color: ColorOption) => void;
}

export function ProductCard({
  product,
  selectedColorId,
  lang,
  isSaved,
  onToggleSave,
  onSelectColor,
  onOpenDetail,
  onQuickAdd,
}: ProductCardProps) {
  const activeColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];

  const t = UI_TEXT[lang];
  const displayName =
    lang === 'en' ? PRODUCT_EN[product.id]?.name ?? product.name : product.name;
  const displayCategory = CATEGORY_LABELS[lang][product.category];
  const displayColorName =
    lang === 'en'
      ? COLOR_LABELS_EN[activeColor.id] ?? activeColor.name
      : activeColor.name;

  return (
    <article className="group flex flex-col">
      {/* Studio Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECEFF1] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 dark:bg-[#1C1F23]">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          aria-label={displayName}
          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#141414] dark:focus-visible:outline-[#F2F3F4]"
        >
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
        </button>

        {/* Quiet Save Bookmark button */}
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          aria-label={isSaved ? t.unsaveAria : t.saveAria}
          aria-pressed={isSaved}
          className={`absolute top-3 end-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F8F9]/80 text-[#141414] backdrop-blur-sm transition-all duration-200 hover:bg-[#F7F8F9] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#141414] ${
            isSaved ? 'opacity-100' : 'opacity-70 md:opacity-0 md:group-hover:opacity-100'
          }`}
        >
          <Bookmark
            className={`h-3.5 w-3.5 stroke-[1.5] ${isSaved ? 'fill-[#141414]' : ''}`}
            aria-hidden="true"
          />
        </button>

        {/* Quiet Quick Add bar revealed on hover/focus */}
        <button
          type="button"
          onClick={() => onQuickAdd(product, activeColor)}
          className="absolute inset-x-0 bottom-0 flex h-11 translate-y-full items-center justify-center gap-2 bg-[#141414]/92 text-[12px] font-normal text-[#FAF9F7] backdrop-blur-sm transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#141414] focus-visible:translate-y-0 focus-visible:outline-none group-hover:translate-y-0 dark:bg-[#F2F3F4]/95 dark:text-[#111214] dark:hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5 stroke-[1.6]" aria-hidden="true" />
          <span>
            {t.quickAdd} — {product.sizes[1] ?? product.sizes[0] ?? 'M'}
          </span>
        </button>
      </div>

      {/* Unboxed Editorial Metadata */}
      <div className="mt-4 flex flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
              {displayCategory}
            </p>
            <h3 className="mt-0.5 text-[15px] font-medium text-[#141414] dark:text-[#F2F3F4]">
              <button
                type="button"
                onClick={() => onOpenDetail(product)}
                className="text-start transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                {displayName}
              </button>
            </h3>
          </div>

          <p className="tabular-nums shrink-0 pt-4 text-[14px] font-normal text-[#141414] dark:text-[#E6E8EA]">
            {formatCurrency(product.price, lang)}
          </p>
        </div>

        {/* Live Color Swatches */}
        <div className="mt-1 flex items-center gap-2.5">
          <div
            className="flex items-center gap-2"
            role="group"
            aria-label={`${t.color} ${displayName}`}
          >
            {product.colors.map((color) => {
              const isSelected = color.id === activeColor.id;
              const swatchName =
                lang === 'en' ? COLOR_LABELS_EN[color.id] ?? color.name : color.name;
              return (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => onSelectColor(product.id, color.id)}
                  aria-label={swatchName}
                  aria-pressed={isSelected}
                  title={swatchName}
                  className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
                    isSelected
                      ? 'ring-1 ring-[#141414] ring-offset-2 ring-offset-[#FAFBFB] dark:ring-[#F2F3F4] dark:ring-offset-[#141618]'
                      : ''
                  }`}
                >
                  <span
                    className="block h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: color.hex }}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-[12px] font-light text-[#5C6166] dark:text-[#9BA0A6]">
            {displayColorName}
          </span>
        </div>
      </div>
    </article>
  );
}
