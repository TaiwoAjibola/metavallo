import type { ProfileKind, RecordCategory, TestStatus } from './types'

export const CATEGORY_LABELS: Record<RecordCategory, string> = {
  lab: 'Lab result',
  imaging: 'Imaging',
  prescription: 'Prescription',
  hospital: 'Hospital record',
  note: "Doctor's note",
  diagnosis: 'Diagnosis',
  allergy: 'Allergy',
  vaccination: 'Vaccination',
  procedure: 'Procedure',
  other: 'Other',
}

export const PROFILE_KIND_LABELS: Record<ProfileKind, string> = {
  self: 'You',
  child: 'Child',
  spouse: 'Spouse',
  parent: 'Parent',
  dependant: 'Dependant',
}

export const TEST_STATUS_LABELS: Record<TestStatus, string> = {
  normal: 'In range',
  high: 'Above range',
  low: 'Below range',
  unknown: 'Check with lab',
}
