import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * The only server-side code in Metavallo. It keeps the Groq key out of the
 * browser bundle. Deployed automatically as a Vercel function at /api/groq,
 * and mounted into the Vite dev server by vite.config.ts.
 */

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const ALLOWED_MODELS = new Set(['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'])
const DEFAULT_MODEL = 'openai/gpt-oss-120b'
const MAX_MESSAGES = 40
const MAX_TOTAL_CHARS = 60_000

interface ChatMessage {
  role: string
  content: string
}

interface ChatBody {
  model?: string
  messages?: ChatMessage[]
  temperature?: number
  max_tokens?: number
  json?: boolean
}

type RequestWithBody = IncomingMessage & { body?: unknown }

async function readJson(req: RequestWithBody): Promise<ChatBody> {
  if (req.body && typeof req.body === 'object') return req.body as ChatBody
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(Buffer.from(chunk))
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return {}
  return JSON.parse(raw) as ChatBody
}

function send(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

export default async function handler(req: RequestWithBody, res: ServerResponse) {
  if (req.method !== 'POST') {
    send(res, 405, { error: 'Use POST for this endpoint.' })
    return
  }

  const key = process.env.GROQ_API_KEY
  if (!key) {
    send(res, 500, { error: 'The AI key is not configured on the server.' })
    return
  }

  let body: ChatBody
  try {
    body = await readJson(req)
  } catch {
    send(res, 400, { error: 'Invalid JSON body.' })
    return
  }

  const messages = Array.isArray(body.messages) ? body.messages : []
  if (messages.length === 0) {
    send(res, 400, { error: 'messages is required.' })
    return
  }
  if (messages.length > MAX_MESSAGES) {
    send(res, 400, { error: 'Too many messages in one request.' })
    return
  }
  const totalChars = messages.reduce((n, m) => n + String(m.content ?? '').length, 0)
  if (totalChars > MAX_TOTAL_CHARS) {
    send(res, 400, { error: 'The conversation is too long. Start a new chat or upload a shorter document.' })
    return
  }

  const model = body.model && ALLOWED_MODELS.has(body.model) ? body.model : DEFAULT_MODEL
  const payload = {
    model,
    messages: messages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user',
      content: String(m.content ?? ''),
    })),
    temperature: Math.min(Math.max(Number(body.temperature ?? 0.4), 0), 1),
    max_tokens: Math.min(Math.max(Number(body.max_tokens ?? 1600), 64), 4096),
    ...(body.json ? { response_format: { type: 'json_object' } } : {}),
  }

  try {
    const upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const text = await upstream.text()
    res.statusCode = upstream.status
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.end(text)
  } catch {
    send(res, 502, { error: 'Could not reach the AI service. Check your connection and try again.' })
  }
}
