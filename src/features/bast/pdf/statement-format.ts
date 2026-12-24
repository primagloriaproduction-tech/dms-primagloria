export type TextStyle = { bold: boolean; italic: boolean };
export type TextSegment = TextStyle & { text: string };

const PLAIN: TextStyle = { bold: false, italic: false };

/**
 * `**tebal**` atau `_miring_`, dalam satu baris. Garis bawah di tengah kata (nama_file)
 * dan deretan garis isian (_____) bukan penanda.
 */
const MARKER =
  /\*\*(?=\S)(.*?\S)\*\*|(?<![\p{L}\p{N}_])_(?=[^\s_])(.*?[^\s_])_(?![\p{L}\p{N}_])/u;

/** Penanda yang tidak berpasangan ditampilkan apa adanya. Penanda boleh bersarang. */
export function parseStatement(input: string, style: TextStyle = PLAIN): TextSegment[] {
  const match = MARKER.exec(input);
  if (!match) return input ? [{ text: input, ...style }] : [];

  const [full, boldText, italicText] = match;
  const inner =
    boldText !== undefined
      ? parseStatement(boldText, { ...style, bold: true })
      : parseStatement(italicText, { ...style, italic: true });

  return [
    ...parseStatement(input.slice(0, match.index), style),
    ...inner,
    ...parseStatement(input.slice(match.index + full.length), style),
  ];
}