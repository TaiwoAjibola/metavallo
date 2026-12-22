import { backend } from './backend'
import type { DoseLog, HealthProfile, Interpretation, LabTest, MedicalRecord, Medication, Measurement, Reminder, Vaccination } from './types'
import { addDays, addMonths, toISODate } from './utils'
import { scheduleForChild, statusForDueDate } from './vaccineSchedule'

const daysAgo = (n: number) => toISODate(addDays(new Date(), -n))
const inDays = (n: number) => toISODate(addDays(new Date(), n))
const atTime = (date: string, time: string) => `${date}T${time}:00`
const stamp = (date: string) => new Date(`${date}T09:00:00`).toISOString()

async function addLabReport(input: {
  profileId: string
  title: string
  days: number
  summary: string
  tests: LabTest[]
  flags?: string[]
  followUp?: string[]
  questions?: string[]
  notes?: string
}) {
  const date = daysAgo(input.days)
  const record = await backend.insert<MedicalRecord>('records', {
    health_profile_id: input.profileId,
    title: input.title,
    category: 'lab',
    notes: input.notes,
    created_at: stamp(date),
  })
  await backend.insert<Interpretation>('interpretations', {
    record_id: record.id,
    health_profile_id: input.profileId,
    summary: input.summary,
    tests: input.tests,
    flags: input.flags ?? [],
    follow_up: input.followUp ?? [],
    questions: input.questions ?? [],
    source_text: input.tests
      .map((test) => `${test.name}: ${test.value} ${test.unit ?? ''} (reference: ${test.reference_range ?? 'not given'})`)
      .join('\n'),
    model: 'sample-data',
    created_at: stamp(date),
  })
  return record
}

/**
 * A small, realistic family so the app can be explored immediately.
 * Everything here is fictional and can be deleted.
 */
