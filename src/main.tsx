import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useCandidateAuthStore } from '@/store/candidateAuthStore'
import { useRecruiterAuthStore } from '@/store/recruiterAuthStore'

useCandidateAuthStore.getState().hydrate()
useRecruiterAuthStore.getState().hydrate()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
