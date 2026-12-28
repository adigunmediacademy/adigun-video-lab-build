'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/supabase/server'
import { isApplicationStatus, type ApplicationStatus } from '@/lib/applications/options'

export type UpdateApplicationStatusResult = { ok: true } | { ok: false; message: string }

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
): Promise<UpdateApplicationStatusResult> {
  const { supabase } = await requireAdmin()

  if (typeof applicationId !== 'string' || !UUID_PATTERN.test(applicationId) || !isApplicationStatus(status)) {
    return { ok: false, message: 'That status update is not valid.' }
  }

  const { data, error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', applicationId)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('[v0] Failed to update application status:', error.code, error.message)
    return { ok: false, message: 'We could not update this application right now. Please try again.' }
  }

  if (!data) {
    return { ok: false, message: 'This application could not be found or you do not have permission to update it.' }
  }

  revalidatePath('/admin/applications')
  revalidatePath('/admin')
  return { ok: true }
}
