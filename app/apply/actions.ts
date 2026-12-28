'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { parseApplicationForm, referenceForSubmission, type ApplicationFieldErrors } from '@/lib/applications/validation'

export type ApplicationFormState =
  | { status: 'idle' }
  | { status: 'success'; reference: string }
  | { status: 'error'; message: string; fieldErrors?: ApplicationFieldErrors }

const RETRY_MESSAGE = 'We could not submit your application right now. Please try again in a moment.'

export async function submitApplication(formData: FormData): Promise<ApplicationFormState> {
  const parsed = parseApplicationForm(formData)

  if (!parsed.ok) {
    return {
      status: 'error',
      message: 'Please review the highlighted fields and try again.',
      fieldErrors: parsed.fieldErrors,
    }
  }

  const { submissionId, ...application } = parsed.data
  const reference = referenceForSubmission(submissionId)

  try {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.from('applications').insert({
      reference,
      submission_id: submissionId,
      full_name: application.fullName,
      email: application.email,
      whatsapp: application.whatsapp,
      location: application.location,
      experience_level: application.experienceLevel,
      interests: application.interests,
      goals: application.goals,
      weekly_time: application.weeklyTime,
      equipment: application.equipment,
    })

    if (!error) return { status: 'success', reference }

    if (error.code === '23505') {
      // The same form token already stored this application: treat the retry
      // as success and show the reference that was generated for it.
      if (error.message.includes('applications_submission_id_unique')) {
        return { status: 'success', reference }
      }

      if (error.message.includes('applications_active_email_unique')) {
        return {
          status: 'error',
          message: 'You already have an application under review for this email address. We will contact you there.',
          fieldErrors: { email: 'An application with this email is already under review.' },
        }
      }
    }

    if (error.code === 'PGRST205' || error.code === '42P01') {
      console.error('[v0] applications table is missing; apply supabase/migrations/20261228120000_applications.sql')
    } else {
      console.error('[v0] Application insert failed:', error.code, error.message)
    }

    return { status: 'error', message: RETRY_MESSAGE }
  } catch (error) {
    console.error('[v0] Application submission threw:', error)
    return { status: 'error', message: RETRY_MESSAGE }
  }
}
