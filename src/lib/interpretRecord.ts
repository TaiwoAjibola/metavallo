import { AI_MODEL, aiJson } from './ai'
import { backend } from './backend'
import { extractDocumentText } from './extract'
import { interpretMessages } from './prompts'
import type { HealthProfile, Interpretation, LabTest, MedicalRecord } from './types'

interface AiInterpretation {
  summary?: string
  tests?: Partial<LabTest>[]
  flags?: string[]
  follow_up?: string[]
  questions?: string[]
}

/**
 * Reads a stored document, sends its text to the AI, and returns an
 * interpretation ready to be saved. The original file is never modified.
 */
export async function interpretRecord(input: {
  record: MedicalRecord
  profile: HealthProfile
  notes?: string
  onProgress?: (label: string, ratio?: number) => void
}): Promise<Omit<Interpretation, 'id' | 'created_at'>> {
  if (!input.record.file_path) {
    throw new Error('This record has no document attached. Upload a report to explain it.')
  }
  input.onProgress?.('Opening the document…')
  const url = await backend.fileUrl(input.record.file_path)
  const blob = await (await fetch(url)).blob()
  const file = new File([blob], input.record.file_name ?? 'record', {
    type: input.record.mime_type || blob.type || 'application/octet-stream',
  })

  const text = await extractDocumentText(file, (label, ratio) => input.onProgress?.(label, ratio))
  input.onProgress?.('Explaining the results in plain language…')

  const result = await aiJson<AiInterpretation>(
    interpretMessages({
      profile: input.profile,
      documentText: text,
      fileName: input.record.file_name,
      notes: input.notes ?? input.record.notes,
    }),
    { maxTokens: 2600, temperature: 0.25 },
  )

  if (!result.summary) throw new Error('The AI could not summarise this document. Please try again.')

  const tests: LabTest[] = (result.tests ?? []).map((test) => ({
    name: String(test.name ?? 'Test'),
    value: String(test.value ?? ''),
    unit: test.unit ?? '',
    reference_range: test.reference_range ?? '',
    status: (['normal', 'high', 'low', 'unknown'].includes(String(test.status)) ? test.status : 'unknown') as LabTest['status'],
    explanation: test.explanation ?? '',
  }))

  return {
    record_id: input.record.id,
    health_profile_id: input.profile.id,
    summary: result.summary,
    tests,
    flags: result.flags ?? [],
    follow_up: result.follow_up ?? [],
    questions: result.questions ?? [],
    source_text: text,
    model: AI_MODEL,
  }
}
