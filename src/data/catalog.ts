export const HERO_IMAGE = '/assets/aistudio/IMG_2534_eb81e2c3.jpeg';

export type CategoryId =
  | 'all'
  | 'outerwear'
  | 'hoodies'
  | 'knitwear'
  | 'trousers'
  | 'shirts';

export type GarmentKind =
  | 'bomber'
  | 'overcoat'
  | 'cardigan'
  | 'sweater'
  | 'trousers'
  | 'shirt';

export type GarmentSize = 'S' | 'M' | 'L' | 'XL';

export interface ColorOption {
  id: string;
  name: string;
  hex: string;
  strokeHex: string;
  usesPhoto?: boolean;
  photoUrl?: string;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  price: number;
  kind: GarmentKind;
  subtitle: string;
  description: string;
  composition: string;
  care: string;
  fit: string;
  sizes: GarmentSize[];
  colors: ColorOption[];
  photoUrl?: string;
  photoFit?: 'cover' | 'contain';
  photoCropClass?: string;
  photoAlt?: string;
  featuredTag?: string;
}

export interface CategorySection {
  id: Exclude<CategoryId, 'all'>;
  title: string;
  subtitle: string;
  count: number;
  previewType: 'photo' | 'svg';
  photoUrl?: string;
  photoFit?: 'cover' | 'contain';
  photoCropClass?: string;
  svgKind?: GarmentKind;
  svgColor?: string;
  svgStroke?: string;
  backdropClass: string;
}

