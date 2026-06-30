/**
 * money.ts — the ONLY sanctioned way to parse, format, and do arithmetic on money.
 *
 * Hard rules (see architecture.md §6.1):
 *  - Every monetary value is an INTEGER number of paise. ₹1,234.50 === 123450.
 *  - Floats are NEVER used for money. The only decimals that exist are the
 *    string the user types and the string we display — both flow through here.
 *  - Indian digit-grouping (lakh/crore) is implemented MANUALLY and
 *    deterministically (not via Intl) so output is identical in Node (tests)
 *    and Hermes (device). "₹12,34,567.89".
 */

export type Paise = number; // always an integer

const PAISE_PER_RUPEE = 100;
const RUPEE = '₹'; // ₹

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoneyError';
  }
}

// ---------------------------------------------------------------------------
// Guards & rounding
// ---------------------------------------------------------------------------

/** True if the value is a safe integer (a valid paise amount). */
export function isPaise(value: unknown): value is Paise {
  return typeof value === 'number' && Number.isInteger(value) && Number.isSafeInteger(value);
}

function assertPaise(value: number, label = 'amount'): void {
  if (!isPaise(value)) {
    throw new MoneyError(`Expected integer paise for ${label}, got: ${String(value)}`);
  }
}

/**
 * The single rounding policy for the whole app: round-half-to-even (banker's
 * rounding), which avoids the systematic upward bias of round-half-up over
 * many operations. Returns an integer.
 */
export function round(x: number): Paise {
  if (!Number.isFinite(x)) {
    throw new MoneyError(`Cannot round a non-finite number: ${String(x)}`);
  }
  // Detect an exact .5 fractional part (banker's rounding only matters there).
  if (Math.abs(x - Math.trunc(x)) === 0.5) {
    const floor = Math.floor(x);
    return floor % 2 === 0 ? floor : floor + 1;
  }
  return Math.round(x);
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

export interface ParseOptions {
  /** Allow a negative result (e.g. an overdraft opening balance). Default false. */
  allowNegative?: boolean;
}

/**
 * Parse a user/string amount into integer paise.
 *   "12,34,567.89" -> 123456789
 *   "₹1,234.50"    -> 123450
 *   "1234"         -> 123400
 *   "Rs 1,000"     -> 100000
 * Rejects empty input, NaN, >2 decimal places, junk characters, and (by
 * default) negative values.
 */
export function parse(input: string, opts: ParseOptions = {}): Paise {
  if (typeof input !== 'string') {
    throw new MoneyError(`Amount must be a string, got: ${typeof input}`);
  }
  const cleaned = input
    .trim()
    .replace(/[₹,\s]/g, '') // strip ₹, commas, whitespace
    .replace(/(?:rs\.?|inr|\$)/gi, ''); // strip currency words/symbols

  if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') {
    throw new MoneyError(`Invalid amount: "${input}"`);
  }

  const match = /^(-?)(\d*)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) {
    throw new MoneyError(`Invalid amount: "${input}"`);
  }

  const sign = match[1] === '-' ? -1 : 1;
  const intStr = match[2] ?? '';
  const fracStr = match[3] ?? '';

  if (intStr === '' && fracStr === '') {
    throw new MoneyError(`Invalid amount: "${input}"`);
  }
  if (fracStr.length > 2) {
    throw new MoneyError(`Amount cannot have more than 2 decimal places: "${input}"`);
  }

  const rupees = intStr === '' ? 0 : Number.parseInt(intStr, 10);
  const fracPaise = fracStr === '' ? 0 : Number.parseInt((fracStr + '00').slice(0, 2), 10);
  const paise = sign * (rupees * PAISE_PER_RUPEE + fracPaise);

  if (!isPaise(paise)) {
    throw new MoneyError(`Amount is out of range: "${input}"`);
  }
  if (paise < 0 && !opts.allowNegative) {
    throw new MoneyError(`Negative amounts are not allowed: "${input}"`);
  }
  return paise;
}

