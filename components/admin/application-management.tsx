'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, Search, X } from 'lucide-react'
import { updateApplicationStatus } from '@/app/admin/applications/actions'
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  equipmentLabel,
  experienceLevelLabel,
  formatApplicationDate,
  type ApplicationStatus,
} from '@/lib/applications/options'
import type { ApplicationRecord } from '@/lib/applications/queries'

type StatusFilter = 'all' | ApplicationStatus

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  pending: 'bg-[#fff3df] text-[#9a5b00]',
  reviewed: 'bg-[#f1f1ef] text-[#4b5563]',
  accepted: 'bg-[#e8f6ed] text-[#237a43]',
  rejected: 'bg-[#fff5f4] text-[#b42318]',
}

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...APPLICATION_STATUSES.map((status) => ({ value: status, label: APPLICATION_STATUS_LABELS[status] })),
]

export function ApplicationManagement({
  applications,
  loadFailed,
}: {
  applications: ApplicationRecord[]
  loadFailed: boolean
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draftStatus, setDraftStatus] = useState<ApplicationStatus>('pending')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const selected = applications.find((application) => application.id === selectedId) ?? null

  const counts = useMemo(() => {
    const byStatus: Record<ApplicationStatus, number> = { pending: 0, reviewed: 0, accepted: 0, rejected: 0 }
    for (const application of applications) byStatus[application.status] += 1
    return { all: applications.length, ...byStatus }
  }, [applications])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return applications.filter((application) => {
      if (filter !== 'all' && application.status !== filter) return false
      if (!needle) return true
      return [
        application.fullName,
        application.email,
        application.whatsapp,
        application.location,
        application.reference,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [applications, filter, query])

  useEffect(() => {
    if (!selectedId) return
    closeButtonRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeDetail()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  function openDetail(application: ApplicationRecord) {
    setSelectedId(application.id)
    setDraftStatus(application.status)
    setSaveError('')
    setSavedNotice(false)
  }

  function closeDetail() {
    setSelectedId(null)
    setSaveError('')
    setSavedNotice(false)
  }

  async function saveStatus() {
    if (!selected || saving || draftStatus === selected.status) return
    setSaving(true)
    setSaveError('')
    setSavedNotice(false)
    try {
      const result = await updateApplicationStatus(selected.id, draftStatus)
      if (!result.ok) {
        setSaveError(result.message)
        return
      }
      setSavedNotice(true)
      router.refresh()
    } catch {
      setSaveError('We could not update this application right now. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-semibold text-[#e86f00]">Admin management</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Applications</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#6b7280]">
          Review everyone who applied to join the lab, open their details and keep each application moving through the
          pipeline.
        </p>
      </div>

      {loadFailed ? (
        <div className="rounded-2xl border border-[#e7e7e7] bg-white p-6 sm:p-8">
          <p className="font-semibold">Applications could not be loaded.</p>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#6b7280]">
            The applications table is not available yet. Apply{' '}
            <code className="rounded bg-[#f7f7f5] px-1.5 py-0.5 text-xs">supabase/migrations/20261228120000_applications.sql</code>{' '}
            in Supabase, then reload this page.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-[#e7e7e7] bg-white p-4 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search applications</span>
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, email, WhatsApp or reference"
                className="h-10 w-full rounded-lg border border-[#e7e7e7] bg-[#fafafa] pl-9 pr-3 text-sm outline-none focus:border-[#e86f00]"
              />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter applications by status">
              {FILTERS.map((option) => {
                const active = filter === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(option.value)}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#151515] text-white'
                        : 'border border-[#e7e7e7] bg-[#fafafa] text-[#6b7280] hover:text-[#151515]'
                    }`}
                  >
                    {option.label} <span className={active ? 'text-white/70' : 'text-[#9ca3af]'}>{counts[option.value]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#e7e7e7] bg-white">
            {applications.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-[#6b7280]">
                No applications yet. Submissions from the apply form will appear here.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-[#f7f7f5] text-xs uppercase tracking-wider text-[#6b7280]">
                      <tr>
                        <th className="px-5 py-3">Applicant</th>
                        <th className="px-5 py-3">Reference</th>
                        <th className="px-5 py-3">Submitted</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((application) => (
                        <tr key={application.id} className="border-t border-[#eeeeec] align-top">
                          <td className="px-5 py-4">
                            <p className="font-semibold">{application.fullName}</p>
                            <p className="mt-1 text-xs text-[#6b7280]">{application.email}</p>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-[#6b7280]">{application.reference}</td>
                          <td className="px-5 py-4 text-[#6b7280]">{formatApplicationDate(application.submittedAt)}</td>
                          <td className="px-5 py-4">
                            <StatusBadge status={application.status} />
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => openDetail(application)}
                              aria-label={`View application from ${application.fullName}`}
                              className="rounded-full border border-[#e7e7e7] px-4 py-2 text-xs font-semibold hover:bg-[#f7f7f5]"
                            >
                              View details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filtered.length === 0 && (
                  <p className="px-5 py-12 text-center text-sm text-[#6b7280]">No applications match your search and filters.</p>
                )}
              </>
            )}
          </div>
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#151515]/40 p-4 sm:p-8">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-detail-title"
            className="my-4 w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#e86f00]">Application detail</p>
                <h2 id="application-detail-title" className="mt-1 text-2xl font-bold">
                  {selected.fullName}
                </h2>
                <p className="mt-1 text-sm text-[#6b7280]">Submitted {formatApplicationDate(selected.submittedAt)}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDetail}
                aria-label="Close application details"
                className="rounded-lg p-2 hover:bg-[#f7f7f5]"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <StatusBadge status={selected.status} />
              <span className="font-mono text-xs text-[#6b7280]">{selected.reference}</span>
            </div>

            <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <Detail label="Email">
                <a
                  href={`mailto:${selected.email}`}
                  className="underline decoration-[#d8d8d4] underline-offset-2 hover:decoration-[#e86f00]"
                >
                  {selected.email}
                </a>
              </Detail>
              <Detail label="WhatsApp">{selected.whatsapp}</Detail>
              <Detail label="Location">{selected.location}</Detail>
              <Detail label="Experience level">{experienceLevelLabel(selected.experienceLevel)}</Detail>
              <Detail label="Equipment">{equipmentLabel(selected.equipment)}</Detail>
              <Detail label="Weekly availability">{selected.weeklyTime ?? 'Not provided'}</Detail>
              <Detail label="Interests" className="sm:col-span-2">
                {selected.interests.length > 0 ? (
                  <span className="flex flex-wrap gap-2">
                    {selected.interests.map((interest) => (
                      <span key={interest} className="rounded-full bg-[#f4ffd0] px-3 py-1 text-xs font-medium text-[#151515]">
                        {interest}
                      </span>
                    ))}
                  </span>
                ) : (
                  'None selected'
                )}
              </Detail>
              <Detail label="Goals" className="sm:col-span-2">
                {selected.goals ?? 'Not provided'}
              </Detail>
              <Detail label="Last updated" className="sm:col-span-2">
                {formatApplicationDate(selected.updatedAt)}
              </Detail>
            </dl>

            <div className="mt-7 border-t border-[#eeeeec] pt-6">
              <h3 className="text-sm font-semibold">Application status</h3>
              <p className="mt-1 text-sm text-[#6b7280]">Update where this application sits in the review pipeline.</p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="relative sm:w-56">
                  <span className="sr-only">Application status</span>
                  <select
                    value={draftStatus}
                    onChange={(event) => {
                      setDraftStatus(event.target.value as ApplicationStatus)
                      setSavedNotice(false)
                      setSaveError('')
                    }}
                    disabled={saving}
                    className="h-11 w-full appearance-none rounded-lg border border-[#e7e7e7] bg-white pl-3 pr-9 text-sm outline-none focus:border-[#e86f00] disabled:opacity-60"
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {APPLICATION_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
                </label>
                <button
                  type="button"
                  onClick={saveStatus}
                  disabled={saving || draftStatus === selected.status}
                  className="inline-flex items-center justify-center rounded-full bg-[#151515] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save status'}
                </button>
                {savedNotice && (
                  <p role="status" className="text-sm font-medium text-[#237a43]">
                    Status updated.
                  </p>
                )}
              </div>
              {saveError && (
                <p role="alert" className="mt-3 text-sm text-[#b42318]">
                  {saveError}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}>
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  )
}

function Detail({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <dt className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">{label}</dt>
      <dd className="mt-1 whitespace-pre-line text-sm leading-6">{children}</dd>
    </div>
  )
}
