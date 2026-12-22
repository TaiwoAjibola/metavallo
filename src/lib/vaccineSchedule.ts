import { addDays, addMonths, parseDate, toISODate } from './utils'
import type { Vaccination } from './types'

export interface ScheduleEntry {
  name: string
  doseLabel?: string
  dueAt: string
  ageLabel: string
}

interface ScheduleRule {
  name: string
  doseLabel?: string
  ageLabel: string
  at: { days?: number; weeks?: number; months?: number; years?: number }
}

/**
 * A guide to Nigeria's routine childhood immunization schedule (NPI).
 * It is a starting point only: schedules change and a clinician or clinic
 * should always confirm what a child needs.
 */
const NIGERIA_CHILD_SCHEDULE: ScheduleRule[] = [
  { name: 'BCG', doseLabel: 'At birth', ageLabel: 'At birth', at: { days: 0 } },
  { name: 'Hepatitis B', doseLabel: 'Birth dose', ageLabel: 'At birth', at: { days: 0 } },
  { name: 'OPV', doseLabel: 'Dose 0', ageLabel: 'At birth', at: { days: 0 } },
  { name: 'Pentavalent (DPT-HepB-Hib)', doseLabel: 'Dose 1', ageLabel: '6 weeks', at: { weeks: 6 } },
  { name: 'OPV', doseLabel: 'Dose 1', ageLabel: '6 weeks', at: { weeks: 6 } },
  { name: 'PCV', doseLabel: 'Dose 1', ageLabel: '6 weeks', at: { weeks: 6 } },
  { name: 'Rotavirus', doseLabel: 'Dose 1', ageLabel: '6 weeks', at: { weeks: 6 } },
  { name: 'Pentavalent (DPT-HepB-Hib)', doseLabel: 'Dose 2', ageLabel: '10 weeks', at: { weeks: 10 } },
  { name: 'OPV', doseLabel: 'Dose 2', ageLabel: '10 weeks', at: { weeks: 10 } },
  { name: 'PCV', doseLabel: 'Dose 2', ageLabel: '10 weeks', at: { weeks: 10 } },
  { name: 'Rotavirus', doseLabel: 'Dose 2', ageLabel: '10 weeks', at: { weeks: 10 } },
  { name: 'Pentavalent (DPT-HepB-Hib)', doseLabel: 'Dose 3', ageLabel: '14 weeks', at: { weeks: 14 } },
  { name: 'OPV', doseLabel: 'Dose 3', ageLabel: '14 weeks', at: { weeks: 14 } },
  { name: 'PCV', doseLabel: 'Dose 3', ageLabel: '14 weeks', at: { weeks: 14 } },
  { name: 'Rotavirus', doseLabel: 'Dose 3', ageLabel: '14 weeks', at: { weeks: 14 } },
  { name: 'IPV', doseLabel: 'Dose 1', ageLabel: '14 weeks', at: { weeks: 14 } },
  { name: 'Measles', doseLabel: 'Dose 1', ageLabel: '9 months', at: { months: 9 } },
  { name: 'Yellow fever', ageLabel: '9 months', at: { months: 9 } },
  { name: 'Meningitis A', doseLabel: 'Dose 1', ageLabel: '9 months', at: { months: 9 } },
  { name: 'Measles', doseLabel: 'Dose 2', ageLabel: '15 months', at: { months: 15 } },
  { name: 'Meningitis A', doseLabel: 'Dose 2', ageLabel: '15 months', at: { months: 15 } },
]

/** HPV is offered to girls from 9 years in Nigeria's schedule. */
const HPV_RULE: ScheduleRule = { name: 'HPV', doseLabel: 'Dose 1', ageLabel: '9 years', at: { years: 9 } }

export function scheduleForChild(dob: string, sex?: string): ScheduleEntry[] {
  const birth = parseDate(dob)
  if (!birth) return []
  const rules = sex === 'female' ? [...NIGERIA_CHILD_SCHEDULE, HPV_RULE] : NIGERIA_CHILD_SCHEDULE
  return rules.map((rule) => {
    let due = new Date(birth)
    if (rule.at.days) due = addDays(due, rule.at.days)
    if (rule.at.weeks) due = addDays(due, rule.at.weeks * 7)
    if (rule.at.months) due = addMonths(due, rule.at.months)
    if (rule.at.years) due = addMonths(due, rule.at.years * 12)
    return { name: rule.name, doseLabel: rule.doseLabel, dueAt: toISODate(due), ageLabel: rule.ageLabel }
  })
}

export function statusForDueDate(dueAt: string): 'due' | 'overdue' | 'upcoming' {
  const due = parseDate(dueAt)
  if (!due) return 'upcoming'
  const now = new Date()
  const diff = Math.round((due.getTime() - now.getTime()) / 86_400_000)
  if (diff < -7) return 'overdue'
  if (diff <= 14) return 'due'
  return 'upcoming'
}

/**
 * Stored statuses are a snapshot from when a row was written. Display always
 * derives the current status so an "upcoming" vaccine becomes "due" or
 * "overdue" as time passes, without a background job.
 */
export function effectiveVaccineStatus(
  vaccination: Pick<Vaccination, 'status' | 'due_at' | 'administered_at'>,
): Vaccination['status'] {
  if (vaccination.status === 'completed' || vaccination.administered_at) return 'completed'
  if (!vaccination.due_at) return vaccination.status
  return statusForDueDate(vaccination.due_at)
}

export const SCHEDULE_NOTE =
  'Based on Nigeria’s routine immunization guide. Schedules vary by clinic and country, so confirm with your health provider.'
