import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mic, Send, Volume2 } from 'lucide-react'
import { Markdown } from './Markdown'
import { cn } from '../lib/utils'
import { listenOnce, speechInputSupported, speechOutputSupported, speak, stopSpeaking } from '../lib/speech'

export interface ChatItem {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export function ChatBox({
  messages,
  busy,
  onSend,
  placeholder = 'Type your message…',
  empty,
  voice = false,
  note,
  className,
}: {
  messages: ChatItem[]
  busy: boolean
  onSend: (text: string) => void
  placeholder?: string
  empty?: ReactNode
  voice?: boolean
  note?: ReactNode
  className?: string
}) {
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const stopListening = useRef<(() => void) | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, busy])

  useEffect(() => () => stopListening.current?.(), [])

  const send = () => {
    const clean = text.trim()
    if (!clean || busy) return
    onSend(clean)
    setText('')
  }

  const toggleMic = () => {
    if (listening) {
      stopListening.current?.()
      setListening(false)
      return
    }
    stopSpeaking()
    setListening(true)
    stopListening.current = listenOnce({
      onResult: (transcript) => setText((current) => (current ? `${current} ${transcript}` : transcript)),
      onEnd: () => setListening(false),
      onError: () => setListening(false),
    })
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto pb-3" aria-live="polite">
        {messages.length === 0 && empty}
        {messages.map((message) => (
          <div key={message.id} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div
              className={cn(
                'max-w-[88%] rounded-2xl px-4 py-2.5 text-[0.9rem] leading-relaxed',
                message.role === 'user'
                  ? 'rounded-br-md bg-brand-600 text-white'
                  : 'rounded-bl-md border border-line bg-white text-ink shadow-sm',
              )}
            >
              {message.role === 'assistant' ? (
                <>
                  <Markdown text={message.content} />
                  {voice && speechOutputSupported() && (
                    <button
                      onClick={() => speak(message.content)}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.72rem] font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                    >
                      <Volume2 size={13} aria-hidden="true" /> Read aloud
                    </button>
                  )}
                </>
              ) : (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 shadow-sm">
              <span className="size-2 animate-bounce rounded-full bg-brand-300" />
              <span className="size-2 animate-bounce rounded-full bg-brand-400 [animation-delay:120ms]" />
              <span className="size-2 animate-bounce rounded-full bg-brand-500 [animation-delay:240ms]" />
              <span className="sr-only">Metavallo is thinking</span>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
        className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 shadow-soft"
      >
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              send()
            }
          }}
          rows={1}
          placeholder={placeholder}
          aria-label={placeholder}
          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[0.9rem] text-ink placeholder:text-muted/60 focus:outline-none"
        />
        {voice && speechInputSupported() && (
          <button
            type="button"
            onClick={toggleMic}
            aria-label={listening ? 'Stop voice input' : 'Speak instead of typing'}
            aria-pressed={listening}
            className={cn(
              'flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors',
              listening ? 'bg-danger-soft text-danger' : 'text-muted hover:bg-brand-50 hover:text-brand-700',
            )}
          >
            <Mic size={18} className={listening ? 'animate-pulse' : ''} aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !text.trim()}
          aria-label="Send message"
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={17} aria-hidden="true" />
        </button>
      </form>
      {note && <div className="pt-2 text-center text-[0.7rem] leading-relaxed text-muted">{note}</div>}
    </div>
  )
}
