import { useMemo, useState } from 'react'
import { CalendarPlus, Download, Printer, Sparkles } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Banner, Button, Card, PageHeader } from '../../components/ui'
import { Markdown } from '../../components/Markdown'
import { aiChat } from '../../lib/ai'
import { consultationQuestionsMessages } from '../../lib/prompts'
import { TEST_STATUS_LABELS } from '../../lib/labels'
import { ageLabel, download, formatDate, todayISO } from '../../lib/utils'
import { effectiveVaccineStatus } from '../../lib/vaccineSchedule'

export function ConsultPrepScreen() {
  const { active, activeData, toast } = useApp()
  const [aiQuestions, setAiQuestions] = useState<string[]>([])
  const [asking, setAsking] = useState(false)

  const summary = useMemo(() => {
    if (!active) return ''

    const activeMeds = activeData.medications.filter((m) => m.active)
    const allergies = activeData.records.filter((r) => r.category === 'allergy')
    const dueVaccines = activeData.vaccinations.filter(
      (v) => effectiveVaccineStatus(v) === 'due' || effectiveVaccineStatus(v) === 'overdue',
    )
    const upcoming = [...activeData.appointments]
      .filter((a) => new Date(a.scheduled_at) >= new Date())
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
    const symptoms = activeData.chat.filter((c) => c.conversation === 'symptoms' && c.role === 'user').slice(-3)

    const latestInterpretations = [...activeData.interpretations]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .filter((entry, index, all) => all.findIndex((other) => other.record_id === entry.record_id) === index)
      .slice(0, 4)

    const abnormal = new Map<string, string>()
    for (const interpretation of latestInterpretations) {
      const record = activeData.records.find((r) => r.id === interpretation.record_id)
      for (const test of interpretation.tests) {
        if (test.status !== 'high' && test.status !== 'low') continue
        const key = test.name.toLowerCase()
        if (abnormal.has(key)) continue
        abnormal.set(
          key,
          `${test.name}: ${test.value} ${test.unit ?? ''} (${TEST_STATUS_LABELS[test.status].toLowerCase()}${
            test.reference_range ? `, lab range ${test.reference_range}` : ''
          }) · ${record?.title ?? 'Report'}, ${formatDate(interpretation.created_at)}`,
        )
      }
    }

    const lines: string[] = []
    lines.push('# Appointment summary')
    lines.push('')
    lines.push(
      `**${active.name}**${active.date_of_birth ? ` · ${ageLabel(active.date_of_birth)}` : ''}${
        active.sex ? ` · ${active.sex[0].toUpperCase()}${active.sex.slice(1)}` : ''
      }`,
    )
    lines.push('')
    lines.push(`Prepared with Metavallo on ${formatDate(new Date().toISOString(), 'long')}.`)
    lines.push('')
    lines.push('## Current medicines')
    lines.push(
      activeMeds.length
        ? activeMeds.map((m) => `- **${m.name}** ${m.dosage}${m.times.length ? ` · ${m.times.join(', ')}` : ''}${m.purpose ? ` · for ${m.purpose}` : ''}`).join('\n')
        : '- None recorded.',
    )
    lines.push('')
    lines.push('## Allergies')
    lines.push(
      allergies.length
        ? allergies.map((r) => `- ${r.title}${r.notes ? `: ${r.notes}` : ''}`).join('\n')
        : '- None recorded. (Please confirm at the visit.)',
    )
    lines.push('')
    lines.push('## Recent results worth discussing')
    lines.push(abnormal.size ? [...abnormal.values()].map((line) => `- ${line}`).join('\n') : '- No abnormal results recorded in recent explained reports.')
    lines.push('')
    lines.push('## What I have been noticing')
    lines.push(
      symptoms.length
        ? symptoms.map((s) => `- ${s.content.replace(/\s+/g, ' ').slice(0, 160)}`).join('\n')
        : '- Nothing recorded. I can add notes at the visit.',
    )
    if (dueVaccines.length) {
      lines.push('')
      lines.push('## Vaccinations due')
      lines.push(dueVaccines.map((v) => `- ${v.name}${v.dose_label ? ` (${v.dose_label})` : ''} · ${v.status} since ${formatDate(v.due_at)}`).join('\n'))
    }
    if (upcoming.length) {
      lines.push('')
      lines.push('## Upcoming appointments')
      lines.push(upcoming.map((a) => `- ${a.title} · ${formatDate(a.scheduled_at, 'long')}${a.provider ? ` · ${a.provider}` : ''}`).join('\n'))
    }
    lines.push('')
    lines.push('## Questions to ask')
    lines.push(
      aiQuestions.length
        ? aiQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')
        : '1. What do these results mean for me?\n2. Do I need any follow-up tests?\n3. Are my medicines still right for me?',
    )
    lines.push('')
    lines.push('*Prepared with Metavallo. This is a personal record, not a medical diagnosis.*')
    return lines.join('\n')
  }, [active, activeData, aiQuestions])

  const suggestQuestions = async () => {
    if (!active) return
    setAsking(true)
    try {
      const answer = await aiChat(consultationQuestionsMessages({ profile: active, summary }))
      const questions = answer
        .split('\n')
        .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim())
        .filter((line) => line.length > 8)
      if (questions.length === 0) throw new Error('No questions came back. Please try again.')
      setAiQuestions(questions)
      toast('Questions added to your summary.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not suggest questions right now.', 'error')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div>
      <PageHeader
        back="/health"
        title="Doctor visit prep"
        subtitle="A clear, organised summary of what matters before your appointment."
      />

      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            if (!active) return
            download(
              `metavallo-appointment-${active.name.split(' ')[0].toLowerCase()}-${todayISO()}.md`,
              summary,
              'text/markdown;charset=utf-8',
            )
          }}
          icon={<Download size={15} />}
        >
          Download
        </Button>
        <Button variant="secondary" size="sm" onClick={() => window.print()} icon={<Printer size={15} />}>
          Print
        </Button>
        <Button variant="soft" size="sm" onClick={suggestQuestions} loading={asking} icon={!asking ? <Sparkles size={15} /> : undefined}>
          Suggest questions
        </Button>
      </div>

      <Banner tone="info" className="no-print mb-4" title="Bring this with you">
        You can show it on your phone, print it, or download it and share it with your clinician. It only includes what
        you have recorded.
      </Banner>

      <Card className="print-plain p-5 md:p-7">
        <Markdown text={summary} className="text-[0.88rem]" />
      </Card>

      <p className="no-print mt-4 flex items-start gap-1.5 text-center text-[0.7rem] leading-relaxed text-muted">
        <CalendarPlus size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        Check any AI-suggested question before using it. Your clinician's advice always comes first.
      </p>
    </div>
  )
}
