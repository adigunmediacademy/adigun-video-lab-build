export const INTERESTS = [
  'Inspirational stories',
  'Emotional stories',
  'Moral stories',
  'Christian content',
  'African stories',
  'Educational content',
  'Entertainment',
  'Business content',
  "Children's content",
  'Other',
] as const

export const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'some_experience', label: 'Some experience' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
] as const

export const EQUIPMENT_OPTIONS = [
  { value: 'smartphone', label: 'Smartphone' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'smartphone_laptop', label: 'Smartphone + Laptop' },
] as const

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number]['value']
export type Equipment = (typeof EQUIPMENT_OPTIONS)[number]['value']

export const APPLICATION_STATUSES = ['pending', 'reviewed', 'accepted', 'rejected'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  reviewed: 'Reviewed',
  accepted: 'Accepted',
  rejected: 'Rejected',
}

const experienceLabels = new Map<string, string>(EXPERIENCE_LEVELS.map((item) => [item.value, item.label]))
const equipmentLabels = new Map<string, string>(EQUIPMENT_OPTIONS.map((item) => [item.value, item.label]))

export function experienceLevelLabel(value: string) {
  return experienceLabels.get(value) ?? value
}

export function equipmentLabel(value: string) {
  return equipmentLabels.get(value) ?? value
}

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === 'string' && (APPLICATION_STATUSES as readonly string[]).includes(value)
}

// Fixed timezone keeps server and client renders identical for these timestamps.
const submittedAtFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Lagos',
})

export function formatApplicationDate(isoDate: string) {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? '—' : submittedAtFormatter.format(date)
}
