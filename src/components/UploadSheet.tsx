import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileUp, ShieldCheck, Sparkles, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { interpretRecord } from '../lib/interpretRecord'
import { ACCEPTED_FILES } from '../lib/extract'
import type { MedicalRecord, RecordCategory } from '../lib/types'
import { Button, Field, Input, Progress, Select, Sheet, Textarea } from './ui'

const CATEGORIES: { value: RecordCategory; label: string }[] = [
  { value: 'lab', label: 'Laboratory result' },
  { value: 'imaging', label: 'Imaging report (X-ray, scan)' },
  { value: 'prescription', label: 'Prescription' },
  { value: 'hospital', label: 'Hospital record' },
  { value: 'note', label: "Doctor's note" },
  { value: 'diagnosis', label: 'Diagnosis' },
  { value: 'allergy', label: 'Allergy' },
  { value: 'vaccination', label: 'Vaccination record' },
  { value: 'procedure', label: 'Procedure or discharge summary' },
  { value: 'other', label: 'Other' },
]

const MAX_SIZE = 15 * 1024 * 1024

export function UploadSheet({
  open,
  onClose,
  initialCategory,
  initialTitle,
}: {
  open: boolean
  onClose: () => void
  initialCategory?: RecordCategory
  initialTitle?: string
}) {
  const { active, add, backend, toast } = useApp()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(initialTitle ?? '')
  const [category, setCategory] = useState<RecordCategory>(initialCategory ?? 'lab')
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [explain, setExplain] = useState(true)
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState('')
  const [ratio, setRatio] = useState<number | undefined>(undefined)
  const [error, setError] = useState('')

  const reset = () => {
    setTitle('')
    setCategory('lab')
    setFile(null)
    setNotes('')
    setExplain(true)
    setStage('')
    setRatio(undefined)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const chooseFile = (chosen: File | null) => {
    setError('')
    if (!chosen) {
      setFile(null)
      return
    }
    if (chosen.size > MAX_SIZE) {
      setError('That file is larger than 15 MB. Please choose a smaller one.')
      return
    }
    setFile(chosen)
    if (!title) setTitle(chosen.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '))
  }

  const submit = async () => {
    if (!active || !file || busy) return
    setBusy(true)
    setError('')
    let uploadedPath: string | undefined
    let recordSaved = false
    try {
      setStage('Saving your document privately…')
      setRatio(undefined)
      const uploaded = await backend.upload(active.id, file)
      uploadedPath = uploaded.path
      const record = await add<MedicalRecord>('records', {
        health_profile_id: active.id,
        title: title.trim() || file.name.replace(/\.[^.]+$/, ''),
        category,
        file_path: uploaded.path,
        file_name: uploaded.name,
        mime_type: uploaded.mime,
        size_bytes: uploaded.size,
        notes: notes.trim() || undefined,
      })
      recordSaved = true

      if (explain) {
        try {
          const interpretation = await interpretRecord({
            record,
            profile: active,
            notes: notes.trim() || undefined,
            onProgress: (label, progress) => {
              setStage(label)
              setRatio(progress)
            },
          })
          await add('interpretations', { ...interpretation })
        } catch (aiError) {
          toast(
            aiError instanceof Error
              ? `${aiError.message} The record was saved, so you can try again from its page.`
              : 'The AI could not read this document right now. The record was saved.',
            'error',
          )
        }
      }

      toast('Record saved.', 'success')
      onClose()
      reset()
      navigate(`/health/${record.id}`)
    } catch (uploadError) {
      if (uploadedPath && !recordSaved) await backend.removeFile(uploadedPath).catch(() => undefined)
      setError(uploadError instanceof Error ? uploadError.message : 'Could not save this document.')
    } finally {
      setBusy(false)
      setStage('')
      setRatio(undefined)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        if (!busy) onClose()
      }}
      title="Add a medical record"
      description={active ? `Saved privately to ${active.name}'s records.` : undefined}
      size="lg"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!file} icon={!busy ? <Sparkles size={16} /> : undefined}>
            {explain ? 'Save & explain' : 'Save record'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_FILES}
            className="sr-only"
            id="record-file"
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
          />
          {file ? (
            <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3">
              <FileUp size={20} className="shrink-0 text-brand-600" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.85rem] font-semibold text-brand-900">{file.name}</p>
                <p className="text-[0.72rem] text-brand-700">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button
                onClick={() => chooseFile(null)}
                aria-label="Remove file"
                className="cursor-pointer rounded-full p-1.5 text-brand-700 hover:bg-brand-100"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => inputRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-brand-300 bg-brand-50/50 px-4 py-8 text-center transition-colors hover:bg-brand-50"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm">
                <FileUp size={21} aria-hidden="true" />
              </span>
              <span className="text-[0.88rem] font-semibold text-brand-900">Choose a PDF, photo or text file</span>
              <span className="text-[0.75rem] text-muted">Up to 15 MB. Photos of paper reports work too.</span>
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Record name" htmlFor="record-title">
            <Input id="record-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Full blood count" />
          </Field>
          <Field label="What kind of record?" htmlFor="record-category">
            <Select id="record-category" value={category} onChange={(e) => setCategory(e.target.value as RecordCategory)}>
              {CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Notes (optional)" htmlFor="record-notes" hint="Anything your doctor said, or context the AI should know.">
          <Textarea
            id="record-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. This was a routine check-up. I have been feeling tired."
          />
        </Field>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-paper/60 p-4">
          <input
            type="checkbox"
            checked={explain}
            onChange={(e) => setExplain(e.target.checked)}
            className="mt-0.5 size-4.5 accent-[#1F7049]"
          />
          <span>
            <span className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-ink">
              <Sparkles size={14} className="text-brand-600" aria-hidden="true" /> Explain this with AI
            </span>
            <span className="mt-0.5 block text-[0.76rem] leading-relaxed text-muted">
              Reads the document and writes a plain-language summary. Your original file is kept exactly as it is.
            </span>
          </span>
        </label>

        <p className="flex items-start gap-1.5 text-[0.72rem] leading-relaxed text-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-500" aria-hidden="true" />
          Only the document text is sent to the AI, and only when you ask for an explanation. Records stay in your account.
        </p>

        {busy && (
          <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4" aria-live="polite">
            <p className="mb-2 text-[0.82rem] font-semibold text-brand-800">{stage}</p>
            <Progress value={ratio !== undefined ? Math.round(ratio * 100) : 12} label="Processing document" />
          </div>
        )}

        {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-[0.8rem] text-danger">{error}</p>}
      </div>
    </Sheet>
  )
}
