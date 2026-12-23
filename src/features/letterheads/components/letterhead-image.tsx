import type { CSSProperties } from "react";

type Props = { id: string; alt: string; className?: string; style?: CSSProperties };

/** Satu tempat untuk menampilkan gambar kop dari route berotorisasi. */
export function LetterheadImage({ id, alt, className, style }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- gambar dari route berotorisasi, tidak perlu optimasi
    <img src={`/api/letterheads/${id}/file`} alt={alt} className={className} style={style} />
  );
}