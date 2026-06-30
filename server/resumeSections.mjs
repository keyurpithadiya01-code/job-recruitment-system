import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const pdfParse = require('pdf-parse')
const mammoth = require('mammoth')

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'this',
  'that',
  'your',
  'our',
  'are',
  'was',
  'has',
  'have',
  'been',
  'will',
  'can',
  'any',
  'all',
  'may',
  'not',
  'but',
  'you',
  'her',
  'his',
  'she',
  'him',
  'its',
  'per',
  'via',
])

/** Matches common resume section headings (single line). */
const HEADER_REGEXES = [
  /^(summary|professional summary|profile|objective|about(\s+me)?)\s*:?$/i,
  /^(work experience|experience|employment|professional experience|career(\s+history)?|work history)\s*:?$/i,
  /^(education|academic|qualifications)\s*:?$/i,
  /^(skills|technical skills|core competencies|technologies|tools|expertise|key skills)\s*:?$/i,
  /^(projects?|key projects|selected projects)\s*:?$/i,
  /^(certifications?|licenses|certificates)\s*:?$/i,
  /^(awards?|honors?|achievements)\s*:?$/i,
  /^(publications?)\s*:?$/i,
  /^(references?)\s*:?$/i,
  /^(contact)\s*:?$/i,
  /^(volunteer|volunteering)\s*:?$/i,
  /^(languages?)\s*:?$/i,
  /^(interests?|activities)\s*:?$/i,
]

export function bufferFromPdfDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null
  const parts = dataUrl.split(';base64,')
  if (parts.length !== 2) return null
  try {
    return Buffer.from(parts[1], 'base64')
  } catch {
    return null
  }
}

export function bufferFromDocxDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null
  const parts = dataUrl.split(';base64,')
  if (parts.length !== 2) return null
  try {
    return Buffer.from(parts[1], 'base64')
  } catch {
    return null
  }
}

export async function extractPdfText(buffer) {
  if (!buffer || buffer.length < 10) return ''
  const data = await pdfParse(buffer)
  return typeof data.text === 'string' ? data.text : ''
}

export async function extractDocxText(buffer) {
  if (!buffer || buffer.length < 10) return ''
  const res = await mammoth.extractRawText({ buffer })
  return typeof res?.value === 'string' ? res.value : ''
}

function isLikelySectionHeader(line) {
  const t = line.trim()
  if (t.length < 2 || t.length > 90) return false
  if (HEADER_REGEXES.some((re) => re.test(t))) return true
  if (t.length >= 4 && t.length <= 55 && t === t.toUpperCase()) {
    if (/^[A-Z0-9\s&/\-|]+$/.test(t)) return true
  }
  if (t.length < 45 && /^[A-Za-z][A-Za-z\s]{2,38}:$/.test(t)) return true
  return false
}

function normalizeHeader(line) {
  return line.replace(/:\s*$/, '').trim() || 'Section'
}

export function extractKeywords(text) {
  const raw = text.toLowerCase().match(/[a-z][a-z0-9+.#]{1,}/gi) || []
  const freq = new Map()
  for (const w of raw) {
    const word = w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '')
    if (word.length < 3 || STOPWORDS.has(word)) continue
    freq.set(word, (freq.get(word) || 0) + 1)
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([w]) => w)
}

export function parseResumeSections(fullText) {
  const normalized = String(fullText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length === 0) {
    return []
  }

  const sections = []
  let currentTitle = 'General'
  let currentLines = []

  function flush() {
    const content = currentLines.join('\n').trim()
    if (!content) return
    const id = `sec-${sections.length}`
    const keywords = extractKeywords(content)
    sections.push({
      id,
      title: currentTitle,
      content,
      keywords,
    })
  }

  for (const line of lines) {
    if (isLikelySectionHeader(line)) {
      flush()
      currentTitle = normalizeHeader(line)
      currentLines = []
    } else {
      currentLines.push(line)
    }
  }
  flush()

  if (sections.length === 0) {
    const content = lines.join('\n').trim()
    if (!content) return []
    return [
      {
        id: 'sec-0',
        title: 'Resume',
        content,
        keywords: extractKeywords(content),
      },
    ]
  }

  return sections
}

/**
 * Full pipeline: PDF buffer → text → sections + keywords.
 */
export async function analyzeResumePdf(dataUrl) {
  const buf = bufferFromPdfDataUrl(dataUrl)
  if (!buf) {
    return { text: '', sections: [] }
  }
  try {
    const text = await extractPdfText(buf)
    const sections = parseResumeSections(text)
    return { text, sections }
  } catch (e) {
    console.error('[resume] PDF parse failed:', e.message)
    return { text: '', sections: [] }
  }
}

export async function analyzeResumeDocx(dataUrl) {
  const buf = bufferFromDocxDataUrl(dataUrl)
  if (!buf) {
    return { text: '', sections: [] }
  }
  try {
    const text = await extractDocxText(buf)
    const sections = parseResumeSections(text)
    return { text, sections }
  } catch (e) {
    console.error('[resume] DOCX parse failed:', e.message)
    return { text: '', sections: [] }
  }
}
