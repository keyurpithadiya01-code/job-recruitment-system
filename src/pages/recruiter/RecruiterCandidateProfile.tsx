import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { Application, Job, ResumePayload } from '@/types'
import { recruiterApi } from '@/services/api'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PdfResumeViewer } from '@/components/candidate/PdfResumeViewer'
import { statusLabel } from '@/utils/application'
import type { ApplicationStatus } from '@/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const ACTIONS: ApplicationStatus[] = [
  'screening',
  'shortlisted',
  'interview',
  'hired',
  'rejected',
]

export function RecruiterCandidateProfile() {
  const { applicationId } = useParams()
  const navigate = useNavigate()
  const loadAll = useRecruiterDataStore((s) => s.loadAll)
  const tick = useRecruiterDataStore((s) => s.tick)

  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<{
    application: Application
    job: Job
    resume: ResumePayload | null
  } | null>(null)

  useEffect(() => {
    if (!applicationId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const d = await recruiterApi.getApplication(applicationId)
        if (!cancelled) setDetail(d)
      } catch {
        if (!cancelled) setDetail(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [applicationId, tick])

  const application = detail?.application
  const job = detail?.job
  const resume = detail?.resume

  if (loading) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    )
  }

  if (!application || !job) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Application not found.</p>
        <Button asChild variant="outline">
          <Link to="/recruiter/applicants">Back</Link>
        </Button>
      </div>
    )
  }

  const onStatus = async (next: ApplicationStatus) => {
    await recruiterApi.updateStatus(application.id, next)
    void loadAll()
  }

  const resumeIsPdf = Boolean(resume?.fileName?.toLowerCase().endsWith('.pdf'))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Candidate profile</h1>
          <p className="text-sm text-muted-foreground">
            {application.candidateName} · {job.title}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{statusLabel(application.status)}</Badge>
          {application.anonymous && <Badge variant="outline">Anonymous</Badge>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div
          className="space-y-4 lg:col-span-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-emerald-500/10">
            <CardHeader>
              <CardTitle>Resume preview</CardTitle>
              <CardDescription>
                Original PDF (react-pdf). Stored in MongoDB.
              </CardDescription>
            </CardHeader>
            <CardContent>
                {resumeIsPdf ? (
                  <PdfResumeViewer fileUrl={resume?.dataUrl ?? null} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    DOCX uploaded — preview not available, but sections + keywords were extracted.
                  </p>
                )}
            </CardContent>
          </Card>

          <Card className="border-emerald-500/10">
            <CardHeader>
              <CardTitle>Job context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>{job.description}</p>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-4">
          <Card className="border-emerald-500/10">
            <CardHeader>
              <CardTitle>Recruitment actions</CardTitle>
              <CardDescription>
                Updates emit <code className="rounded bg-muted px-1">status_updated</code>{' '}
                to the candidate portal.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Move to stage</p>
                <Select
                  value={application.status}
                  onValueChange={(v) => void onStatus(v as ApplicationStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="applied">{statusLabel('applied')}</SelectItem>
                    {ACTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {statusLabel(st)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void onStatus('screening')}
                >
                  Screening
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void onStatus('shortlisted')}
                >
                  Shortlist
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void onStatus('interview')}
                >
                  Interview
                </Button>
                <Button
                  type="button"
                  className="bg-emerald-600 hover:bg-emerald-600/90"
                  onClick={() => void onStatus('hired')}
                >
                  Hire
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="col-span-2"
                  onClick={() => void onStatus('rejected')}
                >
                  Reject (AI feedback)
                </Button>
              </div>

              <Button asChild variant="ghost" className="w-full">
                <Link to="/recruiter/applicants">Back to inbox</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => navigate(-1)}
              >
                Go back
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
