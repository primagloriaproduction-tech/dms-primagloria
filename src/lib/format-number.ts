import Decimal from "decimal.js";

function groupThousands(integerPart: string): string {
  return integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "1998000.00" -> "Rp 1.998.000"; "1998000.50" -> "Rp 1.998.000,50". */
export function formatIdr(value: string): string {
  const [integerPart, fraction] = new Decimal(value).toFixed(2).split(".");
  const decimals = fraction === "00" ? "" : `,${fraction}`;
  return `Rp ${groupThousands(integerPart)}${decimals}`;
}

/** Kuantitas maksimal 3 desimal, nol di belakang koma dibuang: "2.500" -> "2,5", "10.000" -> "10". */
export function formatQuantity(value: string): string {
  const [integerPart, fraction = ""] = new Decimal(value).toFixed(3).split(".");
  const trimmed = fraction.replace(/0+$/, "");
  return `${groupThousands(integerPart)}${trimmed ? `,${trimmed}` : ""}`;
}