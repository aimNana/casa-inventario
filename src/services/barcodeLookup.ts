export interface BarcodeProductInfo {
  barcode: string;
  name: string;
  brand?: string;
  quantityHint?: string;
  unitHint?: string;
  source:
    | 'local-cache'
    | 'openfoodfacts'
    | 'openbeautyfacts'
    | 'openproductsfacts'
    | 'openpetfoodfacts';
}

const CATALOG_CACHE_KEY = 'casamia_barcode_catalog_v1';

export function loadBarcodeCatalog(): Record<string, BarcodeProductInfo> {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveBarcodeToCatalog(info: BarcodeProductInfo): void {
  try {
    const current = loadBarcodeCatalog();
    current[info.barcode] = info;
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeCatalogIntoLocal(
  remoteCatalog: Record<string, BarcodeProductInfo>
): void {
  try {
    const current = loadBarcodeCatalog();
    const merged = { ...current, ...remoteCatalog };
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

interface OpenFactsApiResponse {
  status?: number;
  product?: {
    product_name?: string;
    product_name_it?: string;
    product_name_en?: string;
    generic_name?: string;
    generic_name_it?: string;
    abbreviated_product_name?: string;
    abbreviated_product_name_it?: string;
    brands?: string;
    quantity?: string;
    categories?: string;
  };
}

const ENDPOINTS: Array<{
  source: Exclude<BarcodeProductInfo['source'], 'local-cache'>;
  baseUrl: string;
}> = [
  {
    source: 'openfoodfacts',
    baseUrl: 'https://it.openfoodfacts.org/api/v2/product'
  },
  {
    source: 'openbeautyfacts',
    baseUrl: 'https://world.openbeautyfacts.org/api/v2/product'
  },
  {
    source: 'openproductsfacts',
    baseUrl: 'https://world.openproductsfacts.org/api/v2/product'
  },
  {
    source: 'openpetfoodfacts',
    baseUrl: 'https://world.openpetfoodfacts.org/api/v2/product'
  }
];

const API_FIELDS = [
  'product_name',
  'product_name_it',
  'product_name_en',
  'generic_name',
  'generic_name_it',
  'abbreviated_product_name',
  'abbreviated_product_name_it',
  'brands',
  'quantity',
  'categories'
].join(',');

function inferUnitHint(quantityHint?: string): string | undefined {
  if (!quantityHint) return undefined;
  const q = quantityHint.toLowerCase();
  if (/\b(kg|kilogram|chili)\b/.test(q) || /\d\s*kg\b/.test(q)) return 'kg';
  if (/\b(g|gr|gram)\b/.test(q) || /\d\s*g\b/.test(q)) return 'g';
  if (/\b(l|lt|litr)\b/.test(q) || /\d\s*l\b/.test(q)) return 'L';
  return undefined;
}

function buildDescriptiveName(
  product: NonNullable<OpenFactsApiResponse['product']>
): { name: string; brand?: string } | null {
  const brand = product.brands?.split(',')[0]?.trim() || undefined;
  const candidates = [
    product.product_name_it,
    product.abbreviated_product_name_it,
    product.generic_name_it,
    product.product_name,
    product.abbreviated_product_name,
    product.generic_name,
    product.product_name_en
  ]
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v && v.length > 1));

  // Pick the most informative name: if primary is very short (<12 chars) and generic_name_it is richer, prefer/combine
  let baseName = candidates[0] ?? '';
  const genericIt = product.generic_name_it?.trim();
  if (
    baseName &&
    genericIt &&
    baseName.length < 14 &&
    genericIt.length > baseName.length + 3 &&
    !genericIt.toLowerCase().includes(baseName.toLowerCase())
  ) {
    baseName = `${baseName} (${genericIt})`;
  } else if (!baseName && product.categories) {
    baseName = product.categories.split(',').pop()?.trim() ?? '';
  }

  if (!baseName && brand) {
    baseName = brand;
  }

  if (!baseName) return null;

  if (brand && !baseName.toLowerCase().includes(brand.toLowerCase())) {
    return { name: `${baseName} — ${brand}`, brand };
  }

  return { name: baseName, brand };
}

async function querySingleEndpoint(
  endpoint: (typeof ENDPOINTS)[number],
  barcode: string
): Promise<{ info: BarcodeProductInfo | null; networkError: boolean }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5500);
  try {
    const url = `${endpoint.baseUrl}/${encodeURIComponent(
      barcode
    )}.json?fields=${API_FIELDS}&lc=it`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      return { info: null, networkError: false };
    }

    const data = (await response.json()) as OpenFactsApiResponse;
    if (data.status !== 1 || !data.product) {
      return { info: null, networkError: false };
    }

    const built = buildDescriptiveName(data.product);
    if (!built) {
      return { info: null, networkError: false };
    }

    const quantityHint = data.product.quantity?.trim() || undefined;
    return {
      info: {
        barcode,
        name: built.name,
        brand: built.brand,
        quantityHint,
        unitHint: inferUnitHint(quantityHint),
        source: endpoint.source
      },
      networkError: false
    };
  } catch {
    return { info: null, networkError: true };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function queryAllEndpointsParallel(
  barcode: string
): Promise<{ info: BarcodeProductInfo | null; networkError: boolean }> {
  const results = await Promise.all(
    ENDPOINTS.map((ep) => querySingleEndpoint(ep, barcode))
  );
  const hit = results.find((r) => r.info !== null);
  if (hit?.info) {
    return { info: hit.info, networkError: false };
  }
  const allErrored = results.every((r) => r.networkError);
  return { info: null, networkError: allErrored };
}

export async function lookupBarcodeOnline(
  rawBarcode: string
): Promise<{ product: BarcodeProductInfo | null; offlineOrNetworkError: boolean }> {
  const barcode = rawBarcode.trim();
  if (!barcode) {
    return { product: null, offlineOrNetworkError: false };
  }

  const catalog = loadBarcodeCatalog();
  if (catalog[barcode]) {
    return { product: catalog[barcode], offlineOrNetworkError: false };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { product: null, offlineOrNetworkError: true };
  }

  const primary = await queryAllEndpointsParallel(barcode);
  if (primary.info) {
    return { product: primary.info, offlineOrNetworkError: false };
  }

  // Fallback for 12-digit UPC-A stored with leading 0 as 13-digit EAN-13 (or vice versa)
  const altBarcode =
    barcode.length === 12 && /^\d+$/.test(barcode)
      ? `0${barcode}`
      : barcode.length === 13 && barcode.startsWith('0')
        ? barcode.slice(1)
        : null;

  if (altBarcode) {
    const secondary = await queryAllEndpointsParallel(altBarcode);
    if (secondary.info) {
      return {
        product: { ...secondary.info, barcode },
        offlineOrNetworkError: false
      };
    }
  }

  return { product: null, offlineOrNetworkError: primary.networkError };
}
