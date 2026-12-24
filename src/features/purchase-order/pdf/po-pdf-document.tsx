/* eslint-disable jsx-a11y/alt-text -- @react-pdf/renderer Image does not support alt. */
import type { ReactElement } from "react";
import { Document, Image, Page, Text, View, type DocumentProps } from "@react-pdf/renderer";
import { PO_PDF_LABELS as L } from "./po-pdf.labels";
import { COLUMN, styles } from "./po-pdf.styles";
import type { PdfLogo, PoPdfData } from "./po-pdf.types";

type SectionProps = { data: PoPdfData };

function Field({ label, value, last }: { label: string; value: string | null; last?: boolean }) {
  return (
    <View style={last ? styles.fieldLast : styles.field}>
      <Text style={styles.fieldValue}>{value ?? " "}</Text>
      <View style={styles.fieldLine} />
      <Text style={styles.fieldLabel}>{label}</Text>
    </View>
  );
}

function CompanyBlock({ data, logo }: SectionProps & { logo: PdfLogo | null }) {
  const { company } = data;

  return (
    <View style={styles.companyBlock}>
      {logo ? <Image src={{ data: logo.data, format: logo.format }} style={styles.logo} /> : null}
      <View style={styles.companyText}>
        <Text style={styles.companyName}>{company.companyName}</Text>
        {company.legalName ? <Text>{company.legalName}</Text> : null}
        <Text>{company.address}</Text>
        {company.phone ? <Text>{`${L.phonePrefix}: ${company.phone}`}</Text> : null}
        {company.email ? <Text>{company.email}</Text> : null}
        {company.website ? <Text>{company.website}</Text> : null}
        {company.taxNumber ? <Text>{`${L.taxNumberPrefix}: ${company.taxNumber}`}</Text> : null}
      </View>
    </View>
  );
}

function TitleBlock({ data }: SectionProps) {
  const hasExtraRow = data.reference !== null || data.deliveryText !== null;

  return (
    <View style={styles.titleBlock}>
      <Text style={styles.title}>{L.title}</Text>
      <View style={styles.fieldRow}>
        <Field label={L.poNumber} value={data.documentNumberText} />
        <Field label={L.date} value={data.dateText} last />
      </View>
      <View style={styles.fieldRow}>
        <Field label={L.phone} value={data.vendorPhone} />
        <Field label={L.email} value={data.vendorEmail} last />
      </View>
      {hasExtraRow ? (
        <View style={styles.fieldRow}>
          <Field label={L.reference} value={data.reference} />
          <Field label={data.deliveryLabel} value={data.deliveryText} last />
        </View>
      ) : null}
    </View>
  );
}

function VendorSection({ data }: SectionProps) {
  return (
    <View style={styles.vendorSection}>
      <Text style={styles.sectionLabel}>{L.shipTo}</Text>
      <View style={styles.vendorRow}>
        <View style={styles.vendorLeft}>
          <Field label={L.vendorName} value={data.vendorNameText} />
        </View>
        <View style={styles.vendorRight}>
          <Field label={L.vendorAddress} value={data.vendorAddressText} />
        </View>
      </View>
    </View>
  );
}

function ItemsTable({ data }: SectionProps) {
  return (
    <View style={styles.table}>
      {/* fixed: header tabel diulang di setiap halaman */}
      <View style={styles.tableHeader} fixed>
        <Text style={[styles.th, styles.center, { width: COLUMN.no }]}>{L.colNo}</Text>
        <Text style={[styles.th, { flex: 1 }]}>{L.colDescription}</Text>
        <Text style={[styles.th, styles.right, { width: COLUMN.qty }]}>{L.colQty}</Text>
        <Text style={[styles.th, styles.right, { width: COLUMN.price }]}>{L.colUnitPrice}</Text>
        {data.showDiscountColumn ? (
          <Text style={[styles.th, styles.right, { width: COLUMN.discount }]}>{L.colDiscount}</Text>
        ) : null}
        {data.showTaxColumn ? (
          <Text style={[styles.th, styles.right, { width: COLUMN.tax }]}>{L.colTax}</Text>
        ) : null}
        <Text style={[styles.th, styles.right, { width: COLUMN.total }]}>{L.colAmount}</Text>
      </View>

      {data.items.map((item) => (
        <View key={item.no} style={styles.row} wrap={false}>
          <Text style={[styles.td, styles.center, { width: COLUMN.no }]}>{item.no}</Text>
          <View style={[styles.td, { flex: 1 }]}>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.description ? <Text style={styles.itemDescription}>{item.description}</Text> : null}
          </View>
          <Text style={[styles.td, styles.right, { width: COLUMN.qty }]}>{item.quantityText}</Text>
          <Text style={[styles.td, styles.right, { width: COLUMN.price }]}>{item.unitPriceText}</Text>
          {data.showDiscountColumn ? (
            <View style={[styles.td, { width: COLUMN.discount }]}>
              <Text style={styles.right}>{item.discountText}</Text>
              {item.discountNote ? <Text style={styles.cellNote}>{item.discountNote}</Text> : null}
            </View>
          ) : null}
          {data.showTaxColumn ? (
            <View style={[styles.td, { width: COLUMN.tax }]}>
              <Text style={styles.right}>{item.taxText}</Text>
              {item.taxNote ? <Text style={styles.cellNote}>{item.taxNote}</Text> : null}
            </View>
          ) : null}
          <Text style={[styles.td, styles.right, { width: COLUMN.total }]}>{item.totalText}</Text>
        </View>
      ))}
    </View>
  );
}

function BottomSection({ data }: SectionProps) {
  return (
    <View style={styles.bottomRow} wrap={false}>
      <View style={styles.notesBlock}>
        {data.notes ? (
          <View style={styles.noteSection}>
            <Text style={styles.sectionLabel}>{L.notes}</Text>
            <Text style={styles.bodyText}>{data.notes}</Text>
          </View>
        ) : null}
        {data.terms ? (
          <View style={styles.noteSection}>
            <Text style={styles.sectionLabel}>{L.terms}</Text>
            <Text style={styles.bodyText}>{data.terms}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.totalsBlock}>
        {data.totals.map((row) => (
          <View key={row.label} style={row.emphasized ? styles.totalRowStrong : styles.totalRow}>
            <Text>{row.label}</Text>
            <Text>{row.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type PoDocumentProps = { data: PoPdfData; logo: PdfLogo | null };

/** Dipanggil sebagai fungsi (bukan <PoDocument />) agar bertipe elemen <Document> bagi renderToBuffer. */
export function PoDocument({ data, logo }: PoDocumentProps): ReactElement<DocumentProps> {
  return (
    <Document title={`Purchase Order ${data.documentNumberText}`} author={data.company.companyName}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {data.isDraft ? (
          <Text style={styles.watermark} fixed>
            {L.draftWatermark}
          </Text>
        ) : null}

        <View style={styles.headerRow}>
          <CompanyBlock data={data} logo={logo} />
          <TitleBlock data={data} />
        </View>

        <VendorSection data={data} />
        <ItemsTable data={data} />
        <BottomSection data={data} />

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) => L.page(pageNumber, totalPages)}
        />
      </Page>
    </Document>
  );
}