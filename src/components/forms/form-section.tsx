import type { ReactNode } from "react";

type Props = { title: string; description?: string; children: ReactNode };

export function FormSection({ title, description, children }: Props) {
  return (
    <section className="space-y-4 rounded-lg border bg-background p-5">
      <div>
        <h2 className="font-medium">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}