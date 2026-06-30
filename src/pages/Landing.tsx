import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Shield, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ThemeToggle } from '@/components/ThemeToggle'

export function Landing() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-slate-50 via-background to-primary/10 dark:from-slate-950 dark:via-background dark:to-primary/10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent" />
      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">SmartHire</p>
              <p className="text-xs text-muted-foreground">
                Dual-portal recruitment OS
              </p>
            </div>
          </div>
          <ThemeToggle />
        </header>

        <motion.div
          className="mt-16 flex flex-1 flex-col items-center text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
       

          <div className="mt-10 grid w-full max-w-4xl gap-4 md:grid-cols-2">
            <Card className="border-primary/20 bg-card/70 backdrop-blur">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <CardTitle>Candidate portal</CardTitle>
                </div>
                <CardDescription>
                  Upload a resume, apply anonymously, track your pipeline, and get
                  AI feedback when rejected.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="flex-1 min-w-[140px]">
                  <Link to="/candidate/login">
                    Sign in
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" className="flex-1 min-w-[140px]">
                  <Link to="/candidate/register">Create account</Link>
                </Button>
                <Button asChild variant="outline" className="w-full sm:w-auto sm:flex-1">
                  <Link to="/candidate">Dashboard</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-emerald-500/25 bg-card/70 backdrop-blur">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <CardTitle>Recruiter console</CardTitle>
                </div>
                <CardDescription>
                  Post roles, triage applicants, preview resumes, and move candidates
                  through your funnel — updates sync instantly.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="flex-1 min-w-[140px] bg-emerald-600 hover:bg-emerald-600/90">
                  <Link to="/recruiter/login">
                    Sign in
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" className="flex-1 min-w-[140px]">
                  <Link to="/recruiter/register">Create account</Link>
                </Button>
                <Button asChild variant="outline" className="w-full sm:w-auto sm:flex-1">
                  <Link to="/recruiter">Console</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <p className="mt-10 max-w-xl text-xs text-muted-foreground">
            Tip: open both portals in two tabs — log in separately — submit an
            application from Candidate and watch it appear immediately under
            Recruiter Applicants.
          </p>
        </motion.div>
      </div>
    </div>
  )
}
