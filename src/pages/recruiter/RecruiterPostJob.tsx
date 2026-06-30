import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import type { Job } from '@/types'
import { recruiterApi } from '@/services/api'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import { useRecruiterAuthStore } from '@/store/recruiterAuthStore'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'

const schema = z.object({
  title: z.string().min(3),
  location: z.string().min(2),
  type: z.enum(['full-time', 'contract', 'part-time']),
  salaryRange: z.string().min(2),
  // Allow shorter text during edits so the form doesn't block publishing.
  description: z.string().min(1),
  skills: z.string().min(1),
})

type FormValues = z.infer<typeof schema>

function formatSalaryRangeInput(input: string) {
  const raw = String(input ?? '').trim()
  if (!raw) return raw

  // If user already provided formatted currency, keep as-is.
  if (/[kK$]/.test(raw)) return raw

  // Accept "150-185" or "150 – 185"
  const m = raw.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/)
  if (m) {
    let a = Number(m[1])
    let b = Number(m[2])
    if (!Number.isFinite(a) || !Number.isFinite(b)) return raw
    // If user entered full amounts (e.g. 150000-185000), convert to k.
    if (a >= 1000) a = Math.round(a / 1000)
    if (b >= 1000) b = Math.round(b / 1000)
    return `$${a}k – $${b}k`
  }

  // Accept "150" -> $150k
  const n = raw.match(/^(\d+(?:\.\d+)?)$/)
  if (n) {
    let x = Number(n[1])
    if (!Number.isFinite(x)) return raw
    if (x >= 1000) x = Math.round(x / 1000)
    return `$${x}k`
  }

  return raw
}

export function RecruiterPostJob() {
  const navigate = useNavigate()
  const loadAll = useRecruiterDataStore((s) => s.loadAll)
  const recruiter = useRecruiterAuthStore((s) => s.user)
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit') ?? undefined

  const company = recruiter?.company ?? 'My company'

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: 'Staff Engineer — Platform',
      location: 'Remote · EU',
      type: 'full-time',
      salaryRange: '$160k – $190k',
      description:
        'Lead reliability and developer experience for our AI hiring platform. Partner with product and ML teams to ship safe, fast workflows.',
      skills: 'TypeScript, React, Node.js, Postgres, Observability',
    },
  })

  useEffect(() => {
    let cancelled = false
    if (!editId) return
    ;(async () => {
      try {
        const job = await recruiterApi.getJob(editId)
        if (cancelled || !job) return
        form.reset({
          title: job.title,
          location: job.location,
          type: job.type,
          salaryRange: job.salaryRange,
          description: job.description,
          skills: job.skills.join(', '),
        })
      } catch {
        // If edit job load fails, keep defaults.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [editId, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const skills = values.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: Omit<Job, 'id' | 'postedAt'> = {
      title: values.title,
      company,
      location: values.location,
      type: values.type,
      salaryRange: formatSalaryRangeInput(values.salaryRange),
      description: values.description,
      skills,
      recruiterId: '',
      status: 'open',
    }

    if (editId) {
      await recruiterApi.updateJob(editId, payload)
    } else {
      await recruiterApi.createJob(payload)
    }

    void loadAll()
    navigate('/recruiter/jobs')
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Post a job</h1>
        <p className="text-sm text-muted-foreground">
          Creates a listing instantly on the mock board (candidates see it immediately).
        </p>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-emerald-500/15">
          <CardHeader>
            <CardTitle>Job details</CardTitle>
            <CardDescription>
              Uses the recruiter JWT — never touches candidate storage keys.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" {...form.register('title')} />
                {form.formState.errors.title && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <Input id="company" value={company} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" {...form.register('location')} />
              </div>

              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={form.watch('type')}
                  onValueChange={(v) =>
                    form.setValue('type', v as FormValues['type'])
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full-time">Full-time</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="part-time">Part-time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="salaryRange">Salary range</Label>
                <Input id="salaryRange" {...form.register('salaryRange')} />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={6}
                  {...form.register('description')}
                />
                {form.formState.errors.description && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="skills">Skills (press Enter to add)</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.watch('skills')?.split(',').map((tag, i) => tag.trim() ? (
                    <Badge 
                      key={i} 
                      variant="secondary" 
                      className="cursor-pointer hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-colors"
                      onClick={() => {
                        const current = form.getValues('skills').split(',').map(s => s.trim()).filter(Boolean)
                        current.splice(i, 1)
                        form.setValue('skills', current.join(', '))
                      }}
                      title="Click to remove"
                    >
                      {tag.trim()} &times;
                    </Badge>
                  ) : null)}
                </div>
                <Input
                  id="skills_input"
                  placeholder="Type a skill and press Enter..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const input = e.target as HTMLInputElement
                      const val = input.value.trim()
                      if (val) {
                        const current = form.getValues('skills').split(',').map(s => s.trim()).filter(Boolean)
                        if (!current.includes(val)) {
                          current.push(val)
                          form.setValue('skills', current.join(', '), { shouldValidate: true })
                        }
                        input.value = ''
                      }
                    }
                  }}
                />
                <input type="hidden" {...form.register('skills')} />
                {form.formState.errors.skills && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.skills.message}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-600/90"
                >
                  Publish job
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
