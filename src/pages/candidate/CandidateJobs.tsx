import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { MapPin, Search } from 'lucide-react'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function CandidateJobs() {
  const jobs = useCandidateDataStore((s) => s.jobs)
  const resume = useCandidateDataStore((s) => s.resume)
  const [q, setQ] = useState('')
  const [jobType, setJobType] = useState('all')
  const [location, setLocation] = useState('all')
  const [salary, setSalary] = useState('all')
  const [tab, setTab] = useState('recent')

  const locations = useMemo(() => Array.from(new Set(jobs.map((j) => j.location))).sort(), [jobs])
  const salaries = useMemo(() => Array.from(new Set(jobs.map((j) => j.salaryRange))).sort(), [jobs])

  const candidateKeywords = useMemo(() => {
    if (!resume) return []
    return resume.sections.flatMap((s) => s.keywords).map((k) => k.toLowerCase())
  }, [resume])

  const resumeText = useMemo(() => {
    if (!resume) return ''
    return resume.sections.map((s) => s.content).join(' ').toLowerCase()
  }, [resume])

  const filteredAndSorted = useMemo(() => {
    let result = jobs
    
    if (jobType !== 'all') {
      result = result.filter((j) => j.type === jobType)
    }
    if (location !== 'all') {
      result = result.filter((j) => j.location === location)
    }
    if (salary !== 'all') {
      result = result.filter((j) => j.salaryRange === salary)
    }

    const s = q.trim().toLowerCase()
    if (s) {
      result = result.filter(
        (j) =>
          j.title.toLowerCase().includes(s) ||
          j.company.toLowerCase().includes(s) ||
          j.skills.some((k) => k.toLowerCase().includes(s)),
      )
    }

    const jobsWithScore = result.map((j) => {
      const score = j.skills.filter((sk) => {
        const lowerSk = sk.trim().toLowerCase()
        if (!lowerSk) return false
        
        // Check 1: Direct substring match in the entire resume text
        if (resumeText.includes(lowerSk)) return true
        
        // Check 2: Unigram intersection (fallback for long skills)
        const skillWords = lowerSk.match(/[a-z0-9]+/g) || []
        return skillWords.some(sw => candidateKeywords.includes(sw))
      }).length
      return { ...j, matchScore: score }
    })

    if (tab === 'recommended') {
      if (resumeText.length === 0) return []
      return jobsWithScore
        .filter((j) => j.matchScore !== undefined && j.matchScore > 0)
        .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
    }

    return jobsWithScore
  }, [jobs, q, jobType, location, salary, tab, candidateKeywords, resumeText, resume])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
        <p className="text-sm text-muted-foreground">
          Search and open a role — applications sync to recruiters in real time.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="relative w-full max-w-xl">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, company, or skill…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <div className="w-40">
              <Select value={jobType} onValueChange={setJobType}>
                <SelectTrigger>
                  <SelectValue placeholder="Job Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="full-time">Full-time</SelectItem>
                  <SelectItem value="part-time">Part-time</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-40">
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger>
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Select value={salary} onValueChange={setSalary}>
                <SelectTrigger>
                  <SelectValue placeholder="Salary" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Salary</SelectItem>
                  {salaries.map((sal) => (
                    <SelectItem key={sal} value={sal}>{sal}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {resume && (
            <Tabs value={tab} onValueChange={setTab} className="h-10">
              <TabsList className="h-10">
                <TabsTrigger value="recent">Recent</TabsTrigger>
                <TabsTrigger value="recommended">Recommended ✦</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
        </div>
      </div>

      {filteredAndSorted.length === 0 && tab === 'recommended' ? (
        <div className="text-center p-8 border rounded-lg bg-muted/20">
          <p className="text-muted-foreground">
            {!resume
              ? "Please upload a resume with skills first to see recommendations." 
              : resumeText.length === 0
              ? `We couldn't extract any readable text from your uploaded resume (${resume.fileName}). Make sure it is a text-based PDF or DOCX file!`
              : "No current jobs strictly match the skills in your resume. Check back later or adjust the filters!"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredAndSorted.map((job, i) => (
            <motion.div
            key={job.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <Card className="h-full">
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
                    {tab === 'recommended' && job.matchScore !== undefined && (
                      <Badge 
                        variant={job.matchScore > 0 ? 'success' : 'outline'} 
                        className="whitespace-nowrap"
                      >
                        {job.matchScore > 0 ? `${job.matchScore} match${job.matchScore !== 1 ? 'es' : ''}` : 'No matches'}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location}
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {job.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((sk) => {
                    const lowerSk = sk.trim().toLowerCase()
                    const skillWords = lowerSk.match(/[a-z0-9]+/g) || []
                    const isMatch = resumeText.includes(lowerSk) || skillWords.some(sw => candidateKeywords.includes(sw))
                    return (
                      <span
                        key={sk}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px]",
                          isMatch 
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-medium" 
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {sk}
                      </span>
                    )
                  })}
                </div>
                <Button asChild className="w-full">
                  <Link to={`/candidate/jobs/${job.id}`}>View & apply</Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
      )}
    </div>
  )
}
