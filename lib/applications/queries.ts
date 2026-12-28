import type { SupabaseClient } from '@supabase/supabase-js'
import { isApplicationStatus, type ApplicationStatus } from './options'

export type ApplicationRecord = {
  id: string
  reference: string
  fullName: string
  email: string
  whatsapp: string
  location: string
  experienceLevel: string
  interests: string[]
  goals: string | null
  weeklyTime: string | null
  equipment: string
  status: ApplicationStatus
  submittedAt: string
  updatedAt: string
}

const APPLICATION_COLUMNS =
  'id, reference, full_name, email, whatsapp, location, experience_level, interests, goals, weekly_time, equipment, status, created_at, updated_at'

const MAX_APPLICATIONS = 500

export async function listApplications(
  supabase: SupabaseClient,
): Promise<{ applications: ApplicationRecord[]; loadFailed: boolean }> {
  const { data, error } = await supabase
    .from('applications')
    .select(APPLICATION_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(MAX_APPLICATIONS)

  if (error) {
    console.error('[v0] Failed to load applications:', error.code, error.message)
    return { applications: [], loadFailed: true }
  }

  return { applications: (data ?? []).map((row: Record<string, unknown>) => toApplicationRecord(row)), loadFailed: false }
}

export async function countPendingApplications(supabase: SupabaseClient): Promise<number | null> {
  const { count, error } = await supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')

  if (error) {
    console.error('[v0] Failed to count pending applications:', error.code, error.message)
    return null
  }

  return count ?? 0
}

function toApplicationRecord(row: Record<string, unknown>): ApplicationRecord {
  return {
    id: String(row.id ?? ''),
    reference: String(row.reference ?? ''),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    whatsapp: String(row.whatsapp ?? ''),
    location: String(row.location ?? ''),
    experienceLevel: String(row.experience_level ?? ''),
    interests: Array.isArray(row.interests)
      ? row.interests.filter((value): value is string => typeof value === 'string')
      : [],
    goals: typeof row.goals === 'string' ? row.goals : null,
    weeklyTime: typeof row.weekly_time === 'string' ? row.weekly_time : null,
    equipment: String(row.equipment ?? ''),
    status: isApplicationStatus(row.status) ? row.status : 'pending',
    submittedAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  }
}