export const FILTER_TABS: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'outerwear', label: 'المعاطف والجاكيتات' },
  { id: 'hoodies', label: 'الهوديات والبجامات' },
  { id: 'knitwear', label: 'التريكو والكنزات' },
  { id: 'trousers', label: 'البناطيل' },
  { id: 'shirts', label: 'القمصان والأساسيات' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'wool-bomber-espresso',
    name: 'جاكيت الصوف القصير',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'bomber',
    subtitle: 'ياقة عريضة بسحاب معدني مطفأ',
    description:
      'جاكيت قصير من مزيج الصوف الممشط بكثافة عالية تمنحه قواماً ثابتاً وحضوراً هادئاً. يتميز بياقة مرنة وأكمام مضلعة مع جيوب جانبية مخفية.',
    composition: '٧٠٪ صوف طبيعي، ٣٠٪ بولياميد معاد تدويره',
    care: 'تنظيف جاف لدى المختصين للحفاظ على قوام الصوف',
    fit: 'قصّة مريحة متوازنة، اختر مقاسك المعتاد',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: HERO_IMAGE,
    photoFit: 'cover',
    photoCropClass: 'object-[50%_38%] scale-[1.16]',
    photoAlt: 'جاكيت الصوف القصير بلون إسبريسو داكن',
    featuredTag: 'الإطلالة الرئيسية',
    colors: [
      { id: 'espresso', name: 'إسبريسو داكن', hex: '#2F231E', strokeHex: '#1A120F', usesPhoto: true, photoUrl: HERO_IMAGE },
      { id: 'obsidian', name: 'فحمي ليلي', hex: '#1E2126', strokeHex: '#111317' },
      { id: 'stone', name: 'رمادي حجري', hex: '#767B80', strokeHex: '#4E5256' },
    ],
  },
  {
    id: 'navy-wool-zip-jacket',
    name: 'جاكيت الصوف الكحلي بجيوب أمامية',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'bomber',
    subtitle: 'صوف مصقول بسحاب مزدوج وجيوب مربعة',
    description:
      'جاكيت كحلي داكن بنسيج صوفي ناعم وقصّة مستقيمة هادئة. يأتي بياقة كلاسيكية، سحاب معدني أمامي مزدوج، وجيبين أماميين كبيرين لسهولة الاستخدام اليومي.',
    composition: '٧٥٪ صوف طبيعي، ٢٥٪ ألياف متينة',
    care: 'تنظيف جاف لدى المختصين',
    fit: 'قصّة مريحة متوازنة عند الكتفين',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2467_31a82b82.jpeg',
    photoFit: 'contain',
    photoAlt: 'جاكيت الصوف الكحلي بجيوب أمامية وسحاب معدني',
    colors: [
      { id: 'navy', name: 'كحلي داكن', hex: '#1C2438', strokeHex: '#0F1420', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2467_31a82b82.jpeg' },
      { id: 'charcoal', name: 'فحمي داكن', hex: '#2E3136', strokeHex: '#181A1D' },
    ],
  },
  {
    id: 'black-cropped-zip-jacket',
    name: 'جاكيت البومبر الأسود القصير',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'bomber',
    subtitle: 'تصميم أسود نقي بياقة مطوية وسحاب فضي',
    description:
      'جاكيت أسود قصير بخطوط بسيطة خالية من الزوائد. يتميز بقماش أملس متماسك مع سحاب فضي لامع بهدوء وجيوب جانبية مائلة.',
    composition: '٦٨٪ بوليستر معاد تدويره، ٣٢٪ فيسكوز ناعم',
    care: 'غسيل لطيف بارد أو تنظيف جاف',
    fit: 'قصّة قصيرة مريحة فوق الخصر',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2468_e2df2c91.jpeg',
    photoFit: 'contain',
    photoAlt: 'جاكيت البومبر الأسود القصير بسحاب أمامي',
    colors: [
      { id: 'black', name: 'أسود مطفأ', hex: '#19191B', strokeHex: '#0C0C0D', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2468_e2df2c91.jpeg' },
      { id: 'slate', name: 'رمادي داكن', hex: '#484C52', strokeHex: '#282A2E' },
    ],
  },
  {
    id: 'suede-shearling-jacket',
    name: 'جاكيت الشامواه بياقة فرو',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'bomber',
    subtitle: 'جلد شامواه بني داكن بياقة صوف دافئة',
    description:
      'جاكيت فاخر المظهر بلون بني إسبريسو دافئ، مصمم من نسيج الشامواه الناعم مع ياقة مبطنة بالصوف الكثيف وجيوب صدر بغطاء أنيق.',
    composition: 'نسيج شامواه صناعي فاخر بياقة صوفية ناعمة',
    care: 'تنظيف مخصص للشامواه لدى المختصين',
    fit: 'قصّة مستقيمة متزنة مريحة للطبقات',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2469_a983e4cb.jpeg',
    photoFit: 'contain',
    photoAlt: 'جاكيت الشامواه البني الداكن بياقة فرو دافئة',
    colors: [
      { id: 'espresso', name: 'بني إسبريسو', hex: '#382B24', strokeHex: '#1F1713', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2469_a983e4cb.jpeg' },
      { id: 'dark-olive', name: 'زيتوني داكن', hex: '#3A3D34', strokeHex: '#21231E' },
    ],
  },
  {
    id: 'navy-wool-peacoat',
    name: 'معطف البيكوت الكحلي',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'overcoat',
    subtitle: 'صوف ثقيل بصفين من الأزرار الداكنة',
    description:
      'معطف كلاسيكي قصير بتصميم البيكوت الخالد، محاك من الصوف الكحلي الكثيف مع صف مزدوج من الأزرار الداكنة وجيوب جانبية عمودية.',
    composition: '٨٠٪ صوف، ٢٠٪ بولياميد',
    care: 'تنظيف جاف فقط، يُحفظ على علاقة عريضة',
    fit: 'قصّة كلاسيكية مريحة فوق الكنزات والقمصان',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2466_5f8c10a4.jpeg',
    photoFit: 'contain',
    photoAlt: 'معطف البيكوت الكحلي بصفين من الأزرار',
    colors: [
      { id: 'deep-navy', name: 'كحلي ليلي', hex: '#14192A', strokeHex: '#090C15', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2466_5f8c10a4.jpeg' },
      { id: 'ink', name: 'أسود داكن', hex: '#1C1D20', strokeHex: '#0E0F10' },
    ],
  },
  {
    id: 'navy-ribbed-half-zip',
    name: 'كنزة التريكو الكحلية بنصف سحاب',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'sweater',
    subtitle: 'حياكة صوفية سميكة بياقة عريضة وسحاب',
    description:
      'قطعة دافئة تجمع بين راحة التريكو وحضور الجاكيت الخفيف، بحياكة كحلية عميقة وحواف مضلعة عريضة عند الخصر والياقة والأكمام.',
    composition: '٩٠٪ صوف ميرينو، ١٠٪ كشمير',
    care: 'غسيل يدوي بارد والتجفيف بشكل مسطح',
    fit: 'قصّة مريحة ومنسابة',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2465_fabb84f3.jpeg',
    photoFit: 'contain',
    photoAlt: 'كنزة التريكو الكحلية بياقة مضلعة ونصف سحاب',
    colors: [
      { id: 'navy', name: 'كحلي عميق', hex: '#1A2240', strokeHex: '#0E1325', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2465_fabb84f3.jpeg' },
      { id: 'mist', name: 'رمادي ضبابي', hex: '#5D646B', strokeHex: '#3A3F45' },
    ],
  },
  {
    id: 'black-half-zip-pullover',
    name: 'سويت شيرت أسود بنصف سحاب',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 50000,
    kind: 'sweater',
    subtitle: 'قطن ثقيل ناعم بياقة مرتفعة وسحاب قصير',
    description:
      'قطعة يومية عملية ومريحة بلون أسود عميق من القطن الثقيل المصقول، مثالية للارتداء المنفرد أو تحت المعاطف في الأيام الباردة.',
    composition: '٨٠٪ قطن ناعم، ٢٠٪ بوليستر',
    care: 'غسيل آلي لطيف بالماء البارد',
    fit: 'قصّة مريحة واسعة قليلاً',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2464_77cb9354.jpeg',
    photoFit: 'contain',
    photoAlt: 'سويت شيرت أسود بنصف سحاب وياقة مرتفعة',
    colors: [
      { id: 'black', name: 'أسود', hex: '#161617', strokeHex: '#0A0A0B', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2464_77cb9354.jpeg' },
      { id: 'charcoal', name: 'رمادي فحمي', hex: '#3D4044', strokeHex: '#212325' },
    ],
  },
  {
    id: 'tailored-wool-overcoat',
    name: 'معطف الجوخ الطويل',
    category: 'outerwear',
    categoryLabel: 'المعاطف والجاكيتات',
    price: 75000,
    kind: 'overcoat',
    subtitle: 'صف أزرار واحد وخط كتف ناعم',
    description:
      'معطف طويل بتفصيل هادئ يمتد أسفل الركبة بخطوط مستقيمة خالية من الزوائد، ليمنحك طبقة خارجية أنيقة في الأجواء الباردة.',
    composition: '٨٠٪ صوف بكر، ٢٠٪ كشمير',
    care: 'تنظيف جاف فقط، يُحفظ على علاقة عريضة',
    fit: 'قصّة واسعة قليلاً لارتدائه فوق الكنزات',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'deep-slate', name: 'رمادي داكن', hex: '#34373B', strokeHex: '#1E2023' },
      { id: 'espresso', name: 'إسبريسو', hex: '#3A2C26', strokeHex: '#201814' },
      { id: 'warm-grey', name: 'حجري ناعم', hex: '#8A8884', strokeHex: '#5A5854' },
    ],
  },
  {
    id: 'layered-knit-cardigan',
    name: 'كارديغان التريكو الناعم',
    category: 'knitwear',
    categoryLabel: 'التريكو والكنزات',
    price: 35000,
    kind: 'cardigan',
    subtitle: 'حياكة دقيقة بأزرار أمامية هادئة',
    description:
      'قطعة مثالية للتنسيق تحت المعاطف والجاكيتات، محاكة بغرزة متماسكة تمنحك دفئاً خفيفاً ومظهراً مرتباً طوال اليوم.',
    composition: '١٠٠٪ صوف ميرينو ناعم',
    care: 'غسيل يدوي بارد والتجفيف بشكل مسطح',
    fit: 'قصّة معتدلة تلائم الطبقات فوق القمصان',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: HERO_IMAGE,
    photoFit: 'cover',
    photoCropClass: 'object-[50%_49%] scale-[1.85]',
    photoAlt: 'كارديغان التريكو الناعم بلون كحلي فحمي',
    colors: [
      { id: 'charcoal-navy', name: 'كحلي فحمي', hex: '#202630', strokeHex: '#13171E', usesPhoto: true, photoUrl: HERO_IMAGE },
      { id: 'ash', name: 'رمادي ضبابي', hex: '#6F757C', strokeHex: '#4A4F54' },
      { id: 'ecru', name: 'عاجي هادئ', hex: '#DFDBD3', strokeHex: '#9C968B' },
    ],
  },
  {
    id: 'ecru-tailored-trousers',
    name: 'بنطال الكتان العاجي',
    category: 'trousers',
    categoryLabel: 'البناطيل',
    price: 35000,
    kind: 'trousers',
    subtitle: 'قطن متين بانسيابية مستقيمة',
    description:
      'بنطال يومي بلون عاجي نقي يكسر الألوان الداكنة برقي. مصنوع من نسيج القطن والكتان المتنفس بقصّة مستقيمة مريحة.',
    composition: '٦٥٪ قطن عضوي، ٣٥٪ كتان طبيعي',
    care: 'غسيل لطيف عند ٣٠ درجة مئوية',
    fit: 'خصر متوسط وساق مستقيمة بانسيابية طبيعية',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: HERO_IMAGE,
    photoFit: 'cover',
    photoCropClass: 'object-[50%_98%] scale-[1.58]',
    photoAlt: 'بنطال الكتان العاجي بقصّة مستقيمة',
    colors: [
      { id: 'ecru', name: 'عاجي طبيعي', hex: '#EAE6DF', strokeHex: '#9A948A', usesPhoto: true, photoUrl: HERO_IMAGE },
      { id: 'taupe', name: 'رمادي رملي', hex: '#B8B2A9', strokeHex: '#7A746B' },
      { id: 'ink', name: 'أسود مطفأ', hex: '#1F2022', strokeHex: '#111213' },
    ],
  },
  {
    id: 'merino-crew-sweater',
    name: 'كنزة الصوف المجدول',
    category: 'knitwear',
    categoryLabel: 'التريكو والكنزات',
    price: 30000,
    kind: 'sweater',
    subtitle: 'رقبة دائرية بحواف مضلعة ثابتة',
    description:
      'كنزة أساسية متقنة الحياكة بلمسة ناعمة على البشرة، صُممت لتحتفظ بشكلها ومظهرها الهادئ موسماً بعد موسم.',
    composition: '١٠٠٪ صوف ميرينو مشط',
    care: 'غسيل يدوي بماء فاتر ومنظف لطيف للصوف',
    fit: 'قصّة كلاسيكية مريحة عند الكتفين',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'mist', name: 'رمادي ضبابي', hex: '#5D646B', strokeHex: '#3A3F45' },
      { id: 'chalk', name: 'أبيض حجري', hex: '#E4E2DD', strokeHex: '#A29F99' },
      { id: 'espresso', name: 'بني داكن', hex: '#332722', strokeHex: '#1C1512' },
    ],
  },
  {
    id: 'grey-zip-hoodie',
    name: 'هودي رمادي بسحاب أمامي',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 20000,
    kind: 'sweater',
    subtitle: 'قطن رمادي ناعم بقبعة مبطنة وجيوب أمامية',
    description:
      'هودي يومي مريح باللون الرمادي الفاتح مع سحاب أمامي عملي وقبعة مبطنة بقطن أبيض ناعم وحواف مضلعة ثابتة.',
    composition: '٨٠٪ قطن ناعم، ٢٠٪ بوليستر',
    care: 'غسيل آلي لطيف بالماء البارد',
    fit: 'قصّة مريحة متوازنة للاستخدام اليومي',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2560_98946b6b.jpeg',
    photoFit: 'contain',
    photoAlt: 'هودي رمادي بسحاب أمامي وجيوب جانبية',
    colors: [
      { id: 'heather-grey', name: 'رمادي فاتح', hex: '#B4B8BC', strokeHex: '#7A7E82', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2560_98946b6b.jpeg' },
      { id: 'black', name: 'أسود', hex: '#18181A', strokeHex: '#0C0C0D' },
    ],
  },
  {
    id: 'black-oversized-zip-hoodie',
    name: 'هودي أسود أوفرسايز بسحاب',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 20000,
    kind: 'sweater',
    subtitle: 'قصّة واسعة وسحاب معدني فضي هادئ',
    description:
      'هودي أسود نقي بخامة قطنية ثقيلة تحفظ شكل القبعة والكتفين، مزود بسحاب فضي لامع بهدوء وجيوب واسعة ومريحة.',
    composition: '٨٥٪ قطن ثقيل، ١٥٪ بوليستر',
    care: 'غسيل بارد مقلوباً للحفاظ على عمق اللون',
    fit: 'قصّة واسعة مريحة (أوفرسايز)',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2558_da712faf.jpeg',
    photoFit: 'contain',
    photoAlt: 'هودي أسود أوفرسايز بسحاب أمامي فضي',
    colors: [
      { id: 'black', name: 'أسود مطفأ', hex: '#151517', strokeHex: '#09090A', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2558_da712faf.jpeg' },
      { id: 'charcoal', name: 'رمادي داكن', hex: '#43464B', strokeHex: '#25272A' },
    ],
  },
  {
    id: 'patterned-grey-knit-sweater',
    name: 'سويتر تريكو رمادي وأسود',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 20000,
    kind: 'sweater',
    subtitle: 'حياكة عصرية بنقشة متباينة بالرمادي والأسود',
    description:
      'سويتر دافئ بنسيج محاك متوسط السماكة يجمع بين الرمادي والأسود بنقشة بارزة هادئة، مع رقبة دائرية وحواف مضلعة.',
    composition: '٧٠٪ أكريليك ناعم، ٣٠٪ صوف',
    care: 'غسيل يدوي بارد والتجفيف بشكل مسطح',
    fit: 'قصّة مريحة واسعة قليلاً',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2559_90a1bfad.jpeg',
    photoFit: 'contain',
    photoAlt: 'سويتر تريكو رمادي وأسود برقبة دائرية',
    colors: [
      { id: 'grey-black', name: 'رمادي وأسود', hex: '#7E8287', strokeHex: '#1D1E20', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2559_90a1bfad.jpeg' },
    ],
  },
  {
    id: 'grey-wide-lounge-pants',
    name: 'بجامه قطن رمادية واسعة',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 15000,
    kind: 'trousers',
    subtitle: 'خصر مطاطي مع رباط وأرجل مستقيمة مريحة',
    description:
      'بجامه يومية خفيفة ومريحة باللون الرمادي الفاتح، مصممة بقصّة مستقيمة واسعة تمنحك حرية تامة في الحركة داخل وخارج المنزل.',
    composition: '٨٠٪ قطن ناعم، ٢٠٪ بوليستر',
    care: 'غسيل آلي لطيف بالماء البارد',
    fit: 'خصر مطاطي وقصّة مستقيمة واسعة',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2561_259390d3.jpeg',
    photoFit: 'contain',
    photoAlt: 'بجامه قطن رمادية واسعة برباط خصر',
    colors: [
      { id: 'light-grey', name: 'رمادي فاتح', hex: '#C5C8CC', strokeHex: '#8C9094', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2561_259390d3.jpeg' },
      { id: 'charcoal', name: 'رمادي داكن', hex: '#505459', strokeHex: '#2C2E31' },
    ],
  },
  {
    id: 'plaid-lounge-pants',
    name: 'بجامه كاروهات أبيض وأسود',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 15000,
    kind: 'trousers',
    subtitle: 'نسيج فلانيل ناعم بنقشة مربعات كلاسيكية',
    description:
      'بجامه مريحة بنسيج الفلانيل الدافئ والناعم على البشرة، تأتي بنقشة كاروهات هادئة بالأسود والأبيض وخصر مطاطي مرن.',
    composition: '١٠٠٪ قطن فلانيل مصقول',
    care: 'غسيل لطيف عند ٣٠ درجة مئوية',
    fit: 'قصّة واسعة مريحة ومستقيمة',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2562_a10bf969.jpeg',
    photoFit: 'contain',
    photoAlt: 'بجامه كاروهات أبيض وأسود واسعة',
    colors: [
      { id: 'black-white', name: 'أسود وأبيض', hex: '#2D2E30', strokeHex: '#151617', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2562_a10bf969.jpeg' },
    ],
  },
  {
    id: 'grey-zip-hem-sweatpants',
    name: 'بجامه رمادية بسحاب سفلي',
    category: 'hoodies',
    categoryLabel: 'الهوديات والبجامات',
    price: 15000,
    kind: 'trousers',
    subtitle: 'قطن ثقيل مريح مع فتحة سحاب عند الكاحل',
    description:
      'بجامه عملية من القطن الرمادي الثقيل بلمسة ناعمة، تتميز بسحابات جانبية عند الأطراف السفلية لتعديل الوسع حسب الرغبة.',
    composition: '٨٥٪ قطن ثقيل، ١٥٪ بوليستر',
    care: 'غسيل آلي بارد بدون مبيض',
    fit: 'قصّة مريحة بسحاب قابل للتعديل أسفل الساق',
    sizes: ['S', 'M', 'L', 'XL'],
    photoUrl: '/assets/aistudio/IMG_2563_25b526f3.jpeg',
    photoFit: 'contain',
    photoAlt: 'بجامه رمادية بسحاب سفلي عند الكاحل',
    colors: [
      { id: 'medium-grey', name: 'رمادي متوسط', hex: '#9DA1A6', strokeHex: '#66696D', usesPhoto: true, photoUrl: '/assets/aistudio/IMG_2563_25b526f3.jpeg' },
      { id: 'black', name: 'أسود', hex: '#1B1C1E', strokeHex: '#0C0D0E' },
    ],
  },
  {
    id: 'organic-poplin-shirt',
    name: 'قميص القطن العضوي',
    category: 'shirts',
    categoryLabel: 'القمصان والأساسيات',
    price: 25000,
    kind: 'shirt',
    subtitle: 'نسيج بوبلين مطفأ وأزرار صدفية',
    description:
      'قميص يومي نظيف الخطوط من القطن العضوي خفيف اللمعة، مثالي بمفرده أو كطبقة أولى تحت الكارديغان أو الجاكيت الصوفي.',
    composition: '١٠٠٪ قطن عضوي طويل التيلة',
    care: 'غسيل لطيف مع كي على درجة متوسطة',
    fit: 'قصّة مستقيمة متزنة مريحة طوال اليوم',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { id: 'off-white', name: 'أبيض حجري', hex: '#F2F3F4', strokeHex: '#A4A8AD' },
      { id: 'pale-blue', name: 'أزرق رمادي', hex: '#BCC6CF', strokeHex: '#7B8791' },
      { id: 'charcoal', name: 'رمادي داكن', hex: '#41454A', strokeHex: '#24272A' },
    ],
  },
];

export const CATEGORIES: CategorySection[] = [
  {
    id: 'outerwear',
    title: 'المعاطف والجاكيتات',
    subtitle: 'صوف متماسك وقصّات معمارية',
    count: PRODUCTS.filter((p) => p.category === 'outerwear').length,
    previewType: 'photo',
    photoCropClass: 'object-[50%_38%] scale-[1.22]',
    backdropClass: 'bg-[#DFE4E8]',
  },
  {
    id: 'hoodies',
    title: 'الهوديات والبجامات',
    subtitle: 'راحة يومية وخامات قطنية ناعمة',
    count: PRODUCTS.filter((p) => p.category === 'hoodies').length,
    previewType: 'photo',
    photoUrl: '/assets/aistudio/IMG_2558_da712faf.jpeg',
    photoFit: 'contain',
    backdropClass: 'bg-[#F1F2F3]',
  },
  {
    id: 'knitwear',
    title: 'التريكو والكنزات',
    subtitle: 'طبقات ناعمة للدفء اليومي',
    count: PRODUCTS.filter((p) => p.category === 'knitwear').length,
    previewType: 'svg',
    svgKind: 'sweater',
    svgColor: '#5B6269',
    svgStroke: '#383E44',
    backdropClass: 'bg-[#E6EAED]',
  },
  {
    id: 'trousers',
    title: 'البناطيل',
    subtitle: 'انسيابية هادئة وتفصيل دقيق',
    count: PRODUCTS.filter((p) => p.category === 'trousers').length,
    previewType: 'photo',
    photoCropClass: 'object-[50%_98%] scale-[1.65]',
    backdropClass: 'bg-[#EAECEE]',
  },
  {
    id: 'shirts',
    title: 'القمصان والأساسيات',
    subtitle: 'قطن عضوي بملمس مطفأ',
    count: PRODUCTS.filter((p) => p.category === 'shirts').length,
    previewType: 'svg',
    svgKind: 'shirt',
    svgColor: '#F3F4F5',
    svgStroke: '#9BA0A6',
    backdropClass: 'bg-[#E4E7EB]',
  },
];

export const LOOKBOOK_ITEMS = [
  {
    productId: 'wool-bomber-espresso',
    label: '٠١. جاكيت الصوف القصير',
    note: 'إسبريسو داكن · ياقة عريضة',
  },
  {
    productId: 'layered-knit-cardigan',
    label: '٠٢. كارديغان التريكو الناعم',
    note: 'كحلي فحمي · صوف ميرينو',
  },
  {
    productId: 'ecru-tailored-trousers',
    label: '٠٣. بنطال الكتان العاجي',
    note: 'عاجي طبيعي · قصّة مستقيمة',
  },
];

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('en-US').format(amount)} د.ع`;
}
