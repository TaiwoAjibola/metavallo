import { parseJsonLoose } from './utils'

export const AI_MODEL = 'openai/gpt-oss-120b'

export interface AiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AiOptions {
  json?: boolean
  temperature?: number
  maxTokens?: number
  model?: string
}

export const AI_DISCLAIMER =
  'Metavallo explains health information. It does not diagnose conditions or replace a doctor.'

export async function aiChat(messages: AiMessage[], options: AiOptions = {}): Promise<string> {
  const response = await fetch('/api/groq', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: options.model ?? AI_MODEL,
      messages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 1600,
      json: options.json ?? false,
    }),
  })

  const data = (await response.json().catch(() => null)) as
    | { choices?: { message?: { content?: string } }[]; error?: string | { message?: string } }
    | null

  if (!response.ok) {
    const upstream = typeof data?.error === 'string' ? data.error : data?.error?.message
    throw new Error(upstream || `The AI service returned ${response.status}. Please try again.`)
  }

  const content = data?.choices?.[0]?.message?.content?.trim()
  if (!content) throw new Error('The AI service returned an empty answer. Please try again.')
  return content
}

/**
 * Asks for JSON. Some models do not support JSON mode, so we retry without it
 * and parse the answer leniently either way.
 */
export async function aiJson<T>(messages: AiMessage[], options: AiOptions = {}): Promise<T> {
  let text: string
  try {
    text = await aiChat(messages, { ...options, json: true })
  } catch {
    text = await aiChat(messages, { ...options, json: false })
  }
  return parseJsonLoose<T>(text)
}
