import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronsUpDown, Plus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Sheet } from './ui'
import { Button } from './ui'
import { Avatar } from './ui'
import { ageLabel } from '../lib/utils'

const KIND_LABEL: Record<string, string> = {
  self: 'You',
  child: 'Child',
  spouse: 'Spouse',
  parent: 'Parent',
  dependant: 'Dependant',
}

export function ProfileSwitcher() {
  const { profiles, active, setActive } = useApp()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  if (!active) return null

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={`Switch profile. Current profile: ${active.name}`}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5 text-left transition-colors hover:border-brand-200"
      >
        <Avatar name={active.name} color={active.color} size={28} />
        <span className="max-w-[7.5rem] truncate text-[0.82rem] font-semibold text-ink">
          {active.name.split(' ')[0]}
        </span>
        <ChevronsUpDown size={14} className="shrink-0 text-muted" aria-hidden="true" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Switch profile" description="Health information is kept separate for each person.">
        <ul className="space-y-2">
          {profiles.map((profile) => {
            const isActive = profile.id === active.id
            return (
              <li key={profile.id}>
                <button
                  onClick={() => {
                    setActive(profile.id)
                    setOpen(false)
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white p-3 text-left transition-colors hover:border-brand-200"
                >
                  <Avatar name={profile.name} color={profile.color} size={42} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.92rem] font-semibold text-ink">{profile.name}</span>
                    <span className="block text-[0.75rem] text-muted">
                      {KIND_LABEL[profile.kind] ?? 'Profile'}
                      {profile.date_of_birth ? ` · ${ageLabel(profile.date_of_birth)}` : ''}
                    </span>
                  </span>
                  {isActive && (
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand-600 text-white">
                      <Check size={14} aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        <Button
          variant="soft"
          full
          className="mt-4"
          icon={<Plus size={16} />}
          onClick={() => {
            setOpen(false)
            navigate('/family')
          }}
        >
          Manage family profiles
        </Button>
      </Sheet>
    </>
  )
}
