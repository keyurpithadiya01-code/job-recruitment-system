import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeInit } from '@/components/ThemeInit'
import { CandidateLayout } from '@/layouts/CandidateLayout'
import { RecruiterLayout } from '@/layouts/RecruiterLayout'
import { Landing } from '@/pages/Landing'
import { CandidateLogin } from '@/pages/candidate/CandidateLogin'
import { CandidateRegister } from '@/pages/candidate/CandidateRegister'
import { CandidateDashboard } from '@/pages/candidate/CandidateDashboard'
import { CandidateJobs } from '@/pages/candidate/CandidateJobs'
import { CandidateJobDetail } from '@/pages/candidate/CandidateJobDetail'
import { CandidateApplications } from '@/pages/candidate/CandidateApplications'
import { CandidateResume } from '@/pages/candidate/CandidateResume'
import { RecruiterLogin } from '@/pages/recruiter/RecruiterLogin'
import { RecruiterRegister } from '@/pages/recruiter/RecruiterRegister'
import { RecruiterDashboard } from '@/pages/recruiter/RecruiterDashboard'
import { RecruiterJobs } from '@/pages/recruiter/RecruiterJobs'
import { RecruiterPostJob } from '@/pages/recruiter/RecruiterPostJob'
import { RecruiterApplicants } from '@/pages/recruiter/RecruiterApplicants'
import { RecruiterCandidateProfile } from '@/pages/recruiter/RecruiterCandidateProfile'

export default function App() {
  return (
    <BrowserRouter>
      <ThemeInit />
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/candidate/login" element={<CandidateLogin />} />
        <Route path="/candidate/register" element={<CandidateRegister />} />
        <Route path="/candidate" element={<CandidateLayout />}>
          <Route index element={<CandidateDashboard />} />
          <Route path="jobs" element={<CandidateJobs />} />
          <Route path="jobs/:jobId" element={<CandidateJobDetail />} />
          <Route path="applications" element={<CandidateApplications />} />
          <Route path="resume" element={<CandidateResume />} />
        </Route>

        <Route path="/recruiter/login" element={<RecruiterLogin />} />
        <Route path="/recruiter/register" element={<RecruiterRegister />} />
        <Route path="/recruiter" element={<RecruiterLayout />}>
          <Route index element={<RecruiterDashboard />} />
          <Route path="jobs" element={<RecruiterJobs />} />
          <Route path="post" element={<RecruiterPostJob />} />
          <Route path="applicants" element={<RecruiterApplicants />} />
          <Route path="applicants/:applicationId" element={<RecruiterCandidateProfile />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