export async function seedSampleFamily(ownerId: string): Promise<void> {
  const amara = await backend.insert<HealthProfile>('health_profiles', {
    owner_id: ownerId,
    name: 'Amara Okafor',
    kind: 'self',
    date_of_birth: '1990-04-12',
    sex: 'female',
    color: '#1F7049',
  })
  const tunde = await backend.insert<HealthProfile>('health_profiles', {
    owner_id: ownerId,
    name: 'Tunde Okafor',
    kind: 'spouse',
    relationship: 'Husband',
    date_of_birth: '1988-11-21',
    sex: 'male',
    color: '#1D5C8F',
  })
  const childDob = toISODate(addMonths(new Date(), -9))
  const zuri = await backend.insert<HealthProfile>('health_profiles', {
    owner_id: ownerId,
    name: 'Zuri Okafor',
    kind: 'child',
    relationship: 'Daughter',
    date_of_birth: childDob,
    sex: 'female',
    color: '#B45309',
  })
  const ngozi = await backend.insert<HealthProfile>('health_profiles', {
    owner_id: ownerId,
    name: 'Ngozi Okafor',
    kind: 'parent',
    relationship: 'Mother',
    date_of_birth: '1952-02-09',
    sex: 'female',
    color: '#7A4E7E',
  })

  await addLabReport({
    profileId: amara.id,
    title: 'Full blood count',
    days: 24,
    notes: 'Routine check at the clinic.',
    summary:
      'Your haemoglobin is a little below the laboratory range, and your red cells are smaller than usual. This pattern can sometimes be seen with iron deficiency, but it is not a diagnosis. The rest of the count looks within range. It is worth reviewing with a clinician.',
    tests: [
      { name: 'Haemoglobin', value: '10.8', unit: 'g/dL', reference_range: '12.0 - 15.0', status: 'low', explanation: 'The oxygen-carrying protein in your red blood cells. A low value can cause tiredness.' },
      { name: 'White blood cells', value: '6.2', unit: '10³/µL', reference_range: '4.0 - 11.0', status: 'normal', explanation: 'Cells that fight infection. This is in range.' },
      { name: 'Platelets', value: '250', unit: '10³/µL', reference_range: '150 - 450', status: 'normal', explanation: 'Help your blood clot. This is in range.' },
      { name: 'MCV', value: '78', unit: 'fL', reference_range: '80 - 100', status: 'low', explanation: 'The average size of your red cells. Small cells can go with low iron, among other causes.' },
    ],
    flags: ['Haemoglobin is below the laboratory range. If you feel very tired, breathless, or dizzy, see a clinician soon.'],
    followUp: ['Book a routine appointment to review the result.', 'Bring this report to the appointment.', 'Do not start iron supplements without advice: the cause should be checked first.'],
    questions: ['What might be causing my low haemoglobin?', 'Should I have iron studies done?', 'Which symptoms should make me come back sooner?'],
  })

  await addLabReport({
    profileId: amara.id,
    title: 'Fasting blood sugar',
    days: 5,
    summary:
      'Your fasting blood sugar is within the laboratory range at 5.4 mmol/L. It is a single reading, so it shows a snapshot rather than a pattern. Keeping the report is useful for comparing later.',
    tests: [
      { name: 'Fasting glucose', value: '5.4', unit: 'mmol/L', reference_range: '3.9 - 5.5', status: 'normal', explanation: 'Blood sugar after not eating for 8 hours or more. This is in range.' },
    ],
    followUp: ['No action is needed based on this result alone.', 'If you have thirst, frequent urination or unexplained weight loss, mention it to a clinician.'],
    questions: ['Should I check my blood sugar again this year?'],
  })

  await addLabReport({
    profileId: amara.id,
    title: 'Full blood count · earlier',
    days: 210,
    notes: 'From last year’s check-up.',
    summary:
      'At this earlier check, your haemoglobin and red cell size were both within the laboratory ranges. Keeping this report lets you compare how things have changed since.',
    tests: [
      { name: 'Haemoglobin', value: '12.1', unit: 'g/dL', reference_range: '12.0 - 15.0', status: 'normal', explanation: 'The oxygen-carrying protein in red blood cells. This was in range at the time.' },
      { name: 'White blood cells', value: '5.8', unit: '10³/µL', reference_range: '4.0 - 11.0', status: 'normal', explanation: 'Cells that fight infection.' },
      { name: 'Platelets', value: '260', unit: '10³/µL', reference_range: '150 - 450', status: 'normal', explanation: 'Help the blood clot.' },
      { name: 'MCV', value: '84', unit: 'fL', reference_range: '80 - 100', status: 'normal', explanation: 'Average size of the red cells. This was in range.' },
    ],
    followUp: ['Nothing to do from this older result.', 'Open Compare to see what changed since then.'],
  })

  await addLabReport({
    profileId: tunde.id,
    title: 'Lipid profile',
    days: 12,
    summary:
      'Your total cholesterol and LDL ("bad") cholesterol are above the laboratory ranges. HDL ("good") cholesterol looks within range. High LDL over time is linked to heart and blood vessel problems, so this is worth discussing with a clinician rather than ignoring.',
    tests: [
      { name: 'Total cholesterol', value: '6.4', unit: 'mmol/L', reference_range: 'Below 5.2', status: 'high', explanation: 'The total amount of cholesterol in the blood.' },
      { name: 'LDL cholesterol', value: '4.2', unit: 'mmol/L', reference_range: 'Below 3.4', status: 'high', explanation: 'Often called "bad" cholesterol. High levels can build up in blood vessels over time.' },
      { name: 'HDL cholesterol', value: '1.1', unit: 'mmol/L', reference_range: 'Above 1.0', status: 'normal', explanation: 'Often called "good" cholesterol. This is in range.' },
      { name: 'Triglycerides', value: '1.8', unit: 'mmol/L', reference_range: 'Below 1.7', status: 'high', explanation: 'A type of fat in the blood. Slightly above range.' },
    ],
    flags: ['LDL cholesterol is above the laboratory range. This is a long-term risk factor, not an emergency.'],
    followUp: ['Book a routine appointment to discuss this result.', 'Ask whether diet, exercise or medication is appropriate for you.', 'Repeat the test when your clinician advises.'],
    questions: ['Do I need treatment, or should I try lifestyle changes first?', 'Should my family members be screened?', 'When should I repeat this test?'],
  })

  await addLabReport({
    profileId: ngozi.id,
    title: 'Blood pressure & renal screen',
    days: 40,
    summary:
      'Your kidney-related tests are mostly within range. The report notes raised blood pressure readings at the visit. Raised blood pressure often has no symptoms, so the clinic readings matter more than how you feel.',
    tests: [
      { name: 'Creatinine', value: '82', unit: 'µmol/L', reference_range: '45 - 90', status: 'normal', explanation: 'A kidney function marker.' },
      { name: 'Potassium', value: '4.3', unit: 'mmol/L', reference_range: '3.5 - 5.1', status: 'normal', explanation: 'A salt in the blood that matters for the heart.' },
      { name: 'Systolic BP (clinic)', value: '150', unit: 'mmHg', reference_range: 'Below 130', status: 'high', explanation: 'The top blood pressure number at the visit.' },
      { name: 'Diastolic BP (clinic)', value: '95', unit: 'mmHg', reference_range: 'Below 80', status: 'high', explanation: 'The bottom blood pressure number at the visit.' },
    ],
    flags: ['Blood pressure recorded at the clinic was raised (150/95). Repeated raised readings need medical review.'],
    followUp: ['Keep taking prescribed medication as directed.', 'Check blood pressure again within a week.', 'Seek care now for chest pain, severe headache, weakness on one side, or trouble breathing.'],
    questions: ['Is my current dose still right for me?', 'Should I monitor at home?'],
  })

  const amlodipine = await backend.insert<Medication>('medications', {
    health_profile_id: ngozi.id,
    name: 'Amlodipine',
    purpose: 'Blood pressure',
    dosage: '5 mg, one tablet',
    schedule: ['Daily'],
    times: ['08:00'],
    start_date: daysAgo(60),
    refill_at: inDays(6),
    active: true,
    notes: 'Prescribed at the clinic. Do not change the dose without your clinician.',
  })

  for (let i = 4; i >= 1; i -= 1) {
    const day = daysAgo(i)
    await backend.insert<DoseLog>('dose_logs', {
      medication_id: amlodipine.id,
      health_profile_id: ngozi.id,
      scheduled_for: atTime(day, '08:00'),
      status: i === 3 ? 'missed' : 'taken',
      taken_at: i === 3 ? undefined : atTime(day, '08:12'),
    })
  }

  const schedule = scheduleForChild(childDob, 'female')
  for (const entry of schedule) {
    const due = new Date(`${entry.dueAt}T12:00:00`)
    const done = due.getTime() < addDays(new Date(), -30).getTime()
    const vaccination: Omit<Vaccination, 'id' | 'created_at'> = {
      health_profile_id: zuri.id,
      name: entry.name,
      dose_label: entry.doseLabel,
      due_at: entry.dueAt,
      administered_at: done ? entry.dueAt : undefined,
      status: done ? 'completed' : statusForDueDate(entry.dueAt),
      verified: false,
      source: 'Nigeria routine immunization guide',
    }
    await backend.insert<Vaccination>('vaccinations', vaccination)
  }

  const bpSeries = [
    { days: 150, value: 128, secondary: 82 },
    { days: 120, value: 132, secondary: 84 },
    { days: 90, value: 126, secondary: 80 },
    { days: 60, value: 134, secondary: 86 },
    { days: 30, value: 130, secondary: 82 },
    { days: 7, value: 124, secondary: 78 },
  ]
  for (const bp of bpSeries) {
    await backend.insert<Measurement>('measurements', {
      health_profile_id: amara.id,
      kind: 'Blood pressure',
      value: bp.value,
      secondary: bp.secondary,
      unit: 'mmHg',
      recorded_at: `${daysAgo(bp.days)}T08:30:00`,
    })
  }
  for (const sugar of [
    { days: 190, value: 5.1 },
    { days: 110, value: 5.6 },
    { days: 5, value: 5.4 },
  ]) {
    await backend.insert<Measurement>('measurements', {
      health_profile_id: amara.id,
      kind: 'Blood sugar',
      value: sugar.value,
      unit: 'mmol/L',
      recorded_at: `${daysAgo(sugar.days)}T07:45:00`,
    })
  }
  for (const bp of [
    { days: 20, value: 150, secondary: 95 },
    { days: 12, value: 145, secondary: 92 },
    { days: 4, value: 138, secondary: 88 },
  ]) {
    await backend.insert<Measurement>('measurements', {
      health_profile_id: ngozi.id,
      kind: 'Blood pressure',
      value: bp.value,
      secondary: bp.secondary,
      unit: 'mmHg',
      recorded_at: `${daysAgo(bp.days)}T09:15:00`,
    })
  }

  await backend.insert<Reminder>('reminders', {
    health_profile_id: ngozi.id,
    kind: 'medication',
    title: 'Refill Amlodipine',
    due_at: inDays(6),
    done: false,
  })
  await backend.insert<Reminder>('reminders', {
    health_profile_id: amara.id,
    kind: 'screening',
    title: 'Book annual check-up',
    due_at: inDays(14),
    done: false,
  })

  await backend.insert('appointments', {
    health_profile_id: amara.id,
    title: 'General check-up',
    provider: 'Dr. Bello',
    location: 'Lagoon Hospital, Lagos',
    scheduled_at: `${inDays(7)}T10:30:00`,
    notes: 'Bring the recent blood count and glucose reports.',
  })

  await backend.insert('caregivers', {
    health_profile_id: ngozi.id,
    email: 'tunde.okafor@example.com',
    role: 'caregiver',
    status: 'invited',
  })
}

export const SAMPLE_NOTE = 'Sample family data. Everything is fictional and can be deleted at any time.'
