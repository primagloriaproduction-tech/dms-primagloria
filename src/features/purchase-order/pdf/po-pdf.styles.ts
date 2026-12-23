import { StyleSheet } from "@react-pdf/renderer";
import { table } from "console";

const COLOR = {
  ink: "#111111",
  muted: "#555555",
  line: "#222222",
  rule: "#c8c8c8",
  headerBg: "#222222",
  headerText: "#ffffff",
  totalBg: "#eeeeee",
  watermark: "#dcdcdc",
} as const;

/** Lebar kolom tetap (pt). Kolom Deskripsi mengambil sisa ruang. */
export const COLUMN = { no: 28, qty: 74, price: 96, discount: 88, tax: 80, total: 104 } as const;

export const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 44,
    paddingHorizontal: 32,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: COLOR.ink,
  },
  watermark: {
    position: "absolute",
    top: 210,
    left: 110,
    fontSize: 84,
    fontFamily: "Helvetica-Bold",
    color: COLOR.watermark,
    transform: "rotate(-20deg)",
  },

  // header
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  companyBlock: { flexDirection: "row", width: "50%" },
  logo: { width: 120, height: 52, objectFit: "contain", marginRight: 12 },
  companyText: { flex: 1, lineHeight: 1.4 },
  companyName: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  titleBlock: { width: "46%" },
  title: { fontFamily: "Helvetica-Bold", fontSize: 20, marginBottom: 8 },
  fieldRow: { flexDirection: "row", marginBottom: 6 },
  field: { flex: 1, marginRight: 12 },
  fieldLast: { flex: 1 },
  fieldValue: { minHeight: 12, paddingBottom: 2, fontFamily: "Helvetica-Bold" },
  fieldLine: { borderTopWidth: 1, borderTopColor: COLOR.line },
  fieldLabel: { marginTop: 2, fontSize: 8, color: COLOR.muted },

  // vendor
  vendorSection: { marginBottom: 14 },
  sectionLabel: { fontFamily: "Helvetica-Bold", marginBottom: 4 },
  vendorRow: { flexDirection: "row" },
  vendorLeft: { width: "42%", marginRight: 16 },
  vendorRight: { flex: 1 },

  // tabel
  table: {marginTop: 20, borderWidth: 1,},
  tableHeader: { flexDirection: "row", backgroundColor: COLOR.headerBg, paddingVertical: 5 },
  th: { color: COLOR.headerText, fontFamily: "Helvetica-Bold", paddingHorizontal: 4 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLOR.rule,
    paddingVertical: 5,
  },
  td: { paddingHorizontal: 4 },
  right: { textAlign: "right" },
  center: { textAlign: "center" },
  itemName: { fontFamily: "Helvetica-Bold" },
  itemDescription: { marginTop: 1, color: COLOR.muted },
  cellNote: { fontSize: 7, color: COLOR.muted, textAlign: "right" },

  // bawah
  bottomRow: { flexDirection: "row", marginTop: 14 },
  notesBlock: { flex: 1, marginRight: 24 },
  noteSection: { marginBottom: 10 },
  bodyText: { lineHeight: 1.4 },
  totalsBlock: { width: 250 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, paddingHorizontal: 6 },
  totalRowStrong: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingHorizontal: 6,
    backgroundColor: COLOR.totalBg,
    fontFamily: "Helvetica-Bold",
  },

  footer: { position: "absolute", bottom: 18, left: 32, right: 32, fontSize: 8, color: COLOR.muted, textAlign: "right" },
});