import Decimal from "decimal.js";

// Presisi tinggi agar hasil perkalian/pembagian antara tidak terpotong sebelum pembulatan akhir.
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

const DECIMAL_PATTERN = /^\d+(\.\d+)?$/;
const HUNDRED = new D(100);
const MAX_AMOUNT = new D("9999999999999999.99"); // batas kolom Decimal(18,2)

export class CalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalculationError";
  }
}

export type DiscountKind = "PERCENT" | "AMOUNT";

/** Semua nilai berupa string desimal dengan titik, mis. "1500000" atau "12.5". */
export type CalcItemInput = {
  quantity: string;
  unitPrice: string;
  discountType: DiscountKind;
  discountValue: string;
  taxRate: string;
};

export type CalcItemResult = {
  lineSubtotal: string;
  lineDiscount: string;
  lineTax: string;
  lineTotal: string;
};

export type CalcResult = {
  items: CalcItemResult[];
  subtotal: string;
  totalDiscount: string;
  totalTax: string;
  grandTotal: string;
};

export type CalcOutcome =
  | { ok: true; result: CalcResult }
  | { ok: false; message: string };

type LineAmounts = { gross: Decimal; discount: Decimal; tax: Decimal; total: Decimal };

function round2(value: Decimal): Decimal {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

function parseNonNegative(value: string, label: string): Decimal {
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new CalculationError(`${label} harus berupa angka (pakai titik, tanpa tanda minus).`);
  }
  return new D(trimmed);
}

function computeDiscount(gross: Decimal, kind: DiscountKind, value: Decimal): Decimal {
  if (kind === "PERCENT") {
    if (value.gt(HUNDRED)) throw new CalculationError("Diskon persen maksimal 100%.");
    return round2(gross.mul(value).div(HUNDRED));
  }

  const amount = round2(value);
  if (amount.gt(gross)) throw new CalculationError("Diskon melebihi nilai baris.");
  return amount;
}

function computeLine(item: CalcItemInput): LineAmounts {
  const quantity = parseNonNegative(item.quantity, "Kuantitas");
  const unitPrice = parseNonNegative(item.unitPrice, "Harga satuan");
  const discountValue = parseNonNegative(item.discountValue, "Diskon");
  const taxRate = parseNonNegative(item.taxRate, "Tarif pajak");

  if (quantity.isZero()) throw new CalculationError("Kuantitas harus lebih dari 0.");
  if (taxRate.gt(HUNDRED)) throw new CalculationError("Tarif pajak maksimal 100%.");

  const gross = round2(quantity.mul(unitPrice));
  const discount = computeDiscount(gross, item.discountType, discountValue);
  const base = gross.minus(discount); // dasar pajak: nilai setelah diskon
  const tax = round2(base.mul(taxRate).div(HUNDRED));

  return { gross, discount, tax, total: base.plus(tax) };
}

function computeLineWithRowLabel(item: CalcItemInput, index: number): LineAmounts {
  try {
    return computeLine(item);
  } catch (error) {
    if (error instanceof CalculationError) {
      throw new CalculationError(`Baris ${index + 1}: ${error.message}`);
    }
    throw error;
  }
}

function assertWithinLimit(value: Decimal) {
  if (value.gt(MAX_AMOUNT)) throw new CalculationError("Nilai dokumen terlalu besar.");
}

/** Hasil final. Melempar CalculationError jika ada input tidak valid. */
export function calculatePo(items: readonly CalcItemInput[]): CalcResult {
  const lines = items.map(computeLineWithRowLabel);

  const sum = (pick: (line: LineAmounts) => Decimal) =>
    lines.reduce((acc, line) => acc.plus(pick(line)), new D(0));

  const subtotal = sum((line) => line.gross);
  const totalDiscount = sum((line) => line.discount);
  const totalTax = sum((line) => line.tax);
  const grandTotal = sum((line) => line.total);

  // Total adalah nilai terbesar dari tiap komponennya, jadi cukup memeriksa keempatnya.
  [subtotal, totalDiscount, totalTax, grandTotal].forEach(assertWithinLimit);

  return {
    items: lines.map((line) => ({
      lineSubtotal: line.gross.toFixed(2),
      lineDiscount: line.discount.toFixed(2),
      lineTax: line.tax.toFixed(2),
      lineTotal: line.total.toFixed(2),
    })),
    subtotal: subtotal.toFixed(2),
    totalDiscount: totalDiscount.toFixed(2),
    totalTax: totalTax.toFixed(2),
    grandTotal: grandTotal.toFixed(2),
  };
}

/** Versi tidak melempar, untuk tampilan langsung di form saat admin masih mengetik. */
export function tryCalculatePo(items: readonly CalcItemInput[]): CalcOutcome {
  try {
    return { ok: true, result: calculatePo(items) };
  } catch (error) {
    if (error instanceof CalculationError) return { ok: false, message: error.message };
    throw error;
  }
}