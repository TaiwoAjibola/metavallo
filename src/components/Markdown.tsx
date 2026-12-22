import { useMemo, type ReactNode } from 'react'
import { cn } from '../lib/utils'

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g)
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>
    return <span key={index}>{part}</span>
  })
}

type Block = { type: 'p' | 'h3' | 'h4' | 'ul' | 'ol'; lines: string[] }

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = []
  let current: Block | null = null
  const flush = () => {
    if (current) blocks.push(current)
    current = null
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      flush()
      continue
    }
    if (/^###\s+/.test(line)) {
      flush()
      blocks.push({ type: 'h4', lines: [line.replace(/^###\s+/, '')] })
      continue
    }
    if (/^##?\s+/.test(line)) {
      flush()
      blocks.push({ type: 'h3', lines: [line.replace(/^##?\s+/, '')] })
      continue
    }
    if (/^\s*[-*•]\s+/.test(line)) {
      if (!current || current.type !== 'ul') {
        flush()
        current = { type: 'ul', lines: [] }
      }
      current.lines.push(line.replace(/^\s*[-*•]\s+/, ''))
      continue
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      if (!current || current.type !== 'ol') {
        flush()
        current = { type: 'ol', lines: [] }
      }
      current.lines.push(line.replace(/^\s*\d+[.)]\s+/, ''))
      continue
    }
    if (current && current.type === 'p') {
      current.lines.push(line)
      continue
    }
    flush()
    current = { type: 'p', lines: [line] }
  }
  flush()
  return blocks
}

/** A deliberately small markdown renderer for AI answers. No HTML injection. */
export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text])
  return (
    <div className={cn('prose-health', className)}>
      {blocks.map((block, index) => {
        if (block.type === 'h3') return <h3 key={index}>{renderInline(block.lines[0])}</h3>
        if (block.type === 'h4') return <h4 key={index}>{renderInline(block.lines[0])}</h4>
        if (block.type === 'ul')
          return (
            <ul key={index}>
              {block.lines.map((line, i) => (
                <li key={i}>{renderInline(line)}</li>
              ))}
            </ul>
          )
        if (block.type === 'ol')
          return (
            <ol key={index}>
              {block.lines.map((line, i) => (
                <li key={i}>{renderInline(line)}</li>
              ))}
            </ol>
          )
        return <p key={index}>{renderInline(block.lines.join(' '))}</p>
      })}
    </div>
  )
}
