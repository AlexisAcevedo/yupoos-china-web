import type {
  PriceValueType,
  PublicPriceItem,
  PublicPriceList,
  PublicVendor,
  PublicVendorLink,
} from '@/lib/search/filter-vendors';
import { upgradeKnownCatalogHttpUrl } from '@/lib/security/url';

export interface CatalogSeedRow {
  id: number;
  slug: string;
  name: string;
  category: 'jerseys' | 'shorts' | 'kits' | 'outerwear' | 'other_sports' | 'extras';
  aliases: string[];
  sortOrder: number;
}

export interface VendorSeedRow {
  id: number;
  slug: string;
  name: string;
  isActive: boolean;
  shipsToArgentina: boolean;
  hasFreeShipping: boolean;
  specialShippingBadge: string | null;
  specialShippingDetails: string | null;
  notes: string | null;
  sortOrder: number;
  updatedAt: string;
}

export interface VendorLinkSeedRow {
  id: number;
  vendorId: number;
  kind: 'whatsapp' | 'telegram' | 'catalog' | 'extra_catalog';
  label: string;
  url: string;
  accessPassword: string | null;
  sortOrder: number;
}

export interface VendorPriceListSeedRow {
  id: number;
  vendorId: number;
  regionCode: 'global' | 'ar' | 'latam' | 'es' | 'eu_us' | 'co_pe';
  title: string;
  currency: string;
  isPrimary: boolean;
  shippingSummary: string[];
  notes: string | null;
  sortOrder: number;
}

export interface VendorPriceSeedRow {
  id: number;
  priceListId: number;
  catalogItemId: number | null;
  customLabel: string | null;
  valueType: PriceValueType;
  amountMin: number | null;
  amountMax: number | null;
  displayPrice: string;
  sortOrder: number;
}

