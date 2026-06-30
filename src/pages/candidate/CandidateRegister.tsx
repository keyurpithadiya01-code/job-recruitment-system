import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { useCandidateAuthStore } from '@/store/candidateAuthStore'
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
import { ThemeToggle } from '@/components/ThemeToggle'

const schema = z
  .object({
    name: z.string().min(1, 'Enter your name'),
    email: z.string().email('Enter a valid email'),
    password: z.string().min(4, 'Use at least 4 characters'),
    confirmPassword: z.string().min(4, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

export function CandidateRegister() {
  const navigate = useNavigate()
  const user = useCandidateAuthStore((s) => s.user)
  const register = useCandidateAuthStore((s) => s.register)
  const [apiError, setApiError] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  useEffect(() => {
    if (user) navigate('/candidate', { replace: true })
  }, [user, navigate])

  const onSubmit = form.handleSubmit(async (values) => {
    setApiError(null)
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      navigate('/candidate', { replace: true })
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.data) {
        const d = e.response.data as { error?: string }
        setApiError(d.error ?? 'Could not create account')
      } else {
        setApiError(e instanceof Error ? e.message : 'Could not create account')
      }
    }
  })

  return (
    <div className="relative min-h-dvh bg-gradient-to-br from-slate-50 via-background to-primary/10 dark:from-slate-950 dark:via-background dark:to-primary/10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="mb-8 flex items-center justify-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold">Create candidate account</p>
              <p className="text-xs text-muted-foreground">
                Same email and password work for sign in later.
              </p>
            </div>
          </div>

          <Card className="border-primary/20 shadow-xl">
            <CardHeader>
              <CardTitle>Register</CardTitle>
              <CardDescription>
                Your account is stored in MongoDB. Recruiter sessions stay separate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Full name</Label>
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    {...form.register('name')}
                  />
                  {form.formState.errors.name && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    {...form.register('email')}
                  />
                  {form.formState.errors.email && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    {...form.register('password')}
                  />
                  {form.formState.errors.password && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.password.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-confirm">Confirm password</Label>
                  <Input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    {...form.register('confirmPassword')}
                  />
                  {form.formState.errors.confirmPassword && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>
                {apiError && (
                  <p className="text-sm text-destructive">{apiError}</p>
                )}
                <Button type="submit" className="w-full">
                  Create account
                </Button>
              </form>
              <p className="mt-4 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  to="/candidate/login"
                >
                  Sign in
                </Link>
              </p>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                <Link className="text-primary underline-offset-4 hover:underline" to="/">
                  Back to home
                </Link>
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
