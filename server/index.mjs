import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { connectDb } from './db.mjs'
import { User, Job, Application, Notification, Resume } from './models.mjs'
import {
  signToken,
  authMiddleware,
  verifyPassword,
  parsePayload,
  hashPassword,
} from './auth.mjs'
import { seedDatabase } from './seed.mjs'
import { analyzeResumeDocx, analyzeResumePdf, extractKeywords } from './resumeSections.mjs'
import { generateAndPersistRejectionFeedback } from './rejectionFeedbackService.mjs'
import { getRequiredExperienceFromJob } from './jobRequirements.mjs'

const PORT = Number(process.env.PORT) || 4000
const MONGODB_URI =
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/talentflow'

function jobToJson(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    company: doc.company,
    location: doc.location,
    type: doc.type,
    salaryRange: doc.salaryRange,
    description: doc.description,
    skills: doc.skills ?? [],
    status: doc.status ?? 'open',
    postedAt: doc.postedAt.toISOString(),
    recruiterId: doc.recruiterId.toString(),
  }
}

function applicationToJson(doc) {
  return {
    id: doc._id.toString(),
    jobId: doc.jobId.toString(),
    candidateId: doc.candidateId.toString(),
    candidateName: doc.candidateName,
    candidateEmail: doc.candidateEmail,
    status: doc.status,
    anonymous: doc.anonymous,
    appliedAt: doc.appliedAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    resumeFileName: doc.resumeFileName,
    aiFeedback: doc.aiFeedback,
    aiFeedbackStatus: doc.aiFeedbackStatus ?? null,
    aiFeedbackGeneratedAt: doc.aiFeedbackGeneratedAt
      ? doc.aiFeedbackGeneratedAt.toISOString()
      : null,
    aiMatchScore: doc.aiMatchScore ?? null,
    aiMissingSkills: doc.aiMissingSkills ?? [],
  }
}

function notificationToJson(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    body: doc.body,
    createdAt: doc.createdAt.toISOString(),
    read: doc.read,
    audience: doc.audience,
    userId: doc.userId.toString(),
    jobId: doc.jobId ? doc.jobId.toString() : undefined,
    applicationId: doc.applicationId ? doc.applicationId.toString() : undefined,
  }
}

/** @type {import('socket.io').Server | null} */
let io = null

function emitEvent(event, payload) {
  io?.emit(event, payload)
}

const app = express()
app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '25mb' }))

function loginHandler(role) {
  return async (req, res) => {
    try {
      const { email, password } = req.body ?? {}
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' })
      }
      const user = await User.findOne({ email: String(email).toLowerCase() })
      if (!user || user.role !== role) {
        return res.status(401).json({ error: 'Invalid credentials' })
      }
      const ok = await verifyPassword(password, user.passwordHash)
      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' })
      }
      const token = signToken(user)
      const out =
        role === 'candidate'
          ? {
              token,
              user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                role: 'candidate',
              },
            }
          : {
              token,
              user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                company: user.company ?? 'Company',
                role: 'recruiter',
              },
            }
      res.json(out)
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Login failed' })
    }
  }
}

app.post('/api/auth/candidate/login', loginHandler('candidate'))
app.post('/api/auth/recruiter/login', loginHandler('recruiter'))

function registerHandler(role) {
  return async (req, res) => {
    try {
      const body = req.body ?? {}
      const email = String(body.email ?? '')
        .toLowerCase()
        .trim()
      const password = body.password
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' })
      }
      if (password.length < 4) {
        return res
          .status(400)
          .json({ error: 'Password must be at least 4 characters' })
      }

      const existing = await User.findOne({ email })
      if (existing) {
        return res
          .status(409)
          .json({ error: 'An account with this email already exists' })
      }

      if (role === 'candidate') {
        const name =
          String(body.name ?? '')
            .trim() || email.split('@')[0]
        const user = await User.create({
          email,
          passwordHash: await hashPassword(password),
          role: 'candidate',
          name,
        })
        const token = signToken(user)
        return res.status(201).json({
          token,
          user: {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: 'candidate',
          },
        })
      }

      const name =
        String(body.name ?? '')
          .trim() || email.split('@')[0]
      const company =
        String(body.company ?? '')
          .trim() || 'My company'
      const user = await User.create({
        email,
        passwordHash: await hashPassword(password),
        role: 'recruiter',
        name,
        company,
      })
      const token = signToken(user)
      return res.status(201).json({
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          company: user.company,
          role: 'recruiter',
        },
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Registration failed' })
    }
  }
}

