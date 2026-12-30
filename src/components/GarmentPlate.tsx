import { useEffect, useState } from 'react';
import { GarmentKind, HERO_IMAGE } from '../data/catalog';

interface GarmentSvgProps {
  kind: GarmentKind;
  color: string;
  stroke: string;
}

function GarmentSvg({ kind, color, stroke }: GarmentSvgProps) {
  const shadow = 'rgba(20, 20, 20, 0.14)';
  const highlight = 'rgba(255, 255, 255, 0.18)';

  return (
    <svg
      viewBox="0 0 240 300"
      className="h-[72%] w-[72%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Subtle grounded studio shadow */}
      <ellipse cx="120" cy="274" rx="58" ry="6" fill="rgba(20,20,20,0.06)" />

      {kind === 'bomber' && (
        <g>
          <path
            d="M84 56 L156 56 L176 72 L202 152 L178 164 L166 112 L166 226 L74 226 L74 112 L62 164 L38 152 L64 72 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M84 56 Q120 42 156 56 L146 84 Q120 74 94 84 Z" fill={color} stroke={stroke} strokeWidth="1.2" />
          <path d="M120 76 L120 226" stroke={stroke} strokeWidth="1.6" />
          <rect x="74" y="210" width="92" height="16" fill={shadow} stroke={stroke} strokeWidth="0.8" />
          <path d="M40 146 L62 157 L58 166 L36 155 Z" fill={shadow} stroke={stroke} strokeWidth="0.8" />
          <path d="M200 146 L178 157 L182 166 L204 155 Z" fill={shadow} stroke={stroke} strokeWidth="0.8" />
          <path d="M90 158 L98 188 M150 158 L142 188" stroke={stroke} strokeWidth="1.1" strokeLinecap="round" />
          <path d="M94 86 L94 202" stroke={highlight} strokeWidth="1.4" opacity="0.5" />
        </g>
      )}

      {kind === 'overcoat' && (
        <g>
          <path
            d="M82 46 L158 46 L178 64 L204 166 L180 174 L164 110 L174 256 L66 256 L76 110 L60 174 L36 166 L62 64 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Lapels */}
          <path d="M88 46 L120 116 L152 46" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M88 46 L76 88 L108 98 L120 116" fill={shadow} stroke={stroke} strokeWidth="0.9" />
          <path d="M152 46 L164 88 L132 98 L120 116" fill={shadow} stroke={stroke} strokeWidth="0.9" />
          {/* Front placket & buttons */}
          <line x1="120" y1="116" x2="120" y2="256" stroke={stroke} strokeWidth="1.1" />
          <circle cx="112" cy="144" r="2.4" fill={stroke} />
          <circle cx="112" cy="174" r="2.4" fill={stroke} />
          <circle cx="112" cy="204" r="2.4" fill={stroke} />
          {/* Welt pockets */}
          <line x1="80" y1="184" x2="104" y2="184" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          <line x1="136" y1="184" x2="160" y2="184" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M82 68 L82 246" stroke={highlight} strokeWidth="1.6" opacity="0.45" />
        </g>
      )}

      {kind === 'cardigan' && (
        <g>
          <path
            d="M84 54 L156 54 L176 70 L200 162 L176 170 L164 114 L164 232 L76 232 L76 114 L64 170 L40 162 L64 70 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Deep V-neck opening */}
          <path d="M94 54 L120 120 L146 54" fill="rgba(247,248,249,0.55)" stroke={stroke} strokeWidth="1.1" />
          <line x1="120" y1="120" x2="120" y2="232" stroke={stroke} strokeWidth="1.1" />
          {[136, 158, 180, 202].map((y) => (
            <circle key={y} cx="120" cy={y} r="2.3" fill={stroke} />
          ))}
          {/* Ribbed hem & cuffs */}
          <rect x="76" y="216" width="88" height="16" fill={shadow} stroke={stroke} strokeWidth="0.7" />
          <path d="M86 216 L86 232 M96 216 L96 232 M106 216 L106 232 M134 216 L134 232 M144 216 L144 232 M154 216 L154 232" stroke={stroke} strokeWidth="0.6" opacity="0.6" />
          <path d="M90 100 L90 210" stroke={highlight} strokeWidth="1.4" opacity="0.4" />
        </g>
      )}

      {kind === 'sweater' && (
        <g>
          <path
            d="M84 56 L156 56 L176 72 L202 164 L178 172 L164 114 L164 228 L76 228 L76 114 L62 172 L38 164 L64 72 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Ribbed crew collar */}
          <path d="M90 56 Q120 76 150 56 Q120 44 90 56 Z" fill={shadow} stroke={stroke} strokeWidth="1.1" />
          <path d="M93 58 Q120 73 147 58" stroke={stroke} strokeWidth="0.8" />
          {/* Ribbed hem & cuffs */}
          <rect x="76" y="210" width="88" height="18" fill={shadow} stroke={stroke} strokeWidth="0.7" />
          <path d="M39 156 L62 165 L60 173 L37 164 Z" fill={shadow} stroke={stroke} strokeWidth="0.7" />
          <path d="M201 156 L178 165 L180 173 L203 164 Z" fill={shadow} stroke={stroke} strokeWidth="0.7" />
          {/* Subtle knit fold texture */}
          <path d="M90 88 C94 128 86 168 92 204" stroke={highlight} strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
          <path d="M150 96 C146 130 152 166 148 202" stroke={shadow} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {kind === 'trousers' && (
        <g>
          <path
            d="M78 48 L162 48 L174 252 L134 252 L120 118 L106 252 L66 252 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Waistband */}
          <rect x="78" y="48" width="84" height="16" fill={shadow} stroke={stroke} strokeWidth="0.9" />
          <line x1="120" y1="48" x2="120" y2="112" stroke={stroke} strokeWidth="1" />
          {/* Tailored center creases */}
          <line x1="94" y1="76" x2="88" y2="246" stroke={stroke} strokeWidth="0.65" opacity="0.45" />
          <line x1="146" y1="76" x2="152" y2="246" stroke={stroke} strokeWidth="0.65" opacity="0.45" />
          {/* Slant pockets */}
          <path d="M84 64 L98 92" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" />
          <path d="M156 64 L142 92" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" />
          {/* Button & belt loops */}
          <circle cx="114" cy="56" r="1.8" fill={stroke} />
          <line x1="94" y1="48" x2="94" y2="64" stroke={stroke} strokeWidth="1" />
          <line x1="146" y1="48" x2="146" y2="64" stroke={stroke} strokeWidth="1" />
        </g>
      )}

      {kind === 'shirt' && (
        <g>
          <path
            d="M84 56 L156 56 L176 70 L200 162 L178 168 L164 114 L164 234 Q120 246 76 234 L76 114 L62 168 L40 162 L64 70 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Crisp pointed collar */}
          <path d="M92 50 L120 68 L148 50 L152 62 L120 82 L88 62 Z" fill={color} stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
          {/* Placket & mother-of-pearl buttons */}
          <line x1="120" y1="80" x2="120" y2="238" stroke={stroke} strokeWidth="0.9" />
          {[100, 128, 156, 184, 212].map((y) => (
            <circle key={y} cx="120" cy={y} r="1.8" fill={stroke} opacity="0.7" />
          ))}
          {/* Subtle chest pocket */}
          <path d="M134 112 L156 112 L156 138 Q145 144 134 138 Z" stroke={stroke} strokeWidth="0.85" fill={shadow} />
          {/* Cuffs */}
          <path d="M41 155 L63 162 L61 170 L39 163 Z" fill={shadow} stroke={stroke} strokeWidth="0.7" />
          <path d="M199 155 L177 162 L179 170 L201 163 Z" fill={shadow} stroke={stroke} strokeWidth="0.7" />
        </g>
      )}
    </svg>
  );
}

interface GarmentPlateProps {
  usePhoto: boolean;
  photoUrl?: string;
  photoFit?: 'cover' | 'contain';
  photoCropClass?: string;
  photoAlt?: string;
  kind: GarmentKind;
  color: string;
  stroke: string;
  backdropClass?: string;
  label?: string;
}

export function GarmentPlate({
  usePhoto,
  photoUrl = HERO_IMAGE,
  photoFit = 'cover',
  photoCropClass = 'object-center',
  photoAlt = 'قطعة أزياء من تميّز',
  kind,
  color,
  stroke,
  backdropClass = 'bg-[#ECEFF1]',
  label,
}: GarmentPlateProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  if (usePhoto && !imgFailed) {
    const isContain = photoFit === 'contain';
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${
          isContain ? 'bg-[#F2F3F4]' : backdropClass
        }`}
      >
        <div
          className={`flex h-full w-full items-center justify-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${
            isContain ? 'p-4' : ''
          }`}
        >
          <img
            src={photoUrl}
            alt={photoAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full ${
              isContain
                ? 'object-contain object-center mix-blend-multiply'
                : `object-cover ${photoCropClass}`
            }`}
          />
        </div>
        {!isContain && (
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`fabric-grain relative flex h-full w-full items-center justify-center overflow-hidden ${backdropClass} dark:bg-[#1C1F23]`}
      aria-label={label}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.55)_0%,rgba(255,255,255,0)_72%)] dark:bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0)_72%)]"
        aria-hidden="true"
      />
      <GarmentSvg kind={kind} color={color} stroke={stroke} />
    </div>
  );
}
