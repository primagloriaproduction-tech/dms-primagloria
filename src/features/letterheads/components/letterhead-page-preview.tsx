import type { LetterheadAlignmentValue } from "../letterhead.constants";
import {
  PAGE_HEIGHT_MM,
  PAGE_MARGIN_X_MM,
  PAGE_WIDTH_MM,
  computeLetterheadPlacement,
} from "../letterhead.placement";
import { LetterheadImage } from "./letterhead-image";

type Props = {
  id: string;
  widthPx: number;
  heightPx: number;
  widthMm: number;
  alignment: LetterheadAlignmentValue;
  marginTopMm: number;
  gapBottomMm: number;
};

const percentX = (mm: number) => `${(mm / PAGE_WIDTH_MM) * 100}%`;
const percentY = (mm: number) => `${(mm / PAGE_HEIGHT_MM) * 100}%`;

// Balok ilustrasi: judul lalu tiga baris isi dokumen.
const BODY_LINES_OFFSET_MM = [10, 16, 22] as const;

export function LetterheadPagePreview({ id, ...settings }: Props) {
  const placement = computeLetterheadPlacement(settings);

  return (
    <div
      className="relative w-full overflow-hidden rounded border bg-white shadow-sm"
      style={{ aspectRatio: `${PAGE_WIDTH_MM} / ${PAGE_HEIGHT_MM}` }}
      role="img"
      aria-label="Pratinjau perkiraan posisi kop pada halaman A4"
    >
      <LetterheadImage
        id={id}
        alt="Kop pada halaman"
        className="absolute"
        style={{
          left: percentX(placement.leftMm),
          top: percentY(placement.topMm),
          width: percentX(placement.widthMm),
        }}
      />

      <div
        className="absolute rounded-sm bg-neutral-400"
        style={{
          left: percentX(PAGE_MARGIN_X_MM),
          top: percentY(placement.titleTopMm),
          width: "40%",
          height: percentY(4),
        }}
      />
      {BODY_LINES_OFFSET_MM.map((offset) => (
        <div
          key={offset}
          className="absolute rounded-sm bg-neutral-200"
          style={{
            left: percentX(PAGE_MARGIN_X_MM),
            top: percentY(placement.titleTopMm + offset),
            width: "70%",
            height: percentY(2),
          }}
        />
      ))}
    </div>
  );
}