/* eslint-disable jsx-a11y/alt-text -- @react-pdf/renderer Image does not support alt. */
import type { ReactElement } from "react";
import { Document, Image, Page, Text, View, type DocumentProps } from "@react-pdf/renderer";
import { BAST_PDF_LABELS as L } from "./bast-pdf.labels";
import { mmToPt, PAGE_PADDING_TOP, styles } from "./bast-pdf.styles";
import type { BastPdfData, BastPdfField, BastPdfLetterhead } from "./bast-pdf.types";
import type { TextStyle } from "./statement-format";

type SectionProps = { data: BastPdfData };

function fontFamilyOf({ bold, italic }: TextStyle): string {
  if (bold && italic) return "Helvetica-BoldOblique";
  if (bold) return "Helvetica-Bold";
  return italic ? "Helvetica-Oblique" : "Helvetica";
}

/** Kop hanya di halaman 1. Spacer mendorong judul ke bawah kop. */
function Letterhead({ letterhead }: { letterhead: BastPdfLetterhead }) {
  const { data, format, placement } = letterhead;
  const spacer = Math.max(mmToPt(placement.titleTopMm) - PAGE_PADDING_TOP, 0);

  return (
    <>
      <Image
        src={{ data, format }}
        style={[
          styles.letterhead,
          {
            top: mmToPt(placement.topMm),
            left: mmToPt(placement.leftMm),
            width: mmToPt(placement.widthMm),
            height: mmToPt(placement.heightMm),
          },
        ]}
      />
      <View style={{ height: spacer }} />
    </>
  );
}

function FieldList({ fields }: { fields: BastPdfField[] }) {
  return fields.map(({ label, value }) => (
    <View key={label} style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldColon}>:</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  ));
}

function Information({ data }: SectionProps) {
  return (
    <>
      <View style={styles.section}>
        <FieldList fields={data.headerFields} />
      </View>

      {data.parties.length > 0 ? (
        <View style={styles.partyRow}>
          {data.parties.map((party) => (
            <View key={party.heading} style={styles.party}>
              <Text style={styles.sectionTitle}>{party.heading}</Text>
              <Text style={styles.bold}>{party.name}</Text>
              {party.details.map((line, index) => (
                <Text key={index}>{line}</Text>
              ))}
            </View>
          ))}
        </View>
      ) : null}

      {data.sections.map((section, index) => (
        <View key={index} style={styles.section}>
          {section.title ? <Text style={styles.sectionTitle}>{section.title}</Text> : null}
          <FieldList fields={section.fields} />
        </View>
      ))}
    </>
  );
}

function ItemsTable({ data }: SectionProps) {
  const { title, columns, rows } = data.table;
  const widthOf = (index: number) => ({ width: `${columns[index].widthPercent}%` });

  return (
    <View>
      <Text style={styles.sectionTitle} minPresenceAhead={60}>
        {title}
      </Text>
      <View style={styles.table}>
        {/* fixed: header tabel diulang di setiap halaman */}
        <View style={[styles.tableRow, styles.tableHeader]} fixed>
          {columns.map((column, index) => (
            <Text key={column.label} style={[styles.cell, widthOf(index)]}>
              {column.label}
            </Text>
          ))}
        </View>

        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.tableRow} wrap={false}>
            {row.map((cell, index) => (
              <View key={index} style={[styles.cell, widthOf(index)]}>
                <Text>{cell.text}</Text>
                {cell.note ? <Text style={styles.cellNote}>{cell.note}</Text> : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Statement({ data }: SectionProps) {
  if (data.statement.length === 0) return null;

  return (
    <Text style={styles.statement}>
      {data.statement.map((segment, index) => (
        <Text key={index} style={{ fontFamily: fontFamilyOf(segment) }}>
          {segment.text}
        </Text>
      ))}
    </Text>
  );
}

function Signatures({ data }: SectionProps) {
  return (
    <View style={styles.signatureBlock} wrap={false}>
      <Text style={styles.dateline}>{data.dateline}</Text>
      <View style={styles.signatureRow}>
        {data.signatures.map((signature, index) => (
          <View key={index} style={styles.signature}>
            <Text>{signature.heading}</Text>
            <View style={styles.signatureSpace} />
            <Text style={styles.signatureName}>{signature.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type Props = { data: BastPdfData; letterhead: BastPdfLetterhead | null };

/** Dipanggil sebagai fungsi agar bertipe elemen <Document> bagi renderToBuffer. */
export function BastPdfDocument({ data, letterhead }: Props): ReactElement<DocumentProps> {
  return (
    <Document title={`BAST ${data.documentNumberText}`} author={data.companyName}>
      <Page size="A4" style={styles.page}>
        {data.isDraft ? (
          <Text style={styles.watermark} fixed>
            {L.draftWatermark}
          </Text>
        ) : null}
        {letterhead ? <Letterhead letterhead={letterhead} /> : null}

        <Text style={styles.title}>{data.title}</Text>
        <Information data={data} />
        <ItemsTable data={data} />
        <Statement data={data} />
        <Signatures data={data} />

        {data.notes ? (
          <View style={styles.notes}>
            <Text style={styles.sectionTitle}>{L.notes}</Text>
            <Text>{data.notes}</Text>
          </View>
        ) : null}

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) => L.page(pageNumber, totalPages)}
        />
      </Page>
    </Document>
  );
}