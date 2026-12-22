export type ProfileKind = 'self' | 'child' | 'spouse' | 'parent' | 'dependant'

export interface HealthProfile {
  id: string
  owner_id: string
  name: string
  kind: ProfileKind
  relationship?: string
  date_of_birth?: string
  sex?: 'female' | 'male' | 'other'
  color: string
  created_at: string
}

export type RecordCategory =
  | 'lab'
  | 'imaging'
  | 'prescription'
  | 'hospital'
  | 'note'
  | 'diagnosis'
  | 'allergy'
  | 'vaccination'
  | 'procedure'
  | 'other'

export interface MedicalRecord {
  id: string
  health_profile_id: string
  title: string
  category: RecordCategory
  file_path?: string
  file_name?: string
  mime_type?: string
  size_bytes?: number
  notes?: string
  created_at: string
}

export type TestStatus = 'normal' | 'high' | 'low' | 'unknown'

export interface LabTest {
  name: string
  value: string
  unit?: string
  reference_range?: string
  status: TestStatus
  explanation?: string
}

export interface Interpretation {
  id: string
  record_id: string
  health_profile_id: string
  summary: string
  tests: LabTest[]
  flags: string[]
  follow_up: string[]
  questions: string[]
  /** Extracted document text, kept so the report can be discussed offline. */
  source_text?: string
  model?: string
  created_at: string
}

export type Conversation = 'report' | 'symptoms' | 'terms'

export interface ChatMessage {
  id: string
  health_profile_id: string
  record_id?: string | null
  conversation: Conversation
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface Medication {
  id: string
  health_profile_id: string
  name: string
  purpose?: string
  dosage: string
  schedule: string[]
  times: string[]
  start_date: string
  end_date?: string
  refill_at?: string
  active: boolean
  notes?: string
  created_at: string
}

export type DoseStatus = 'taken' | 'missed' | 'skipped'

export interface DoseLog {
  id: string
  medication_id: string
  health_profile_id: string
  scheduled_for: string
  status: DoseStatus
  taken_at?: string
  created_at: string
}

export interface Vaccination {
  id: string
  health_profile_id: string
  name: string
  dose_label?: string
  administered_at?: string
  due_at?: string
  status: 'completed' | 'due' | 'overdue' | 'upcoming'
  verified: boolean
  source?: string
  notes?: string
  created_at: string
}

export interface Measurement {
  id: string
  health_profile_id: string
  kind: string
  value: number
  secondary?: number
  unit: string
  recorded_at: string
  notes?: string
  created_at: string
}

export type ReminderKind = 'medication' | 'appointment' | 'vaccination' | 'screening' | 'custom'

export interface Reminder {
  id: string
  health_profile_id: string
  kind: ReminderKind
  title: string
  due_at: string
  done: boolean
  recurring?: string | null
  created_at: string
}

export interface Appointment {
  id: string
  health_profile_id: string
  title: string
  provider?: string
  location?: string
  scheduled_at: string
  notes?: string
  created_at: string
}

export interface Caregiver {
  id: string
  health_profile_id: string
  email: string
  role: 'viewer' | 'caregiver'
  status: 'invited' | 'active'
  created_at: string
}

export interface Account {
  id: string
  name: string
  email?: string
}

export interface Toast {
  id: string
  message: string
  tone: 'success' | 'error' | 'info'
}
