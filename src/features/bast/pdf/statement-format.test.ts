import { describe, expect, it } from "vitest";
import { parseStatement } from "./statement-format";

const plain = (text: string) => ({ text, bold: false, italic: false });
const bold = (text: string) => ({ text, bold: true, italic: false });
const italic = (text: string) => ({ text, bold: false, italic: true });

describe("parseStatement", () => {
  it("memisahkan teks tebal dan miring", () => {
    expect(parseStatement("Kami **setuju** dan _agree_.")).toEqual([
      plain("Kami "),
      bold("setuju"),
      plain(" dan "),
      italic("agree"),
      plain("."),
    ]);
  });

  it("mendukung penanda bersarang", () => {
    expect(parseStatement("**_penting_**")).toEqual([{ text: "penting", bold: true, italic: true }]);
  });

  it.each(["nama_file_akhir", "Tanda: ______", "**belum ditutup", "a _ b _ c"])(
    "membiarkan %s apa adanya",
    (input) => {
      expect(parseStatement(input)).toEqual([plain(input)]);
    },
  );
});