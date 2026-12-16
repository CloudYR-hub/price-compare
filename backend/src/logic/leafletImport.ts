import type { LeafletItem, ParsedLeaflet } from './leafletParser';
import {
  UNITS,
  isIsoDate,
  isNonNegativeNumber,
  isPositiveNumber,
  isShortText,
  isValidUnit,
} from './validation';

// A leaflet should never contain more than this; a bigger answer means
// something went wrong and we refuse it rather than writing it to the database.
export const MAX_ITEMS_PER_LEAFLET = 500;

// No real grocery item costs this much; a larger number is a parsing mistake.
const MAX_PRICE = 1000;

export type CleanItem = {
  name: string;
  size: number;
  unit: string;
  price: number;
  is_sale: boolean;
};

export type SkippedItem = {
  name: string;
  reason: string;
};

export type CheckedLeaflet = {
  // Only what the model thought it read on the page. The real shop comes from
  // the URL the admin posted to; this is kept as a cross-check.
  detected_shop: string | null;
  valid_from: string | null;
  valid_until: string | null;
  items: CleanItem[];
  skipped: SkippedItem[];
};

export class LeafletDataError extends Error {}

function checkItem(item: LeafletItem): CleanItem | string {
  if (!isShortText(item?.name)) {
    return 'name is missing or too long';
  }

  if (!isPositiveNumber(item.size)) {
    return 'size is not a number greater than 0';
  }

  if (!isValidUnit(item.unit)) {
    return `unit is not one of ${UNITS.join(', ')}`;
  }

  if (!isNonNegativeNumber(item.price) || Number(item.price) > MAX_PRICE) {
    return 'price is not a sensible number';
  }

  if (typeof item.is_sale !== 'boolean') {
    return 'is_sale is not true or false';
  }

  return {
    name: item.name.trim(),
    size: Number(item.size),
    unit: item.unit,
    // Money keeps two decimals.
    price: Math.round(Number(item.price) * 100) / 100,
    is_sale: item.is_sale,
  };
}

// Nothing the model returns is trusted. Every field is checked with the same
// helpers the normal endpoints use, and anything that fails is reported back
// instead of being written to the database.
export function checkLeaflet(parsed: ParsedLeaflet): CheckedLeaflet {
  if (!Array.isArray(parsed?.items) || parsed.items.length === 0) {
    throw new LeafletDataError('No products could be read from the leaflet');
  }

  if (parsed.items.length > MAX_ITEMS_PER_LEAFLET) {
    throw new LeafletDataError(
      `The leaflet produced ${parsed.items.length} products, more than the ${MAX_ITEMS_PER_LEAFLET} allowed`,
    );
  }

  const validFrom = isIsoDate(parsed.valid_from) ? parsed.valid_from : null;
  const validUntil = isIsoDate(parsed.valid_until) ? parsed.valid_until : null;

  // An end date before the start date would break the CHECK constraint.
  const endDate =
    validFrom !== null && validUntil !== null && validUntil < validFrom ? null : validUntil;

  const items: CleanItem[] = [];
  const skipped: SkippedItem[] = [];

  for (const item of parsed.items) {
    const checked = checkItem(item);

    if (typeof checked === 'string') {
      skipped.push({ name: String(item?.name ?? 'unknown'), reason: checked });
    } else {
      items.push(checked);
    }
  }

  if (items.length === 0) {
    throw new LeafletDataError('None of the products read from the leaflet were usable');
  }

  return {
    detected_shop: isShortText(parsed.shop) ? parsed.shop.trim() : null,
    valid_from: validFrom,
    valid_until: endDate,
    items,
    skipped,
  };
}
