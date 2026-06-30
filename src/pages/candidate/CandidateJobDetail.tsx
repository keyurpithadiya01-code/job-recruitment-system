import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { motion } from 'framer-motion'
import { MapPin } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'

const schema = z.object({
  anonymous: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function CandidateJobDetail() {
  const { jobId } = useParams()
  const loadAll = useCandidateDataStore((s) => s.loadAll)
  const tick = useCandidateDataStore((s) => s.tick)
  const jobs = useCandidateDataStore((s) => s.jobs)

  const [resume, setResume] = useState<{
    fileName: string
    uploadedAt: string
    dataUrl: string | null
  } | null>(null)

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

  const job = useMemo(
    () => jobs.find((j) => j.id === jobId),
    [jobs, jobId],
  )

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { anonymous: false },
  })

  const [msg, setMsg] = useState<string | null>(null)

  const onApply = form.handleSubmit(async (values) => {
    if (!jobId || !job) return
    try {
      await candidateApi.submitApplication(
        jobId,
        values.anonymous,
        resume?.fileName,
      )
      void loadAll()
      setMsg('Application submitted — recruiters receive this instantly.')
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.data) {
        const d = e.response.data as { error?: string }
        setMsg(d.error ?? 'Could not apply')
      } else {
        setMsg(e instanceof Error ? e.message : 'Could not apply')
      }
    }
  })

  if (!job) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Job not found.</p>
        <Button asChild variant="outline">
          <Link to="/candidate/jobs">Back to jobs</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
          <p className="text-sm text-muted-foreground">
            {job.company} · {job.type}
          </p>
        </div>
        <Badge variant="secondary">{job.salaryRange}</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          {job.location}
        </span>
        <Separator orientation="vertical" className="hidden h-4 md:block" />
        <span>Posted {new Date(job.postedAt).toLocaleDateString()}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>About the role</CardTitle>
              <CardDescription>AI-assisted hiring workflow.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
              <p>{job.description}</p>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((sk) => (
                  <Badge key={sk} variant="outline">
                    {sk}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle>Apply</CardTitle>
              <CardDescription>
                Toggle anonymous applications — recruiters still see your resume when
                uploaded, but your name can be masked for screening.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 p-3">
                <div className="space-y-1">
                  <Label htmlFor="anon">Anonymous application</Label>
                  <p className="text-xs text-muted-foreground">
                    Hides identifiable details in the applicant list.
                  </p>
                </div>
                <Switch
                  id="anon"
                  checked={form.watch('anonymous')}
                  onCheckedChange={(v) => form.setValue('anonymous', v)}
                />
              </div>

              <div className="rounded-lg border bg-muted/10 p-3 text-xs text-muted-foreground">
                Resume on file:{' '}
                <span className="font-medium text-foreground">
                  {resume?.fileName ?? 'None — upload in Resume'}
                </span>
              </div>

              <Button className="w-full" type="button" onClick={onApply}>
                Submit application
              </Button>

              {msg && <p className="text-sm text-primary">{msg}</p>}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
