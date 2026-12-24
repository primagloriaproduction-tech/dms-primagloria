import type { BastPdfData, BastPdfField } from "../pdf/bast-pdf.types";

const CARD = "rounded-lg border bg-background p-5";

function Fields({ fields }: { fields: BastPdfField[] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-sm">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Props = { data: BastPdfData; createdBy: string; issuedAtText: string | null };

export function BastDetail({ data, createdBy, issuedAtText }: Props) {
  const fields = [
    ...data.headerFields,
    { label: "Dibuat oleh", value: createdBy },
    { label: "Diterbitkan pada", value: issuedAtText ?? "-" },
  ];

  return (
    <div className="space-y-6">
      <section className={CARD}>
        <Fields fields={fields} />
      </section>

      {data.parties.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-2">
          {data.parties.map((party) => (
            <div key={party.heading} className={CARD}>
              <h2 className="mb-2 font-medium">{party.heading}</h2>
              <p className="text-sm font-medium">{party.name}</p>
              {party.details.map((line, index) => (
                <p key={index} className="text-sm text-muted-foreground">{line}</p>
              ))}
            </div>
          ))}
        </section>
      ) : null}

      {data.sections.map((section, index) => (
        <section key={index} className={CARD}>
          {section.title ? <h2 className="mb-3 font-medium">{section.title}</h2> : null}
          <Fields fields={section.fields} />
        </section>
      ))}

      <section className="overflow-x-auto rounded-lg border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              {data.table.columns.map((column) => (
                <th key={column.label} className="p-3 font-medium">{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.table.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t align-top">
                {row.map((cell, index) => (
                  <td key={index} className="p-3">
                    {cell.text}
                    {cell.note ? (
                      <span className="block whitespace-pre-line text-xs text-muted-foreground">
                        {cell.note}
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${CARD} space-y-4 text-sm`}>
        <p className="whitespace-pre-line">
          {data.statement.map((segment, index) => (
            <span
              key={index}
              className={`${segment.bold ? "font-semibold" : ""} ${segment.italic ? "italic" : ""}`}
            >
              {segment.text}
            </span>
          ))}
        </p>
        <p className="text-muted-foreground">
          {data.signatures.map(({ heading, name }) => `${heading}: ${name || "-"}`).join(" | ")}
        </p>
        {data.notes ? <p className="whitespace-pre-line">{data.notes}</p> : null}
      </section>
    </div>
  );
}