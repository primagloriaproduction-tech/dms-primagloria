import { StyleSheet } from "@react-pdf/renderer";
import { PAGE_MARGIN_X_MM } from "@/features/letterheads/letterhead.placement";

export const mmToPt = (mm: number) => (mm * 72) / 25.4;

export const PAGE_PADDING_TOP = mmToPt(15);

const COLOR = {
  ink: "#111111",
  muted: "#555555",
  line: "#333333",
  headerBg: "#eeeeee",
  watermark: "#dcdcdc",
} as const;

const cellBorder = { borderRightWidth: 0.5, borderColor: COLOR.line };

export const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE_PADDING_TOP,
    paddingBottom: mmToPt(18),
    paddingHorizontal: mmToPt(PAGE_MARGIN_X_MM),
    fontFamily: "Helvetica",
    fontSize: 9,
    lineHeight: 1.35,
    color: COLOR.ink,
  },
  watermark: {
    position: "absolute",
    top: 330,
    left: 120,
    fontSize: 110,
    fontFamily: "Helvetica-Bold",
    color: COLOR.watermark,
    transform: "rotate(-35deg)",
  },
  letterhead: { position: "absolute" },

  title: { fontFamily: "Helvetica-Bold", fontSize: 12, textAlign: "center", marginBottom: 10 },
  section: { marginBottom: 10 },
  sectionTitle: { fontFamily: "Helvetica-Bold", marginBottom: 3 },
  fieldRow: { flexDirection: "row" },
  fieldLabel: { width: 120 },
  fieldColon: { width: 10 },
  fieldValue: { flex: 1 },

  partyRow: { flexDirection: "row", marginBottom: 10 },
  party: { flex: 1, paddingRight: 12 },
  bold: { fontFamily: "Helvetica-Bold" },

  table: { borderTopWidth: 0.5, borderLeftWidth: 0.5, borderColor: COLOR.line, fontSize: 8 },
  tableRow: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: COLOR.line },
  tableHeader: { backgroundColor: COLOR.headerBg, fontFamily: "Helvetica-Bold" },
  cell: { ...cellBorder, padding: 3 },
  cellNote: { color: COLOR.muted },

  statement: { marginTop: 10, textAlign: "justify" },

  dateline: { textAlign: "center" },
  signatureBlock: { marginTop: 18 },
  signatureRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  signature: { width: "42%", textAlign: "center" },
  signatureSpace: { height: 72 }, // ruang tanda tangan dan cap
  signatureName: {
    minHeight: 14,
    borderBottomWidth: 0.5,
    borderColor: COLOR.line,
    fontFamily: "Helvetica-Bold",
  },

  notes: { marginTop: 14 },
  footer: {
    position: "absolute",
    bottom: mmToPt(8),
    left: mmToPt(PAGE_MARGIN_X_MM),
    right: mmToPt(PAGE_MARGIN_X_MM),
    fontSize: 8,
    color: COLOR.muted,
    textAlign: "right",
  },
});