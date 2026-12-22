import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowUpRight,
  CheckCircle2,
  FileText,
  MessageCircle,
  ScanLine,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  IconButton,
  PageHeader,
  Progress,
  Sheet,
} from '../../components/ui'
import { ChatBox } from '../../components/ChatBox'
import { interpretRecord } from '../../lib/interpretRecord'
import { aiChat } from '../../lib/ai'
import { reportChatMessages } from '../../lib/prompts'
import { CATEGORY_LABELS, TEST_STATUS_LABELS } from '../../lib/labels'
import { formatDate } from '../../lib/utils'
import type { TestStatus } from '../../lib/types'

function StatusBadge({ status }: { status: TestStatus }) {
  const tone = status === 'normal' ? 'green' : status === 'unknown' ? 'neutral' : 'amber'
  return (
    <Badge tone={tone} className="shrink-0">
      {TEST_STATUS_LABELS[status]}
    </Badge>
  )
}

export function RecordDetail() {
  const { recordId } = useParams()
  const navigate = useNavigate()
  const { active, activeData, backend, add, remove, toast, prefs } = useApp()
  const record = activeData.records.find((r) => r.id === recordId)
  const interpretation = activeData.interpretations
    .filter((i) => i.record_id === recordId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  const chatMessages = activeData.chat.filter((c) => c.conversation === 'report' && c.record_id === recordId)

  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState('')
  const [explaining, setExplaining] = useState(false)
  const [stage, setStage] = useState('')
  const [ratio, setRatio] = useState<number | undefined>(undefined)
  const [chatBusy, setChatBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let alive = true
    if (!record?.file_path) return
    backend
      .fileUrl(record.file_path)
      .then((url) => {
        if (alive) setFileUrl(url)
      })
      .catch(() => {
        if (alive) setFileError('The original file could not be opened right now.')
      })
    return () => {
      alive = false
    }
  }, [record?.file_path, backend])

  if (!record) {
    return (
      <EmptyState
        icon={FileText}
        title="Record not found"
        body="It may have been deleted, or it belongs to another family profile."
        action={
          <Link to="/health">
            <Button variant="secondary" size="sm">
              Back to My Health
            </Button>
          </Link>
        }
      />
    )
  }

  const isImage = record.mime_type?.startsWith('image/')
  const isPdf = record.mime_type === 'application/pdf' || record.file_name?.toLowerCase().endsWith('.pdf')
  const sizeLabel = record.size_bytes
    ? record.size_bytes > 1024 * 1024
      ? `${(record.size_bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(record.size_bytes / 1024))} KB`
    : ''

  const explain = async () => {
    if (!active) return
    setExplaining(true)
    try {
      const result = await interpretRecord({
        record,
        profile: active,
        onProgress: (label, progress) => {
          setStage(label)
          setRatio(progress)
        },
      })
      await add('interpretations', { ...result })
      toast('Report explained.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not explain this report right now.', 'error')
    } finally {
      setExplaining(false)
      setStage('')
      setRatio(undefined)
    }
  }

  const sendChat = async (text: string) => {
    if (!active || !interpretation) return
    setChatBusy(true)
    try {
      await add('chat_messages', {
        health_profile_id: active.id,
        record_id: record.id,
        conversation: 'report',
        role: 'user',
        content: text,
      })
      const answer = await aiChat(
        reportChatMessages({
          profile: active,
          documentText: interpretation.source_text ?? 'The extracted document text is not available. Use the interpretation below.',
          interpretation,
          history: chatMessages.map((message) => ({ role: message.role, content: message.content })),
          question: text,
        }),
      )
      await add('chat_messages', {
        health_profile_id: active.id,
        record_id: record.id,
        conversation: 'report',
        role: 'assistant',
        content: answer,
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The AI could not answer right now.', 'error')
    } finally {
      setChatBusy(false)
    }
  }

  const deleteRecord = async () => {
    setDeleting(true)
    try {
      if (record.file_path) await backend.removeFile(record.file_path).catch(() => undefined)
      const relatedInterpretations = activeData.interpretations.filter((i) => i.record_id === record.id)
      const relatedChats = activeData.chat.filter((c) => c.record_id === record.id)
      for (const row of relatedInterpretations) await remove('interpretations', row.id)
      for (const row of relatedChats) await remove('chat_messages', row.id)
      await remove('records', record.id)
      toast('Record deleted.', 'success')
      navigate('/health')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete this record.', 'error')
      setDeleting(false)
    }
  }

  const suggestions = [
    'What does this result mean in simple words?',
    'Which result should I pay most attention to?',
    'What should I ask my doctor?',
  ]

  return (
    <div>
      <PageHeader
        back="/health"
        title={record.title}
        subtitle={`${CATEGORY_LABELS[record.category]} · ${formatDate(record.created_at, 'long')}`}
        action={
          <IconButton label="Delete this record" onClick={() => setDeleteOpen(true)} className="text-danger hover:bg-danger-soft hover:text-danger">
            <Trash2 size={18} />
          </IconButton>
        }
      />

      {/* Original document */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <FileText size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.86rem] font-semibold text-ink">{record.file_name ?? 'Attached document'}</p>
            <p className="text-[0.72rem] text-muted">
              Original file{sizeLabel ? ` · ${sizeLabel}` : ''} · kept unchanged
            </p>
          </div>
          {fileUrl && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[0.75rem] font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
            >
              Open <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          )}
        </div>
        {fileError && <p className="px-4 pb-3 text-[0.78rem] text-danger">{fileError}</p>}
        {fileUrl && isImage && (
          <div className="border-t border-line bg-paper/50 p-3">
            <img src={fileUrl} alt={`Original document: ${record.title}`} className="mx-auto max-h-80 rounded-xl object-contain" />
          </div>
        )}
        {fileUrl && isPdf && (
          <div className="hidden border-t border-line md:block">
            <iframe src={fileUrl} title={`PDF preview of ${record.title}`} className="h-80 w-full bg-white" />
          </div>
        )}
        {record.notes && <p className="border-t border-line px-4 py-3 text-[0.8rem] leading-relaxed text-muted">{record.notes}</p>}
      </Card>

      {/* Interpretation */}
      {interpretation ? (
        <Card className="mt-4 overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2 text-[1rem] font-semibold text-ink">
              <Sparkles size={16} className="text-brand-600" aria-hidden="true" /> What this means
            </h2>
            <span className="text-[0.7rem] text-muted">{formatDate(interpretation.created_at)}</span>
          </div>

          <div className="space-y-5 px-5 py-4">
            <p className="text-[0.9rem] leading-relaxed text-ink">{interpretation.summary}</p>

            {interpretation.flags.length > 0 && (
              <Banner
                tone={interpretation.flags.some((flag) => /urgent|emergency|immediately|now/i.test(flag)) ? 'danger' : 'warn'}
                title="Worth paying attention to"
              >
                <ul className="mt-1 space-y-1">
                  {interpretation.flags.map((flag, index) => (
                    <li key={index} className="flex gap-1.5">
                      <span aria-hidden="true">•</span>
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </Banner>
            )}

            {interpretation.tests.length > 0 && (
              <section>
                <h3 className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-muted">Results in this document</h3>
                <ul className="mt-1 divide-y divide-line">
                  {interpretation.tests.map((test, index) => (
                    <li key={`${test.name}-${index}`} className="py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="text-[0.88rem] font-semibold text-ink">{test.name}</span>
                        <span className="flex items-center gap-2">
                          <span className="text-[0.88rem] font-semibold text-ink tabular">
                            {test.value}
                            {test.unit && <span className="ml-0.5 text-[0.72rem] font-normal text-muted">{test.unit}</span>}
                          </span>
                          <StatusBadge status={test.status} />
                        </span>
                      </div>
                      {test.reference_range && (
                        <p className="mt-0.5 text-[0.72rem] text-muted">Laboratory range: {test.reference_range}</p>
                      )}
                      {test.explanation && (
                        <p className="mt-1 text-[0.8rem] leading-relaxed text-muted">{test.explanation}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {interpretation.follow_up.length > 0 && (
              <section>
                <h3 className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-muted">Suggested next steps</h3>
                <ul className="mt-1.5 space-y-1.5">
                  {interpretation.follow_up.map((step, index) => (
                    <li key={index} className="flex gap-2 text-[0.84rem] leading-relaxed text-ink">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand-500" aria-hidden="true" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {interpretation.questions.length > 0 && (
              <section>
                <h3 className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-muted">Questions for your doctor</h3>
                <ul className="mt-1.5 space-y-1.5">
                  {interpretation.questions.map((question, index) => (
                    <li key={index} className="flex gap-2 text-[0.84rem] leading-relaxed text-ink">
                      <MessageCircle size={15} className="mt-0.5 shrink-0 text-brand-400" aria-hidden="true" />
                      <span>{question}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <p className="border-t border-line bg-paper/60 px-5 py-3 text-[0.7rem] leading-relaxed text-muted">
            This is an AI explanation, not a diagnosis. Reference ranges come from the document. Discuss any concerning
            result with a qualified clinician.
          </p>
        </Card>
      ) : (
        <Card className="mt-4 p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Sparkles size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[1rem] font-semibold text-ink">Understand this report</h2>
              <p className="mt-1 text-[0.84rem] leading-relaxed text-muted">
                Metavallo can read this document and explain the results in plain language. It will not diagnose you,
                and your original file stays exactly as it is.
              </p>
              {!record.file_path && (
                <p className="mt-2 text-[0.78rem] text-warn">This record has no document attached, so there is nothing to read yet.</p>
              )}
              {stage && (
                <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5" aria-live="polite">
                  <p className="text-[0.78rem] font-medium text-brand-800">{stage}</p>
                  <Progress className="mt-1.5" value={ratio !== undefined ? Math.round(ratio * 100) : 15} label="Reading the document" />
                </div>
              )}
              <Button
                className="mt-3"
                size="sm"
                onClick={explain}
                loading={explaining}
                disabled={!record.file_path}
                icon={!explaining ? <Sparkles size={15} /> : undefined}
              >
                Explain with AI
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Compare + chat */}
      {interpretation && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/health/compare?record=${record.id}`}>
              <Button variant="secondary" size="sm" icon={<ScanLine size={15} />}>
                Compare with another report
              </Button>
            </Link>
          </div>

          <section className="mt-6" aria-labelledby="report-chat-title">
            <h2 id="report-chat-title" className="mb-2 text-[1.02rem] font-semibold text-ink">
              Ask about this report
            </h2>
            <Card className="flex h-[28rem] flex-col p-3.5">
              <ChatBox
                className="h-full"
                messages={chatMessages.map((message) => ({ id: message.id, role: message.role, content: message.content }))}
                busy={chatBusy}
                onSend={sendChat}
                voice={prefs.voice}
                placeholder="e.g. Is my haemoglobin very low?"
                empty={
                  <div className="rounded-2xl border border-dashed border-line bg-paper/50 p-4">
                    <p className="text-[0.84rem] font-medium text-ink">Ask anything about this report.</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => void sendChat(suggestion)}
                          className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-left text-[0.74rem] text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                }
                note="Answers come from this report first. Not a diagnosis."
              />
            </Card>
          </section>
        </>
      )}

      <Sheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this record?"
        description="This removes the record, its AI explanation and its chat history. It cannot be undone."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Keep it
            </Button>
            <Button variant="danger" onClick={deleteRecord} loading={deleting} icon={!deleting ? <Trash2 size={15} /> : undefined}>
              Delete record
            </Button>
          </div>
        }
      >
        <p className="flex items-start gap-2 text-[0.84rem] leading-relaxed text-muted">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
          If you only want to stop the AI from using it, there is no need to delete it. Records are only read when you
          ask for an explanation or open a chat.
        </p>
      </Sheet>
    </div>
  )
}