/** Like parse() but returns null instead of throwing — for live input fields. */
export function tryParse(input: string, opts: ParseOptions = {}): Paise | null {
  try {
    return parse(input, opts);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Formatting (manual Indian grouping — deterministic across Node & Hermes)
// ---------------------------------------------------------------------------

/** Group an integer digit string the Indian way: 12,34,567 (last 3, then 2s). */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  let rest = digits.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest.length > 0) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

/** Drop a trailing ".00" / "X0" for compact displays. */
function trimZeros(num: string): string {
  return num.replace(/\.?0+$/, '');
}

export interface FormatOptions {
  /** Compact lakh/crore form, e.g. "₹1.25L", "₹3.4Cr". Default false. */
  compact?: boolean;
  /** Include the ₹ symbol. Default true. */
  symbol?: boolean;
}

/**
 * Format integer paise for display: "₹12,34,567.89".
 * Always shows 2 decimals in the non-compact form (currency convention).
 */
export function format(paise: Paise, opts: FormatOptions = {}): string {
  assertPaise(paise);
  const withSymbol = opts.symbol !== false;
  const symbol = withSymbol ? RUPEE : '';
  const negative = paise < 0;
  const abs = Math.abs(paise);

  if (opts.compact) {
    const body = compactBody(abs);
    return (negative ? '-' : '') + symbol + body;
  }

  const rupees = Math.floor(abs / PAISE_PER_RUPEE);
  const paisePart = abs % PAISE_PER_RUPEE;
  const grouped = groupIndian(String(rupees));
  const frac = String(paisePart).padStart(2, '0');
  return (negative ? '-' : '') + symbol + grouped + '.' + frac;
}

function compactBody(absPaise: number): string {
  const CRORE = 1_00_00_000 * PAISE_PER_RUPEE; // 1 crore rupees in paise
  const LAKH = 1_00_000 * PAISE_PER_RUPEE; // 1 lakh rupees in paise
  const THOUSAND = 1_000 * PAISE_PER_RUPEE;
  if (absPaise >= CRORE) {
    return trimZeros((absPaise / CRORE).toFixed(2)) + 'Cr';
  }
  if (absPaise >= LAKH) {
    return trimZeros((absPaise / LAKH).toFixed(2)) + 'L';
  }
  if (absPaise >= THOUSAND) {
    return trimZeros((absPaise / THOUSAND).toFixed(2)) + 'K';
  }
  // Below a thousand rupees: show the plain rupee amount (no decimals).
  return groupIndian(String(Math.floor(absPaise / PAISE_PER_RUPEE)));
}

/** Bare grouped number with 2 decimals, no symbol — for tabular columns. */
export function toDisplay(paise: Paise): string {
  return format(paise, { symbol: false });
}

// ---------------------------------------------------------------------------
// Arithmetic (integer in, integer out)
// ---------------------------------------------------------------------------

export function add(a: Paise, b: Paise): Paise {
  assertPaise(a, 'a');
  assertPaise(b, 'b');
  return a + b;
}

export function sub(a: Paise, b: Paise): Paise {
  assertPaise(a, 'a');
  assertPaise(b, 'b');
  return a - b;
}

/** Multiply paise by a (possibly fractional) factor, banker's-rounded to paise. */
export function mul(paise: Paise, factor: number): Paise {
  assertPaise(paise);
  if (!Number.isFinite(factor)) {
    throw new MoneyError(`Factor must be finite, got: ${String(factor)}`);
  }
  return round(paise * factor);
}

/** Take basis points of an amount: pct(100000, 950) === 9500 (9.5%). */
export function pct(paise: Paise, basisPoints: number): Paise {
  assertPaise(paise);
  if (!Number.isFinite(basisPoints)) {
    throw new MoneyError(`basisPoints must be finite, got: ${String(basisPoints)}`);
  }
  return round((paise * basisPoints) / 10000);
}

/** Sum an array of paise amounts (integer). */
export function sum(amounts: Paise[]): Paise {
  return amounts.reduce((acc, x) => add(acc, x), 0);
}

/**
 * Convert paise to a rupee Number — ONLY for chart axes / 3rd-party libs that
 * require a float. NEVER use the result for storage or further money math.
 */
export function toRupeesNumber(paise: Paise): number {
  assertPaise(paise);
  return paise / PAISE_PER_RUPEE;
}
