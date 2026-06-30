import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['candidate', 'recruiter'], required: true },
  name: { type: String, required: true },
  company: { type: String },
})

export const User = mongoose.model('User', userSchema)

const jobSchema = new mongoose.Schema({
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: { type: String, required: true },
  type: {
    type: String,
    enum: ['full-time', 'contract', 'part-time'],
    required: true,
  },
  salaryRange: { type: String, required: true },
  description: { type: String, required: true },
  skills: [{ type: String }],
  // Status of the job
  status: {
    type: String,
    enum: ['open', 'closed', 'deleted'],
    default: 'open',
  },
  // Extracted from `description` at job creation time (or on-demand during AI feedback).
  // If parsing fails, fields may be empty/null.
  requiredExperience: { type: String, default: '' },
  requiredExperienceYears: { type: Number, default: null },
  postedAt: { type: Date, default: Date.now },
})

export const Job = mongoose.model('Job', jobSchema)

const applicationSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true,
  },
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  candidateName: { type: String, required: true },
  candidateEmail: { type: String, required: true },
  status: {
    type: String,
    enum: [
      'applied',
      'screening',
      'shortlisted',
      'interview',
      'hired',
      'rejected',
    ],
    default: 'applied',
  },
  anonymous: { type: Boolean, default: false },
  appliedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  resumeFileName: { type: String },
  // AI-generated rejection feedback.
  aiFeedback: { type: String },
  aiFeedbackStatus: {
    type: String,
    enum: ['pending', 'ready', 'failed'],
    default: null,
  },
  aiFeedbackGeneratedAt: { type: Date, default: null },
  aiMatchScore: { type: Number, default: null },
  aiMissingSkills: { type: [String], default: [] },
})

export const Application = mongoose.model('Application', applicationSchema)

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    default: null,
  },
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    default: null,
  },
  audience: { type: String, enum: ['candidate', 'recruiter'], required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
})

export const Notification = mongoose.model('Notification', notificationSchema)

const resumeSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    keywords: [{ type: String }],
  },
  { _id: false },
)

const resumeSchema = new mongoose.Schema({
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    unique: true,
    required: true,
  },
  fileName: { type: String, required: true },
  dataUrl: { type: String },
  uploadedAt: { type: Date, default: Date.now },
  sections: { type: [resumeSectionSchema], default: [] },
  extractedTextLength: { type: Number, default: 0 },
})

export const Resume = mongoose.model('Resume', resumeSchema)
