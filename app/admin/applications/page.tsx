import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/supabase/server'
import { listApplications } from '@/lib/applications/queries'
import { AdminShell } from '../page'
import { ApplicationManagement } from '@/components/admin/application-management'

export const metadata: Metadata = {
  title: 'Applications — Adigun Video Lab Admin',
}

export default async function AdminApplicationsPage() {
  const { supabase } = await requireAdmin()
  const { applications, loadFailed } = await listApplications(supabase)

  return (
    <AdminShell active="Applications">
      <ApplicationManagement applications={applications} loadFailed={loadFailed} />
    </AdminShell>
  )
}
