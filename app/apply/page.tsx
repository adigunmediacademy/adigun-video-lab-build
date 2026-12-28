'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react'
import { FormEvent, useEffect, useRef, useState, useTransition } from 'react'
import { submitApplication, type ApplicationFormState } from './actions'
import { EQUIPMENT_OPTIONS, EXPERIENCE_LEVELS, INTERESTS } from '@/lib/applications/options'

const NETWORK_ERROR = 'We could not submit your application right now. Check your connection and try again.'

export default function ApplyPage() {
  const [submissionId, setSubmissionId] = useState('')
  const [state, setState] = useState<ApplicationFormState>({ status: 'idle' })
  const [pending, startTransition] = useTransition()
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSubmissionId(crypto.randomUUID())
  }, [])

  useEffect(() => {
    if (state.status === 'error') alertRef.current?.focus()
  }, [state])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      try {
        setState(await submitApplication(formData))
      } catch {
        setState({ status: 'error', message: NETWORK_ERROR })
      }
    })
  }

  const fieldErrors = state.status === 'error' ? state.fieldErrors : undefined

  return <main className="min-h-screen bg-[#f4ffd0] px-5 py-6 lg:px-8"><div className="mx-auto max-w-5xl"><Link href="/" className="inline-flex items-center gap-2 font-semibold"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Adigun%20Video%20Lab%20Emblem-TMQFob4TY3lw2DvbhGInLwV0TZKhsE.png" alt="Adigun Video Lab" className="size-9 rounded-xl object-cover" />Adigun Video Lab</Link><div className="mt-16 grid gap-12 pb-16 lg:grid-cols-[.75fr_1.25fr] lg:items-start"><div className="lg:sticky lg:top-8"><Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#6b7280] hover:text-[#151515]"><ArrowLeft className="size-4" /> Back home</Link><p className="section-kicker">Your next story starts here</p><h1 className="mt-4 text-5xl font-bold leading-[.98] tracking-[-.06em] lg:text-6xl">Apply to join the lab.</h1><p className="mt-6 max-w-sm leading-7 text-[#6b7280]">Tell us a little about yourself and what you want to create. We will be in touch with the next step.</p></div><div className="bg-white p-6 shadow-xl shadow-[#e86f00]/5 sm:p-10">{state.status === 'success' ? <div className="flex min-h-[500px] flex-col items-start justify-center"><div className="flex size-14 items-center justify-center rounded-full bg-[#dfff4f]"><Check className="size-7" /></div><h2 className="mt-7 text-3xl font-bold">Application Received</h2><p className="mt-4 max-w-md leading-7 text-[#6b7280]">Your application has been submitted successfully. We will contact you with the next step.</p><p className="mt-6 text-xs font-semibold uppercase tracking-[.16em] text-[#6b7280]">Your reference</p><p className="mt-1 text-lg font-bold tracking-wider">{state.reference}</p><p className="mt-2 max-w-md text-sm leading-6 text-[#6b7280]">Keep this reference handy if you contact the lab about your application.</p><Link href="/" className="mt-8 inline-flex items-center rounded-full bg-[#151515] px-5 py-3 font-semibold text-white">Return home <ArrowRight className="ml-2 size-4" /></Link></div> : <form onSubmit={submit} className="flex flex-col gap-7"><input type="hidden" name="submissionId" value={submissionId} />{state.status === 'error' && <div ref={alertRef} tabIndex={-1} role="alert" className="border border-[#f0c7c3] bg-[#fff5f4] px-4 py-3 text-sm leading-6 text-[#b42318] outline-none">{state.message}</div>}<div><h2 className="text-2xl font-bold">Tell us about you</h2><p className="mt-2 text-sm text-[#6b7280]">All fields help us understand how to support your goals.</p></div><div className="grid gap-6 sm:grid-cols-2"><Field label="Full name" name="name" placeholder="Your full name" required error={fieldErrors?.fullName} /><Field label="Email" name="email" type="email" placeholder="you@example.com" required error={fieldErrors?.email} /><Field label="WhatsApp number" name="whatsapp" placeholder="+234 ..." required error={fieldErrors?.whatsapp} /><Field label="Location" name="location" placeholder="City, country" required error={fieldErrors?.location} /></div><SelectField label="Experience level" name="experience" placeholder="Select your level" options={EXPERIENCE_LEVELS} error={fieldErrors?.experienceLevel} /><fieldset aria-describedby={fieldErrors?.interests ? 'interests-error' : undefined}><legend className="text-sm font-semibold">What do you want to create?</legend><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{INTERESTS.map(item => <label key={item} className="flex items-center gap-2 text-sm text-[#6b7280]"><input type="checkbox" name="interests" value={item} className="size-4 accent-[#e86f00]" />{item}</label>)}</div>{fieldErrors?.interests && <p id="interests-error" className="mt-2 text-xs text-[#b42318]">{fieldErrors.interests}</p>}</fieldset><div className="grid gap-6 sm:grid-cols-2"><Field label="Your goals" name="goals" placeholder="What would success look like?" error={fieldErrors?.goals} /><Field label="Weekly time availability" name="time" placeholder="e.g. 5 hours per week" error={fieldErrors?.weeklyTime} /></div><SelectField label="Equipment" name="equipment" placeholder="Select your setup" options={EQUIPMENT_OPTIONS} error={fieldErrors?.equipment} /><button type="submit" disabled={pending} className="inline-flex items-center justify-center self-start rounded-full bg-[#151515] px-6 py-3.5 font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0">{pending ? <><Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />Submitting application…</> : <>Submit application <ArrowRight className="ml-2 inline size-4" aria-hidden="true" /></>}</button><p className="text-xs leading-5 text-[#6b7280]">Your details are sent securely to the Adigun Video Lab team and are only used to review your application.</p></form>}</div></div></div></main>
}

function Field({ label, name, placeholder, type = 'text', required = false, error }: { label: string; name: string; placeholder: string; type?: string; required?: boolean; error?: string }) {
  const errorId = `${name}-error`
  return <label className="flex flex-col gap-2 text-sm font-semibold">{label}<input required={required} name={name} type={type} placeholder={placeholder} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={`h-11 border px-3 font-normal outline-none placeholder:text-[#a5a89c] focus:border-[#e86f00] ${error ? 'border-[#b42318]' : 'border-[#e7e7e7]'}`} />{error && <span id={errorId} className="text-xs font-normal text-[#b42318]">{error}</span>}</label>
}

function SelectField({ label, name, placeholder, options, error }: { label: string; name: string; placeholder: string; options: readonly { value: string; label: string }[]; error?: string }) {
  const errorId = `${name}-error`
  return <label className="flex flex-col gap-2 text-sm font-semibold">{label}<select required name={name} defaultValue="" aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={`h-11 border bg-white px-3 font-normal outline-none focus:border-[#e86f00] ${error ? 'border-[#b42318]' : 'border-[#e7e7e7]'}`}><option value="">{placeholder}</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{error && <span id={errorId} className="text-xs font-normal text-[#b42318]">{error}</span>}</label>
}
