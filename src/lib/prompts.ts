import type { AiMessage } from './ai'
import type { HealthProfile, Interpretation, LabTest } from './types'

const SAFETY = `You are part of Metavallo, a family health companion used in Nigeria and beyond.
You are an information assistant, not a clinician. You never diagnose, never prescribe, and never change a prescribed dose.
Use plain language at roughly a 6th-grade reading level. Prefer short sentences. Be warm and calm, never alarmist.
Say clearly when something is uncertain. If a finding could be urgent, tell the person to seek care now.
Never invent numbers, units, reference ranges, dates or test names. Only use what is in the provided context.`

export function profileContext(profile: HealthProfile): string {
  const lines = [`Name: ${profile.name}`, `Profile type: ${profile.kind}`]
  if (profile.date_of_birth) lines.push(`Date of birth: ${profile.date_of_birth}`)
  if (profile.sex) lines.push(`Sex: ${profile.sex}`)
  return `Context about the person:\n${lines.join('\n')}`
}

export function interpretMessages(input: {
  profile: HealthProfile
  documentText: string
  fileName?: string
  notes?: string
}): AiMessage[] {
  const system = `${SAFETY}

Your task: explain a medical document in plain language.

Rules for this task:
- Read the document text carefully. If a value or reference range is missing or unclear, say so instead of guessing.
- Compare each value with the reference range printed in the document. If no range is printed, set status to "unknown" and say that the laboratory's range is needed.
- A single abnormal value is not a diagnosis. Describe possible explanations with words like "can sometimes be caused by".
- Mention interactions between related results only when the document supports it (for example, low haemoglobin with low MCV).
- Keep the summary to 2-4 short sentences.
- flags: only findings that need attention, each with a clear next step. For possible emergencies, say to seek care now.
- follow_up: practical, non-prescriptive next steps.
- questions: useful questions to ask a clinician.

Return valid JSON only, in exactly this shape:
{
  "summary": string,
  "tests": [{ "name": string, "value": string, "unit": string, "reference_range": string, "status": "normal" | "high" | "low" | "unknown", "explanation": string }],
  "flags": string[],
  "follow_up": string[],
  "questions": string[]
}`

  const user = `${profileContext(input.profile)}

${input.fileName ? `Document: ${input.fileName}` : 'Document: uploaded medical record'}
${input.notes ? `The person added this note: ${input.notes}` : ''}

--- DOCUMENT TEXT START ---
${input.documentText}
--- DOCUMENT TEXT END ---

Explain this document now. Return JSON only.`
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

export function reportChatMessages(input: {
  profile: HealthProfile
  documentText: string
  interpretation?: Interpretation
  history: { role: 'user' | 'assistant'; content: string }[]
  question: string
}): AiMessage[] {
  const system = `${SAFETY}

You are helping someone understand one specific medical report. Answer from the report first.
If the report does not contain the answer, say so and then give general medical information clearly labelled as general.
Keep answers under 180 words unless the person asks for more detail.
Do not repeat the whole report. Answer the question, explain unfamiliar words, and be reassuring without hiding concerning findings.

${profileContext(input.profile)}

--- REPORT TEXT ---
${input.documentText}

--- PREVIOUS AI INTERPRETATION ---
${input.interpretation ? JSON.stringify({ summary: input.interpretation.summary, tests: input.interpretation.tests, flags: input.interpretation.flags }) : 'None yet.'}`

  return [
    { role: 'system', content: system },
    ...input.history.slice(-10),
    { role: 'user', content: input.question },
  ]
}

export function symptomMessages(input: {
  profile: HealthProfile
  history: { role: 'user' | 'assistant'; content: string }[]
  message: string
}): AiMessage[] {
  const system = `${SAFETY}

You are Metavallo's symptom guide. Help the person think clearly about symptoms they are having.

Follow this order:
1. Safety first. If the message suggests an emergency (for example chest pain, trouble breathing, stroke signs, heavy bleeding, a seizure, a fever in a very young baby, or thoughts of self-harm), say clearly and calmly to seek emergency care now, and name the general option (emergency room, call emergency services, or a nearby clinic).
2. If you need context, ask at most two focused follow-up questions. Do not ask for a lot at once.
3. Offer possible common explanations using "possible explanations", never a diagnosis.
4. Recommend a level of care in bold: Self-care, Routine appointment, Same-day/urgent care, or Emergency.
5. Mention warning signs that should change that advice.
6. Never recommend prescription medicines or doses. Simple comfort measures are fine.

Keep the answer under 200 words unless the person asks for more. End with a short reminder that this is not a diagnosis when appropriate.`

  return [
    { role: 'system', content: system },
    ...input.history.slice(-10),
    { role: 'user', content: input.message },
  ]
}

export function termMessages(input: { term: string; context?: string }): AiMessage[] {
  const system = `${SAFETY}

Explain a medical term or procedure clearly. Cover:
1. What it means in plain words.
2. What it measures or describes.
3. Why a clinician might use it.
4. What high, low or abnormal findings can indicate, if applicable.

Use short paragraphs or a few bullet points. Under 180 words. If the term is ambiguous, explain the most common meaning and say so.`
  return [
    { role: 'system', content: system },
    { role: 'user', content: `Explain: ${input.term}${input.context ? `\nContext: ${input.context}` : ''}` },
  ]
}

export function compareSummaryMessages(input: {
  profile: HealthProfile
  changes: { name: string; previous: LabTest; current: LabTest }[]
}): AiMessage[] {
  const system = `${SAFETY}

You are summarising changes between two reports for the same person.
Rules:
- Only discuss the tests provided.
- Unit or reference-range differences matter: if the units differ, say the values may not be directly comparable.
- Do not conclude that a change is dangerous. Say whether it is worth mentioning to a clinician.
- Keep it to 3-5 short sentences, then up to 3 bullet points of what to do next.

Return plain text (not JSON).`
  const user = `${profileContext(input.profile)}

Changes:
${input.changes
  .map(
    (c) =>
      `- ${c.name}: previous ${c.previous.value}${c.previous.unit ?? ''} (${c.previous.status}), current ${c.current.value}${c.current.unit ?? ''} (${c.current.status}); reference now: ${c.current.reference_range || 'not given'}`,
  )
  .join('\n')}`
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

export function consultationQuestionsMessages(input: {
  profile: HealthProfile
  summary: string
}): AiMessage[] {
  const system = `${SAFETY}

Write 5-7 short questions this person could ask their clinician at an appointment, based only on the provided summary. Each question should be specific and useful, not generic. Return a simple numbered list, no introduction.`
  return [
    { role: 'system', content: system },
    { role: 'user', content: `${profileContext(input.profile)}\n\nAppointment summary:\n${input.summary}` },
  ]
}

export function trendsSummaryMessages(input: {
  profile: HealthProfile
  measurements: { kind: string; value: number; secondary?: number; unit: string; recorded_at: string }[]
  recurringFlags: string[]
}): AiMessage[] {
  const system = `${SAFETY}

Summarise the health measurements and recurring report findings below in 3-6 short sentences.
Point out patterns only when the numbers support them. Do not diagnose. End with one practical suggestion and, if warranted, a recommendation to see a clinician. Plain text, no JSON.`
  const rows = input.measurements
    .slice(-40)
    .map((m) => `${m.recorded_at.slice(0, 10)} ${m.kind}: ${m.value}${m.secondary ? `/${m.secondary}` : ''} ${m.unit}`)
    .join('\n')
  const user = `${profileContext(input.profile)}

Measurements:
${rows || 'None recorded.'}

Recurring findings from reports:
${input.recurringFlags.length ? input.recurringFlags.map((f) => `- ${f}`).join('\n') : 'None.'}`
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}
