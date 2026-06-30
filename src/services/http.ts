import axios, { type AxiosInstance } from 'axios'
import { STORAGE } from '@/services/storageKeys'

const baseURL =
  import.meta.env.VITE_API_URL != null && import.meta.env.VITE_API_URL !== ''
    ? import.meta.env.VITE_API_URL
    : ''

/** Axios instance for candidate API — only attaches `candidate_token`. */
export const candidateHttp: AxiosInstance = axios.create({
  baseURL,
  timeout: 30000,
})

candidateHttp.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE.CANDIDATE_TOKEN)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/** Axios instance for recruiter API — only attaches `recruiter_token`. */
export const recruiterHttp: AxiosInstance = axios.create({
  baseURL,
  timeout: 30000,
})

recruiterHttp.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE.RECRUITER_TOKEN)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