app.post('/api/auth/candidate/register', registerHandler('candidate'))
app.post('/api/auth/recruiter/register', registerHandler('recruiter'))

app.get('/api/jobs', async (_req, res) => {
  try {
    const jobs = await Job.find({ status: 'open' }).sort({ postedAt: -1 }).lean()
    res.json(jobs.map((j) => jobToJson(j)))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to list jobs' })
  }
})

app.get('/api/recruiter/jobs', authMiddleware('recruiter'), async (req, res) => {
  try {
    const jobs = await Job.find({ recruiterId: req.auth.sub }).sort({ postedAt: -1 }).lean()
    res.json(jobs.map((j) => jobToJson(j)))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to list jobs' })
  }
})

app.get('/api/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).lean()
    if (!job) return res.status(404).json({ error: 'Not found' })
    res.json(jobToJson(job))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to load job' })
  }
})

app.get(
  '/api/candidate/applications',
  authMiddleware('candidate'),
  async (req, res) => {
    try {
      const list = await Application.find({ candidateId: req.auth.sub })
        .sort({ updatedAt: -1 })
        .lean()
      res.json(list.map((a) => applicationToJson(a)))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed' })
    }
  },
)

app.get(
  '/api/candidate/notifications',
  authMiddleware('candidate'),
  async (req, res) => {
    try {
      const list = await Notification.find({
        audience: 'candidate',
        userId: req.auth.sub,
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
      res.json(list.map((n) => notificationToJson(n)))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed' })
    }
  },
)

function resumeToClient(r) {
  if (!r) return null
  return {
    fileName: r.fileName,
    uploadedAt: r.uploadedAt.toISOString(),
    dataUrl: r.dataUrl ?? null,
    sections: (r.sections ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      content: s.content,
      keywords: s.keywords ?? [],
    })),
    extractedTextLength: r.extractedTextLength ?? 0,
  }
}

app.get('/api/candidate/resume', authMiddleware('candidate'), async (req, res) => {
  try {
    const r = await Resume.findOne({ candidateId: req.auth.sub }).lean()
    if (!r) return res.json(null)
    res.json(resumeToClient(r))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed' })
  }
})

app.put('/api/candidate/resume', authMiddleware('candidate'), async (req, res) => {
  try {
    const { fileName, dataUrl, fallbackText } = req.body ?? {}
    if (!fileName) return res.status(400).json({ error: 'fileName required' })

    let sections = []
    let extractedTextLength = 0
    if (dataUrl) {
      const lower = String(fileName).toLowerCase()
      const parseFn = lower.endsWith('.docx') ? analyzeResumeDocx : analyzeResumePdf
      const { text, sections: parsed } = await parseFn(dataUrl)
      sections = parsed
      extractedTextLength += text.length
    }

    if (fallbackText?.trim()) {
      sections.push({
        id: `sec-manual-${Date.now()}`,
        title: 'Manually Entered Skills',
        content: fallbackText.trim(),
        keywords: extractKeywords(fallbackText.trim())
      })
      extractedTextLength += fallbackText.trim().length
    }

    await Resume.findOneAndUpdate(
      { candidateId: req.auth.sub },
      {
        candidateId: req.auth.sub,
        fileName,
        dataUrl: dataUrl ?? null,
        uploadedAt: new Date(),
        sections,
        extractedTextLength,
      },
      { upsert: true, new: true },
    )
    emitEvent('resume_updated', { candidateId: req.auth.sub })
    res.json({ ok: true })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed' })
  }
})

