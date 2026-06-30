import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import { useRecruiterAuthStore } from '@/store/recruiterAuthStore'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { recruiterApi } from '@/services/api'

export function RecruiterJobs() {
  const jobs = useRecruiterDataStore((s) => s.jobs)
  const loadAll = useRecruiterDataStore((s) => s.loadAll)
  const [tab, setTab] = useState<'open' | 'history'>('open')
  const recruiter = useRecruiterAuthStore((s) => s.user)
  const myJobs = recruiter
    ? jobs.filter((j) => j.recruiterId === recruiter.id)
    : jobs

  const filteredJobs = myJobs.filter((j) => 
    tab === 'open' ? (!j.status || j.status === 'open') : (j.status === 'closed' || j.status === 'deleted')
  )

  const onDelete = async (jobId: string) => {
    const ok = window.confirm('Delete this job? This will soft delete it and keep its history.')
    if (!ok) return
    await recruiterApi.deleteJob(jobId)
    void loadAll()
  }

  const onToggleStatus = async (jobId: string, currentStatus: string) => {
    const nextStatus = (!currentStatus || currentStatus === 'open') ? 'closed' : 'open'
    await recruiterApi.updateJob(jobId, { status: nextStatus } as any)
    void loadAll()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
          <p className="text-sm text-muted-foreground">
            Roles visible to candidates on the shared mock job board.
          </p>
        </div>
        <div className="flex gap-3 items-center">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-[200px]">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="open">Active</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button asChild className="bg-emerald-600 hover:bg-emerald-600/90">
            <Link to="/recruiter/post">Post job</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredJobs.map((job, i) => (
          <motion.div
            key={job.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <Card className="border-emerald-500/10">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-lg">{job.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {job.company} · {job.type}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="secondary">{job.salaryRange}</Badge>
                    {(job.status === 'closed' || job.status === 'deleted') && (
                      <Badge variant="warning" className="opacity-80">
                        {job.status.toUpperCase()}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={job.status === 'deleted'}
                  >
                    <Link to={`/recruiter/post?edit=${job.id}`}>Edit</Link>
                  </Button>
                  {job.status !== 'deleted' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => void onToggleStatus(job.id, job.status || 'open')}
                    >
                      {job.status === 'closed' ? 'Reopen' : 'Close'}
                    </Button>
                  )}
                  {job.status !== 'deleted' && (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                      onClick={() => void onDelete(job.id)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location}
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {job.description}
                </p>
                <Button asChild variant="outline" className="w-full">
                  <Link to={`/recruiter/applicants?job=${job.id}`}>
                    View applicants
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
