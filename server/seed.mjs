import { User, Job } from './models.mjs'
import { hashPassword } from './auth.mjs'
import { getRequiredExperienceFromJob } from './jobRequirements.mjs'

const DEFAULT_PASSWORD = 'password'

export async function seedDatabase() {
  let candidate = await User.findOne({ email: 'alex@example.com' })
  let recruiter = await User.findOne({ email: 'hr@nimbus.example' })

  if (!candidate) {
    candidate = await User.create({
      email: 'alex@example.com',
      passwordHash: await hashPassword(DEFAULT_PASSWORD),
      role: 'candidate',
      name: 'Alex Rivera',
    })
    console.log('[seed] Created candidate alex@example.com')
  }

  if (!recruiter) {
    recruiter = await User.create({
      email: 'hr@nimbus.example',
      passwordHash: await hashPassword(DEFAULT_PASSWORD),
      role: 'recruiter',
      name: 'Jordan Lee',
      company: 'Nimbus Labs',
    })
    console.log('[seed] Created recruiter hr@nimbus.example')
  }

  const jobCount = await Job.countDocuments()
  if (jobCount === 0 && recruiter) {
    const job1Exp = getRequiredExperienceFromJob({
      description:
        'Build accessible, high-performance React apps. Collaborate with design and ML teams to ship AI-assisted workflows.',
    })
    const job2Exp = getRequiredExperienceFromJob({
      description:
        'Own inference pipelines, observability, and deployment for internal AI services.',
    })
    await Job.insertMany([
      {
        recruiterId: recruiter._id,
        title: 'Senior Frontend Engineer',
        company: 'Nimbus Labs',
        location: 'Remote · US',
        type: 'full-time',
        salaryRange: '$150k – $185k',
        description:
          'Build accessible, high-performance React apps. Collaborate with design and ML teams to ship AI-assisted workflows.',
        skills: ['React', 'TypeScript', 'WebSockets', 'Tailwind'],
        requiredExperience: job1Exp.requiredExperienceLabel ?? '',
        requiredExperienceYears: job1Exp.requiredExperienceYears ?? null,
        postedAt: new Date(Date.now() - 86400000 * 2),
      },
      {
        recruiterId: recruiter._id,
        title: 'ML Platform Engineer',
        company: 'Nimbus Labs',
        location: 'Hybrid · SF',
        type: 'full-time',
        salaryRange: '$170k – $210k',
        description:
          'Own inference pipelines, observability, and deployment for internal AI services.',
        skills: ['Python', 'Kubernetes', 'CUDA', 'gRPC'],
        requiredExperience: job2Exp.requiredExperienceLabel ?? '',
        requiredExperienceYears: job2Exp.requiredExperienceYears ?? null,
        postedAt: new Date(Date.now() - 86400000 * 5),
      },
    ])
    console.log('[seed] Inserted default jobs')
  }
}
