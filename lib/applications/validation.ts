import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  INTERESTS,
  type Equipment,
  type ExperienceLevel,
} from './options'

export type ApplicationField =
  | 'fullName'
  | 'email'
  | 'whatsapp'
  | 'location'
  | 'experienceLevel'
  | 'interests'
  | 'goals'
  | 'weeklyTime'
  | 'equipment'

export type ApplicationFieldErrors = Partial<Record<ApplicationField, string>>

export type ApplicationDraft = {
  submissionId: string
  fullName: string
  email: string
  whatsapp: string
  location: string
  experienceLevel: ExperienceLevel
  interests: string[]
  goals: string | null
  weeklyTime: string | null
  equipment: Equipment
}

export type ApplicationValidationResult =
  | { ok: true; data: ApplicationDraft }
  | { ok: false; fieldErrors: ApplicationFieldErrors }

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const WHATSAPP_PATTERN = /^[0-9+\-()\s]+$/
const SINGLE_LINE_CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g
const MULTILINE_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g

const experienceValues = new Set<string>(EXPERIENCE_LEVELS.map((item) => item.value))
const equipmentValues = new Set<string>(EQUIPMENT_OPTIONS.map((item) => item.value))
const interestValues = new Set<string>(INTERESTS)

// A missing or malformed token is replaced instead of rejected: the token is
// retry protection, not something the applicant can fix.
export function readSubmissionId(formData: FormData) {
  const raw = getText(formData, 'submissionId')
  return UUID_PATTERN.test(raw) ? raw.toLowerCase() : crypto.randomUUID()
}

export function referenceForSubmission(submissionId: string) {
  return `AVL-${submissionId.replace(/-/g, '').slice(0, 12).toUpperCase()}`
}

export function parseApplicationForm(formData: FormData): ApplicationValidationResult {
  const errors: ApplicationFieldErrors = {}

  const fullName = singleLine(getText(formData, 'name'))
  if (fullName.length < 2) errors.fullName = 'Enter your full name.'
  else if (fullName.length > 120) errors.fullName = 'Use 120 characters or fewer.'

  const email = getText(formData, 'email').trim().toLowerCase()
  if (!email) errors.email = 'Enter your email address.'
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'

  const whatsapp = singleLine(getText(formData, 'whatsapp'))
  const whatsappDigits = whatsapp.replace(/\D/g, '')
  if (!whatsapp) errors.whatsapp = 'Enter your WhatsApp number.'
  else if (!WHATSAPP_PATTERN.test(whatsapp) || whatsappDigits.length < 7 || whatsappDigits.length > 15 || whatsapp.length > 20) {
    errors.whatsapp = 'Enter a valid WhatsApp number, e.g. +234 801 234 5678.'
  }

  const location = singleLine(getText(formData, 'location'))
  if (location.length < 2) errors.location = 'Enter your city and country.'
  else if (location.length > 120) errors.location = 'Use 120 characters or fewer.'

  const experienceLevel = getText(formData, 'experience').trim()
  if (!experienceValues.has(experienceLevel)) {
    errors.experienceLevel = 'Select your experience level.'
  }

  const submittedInterests = formData.getAll('interests').filter((value): value is string => typeof value === 'string')
  const interests = [...new Set(submittedInterests.map((value) => value.trim()))]
  if (interests.some((value) => !interestValues.has(value))) {
    errors.interests = 'Choose from the listed content interests.'
  } else if (interests.length > INTERESTS.length) {
    errors.interests = 'Choose up to 10 interests.'
  }

  const goals = optionalMultiline(getText(formData, 'goals'))
  if (goals && goals.length > 2000) errors.goals = 'Use 2000 characters or fewer.'

  const weeklyTime = optionalSingleLine(getText(formData, 'time'))
  if (weeklyTime && weeklyTime.length > 200) errors.weeklyTime = 'Use 200 characters or fewer.'

  const equipment = getText(formData, 'equipment').trim()
  if (!equipmentValues.has(equipment)) {
    errors.equipment = 'Select your equipment.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, fieldErrors: errors }

  return {
    ok: true,
    data: {
      submissionId: readSubmissionId(formData),
      fullName,
      email,
      whatsapp,
      location,
      experienceLevel: experienceLevel as ExperienceLevel,
      interests,
      goals: goals || null,
      weeklyTime: weeklyTime || null,
      equipment: equipment as Equipment,
    },
  }
}

function getText(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

function singleLine(value: string) {
  return value.replace(SINGLE_LINE_CONTROL_CHARACTERS, ' ').replace(/\s+/g, ' ').trim()
}

function optionalSingleLine(value: string) {
  const normalized = singleLine(value)
  return normalized || null
}

function optionalMultiline(value: string) {
  const normalized = value
    .replace(/\r\n/g, '\n')
    .replace(MULTILINE_CONTROL_CHARACTERS, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return normalized || null
}
