/** Tiny iCalendar generator so reminders can reach the phone's calendar. */

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function icsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export function dateAtTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`)
}

export interface IcsEvent {
  uid: string
  title: string
  start: Date
  durationMinutes?: number
  rrule?: string
  description?: string
  location?: string
}

export function buildIcs(events: IcsEvent[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Metavallo//Health Companion//EN', 'CALSCALE:GREGORIAN']
  for (const event of events) {
    const end = new Date(event.start.getTime() + (event.durationMinutes ?? 20) * 60_000)
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${event.uid}@metavallo`)
    lines.push(`DTSTAMP:${icsDate(new Date())}`)
    lines.push(`DTSTART:${icsDate(event.start)}`)
    lines.push(`DTEND:${icsDate(end)}`)
    lines.push(`SUMMARY:${escapeText(event.title)}`)
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`)
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`)
    if (event.rrule) lines.push(`RRULE:${event.rrule}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
