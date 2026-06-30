import {
  parse,
  tryParse,
  format,
  toDisplay,
  add,
  sub,
  mul,
  pct,
  sum,
  round,
  toRupeesNumber,
  isPaise,
  MoneyError,
} from '../money';

describe('money.parse', () => {
  it('parses Indian-grouped amount with decimals', () => {
    expect(parse('12,34,567.89')).toBe(123456789);
  });

  it('parses a plain decimal', () => {
    expect(parse('1234.5')).toBe(123450);
  });

  it('parses an integer rupee string', () => {
    expect(parse('1234')).toBe(123400);
  });

  it('strips the ₹ symbol and commas', () => {
    expect(parse('₹1,234.50')).toBe(123450);
  });

  it('strips "Rs" / "INR" currency words and whitespace', () => {
    expect(parse('Rs 1,000')).toBe(100000);
    expect(parse('  INR 99.99 ')).toBe(9999);
  });

  it('handles a leading decimal point', () => {
    expect(parse('.5')).toBe(50);
  });

  it('pads a single decimal digit correctly', () => {
    expect(parse('1.05')).toBe(105);
    expect(parse('1.5')).toBe(150);
  });

  it('treats zero correctly', () => {
    expect(parse('0')).toBe(0);
    expect(parse('0.00')).toBe(0);
  });

  it('rejects empty / junk / multi-dot / letters', () => {
    expect(() => parse('')).toThrow(MoneyError);
    expect(() => parse('abc')).toThrow(MoneyError);
    expect(() => parse('1a2')).toThrow(MoneyError);
    expect(() => parse('1.2.3')).toThrow(MoneyError);
    expect(() => parse('.')).toThrow(MoneyError);
  });

  it('rejects more than 2 decimal places', () => {
    expect(() => parse('1.234')).toThrow(/decimal places/);
  });

  it('rejects negative by default but allows it with option', () => {
    expect(() => parse('-5')).toThrow(/Negative/);
    expect(parse('-500.50', { allowNegative: true })).toBe(-50050);
  });

  it('rejects a non-string input', () => {
    // @ts-expect-error testing runtime guard
    expect(() => parse(123)).toThrow(MoneyError);
  });
});

describe('money.tryParse', () => {
  it('returns null instead of throwing on bad input', () => {
    expect(tryParse('abc')).toBeNull();
    expect(tryParse('12.50')).toBe(1250);
  });
});

describe('money.format', () => {
  it('formats with the ₹ symbol and 2 decimals', () => {
    expect(format(123450)).toBe('₹1,234.50');
  });

  it('applies lakh/crore Indian grouping', () => {
    expect(format(123456789)).toBe('₹12,34,567.89');
    expect(format(100000000)).toBe('₹10,00,000.00'); // 10 lakh rupees
  });

  it('formats zero', () => {
    expect(format(0)).toBe('₹0.00');
  });

  it('formats negatives with a leading minus before the symbol', () => {
    expect(format(-50000)).toBe('-₹500.00');
  });

  it('can omit the symbol (toDisplay)', () => {
    expect(toDisplay(123456789)).toBe('12,34,567.89');
    expect(format(5000, { symbol: false })).toBe('50.00');
  });

  it('formats compact lakh/crore/thousand', () => {
    expect(format(10000000, { compact: true })).toBe('₹1L'); // 1 lakh rupees
    expect(format(12500000, { compact: true })).toBe('₹1.25L');
    expect(format(1000000000, { compact: true })).toBe('₹1Cr'); // 1 crore rupees
    expect(format(2500000, { compact: true })).toBe('₹25K'); // 25k rupees
    expect(format(-1000000000, { compact: true })).toBe('-₹1Cr');
  });

  it('throws when given a non-integer paise value', () => {
    expect(() => format(12.5)).toThrow(MoneyError);
  });
});

describe('money.round (banker’s rounding)', () => {
  it('rounds half to even', () => {
    expect(round(2.5)).toBe(2);
    expect(round(3.5)).toBe(4);
    expect(round(-2.5)).toBe(-2);
    expect(round(-3.5)).toBe(-4);
  });

  it('rounds non-half values normally', () => {
    expect(round(2.4)).toBe(2);
    expect(round(2.6)).toBe(3);
    expect(round(-2.4)).toBe(-2);
  });

  it('throws on non-finite', () => {
    expect(() => round(NaN)).toThrow(MoneyError);
    expect(() => round(Infinity)).toThrow(MoneyError);
  });
});

describe('money arithmetic', () => {
  it('adds and subtracts as integers', () => {
    expect(add(100, 250)).toBe(350);
    expect(sub(1000, 1)).toBe(999);
  });

  it('rejects non-integer operands', () => {
    expect(() => add(1.5, 2)).toThrow(MoneyError);
    expect(() => sub(2, 1.1)).toThrow(MoneyError);
  });

  it('multiplies by a factor with banker’s rounding', () => {
    expect(mul(100, 1.5)).toBe(150);
    expect(mul(101, 0.5)).toBe(50); // 50.5 -> nearest even 50
    expect(mul(103, 0.5)).toBe(52); // 51.5 -> nearest even 52
  });

  it('computes basis points', () => {
    expect(pct(100000, 950)).toBe(9500); // 9.5% of ₹1000
    expect(pct(123456, 250)).toBe(3086); // 3086.4 -> 3086
  });

  it('sums an array of paise', () => {
    expect(sum([100, 200, 300])).toBe(600);
    expect(sum([])).toBe(0);
  });
});

describe('money guards & conversion', () => {
  it('isPaise validates integers only', () => {
    expect(isPaise(100)).toBe(true);
    expect(isPaise(1.5)).toBe(false);
    expect(isPaise('100')).toBe(false);
    expect(isPaise(NaN)).toBe(false);
  });

  it('toRupeesNumber divides by 100 (charts only)', () => {
    expect(toRupeesNumber(123450)).toBe(1234.5);
  });
});
