export interface BarcodeProductInfo {
  barcode: string;
  name: string;
  brand?: string;
  quantityHint?: string;
  source: 'local-cache' | 'openfoodfacts' | 'openbeautyfacts' | 'openproductsfacts';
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
    brands?: string;
    quantity?: string;
  };
}

const ENDPOINTS: Array<{
  source: Exclude<BarcodeProductInfo['source'], 'local-cache'>;
  baseUrl: string;
}> = [
  {
    source: 'openfoodfacts',
    baseUrl: 'https://world.openfoodfacts.org/api/v2/product'
  },
  {
    source: 'openbeautyfacts',
    baseUrl: 'https://world.openbeautyfacts.org/api/v2/product'
  },
  {
    source: 'openproductsfacts',
    baseUrl: 'https://world.openproductsfacts.org/api/v2/product'
  }
];

function formatProductName(rawName: string, rawBrand?: string): string {
  const name = rawName.trim();
  const primaryBrand = rawBrand?.split(',')[0]?.trim();
  if (!primaryBrand) return name;
  if (name.toLowerCase().includes(primaryBrand.toLowerCase())) {
    return name;
  }
  return `${name} (${primaryBrand})`;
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

  let networkError = false;

  for (const endpoint of ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    try {
      const url = `${endpoint.baseUrl}/${encodeURIComponent(
        barcode
      )}.json?fields=product_name,product_name_it,brands,quantity`;
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) continue;

      const data = (await response.json()) as OpenFactsApiResponse;
      if (data.status !== 1 || !data.product) continue;

      const rawName =
        data.product.product_name_it?.trim() || data.product.product_name?.trim();
      if (!rawName) continue;

      const info: BarcodeProductInfo = {
        barcode,
        name: formatProductName(rawName, data.product.brands),
        brand: data.product.brands?.split(',')[0]?.trim(),
        quantityHint: data.product.quantity?.trim(),
        source: endpoint.source
      };
      saveBarcodeToCatalog(info);
      return { product: info, offlineOrNetworkError: false };
    } catch {
      networkError = true;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return { product: null, offlineOrNetworkError: networkError };
}