app.post(
  '/api/candidate/applications',
  authMiddleware('candidate'),
  async (req, res) => {
    try {
      const { jobId, anonymous, resumeFileName } = req.body ?? {}
      if (!jobId) return res.status(400).json({ error: 'jobId required' })

      const job = await Job.findById(jobId).lean()
      if (!job) return res.status(404).json({ error: 'Job not found' })

      const candidate = await User.findById(req.auth.sub).lean()
      if (!candidate) return res.status(404).json({ error: 'User not found' })

      const existing = await Application.findOne({
        jobId,
        candidateId: req.auth.sub,
      })
      if (existing) {
        return res.status(409).json({ error: 'Already applied to this job' })
      }

      const anon = Boolean(anonymous)
      const application = await Application.create({
        jobId,
        candidateId: req.auth.sub,
        candidateName: anon ? 'Anonymous Candidate' : candidate.name,
        candidateEmail: anon ? 'hidden@anonymous.local' : candidate.email,
        status: 'applied',
        anonymous: anon,
        appliedAt: new Date(),
        updatedAt: new Date(),
        resumeFileName,
      })

      const appJson = applicationToJson(application.toObject())
      const jobJson = jobToJson(job)

      emitEvent('application_submitted', { application: appJson, job: jobJson })

      const notifRec = await Notification.create({
        userId: job.recruiterId,
        audience: 'recruiter',
        title: 'New application',
        body: `${appJson.candidateName} applied to ${job.title}`,
        read: false,
        jobId: job._id,
        applicationId: application._id,
      })
      emitEvent('notification_sent', {
        notification: notificationToJson(notifRec.toObject()),
        targetRole: 'recruiter',
      })

      const notifCand = await Notification.create({
        userId: req.auth.sub,
        audience: 'candidate',
        title: 'Application sent',
        body: `You applied to ${job.title} at ${job.company}`,
        read: false,
        jobId: job._id,
        applicationId: application._id,
      })
      emitEvent('notification_sent', {
        notification: notificationToJson(notifCand.toObject()),
        targetRole: 'candidate',
        candidateId: req.auth.sub,
      })

      res.status(201).json(appJson)
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to submit application' })
    }
  },
)

app.get(
  '/api/recruiter/applications',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const jobs = await Job.find({ recruiterId: req.auth.sub }).select('_id').lean()
      const jobIds = jobs.map((j) => j._id)
      const list = await Application.find({ jobId: { $in: jobIds } })
        .sort({ updatedAt: -1 })
        .lean()
      res.json(list.map((a) => applicationToJson(a)))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed' })
    }
  },
)

app.get(
  '/api/recruiter/applications/:id',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const appDoc = await Application.findById(req.params.id).lean()
      if (!appDoc) return res.status(404).json({ error: 'Not found' })
      const job = await Job.findById(appDoc.jobId).lean()
      if (!job || job.recruiterId.toString() !== req.auth.sub) {
        return res.status(403).json({ error: 'Forbidden' })
      }
      const resume = await Resume.findOne({
        candidateId: appDoc.candidateId,
      }).lean()
      res.json({
        application: applicationToJson(appDoc),
        job: jobToJson(job),
        resume: resumeToClient(resume),
      })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed' })
    }
  },
)

app.get(
  '/api/recruiter/notifications',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const list = await Notification.find({
        audience: 'recruiter',
        userId: req.auth.sub,
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
      res.json(list.map((n) => notificationToJson(n)))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed' })
    }
  },
)

app.post('/api/recruiter/jobs', authMiddleware('recruiter'), async (req, res) => {
  try {
    const b = req.body ?? {}
    const jobExp = getRequiredExperienceFromJob({ description: b.description })
    const recruiterDoc = await User.findById(req.auth.sub).lean()
    const lockedCompany = recruiterDoc?.company ?? b.company ?? 'My company'
    const job = await Job.create({
      recruiterId: req.auth.sub,
      title: b.title,
      company: lockedCompany,
      location: b.location,
      type: b.type,
      salaryRange: b.salaryRange,
      description: b.description,
      skills: Array.isArray(b.skills) ? b.skills : [],
      requiredExperience: jobExp.requiredExperienceLabel ?? '',
      requiredExperienceYears: jobExp.requiredExperienceYears ?? null,
      postedAt: new Date(),
    })
    res.status(201).json(jobToJson(job.toObject()))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to create job' })
  }
})

