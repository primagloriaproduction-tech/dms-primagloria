import { buttonVariants } from "@/components/ui/button";

export function ArchiveLinks({ pdfUrl }: { pdfUrl: string }) {
  return (
    <>
      <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
        Lihat PDF
      </a>
      <a href={`${pdfUrl}?download=1`} className={buttonVariants()}>
        Unduh PDF
      </a>
    </>
  );
}