import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { UploadCloud } from 'lucide-react'
import type { ResumePayload } from '@/types'
import { candidateApi } from '@/services/api'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { PdfResumeViewer } from '@/components/candidate/PdfResumeViewer'

const schema = z.object({
  file: z.any().optional(),
  fallbackText: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

export function CandidateResume() {
  const loadAll = useCandidateDataStore((s) => s.loadAll)
  const tick = useCandidateDataStore((s) => s.tick)

  const [resume, setResume] = useState<ResumePayload | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const r = await candidateApi.resume()
        if (!cancelled) setResume(r)
      } catch {
        if (!cancelled) setResume(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [tick])

  const [localPreview, setLocalPreview] = useState<string | null>(null)
  const isPdf = Boolean(resume?.fileName?.toLowerCase().endsWith('.pdf'))
  const previewUrl = isPdf ? localPreview ?? resume?.dataUrl ?? null : null

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onUpload = form.handleSubmit(() => {
    const list = form.getValues('file') as FileList | undefined
    const file = list?.[0]
    if (!file) {
      form.setError('file', { message: 'Pick a PDF or DOCX file' })
      return
    }
    const lowerName = file.name.toLowerCase()
    const isPdfFile = file.type === 'application/pdf' || lowerName.endsWith('.pdf')
    const isDocxFile =
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lowerName.endsWith('.docx')
    if (!isPdfFile && !isDocxFile) {
      form.setError('file', { message: 'Only PDF and DOCX files are supported' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      void (async () => {
        const dataUrl = String(reader.result ?? '')
        setLocalPreview(isPdfFile ? dataUrl : null)
        const fallbackText = form.getValues('fallbackText')?.trim()
        await candidateApi.saveResume(file.name, dataUrl, fallbackText)
        void loadAll()
      })()
    }
    reader.readAsDataURL(file)
  })

  // Allows just saving the manual text without changing the PDF
  const onSaveManualOnly = async () => {
    const fallbackText = form.getValues('fallbackText')?.trim()
    if (!fallbackText) return
    if (resume) {
      // Re-save existing file Name and Data URL with the new fallback text
      await candidateApi.saveResume(resume.fileName, resume.dataUrl, fallbackText)
      void loadAll()
    } else {
      // Create a dummy text resume if they didn't upload a PDF
      await candidateApi.saveResume('Manual-Resume-Entry.txt', null, fallbackText)
      void loadAll()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Resume</h1>
        <p className="text-sm text-muted-foreground">
          PDFs are parsed on the server into sections (Experience, Skills, etc.),
          and keywords are extracted per section for downstream matching.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-1">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader>
              <CardTitle>Upload</CardTitle>
              <CardDescription>
                Text is extracted from PDF/DOCX; sections are detected from headings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  onUpload()
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="pdf">PDF file</Label>
                  <input
                    id="pdf"
                  type="file"
                  accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx"
                    className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground"
                    {...form.register('file', {
                      onChange: (e) => {
                        const f = e.target.files?.[0]
                      const n = (f?.name ?? '').toLowerCase()
                      const ok =
                        Boolean(f) &&
                        (f.type === 'application/pdf' || n.endsWith('.pdf') || f.type ===
                          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || n.endsWith('.docx'))
                      if (ok) {
                          form.clearErrors('file')
                        }
                      },
                    })}
                  />
                  {form.formState.errors.file && (
                    <p className="text-xs text-destructive">
                      {String(form.formState.errors.file.message)}
                    </p>
                  )}
                </div>

                <div className="space-y-2 mt-4 pt-4 border-t">
                  <Label htmlFor="fallbackText">Or paste your resume text manually</Label>
                  <p className="text-xs text-muted-foreground">
                    If your PDF is an image scan, or you want to strictly control your keywords, paste your skills here to ensure accurate matching.
                  </p>
                  <textarea
                    id="fallbackText"
                    className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="E.g., C, Python, HTML & CSS, SQL..."
                    {...form.register('fallbackText')}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1">
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Save PDF & Parse
                  </Button>
                  <Button type="button" variant="secondary" onClick={onSaveManualOnly} className="flex-1">
                    Save Text Only
                  </Button>
                </div>
              </form>
              {resume?.fileName && (
                <p className="mt-4 text-xs text-muted-foreground">
                  On file:{' '}
                  <span className="font-medium text-foreground">{resume.fileName}</span>{' '}
                  · uploaded {new Date(resume.uploadedAt).toLocaleString()}
                  {resume.extractedTextLength ? (
                    <> · {resume.extractedTextLength.toLocaleString()} chars extracted</>
                  ) : null}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>
                PDF rendering (client-side). DOCX preview is not rendered here.
          </CardDescription>
        </CardHeader>
        <CardContent>
              {isPdf ? <PdfResumeViewer fileUrl={previewUrl} /> : <p className="text-sm text-muted-foreground">DOCX uploaded — preview not available, but text parsing + sections still work.</p>}
        </CardContent>
      </Card>
    </div>
  )
}
