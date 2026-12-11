import { useEffect, useRef } from "react";

import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";

export type PdfPanelProps = {
  fileName: string;
  pdf: Blob | undefined;
  failed: boolean;
};

/**
 * The PDF from memory (`blob:`). The address is made and released by the
 * effect itself, so a remount (StrictMode) never shows a released address.
 */
function PdfFrame({ fileName, pdf }: { fileName: string; pdf: Blob }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(pdf);
    if (frame.current) frame.current.src = url;
    if (link.current) link.current.href = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pdf]);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <iframe
        ref={frame}
        title={`PDF enviado: ${fileName}`}
        className="border-border h-[70vh] min-h-96 w-full rounded-lg border"
      />
      <a
        ref={link}
        target="_blank"
        rel="noreferrer"
        className="text-brand hover:text-brand-light self-start text-sm font-semibold"
      >
        Abrir em outra aba
      </a>
    </div>
  );
}

export function PdfPanel({ fileName, pdf, failed }: PdfPanelProps) {
  if (failed) {
    return <EmptyState description="Não foi possível mostrar o PDF." />;
  }
  if (!pdf) {
    return <LoadingState message="Carregando o PDF..." />;
  }
  return <PdfFrame fileName={fileName} pdf={pdf} />;
}
