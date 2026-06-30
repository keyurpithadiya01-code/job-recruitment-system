import { useMemo, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

interface PdfResumeViewerProps {
  fileUrl: string | null
}

export function PdfResumeViewer({ fileUrl }: PdfResumeViewerProps) {
  const [numPages, setNumPages] = useState<number>(0)
  const [page, setPage] = useState(1)

  const opts = useMemo(
    () => ({
      file: fileUrl ?? undefined,
    }),
    [fileUrl],
  )

  if (!fileUrl) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed bg-muted/30 p-8 text-center text-sm text-muted-foreground">
        Upload a PDF to preview it here.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          PDF preview (client-side rendering)
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {page} / {numPages || '…'}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={numPages > 0 && page >= numPages}
            onClick={() =>
              setPage((p) => (numPages ? Math.min(numPages, p + 1) : p + 1))
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="overflow-auto rounded-lg border bg-background p-2">
        <Document
          file={opts.file}
          onLoadSuccess={(d) => {
            setNumPages(d.numPages)
            setPage(1)
          }}
          loading={
            <div className="flex h-[420px] items-center justify-center text-sm text-muted-foreground">
              Loading PDF…
            </div>
          }
          error={
            <div className="flex h-[200px] items-center justify-center text-sm text-destructive">
              Could not render this PDF in the browser.
            </div>
          }
        >
          <Page
            pageNumber={page}
            width={Math.min(720, typeof window !== 'undefined' ? window.innerWidth - 80 : 720)}
            renderTextLayer={false}
          />
        </Document>
      </div>
    </div>
  )
}