app.patch(
  '/api/recruiter/jobs/:id',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const b = req.body ?? {}
      const jobDoc = await Job.findById(req.params.id)
      if (!jobDoc) return res.status(404).json({ error: 'Not found' })
      if (jobDoc.recruiterId.toString() !== req.auth.sub) {
        return res.status(403).json({ error: 'Forbidden' })
      }

      const recruiterDoc = await User.findById(req.auth.sub).lean()
      const lockedCompany = recruiterDoc?.company ?? jobDoc.company

      const oldSkills = Array.isArray(jobDoc.skills) ? [...jobDoc.skills] : []
      const oldSkillsKey = JSON.stringify(
        [...new Set(oldSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean))].sort(),
      )
      const oldRequiredExperienceYears = jobDoc.requiredExperienceYears
      const oldRequiredExperience = jobDoc.requiredExperience

      // Partial update (keep existing values when fields are missing).
      const nextTitle = typeof b.title === 'string' ? b.title : jobDoc.title
      const nextLocation =
        typeof b.location === 'string' ? b.location : jobDoc.location
      const nextType = b.type ?? jobDoc.type
      const nextSalaryRange =
        typeof b.salaryRange === 'string' ? b.salaryRange : jobDoc.salaryRange
      // Description can be edited. It is NOT treated as required skills for matching.
      const nextDescription =
        typeof b.description === 'string' ? b.description : jobDoc.description
      const nextSkills = Array.isArray(b.skills) ? b.skills : jobDoc.skills
      const nextStatus = typeof b.status === 'string' ? b.status : jobDoc.status

      const jobExp = getRequiredExperienceFromJob({ description: nextDescription })

      jobDoc.title = nextTitle
      jobDoc.company = lockedCompany
      jobDoc.location = nextLocation
      jobDoc.type = nextType
      jobDoc.salaryRange = nextSalaryRange
      jobDoc.description = nextDescription
      jobDoc.skills = nextSkills
      jobDoc.status = nextStatus
      jobDoc.requiredExperience = jobExp.requiredExperienceLabel ?? ''
      jobDoc.requiredExperienceYears = jobExp.requiredExperienceYears ?? null

      await jobDoc.save()

      const nextSkillsKey = JSON.stringify(
        [...new Set((nextSkills ?? []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))].sort(),
      )
      const skillsChanged = oldSkillsKey !== nextSkillsKey
      const requiredExperienceChanged =
        oldRequiredExperienceYears !== jobDoc.requiredExperienceYears ||
        oldRequiredExperience !== jobDoc.requiredExperience

      const shouldRegenerate =
        skillsChanged || requiredExperienceChanged

      if (shouldRegenerate) {
        const rejectedApps = await Application.find({
          jobId: jobDoc._id,
          status: 'rejected',
        })
          .select('_id')
          .lean()

        if (rejectedApps.length > 0) {
          void Promise.allSettled(
            rejectedApps.map((a) =>
              generateAndPersistRejectionFeedback(a._id, {
                force: true,
                regenerationReason: 'job_update',
              }).then(async (result) => {
                if (!result?.candidateId) return
                const notif = await Notification.create({
                  userId: result.candidateId,
                  audience: 'candidate',
                  title: 'AI feedback updated',
                  body: `Updated AI feedback for ${result.jobTitle}`,
                  read: false,
                  jobId: result.jobId,
                  applicationId: result.applicationId,
                })
                emitEvent('notification_sent', {
                  notification: notificationToJson(notif.toObject()),
                  targetRole: 'candidate',
                  candidateId: String(result.candidateId),
                })
              }),
            ),
          ).then(() => {
            emitEvent('status_updated', { application: null, job: null })
          })
        }
      }

      return res.json(jobToJson(jobDoc.toObject()))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to update job' })
    }
  },
)

