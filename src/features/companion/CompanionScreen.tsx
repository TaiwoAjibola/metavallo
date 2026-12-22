import { useMemo, useState } from 'react'
import { BookOpen, MessageCircle, Search, Sparkles, Trash2, TriangleAlert, Volume2, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Button, Card, Input, PageHeader, Segmented } from '../../components/ui'
import { ChatBox } from '../../components/ChatBox'
import { Markdown } from '../../components/Markdown'
import { aiChat } from '../../lib/ai'
import { symptomMessages as buildSymptomMessages, termMessages } from '../../lib/prompts'
import { speak } from '../../lib/speech'

const RED_FLAGS = [
  'chest pain',
  'crushing chest',
  "can't breathe",
  'cannot breathe',
  'difficulty breathing',
  'shortness of breath',
  'severe bleeding',
  'bleeding heavily',
  'unconscious',
  'passed out',
  'seizure',
  'convulsion',
  'stroke',
  'face droop',
  'slurred speech',
  'weakness on one side',
  'suicide',
  'kill myself',
  'end my life',
  'overdose',
  'poisoning',
  'not breathing',
  'severe head injury',
]

function hasRedFlag(text: string): boolean {
  const lower = text.toLowerCase()
  return RED_FLAGS.some((flag) => lower.includes(flag))
}

const TERM_CHIPS = ['Haemoglobin', 'Hypertension', 'Creatinine', 'MCV', 'LDL cholesterol', 'Ultrasound']

type Tab = 'symptoms' | 'terms'

export function CompanionScreen() {
  const { active, activeData, add, remove, toast, prefs } = useApp()
  const [tab, setTab] = useState<Tab>('symptoms')
  const [busy, setBusy] = useState(false)
  const [urgent, setUrgent] = useState(false)
  const [term, setTerm] = useState('')
  const [termResult, setTermResult] = useState<{ term: string; text: string } | null>(null)
  const [termBusy, setTermBusy] = useState(false)

  const symptomChat = useMemo(
    () => activeData.chat.filter((message) => message.conversation === 'symptoms'),
    [activeData.chat],
  )

  const send = async (text: string) => {
    if (!active || busy) return
    setBusy(true)
    try {
      const history = symptomChat.map((message) => ({ role: message.role, content: message.content }))
      if (hasRedFlag(text)) setUrgent(true)
      await add('chat_messages', {
        health_profile_id: active.id,
        conversation: 'symptoms',
        role: 'user',
        content: text,
      })
      const answer = await aiChat(buildSymptomMessages({ profile: active, history, message: text }))
      await add('chat_messages', {
        health_profile_id: active.id,
        conversation: 'symptoms',
        role: 'assistant',
        content: answer,
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The AI could not answer right now.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const explainTerm = async (value: string) => {
    const clean = value.trim()
    if (!clean || termBusy) return
    setTermBusy(true)
    try {
      const answer = await aiChat(termMessages({ term: clean }))
      setTermResult({ term: clean, text: answer })
      setTerm(clean)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not explain that term.', 'error')
    } finally {
      setTermBusy(false)
    }
  }

  const clearChat = async () => {
    if (!window.confirm('Clear this symptom conversation? It cannot be undone.')) return
    try {
      for (const message of symptomChat) await remove('chat_messages', message.id)
      setUrgent(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not clear the conversation.', 'error')
    }
  }

  return (
    <div>
      <PageHeader
        title="AI Companion"
        subtitle={`Ask about symptoms or decode medical words, for ${active?.name.split(' ')[0] ?? 'you'}.`}
      />

      <Segmented<Tab>
        ariaLabel="Companion mode"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'symptoms', label: 'How I feel', icon: MessageCircle },
          { value: 'terms', label: 'Explain a term', icon: BookOpen },
        ]}
      />

      {tab === 'symptoms' ? (
        <div className="mt-4">
          {urgent && (
            <div className="mb-3 flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3 text-danger">
              <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-[0.82rem] leading-relaxed">
                <p className="font-semibold">This could need urgent care.</p>
                <p>
                  Call your local emergency number or go to the nearest emergency department now. Please do not wait
                  for an AI answer.
                </p>
              </div>
              <button
                onClick={() => setUrgent(false)}
                aria-label="Dismiss"
                className="cursor-pointer rounded-full p-1 hover:bg-danger/10"
              >
                <X size={15} />
              </button>
            </div>
          )}

          <Card className="flex h-[32rem] flex-col p-3.5">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[0.72rem] leading-relaxed text-muted">
                Describe what you feel, when it started, and anything that makes it better or worse.
              </p>
              {symptomChat.length > 0 && (
                <button
                  onClick={clearChat}
                  aria-label="Clear conversation"
                  className="cursor-pointer rounded-full p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <ChatBox
              className="h-full"
              messages={symptomChat.map((message) => ({ id: message.id, role: message.role, content: message.content }))}
              busy={busy}
              onSend={send}
              voice={prefs.voice}
              placeholder="e.g. I have had a headache for two days…"
              empty={
                <div className="rounded-2xl border border-dashed border-line bg-paper/50 p-4">
                  <p className="flex items-center gap-1.5 text-[0.84rem] font-medium text-ink">
                    <Sparkles size={15} className="text-brand-600" aria-hidden="true" /> I can help you think this through
                  </p>
                  <p className="mt-1 text-[0.78rem] leading-relaxed text-muted">
                    I will ask a few questions, explain possible causes, and tell you what level of care may make sense.
                    I will never diagnose you.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['I have a headache and fever', 'My child has a rash', 'I feel dizzy when standing'].map((starter) => (
                      <button
                        key={starter}
                        onClick={() => void send(starter)}
                        className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[0.74rem] text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              }
              note="Not a diagnosis. In an emergency, contact emergency services."
            />
          </Card>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <Card className="p-4 md:p-5">
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void explainTerm(term)
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <Input
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Type a medical word, test or procedure…"
                  aria-label="Medical term"
                  className="pl-9"
                />
              </div>
              <Button type="submit" loading={termBusy} aria-label="Explain term">
                Explain
              </Button>
            </form>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TERM_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => void explainTerm(chip)}
                  className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[0.74rem] text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
                >
                  {chip}
                </button>
              ))}
            </div>
          </Card>

          {termResult ? (
            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[1rem] font-semibold text-ink">{termResult.term}</h2>
                <button
                  onClick={() => speak(termResult.text)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[0.74rem] font-semibold text-brand-700 hover:bg-brand-50"
                >
                  <Volume2 size={14} aria-hidden="true" /> Read aloud
                </button>
              </div>
              <Markdown text={termResult.text} className="mt-2 text-[0.88rem]" />
            </Card>
          ) : (
            <Card className="px-5 py-8 text-center">
              <BookOpen size={22} className="mx-auto text-brand-300" aria-hidden="true" />
              <p className="mt-2 text-[0.86rem] font-medium text-ink">Plain-language explanations</p>
              <p className="mx-auto mt-1 max-w-sm text-[0.8rem] leading-relaxed text-muted">
                Search any word from a lab report and get what it means, what it measures, and what high or low results
                can indicate.
              </p>
            </Card>
          )}
        </div>
      )}

      <p className="mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
        Metavallo gives health information, not medical advice. For emergencies, contact local emergency services.
      </p>
    </div>
  )
}