export interface FaqSeedRow {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface SeedDataset {
  productCatalog: CatalogSeedRow[];
  vendors: VendorSeedRow[];
  vendorLinks: VendorLinkSeedRow[];
  vendorPriceLists: VendorPriceListSeedRow[];
  vendorPrices: VendorPriceSeedRow[];
  faqs: FaqSeedRow[];
}

export interface ParsedPrice {
  valueType: PriceValueType;
  amountMin: number | null;
  amountMax: number | null;
  displayPrice: string;
}

interface RawVendorLink {
  label: string;
  href: string;
}

interface RawPriceItem {
  item: string;
  price: string;
}

interface RawAdditionalDetail {
  summary: string;
  title?: string;
  items?: RawPriceItem[];
  shipping?: string[];
  notes?: string[];
}

interface RawVendor {
  id: string;
  name: string;
  tags: string[];
  links: RawVendorLink[];
  extra_catalogs?: RawVendorLink[];
  notes: string[];
  prices_base: {
    title: string;
    items: RawPriceItem[];
  };
  shipping_base: string[];
  additional_details: RawAdditionalDetail[];
}

interface RawVendorsFile {
  extractedAt?: string;
  vendors: RawVendor[];
}

interface RawFaqFile {
  faq: Array<{
    id: number;
    question: string;
    answers: string[];
  }>;
  specialShipping?: {
    eric?: {
      payment?: string;
      estimatedWeightPerShirt?: string;
      argentinaOptions?: Array<{
        method: string;
        rate: string;
        estimatedDelivery: string;
        notes: string;
      }>;
      spainAndEurope?: {
        currency: string;
        shippingIncluded: boolean;
        minimumUnits: number;
      };
    };
  };
}

export const CANONICAL_CATALOG: CatalogSeedRow[] = [
  {
    id: 1,
    slug: 'fan',
    name: 'Camiseta Fan',
    category: 'jerseys',
    aliases: ['fan', 'version fan', 'camiseta fan', 'hincha'],
    sortOrder: 1,
  },
  {
    id: 2,
    slug: 'player',
    name: 'Camiseta Player',
    category: 'jerseys',
    aliases: ['player', 'version player', 'camiseta player', 'jugador', 'gamer'],
    sortOrder: 2,
  },
  {
    id: 3,
    slug: 'player_adidas',
    name: 'Player Adidas',
    category: 'jerseys',
    aliases: ['player adidas', 'adidas player', 'adidas gamer'],
    sortOrder: 3,
  },
  {
    id: 4,
    slug: 'player_nike',
    name: 'Player Nike',
    category: 'jerseys',
    aliases: ['player nike', 'nike player'],
    sortOrder: 4,
  },
  {
    id: 5,
    slug: 'player_puma',
    name: 'Player Puma',
    category: 'jerseys',
    aliases: ['player puma', 'puma player'],
    sortOrder: 5,
  },
  {
    id: 6,
    slug: 'retro',
    name: 'Camiseta Retro',
    category: 'jerseys',
    aliases: ['retro', 'clasica', 'vintage'],
    sortOrder: 6,
  },
  {
    id: 7,
    slug: 'long_sleeve',
    name: 'Manga Larga',
    category: 'jerseys',
    aliases: ['manga larga', 'long sleeve', 'ml'],
    sortOrder: 7,
  },
  {
    id: 8,
    slug: 'short_fan',
    name: 'Short Fan',
    category: 'shorts',
    aliases: ['short fan', 'shorts fan', 'short', 'shorts'],
    sortOrder: 8,
  },
  {
    id: 9,
    slug: 'short_player',
    name: 'Short Player',
    category: 'shorts',
    aliases: ['short player', 'shorts player', 'short', 'shorts'],
    sortOrder: 9,
  },
  {
    id: 10,
    slug: 'shorts',
    name: 'Shorts',
    category: 'shorts',
    aliases: ['shorts', 'short'],
    sortOrder: 10,
  },
  {
    id: 11,
    slug: 'kit_kids',
    name: 'Kit Infantil',
    category: 'kits',
    aliases: ['kit infantil', 'kit ninos', 'ninos', 'infantil', 'conjunto ninos'],
    sortOrder: 11,
  },
  {
    id: 12,
    slug: 'kit_adult',
    name: 'Kit Completo Adulto',
    category: 'kits',
    aliases: [
      'kit adultos',
      'kit completo jugador',
      'conjunto jugador',
      'camiseta y short',
    ],
    sortOrder: 12,
  },
  {
    id: 13,
    slug: 'training_kit',
    name: 'Kit Entrenamiento',
    category: 'kits',
    aliases: [
      'kit entrenamiento',
      'entrenamiento',
      'conjunto',
      'conjuntos',
      'training',
      'training suit',
    ],
    sortOrder: 13,
  },
  {
    id: 14,
    slug: 'jacket',
    name: 'Campera / Jacket',
    category: 'outerwear',
    aliases: ['jacket', 'jackets', 'campera', 'camperon'],
    sortOrder: 14,
  },
  {
    id: 15,
    slug: 'jacket_pants',
    name: 'Conjunto Jacket + Pants',
    category: 'outerwear',
    aliases: ['jacket + pants', 'jacketsuit', 'jaqueta + calca', 'conjunto', 'conjuntos'],
    sortOrder: 15,
  },
  {
    id: 16,
    slug: 'pants',
    name: 'Pantalón / Pants',
    category: 'outerwear',
    aliases: ['pants', 'pantalon', 'pantalones', 'calca'],
    sortOrder: 16,
  },
  {
    id: 17,
    slug: 'windbreaker',
    name: 'Rompevientos / Windbreaker',
    category: 'outerwear',
    aliases: ['rompevientos', 'windbreaker', 'campera rompevientos'],
    sortOrder: 17,
  },
  {
    id: 18,
    slug: 'socks',
    name: 'Medias',
    category: 'extras',
    aliases: ['medias', 'calcetines', 'socks'],
    sortOrder: 18,
  },
  {
    id: 19,
    slug: 'nba',
    name: 'NBA',
    category: 'other_sports',
    aliases: ['nba', 'basquet', 'basketball'],
    sortOrder: 19,
  },
  {
    id: 20,
    slug: 'nfl',
    name: 'NFL',
    category: 'other_sports',
    aliases: ['nfl', 'futbol americano'],
    sortOrder: 20,
  },
  {
    id: 21,
    slug: 'customization',
    name: 'Personalizada (Nombre y Número)',
    category: 'extras',
    aliases: ['personalizada', 'nombre y numero', 'dorsal', 'estampado'],
    sortOrder: 21,
  },
  {
    id: 22,
    slug: 'patch',
    name: 'Parche',
    category: 'extras',
    aliases: ['parche', 'parches', 'patch'],
    sortOrder: 22,
  },
  {
    id: 23,
    slug: 'plus_size',
    name: 'Talle Grande (2XL–6XL)',
    category: 'extras',
    aliases: ['talle', '2xl', '3xl', '4xl', '5xl', '6xl', 'talle grande'],
    sortOrder: 23,
  },
  {
    id: 24,
    slug: 'f1',
    name: 'Fórmula 1 (F1)',
    category: 'other_sports',
    aliases: ['f1', 'formula 1', 'fórmula 1', 'motorsport'],
    sortOrder: 24,
  },
];

const EXCLUDED_VENDOR_SLUGS = new Set(['ming']);
const ARGENTINA_PRIMARY_VENDOR_SLUGS = new Set(['annie', 'huang', 'xiaoli']);

export function parsePriceString(raw: string): ParsedPrice {
  const displayPrice = raw.trim();

  if (displayPrice.startsWith('+')) {
    const nums = displayPrice.match(/\d+(?:[.,]\d+)?/g);
    if (nums && nums.length > 0) {
      const parsedNums = nums.map((n) => Number(n.replace(',', '.')));
      return {
        valueType: 'surcharge',
        amountMin: parsedNums[0],
        amountMax: parsedNums.length > 1 ? parsedNums[parsedNums.length - 1] : null,
        displayPrice,
      };
    }
  }

  const rangeMatch = displayPrice.match(
    /^(\d+(?:[.,]\d+)?)\s*[$€]?\s*[–\-\/]\s*(\d+(?:[.,]\d+)?)\s*[$€]?$/
  );
  if (rangeMatch) {
    return {
      valueType: 'range',
      amountMin: Number(rangeMatch[1].replace(',', '.')),
      amountMax: Number(rangeMatch[2].replace(',', '.')),
      displayPrice,
    };
  }

  const fixedMatch = displayPrice.match(/^(\d+(?:[.,]\d+)?)\s*[$€]$/);
  if (fixedMatch) {
    return {
      valueType: 'fixed',
      amountMin: Number(fixedMatch[1].replace(',', '.')),
      amountMax: null,
      displayPrice,
    };
  }

  return {
    valueType: 'consult',
    amountMin: null,
    amountMax: null,
    displayPrice,
  };
}

export function extractLabelAndPassword(rawLabel: string): {
  label: string;
  accessPassword: string | null;
} {
  const match = rawLabel.match(/^(.*?)\s*🔑\s*(.+)$/);
  if (!match) {
    return { label: rawLabel.trim(), accessPassword: null };
  }
  return {
    label: match[1].trim(),
    accessPassword: match[2].trim() || null,
  };
}

function normalizeItemKey(rawItem: string): string {
  return rawItem
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function mapRawItemToCatalog(rawItem: string): {
  catalogSlug: string | null;
  customLabel: string | null;
} {
  const key = normalizeItemKey(rawItem);

  switch (key) {
    case 'fan':
      return { catalogSlug: 'fan', customLabel: null };
    case 'player':
      return { catalogSlug: 'player', customLabel: null };
    case 'player adidas':
    case 'adidas player':
    case 'adidas gamer':
      return { catalogSlug: 'player_adidas', customLabel: null };
    case 'player nike':
    case 'nike player':
      return { catalogSlug: 'player_nike', customLabel: null };
    case 'player puma':
    case 'puma player':
      return { catalogSlug: 'player_puma', customLabel: null };
    case 'retro':
      return { catalogSlug: 'retro', customLabel: null };
    case 'manga larga':
      return { catalogSlug: 'long_sleeve', customLabel: null };
    case 'fan manga larga':
    case 'player manga larga':
    case 'retro manga larga':
    case 'manga larga player':
    case 'manga larga retro':
      return { catalogSlug: 'long_sleeve', customLabel: rawItem.trim() };
    case 'short fan':
    case 'shorts fan':
      return { catalogSlug: 'short_fan', customLabel: null };
    case 'short player':
    case 'shorts player':
      return { catalogSlug: 'short_player', customLabel: null };
    case 'shorts':
      return { catalogSlug: 'shorts', customLabel: null };
    case 'kit infantil':
    case 'kit ninos':
      return { catalogSlug: 'kit_kids', customLabel: null };
    case 'kit infantil player':
      return { catalogSlug: 'kit_kids', customLabel: rawItem.trim() };
    case 'kit adultos':
    case 'kit completo jugador':
      return { catalogSlug: 'kit_adult', customLabel: null };
    case 'kit adultos player':
      return { catalogSlug: 'kit_adult', customLabel: rawItem.trim() };
    case 'kit entrenamiento':
      return { catalogSlug: 'training_kit', customLabel: null };
    case 'jackets':
      return { catalogSlug: 'jacket', customLabel: null };
    case 'campera f1':
    case 'f1 jacket':
      return { catalogSlug: 'jacket', customLabel: rawItem.trim() };
    case 'jacket + pants':
    case 'jacketsuit':
    case 'jaqueta + calca':
      return { catalogSlug: 'jacket_pants', customLabel: rawItem.trim() === 'Jacket + Pants' ? null : rawItem.trim() };
    case 'pants':
    case 'pantalones':
    case 'calca':
      return { catalogSlug: 'pants', customLabel: rawItem.trim() === 'Pants' ? null : rawItem.trim() };
    case 'pantalon entrenamiento':
      return { catalogSlug: 'pants', customLabel: rawItem.trim() };
    case 'rompevientos':
      return { catalogSlug: 'windbreaker', customLabel: null };
    case 'medias':
      return { catalogSlug: 'socks', customLabel: null };
    case 'medias ninos':
    case 'medias adultos':
      return { catalogSlug: 'socks', customLabel: rawItem.trim() };
    case 'nba':
      return { catalogSlug: 'nba', customLabel: null };
    case 'nba silk':
    case 'nba / f1 / nfl':
    case 'nba / mlb / nfl / f1':
      return { catalogSlug: 'nba', customLabel: rawItem.trim() };
    case 'f1':
      return { catalogSlug: 'f1', customLabel: null };
    case 'f1 manga corta':
    case 'f1 short sleeve':
      return { catalogSlug: 'f1', customLabel: rawItem.trim() };
    case 'nfl':
      return { catalogSlug: 'nfl', customLabel: null };
    case 'personalizada':
    case 'nombre y numero':
      return { catalogSlug: 'customization', customLabel: rawItem.trim() === 'Personalizada' ? null : rawItem.trim() };
    case 'parche':
    case 'parches':
    case 'patch':
      return { catalogSlug: 'patch', customLabel: null };
    default:
      if (key.startsWith('talle ')) {
        return { catalogSlug: 'plus_size', customLabel: rawItem.trim() };
      }
      if (key.startsWith('kit entrenamiento ')) {
        return { catalogSlug: 'training_kit', customLabel: rawItem.trim() };
      }
      if (key.startsWith('buzo entrenamiento ')) {
        return { catalogSlug: 'training_kit', customLabel: rawItem.trim() };
      }
      if (key.startsWith('campera entrenamiento ')) {
        return { catalogSlug: 'jacket', customLabel: rawItem.trim() };
      }
      if (key.startsWith('rompevientos ')) {
        return { catalogSlug: 'windbreaker', customLabel: rawItem.trim() };
      }
      return { catalogSlug: null, customLabel: rawItem.trim() };
  }
}

function shouldSkipCombinedShortsRow(
  item: RawPriceItem,
  allItems: RawPriceItem[]
): boolean {
  if (normalizeItemKey(item.item) !== 'shorts') return false;
  if (!/fan\s*\d+/i.test(item.price) || !/player\s*\d+/i.test(item.price)) {
    return false;
  }

  const hasShortFan = allItems.some((entry) => {
    const normalized = normalizeItemKey(entry.item);
    return normalized === 'short fan' || normalized === 'shorts fan';
  });
  const hasShortPlayer = allItems.some((entry) => {
    const normalized = normalizeItemKey(entry.item);
    return normalized === 'short player' || normalized === 'shorts player';
  });

  return hasShortFan && hasShortPlayer;
}

function inferLinkKind(
  label: string,
  url: string,
  isExtra: boolean
): VendorLinkSeedRow['kind'] {
  if (isExtra) return 'extra_catalog';
  if (url.startsWith('https://wa.me/') || /^whatsapp/i.test(label)) {
    return 'whatsapp';
  }
  if (url.startsWith('https://t.me/') || /^telegram$/i.test(label)) {
    return 'telegram';
  }
  return 'catalog';
}

function inferRegionCode(
  title: string,
  vendorSlug: string
): VendorPriceListSeedRow['regionCode'] {
  const key = normalizeItemKey(title);
  if (key.includes('argentina')) return 'ar';
  if (key.includes('sudamerica')) return 'latam';
  if (key.includes('usa') || key.includes('mexico') || key.includes('italia')) {
    return 'eu_us';
  }
  if (key.includes('espana') || key.includes('europa')) return 'es';
  if (key.includes('colombia') || key.includes('peru')) return 'co_pe';
  if (vendorSlug === 'eric') return 'ar';
  return 'global';
}

function inferCurrency(title: string, items: RawPriceItem[]): string {
  if (title.includes('€') || items.some((i) => i.price.includes('€'))) {
    return 'EUR';
  }
  return 'USD';
}

function buildEricShippingDetails(rawFaq: RawFaqFile): string {
  const eric = rawFaq.specialShipping?.eric;
  if (!eric) {
    return 'Precios para Argentina en USD sin envío incluido; flete aparte por peso (EMS 35 USD/kg o Courier Golden Box Express 45 USD/kg).';
  }
  const options = (eric.argentinaOptions ?? [])
    .map((opt) => `${opt.method} (${opt.rate}, ${opt.estimatedDelivery}): ${opt.notes}`)
    .join(' | ');
  const eu = eric.spainAndEurope
    ? `España y Europa en ${eric.spainAndEurope.currency} con envío incluido (mínimo ${eric.spainAndEurope.minimumUnits} unidades).`
    : '';
  return `Pago: ${eric.payment ?? 'PayPal directo'}. Peso estimado: ${eric.estimatedWeightPerShirt ?? '0.20–0.25 kg'} por camiseta. ${options} ${eu}`.trim();
}

function normalizeFaqCategory(question: string, id: number): string {
  const q = normalizeItemKey(question);
  if (q.includes('envio') || q.includes('impuesto') || q.includes('seguimiento') || q.includes('seguir')) {
    return 'envios';
  }
  if (q.includes('pago') || q.includes('cambio')) {
    return 'pagos';
  }
  if (q.includes('talle') || q.includes('fan') || q.includes('lavar') || q.includes('parche')) {
    return 'productos';
  }
  if (id === 15) return 'legal';
  return 'general';
}

function sanitizeFaqAnswer(id: number, answers: string[]): string {
  if (id === 13) {
    return 'Ingrese a la sección Rastreo (/rastreo) desde la barra superior y pegue su código de seguimiento allí para consultar el estado del paquete directamente mediante 17TRACK o abrir el formulario oficial de Correo Argentino.';
  }
  if (id === 15) {
    return 'Este sitio es un directorio informativo sin fines de lucro ni intermediación comercial. No procesamos pagos ni participamos en las operaciones entre compradores y vendedores.';
  }
  return answers.join('\n');
}

export function buildSeedDataset(
  rawVendorsFile: RawVendorsFile,
  rawFaqFile: RawFaqFile
): SeedDataset {
  const catalogBySlug = new Map<string, CatalogSeedRow>(
    CANONICAL_CATALOG.map((item) => [item.slug, item])
  );

  const vendors: VendorSeedRow[] = [];
  const vendorLinks: VendorLinkSeedRow[] = [];
  const vendorPriceLists: VendorPriceListSeedRow[] = [];
  const vendorPrices: VendorPriceSeedRow[] = [];

  const updatedAt = rawVendorsFile.extractedAt ?? '2026-12-15';

  let vendorIdSeq = 1;
  let linkIdSeq = 1;
  let priceListIdSeq = 1;
  let priceIdSeq = 1;

  for (const rawVendor of rawVendorsFile.vendors) {
    if (EXCLUDED_VENDOR_SLUGS.has(rawVendor.id)) {
      continue;
    }

    const vendorId = vendorIdSeq++;
    const tags = rawVendor.tags ?? [];
    const shipsToArgentina = !tags.some((t) =>
      normalizeItemKey(t).includes('sin envios a argentina')
    );
    const hasFreeShipping = tags.some((t) =>
      normalizeItemKey(t).includes('envio gratis')
    );

    const isEric = rawVendor.id === 'eric';
    const specialShippingBadge = isEric ? 'Flete aparte por kg / Courier' : null;
    const specialShippingDetails = isEric ? buildEricShippingDetails(rawFaqFile) : null;
    const rawNotesText = rawVendor.notes.length > 0 ? rawVendor.notes.join('\n') : null;
    const notesText =
      isEric && rawNotesText
        ? rawNotesText.replace(
            'Ver la pestaña "Pedidos especiales con Eric".',
            'Consultá el botón "Pedidos especiales" en esta ficha para ver el tutorial paso a paso.'
          )
        : rawNotesText;

    vendors.push({
      id: vendorId,
      slug: rawVendor.id,
      name: rawVendor.name,
      isActive: true,
      shipsToArgentina,
      hasFreeShipping,
      specialShippingBadge,
      specialShippingDetails,
      notes: notesText,
      sortOrder: vendorId,
      updatedAt,
    });

    let linkOrder = 1;
    for (const rawLink of rawVendor.links ?? []) {
      const safeUrl = upgradeKnownCatalogHttpUrl(rawLink.href);
      if (!safeUrl) {
        throw new Error(`Unsafe vendor link URL for ${rawVendor.id}: ${rawLink.href}`);
      }
      const { label, accessPassword } = extractLabelAndPassword(rawLink.label);
      vendorLinks.push({
        id: linkIdSeq++,
        vendorId,
        kind: inferLinkKind(label, safeUrl, false),
        label,
        url: safeUrl,
        accessPassword,
        sortOrder: linkOrder++,
      });
    }

    for (const rawExtra of rawVendor.extra_catalogs ?? []) {
      const safeUrl = upgradeKnownCatalogHttpUrl(rawExtra.href);
      if (!safeUrl) {
        throw new Error(`Unsafe extra catalog URL for ${rawVendor.id}: ${rawExtra.href}`);
      }
      const { label, accessPassword } = extractLabelAndPassword(rawExtra.label);
      vendorLinks.push({
        id: linkIdSeq++,
        vendorId,
        kind: inferLinkKind(label, safeUrl, true),
        label,
        url: safeUrl,
        accessPassword,
        sortOrder: linkOrder++,
      });
    }

    let listOrder = 1;
    const baseListId = priceListIdSeq++;
    const baseTitle = rawVendor.prices_base.title;
    const baseItems = rawVendor.prices_base.items ?? [];

    vendorPriceLists.push({
      id: baseListId,
      vendorId,
      regionCode: inferRegionCode(baseTitle, rawVendor.id),
      title: baseTitle,
      currency: inferCurrency(baseTitle, baseItems),
      isPrimary: true,
      shippingSummary: rawVendor.shipping_base ?? [],
      notes: null,
      sortOrder: listOrder++,
    });

    let priceOrder = 1;
    for (const rawItem of baseItems) {
      if (shouldSkipCombinedShortsRow(rawItem, baseItems)) {
        continue;
      }
      const mapped = mapRawItemToCatalog(rawItem.item);
      const catalogItemId = mapped.catalogSlug
        ? catalogBySlug.get(mapped.catalogSlug)?.id ?? null
        : null;
      const parsed = parsePriceString(rawItem.price);

      vendorPrices.push({
        id: priceIdSeq++,
        priceListId: baseListId,
        catalogItemId,
        customLabel: mapped.customLabel,
        valueType: parsed.valueType,
        amountMin: parsed.amountMin,
        amountMax: parsed.amountMax,
        displayPrice: parsed.displayPrice,
        sortOrder: priceOrder++,
      });
    }

    for (const detail of rawVendor.additional_details ?? []) {
      const detailItems = detail.items ?? [];
      const detailShipping = detail.shipping ?? [];
      const detailNotes = detail.notes ?? [];
      const detailTitle =
        detail.title ??
        (detailShipping.some((line) => normalizeItemKey(line).includes('argentina'))
          ? 'Envíos Argentina'
          : 'Envíos adicionales');

      const detailListId = priceListIdSeq++;
      vendorPriceLists.push({
        id: detailListId,
        vendorId,
        regionCode: inferRegionCode(detailTitle + ' ' + detailShipping.join(' '), rawVendor.id),
        title: detailTitle,
        currency: inferCurrency(detailTitle, detailItems),
        isPrimary: false,
        shippingSummary: detailShipping,
        notes: detailNotes.length > 0 ? detailNotes.join('\n') : null,
        sortOrder: listOrder++,
      });

      let detailOrder = 1;
      for (const rawItem of detailItems) {
        if (shouldSkipCombinedShortsRow(rawItem, detailItems)) {
          continue;
        }
        const mapped = mapRawItemToCatalog(rawItem.item);
        const catalogItemId = mapped.catalogSlug
          ? catalogBySlug.get(mapped.catalogSlug)?.id ?? null
          : null;
        const parsed = parsePriceString(rawItem.price);

        vendorPrices.push({
          id: priceIdSeq++,
          priceListId: detailListId,
          catalogItemId,
          customLabel: mapped.customLabel,
          valueType: parsed.valueType,
          amountMin: parsed.amountMin,
          amountMax: parsed.amountMax,
          displayPrice: parsed.displayPrice,
          sortOrder: detailOrder++,
        });
      }
    }

    if (ARGENTINA_PRIMARY_VENDOR_SLUGS.has(rawVendor.id)) {
      const vendorLists = vendorPriceLists.filter((pl) => pl.vendorId === vendorId);
      const baseList = vendorLists.find((pl) => pl.id === baseListId);
      const arList = vendorLists.find((pl) => pl.id !== baseListId && pl.regionCode === 'ar');
      if (baseList && arList) {
        baseList.title = 'Resto del mundo';
        baseList.isPrimary = false;
        baseList.sortOrder = 2;

        arList.isPrimary = true;
        arList.sortOrder = 1;
        if (arList.shippingSummary.length === 0 && baseList.shippingSummary.length > 0) {
          arList.shippingSummary = [...baseList.shippingSummary];
        }
      }
    }
  }

  const faqs: FaqSeedRow[] = (rawFaqFile.faq ?? []).map((entry, idx) => ({
    id: idx + 1,
    question: entry.question,
    answer: sanitizeFaqAnswer(entry.id, entry.answers),
    category: normalizeFaqCategory(entry.question, entry.id),
    sortOrder: entry.id,
    isPublished: true,
  }));

  return {
    productCatalog: CANONICAL_CATALOG,
    vendors,
    vendorLinks,
    vendorPriceLists,
    vendorPrices,
    faqs,
  };
}

function sqlString(value: string | null): string {
  if (value === null) return 'NULL';
  const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const escaped = normalized.replace(/'/g, "''");
  if (!escaped.includes('\n')) {
    return `'${escaped}'`;
  }
  return escaped
    .split('\n')
    .map((part) => `'${part}'`)
    .join(' || char(10) || ');
}

function sqlNumber(value: number | null): string {
  if (value === null) return 'NULL';
  return String(value);
}

function sqlBool(value: boolean): string {
  return value ? '1' : '0';
}

export function generateSeedSql(dataset: SeedDataset): string {
  const statements: string[] = [
    '-- Idempotent seed generated from reference/alewizard-vendors-raw.json (Ming excluded) and reference/alewizard-faq-and-guides.json',
  ];

  for (const c of dataset.productCatalog) {
    statements.push(
      `INSERT OR IGNORE INTO product_catalog (id, slug, name, category, aliases, sort_order) VALUES (${c.id}, ${sqlString(c.slug)}, ${sqlString(c.name)}, ${sqlString(c.category)}, ${sqlString(JSON.stringify(c.aliases))}, ${c.sortOrder});`
    );
  }

  for (const v of dataset.vendors) {
    statements.push(
      `INSERT OR IGNORE INTO vendors (id, slug, name, is_active, ships_to_argentina, has_free_shipping, special_shipping_badge, special_shipping_details, notes, sort_order, updated_at) VALUES (${v.id}, ${sqlString(v.slug)}, ${sqlString(v.name)}, ${sqlBool(v.isActive)}, ${sqlBool(v.shipsToArgentina)}, ${sqlBool(v.hasFreeShipping)}, ${sqlString(v.specialShippingBadge)}, ${sqlString(v.specialShippingDetails)}, ${sqlString(v.notes)}, ${v.sortOrder}, ${sqlString(v.updatedAt)});`
    );
  }

  for (const l of dataset.vendorLinks) {
    statements.push(
      `INSERT OR IGNORE INTO vendor_links (id, vendor_id, kind, label, url, access_password, sort_order) VALUES (${l.id}, ${l.vendorId}, ${sqlString(l.kind)}, ${sqlString(l.label)}, ${sqlString(l.url)}, ${sqlString(l.accessPassword)}, ${l.sortOrder});`
    );
  }

  for (const pl of dataset.vendorPriceLists) {
    statements.push(
      `INSERT OR IGNORE INTO vendor_price_lists (id, vendor_id, region_code, title, currency, is_primary, shipping_summary, notes, sort_order) VALUES (${pl.id}, ${pl.vendorId}, ${sqlString(pl.regionCode)}, ${sqlString(pl.title)}, ${sqlString(pl.currency)}, ${sqlBool(pl.isPrimary)}, ${sqlString(JSON.stringify(pl.shippingSummary))}, ${sqlString(pl.notes)}, ${pl.sortOrder});`
    );
  }

  for (const p of dataset.vendorPrices) {
    statements.push(
      `INSERT OR IGNORE INTO vendor_prices (id, price_list_id, catalog_item_id, custom_label, value_type, amount_min, amount_max, display_price, sort_order) VALUES (${p.id}, ${p.priceListId}, ${sqlNumber(p.catalogItemId)}, ${sqlString(p.customLabel)}, ${sqlString(p.valueType)}, ${sqlNumber(p.amountMin)}, ${sqlNumber(p.amountMax)}, ${sqlString(p.displayPrice)}, ${p.sortOrder});`
    );
  }

  for (const f of dataset.faqs) {
    statements.push(
      `INSERT OR IGNORE INTO faqs (id, question, answer, category, sort_order, is_published) VALUES (${f.id}, ${sqlString(f.question)}, ${sqlString(f.answer)}, ${sqlString(f.category)}, ${f.sortOrder}, ${sqlBool(f.isPublished)});`
    );
  }

  return statements.join('\n') + '\n';
}

export type { PublicPriceItem, PublicPriceList, PublicVendor, PublicVendorLink };