app.delete(
  '/api/recruiter/jobs/:id',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const jobDoc = await Job.findById(req.params.id)
      if (!jobDoc) return res.status(404).json({ error: 'Not found' })
      if (jobDoc.recruiterId.toString() !== req.auth.sub) {
        return res.status(403).json({ error: 'Forbidden' })
      }

      // Soft-delete the job, keeping applications for recruiter job history
      jobDoc.status = 'deleted'
      await jobDoc.save()

      res.json({ ok: true })
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to delete job' })
    }
  },
)

app.patch(
  '/api/recruiter/applications/:id/status',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const { status } = req.body ?? {}
      if (!status) return res.status(400).json({ error: 'status required' })

      const appDoc = await Application.findById(req.params.id)
      if (!appDoc) return res.status(404).json({ error: 'Not found' })

      const job = await Job.findById(appDoc.jobId).lean()
      if (!job || job.recruiterId.toString() !== req.auth.sub) {
        return res.status(403).json({ error: 'Forbidden' })
      }

      const previouslyRejected = appDoc.status === 'rejected'
      const nowRejected = status === 'rejected'
      const aiAlreadyReady = Boolean(appDoc.aiFeedbackGeneratedAt)

      // Fast path: respond immediately with a placeholder, then generate feedback in background.
      if (nowRejected && !previouslyRejected && !aiAlreadyReady) {
        appDoc.aiFeedbackStatus = 'pending'
        appDoc.aiFeedback = 'Generating AI feedback...'
      }

      appDoc.status = status
      appDoc.updatedAt = new Date()
      await appDoc.save()

      const updated = applicationToJson(appDoc.toObject())
      const jobJson = jobToJson(job)

      emitEvent('status_updated', { application: updated, job: jobJson })

      const notif = await Notification.create({
        userId: appDoc.candidateId,
        audience: 'candidate',
        title: 'Application status updated',
        body: `${job.title}: ${String(status).replace(/^\w/, (c) => c.toUpperCase())}`,
        read: false,
        jobId: appDoc.jobId,
        applicationId: appDoc._id,
      })
      emitEvent('notification_sent', {
        notification: notificationToJson(notif.toObject()),
        targetRole: 'candidate',
        candidateId: appDoc.candidateId.toString(),
      })

      if (nowRejected && !previouslyRejected && !aiAlreadyReady) {
        void generateAndPersistRejectionFeedback(appDoc._id)
          .then(() => {
            emitEvent('status_updated', { application: null, job: null })
          })
          .catch((e) => {
            console.error('[ai] feedback generation failed:', e)
            emitEvent('status_updated', { application: null, job: null })
          })
      }

      res.json(updated)
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to update' })
    }
  },
)

// Internal endpoint for manual testing / QA:
// Triggers AI feedback generation for an already-rejected application.
app.post(
  '/api/ai/applications/:id/rejection-feedback',
  authMiddleware('recruiter'),
  async (req, res) => {
    try {
      const appDoc = await Application.findById(req.params.id).lean()
      if (!appDoc) return res.status(404).json({ error: 'Not found' })
      if (appDoc.status !== 'rejected') {
        return res.status(400).json({ error: 'Application must be rejected' })
      }
      await generateAndPersistRejectionFeedback(appDoc._id)
      const updated = await Application.findById(appDoc._id).lean()
      if (!updated) return res.status(500).json({ error: 'Update failed' })
      return res.json(applicationToJson(updated))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Failed to generate feedback' })
    }
  },
)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mongo: 'connected' })
})

const httpServer = createServer(app)

io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
})

io.use((socket, next) => {
  const token = socket.handshake.auth?.token
  const p = parsePayload(token)
  if (!p || !p.sub || !p.exp || p.exp < Date.now()) {
    return next(new Error('Unauthorized'))
  }
  socket.userId = p.sub
  socket.userRole = p.role
  next()
})

io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`)
  socket.join(`role:${socket.userRole}`)
})

async function main() {
  await connectDb(MONGODB_URI)
  await seedDatabase()
  httpServer.listen(PORT, () => {
    console.log(`[server] API + Socket.io http://localhost:${PORT}`)
    console.log(`[server] MongoDB: ${MONGODB_URI}`)
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
