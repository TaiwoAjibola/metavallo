import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useApp } from './context/AppContext'
import { AppShell } from './components/AppShell'
import { Logo } from './components/Logo'
import { Spinner } from './components/ui'
import { LandingPage } from './features/landing/LandingPage'
import { AuthScreen } from './features/auth/AuthScreen'
import { OnboardingScreen } from './features/onboarding/OnboardingScreen'
import { HomeScreen } from './features/home/HomeScreen'
import { HealthScreen } from './features/health/HealthScreen'
import { RecordDetail } from './features/health/RecordDetail'
import { CompareScreen } from './features/health/CompareScreen'
import { TrendsScreen } from './features/health/TrendsScreen'
import { ConsultPrepScreen } from './features/health/ConsultPrepScreen'
import { CompanionScreen } from './features/companion/CompanionScreen'
import { CareScreen } from './features/care/CareScreen'
import { MedicationDetail } from './features/care/MedicationDetail'
import { FamilyScreen } from './features/family/FamilyScreen'
import { ProfileScreen } from './features/family/ProfileScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <Logo size={38} />
      <Spinner />
    </div>
  )
}

function SessionGate() {
  const { session, profiles, loading, ready } = useApp()
  if (!ready) return <Splash />
  if (!session) return <Navigate to="/auth" replace />
  if (loading && profiles.length === 0) return <Splash />
  if (profiles.length === 0) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

function OnboardingGuard() {
  const { session, profiles, loading, ready } = useApp()
  if (!ready) return <Splash />
  if (!session) return <Navigate to="/auth" replace />
  if (loading && profiles.length === 0) return <Splash />
  if (profiles.length > 0) return <Navigate to="/home" replace />
  return <OnboardingScreen />
}

function RootRoute() {
  const { session, ready } = useApp()
  if (!ready) return <Splash />
  return session ? <Navigate to="/home" replace /> : <LandingPage />
}

function NotFound() {
  const location = useLocation()
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-semibold">This page does not exist</h1>
      <p className="mt-2 text-[0.88rem] text-muted">
        We could not find <code>{location.pathname}</code>.
      </p>
      <a href="/" className="mt-4 inline-block font-semibold text-brand-700 hover:underline">
        Go back home
      </a>
    </div>
  )
}

export default function App() {
  const { session } = useApp()
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/auth" element={session ? <Navigate to="/home" replace /> : <AuthScreen />} />
      <Route path="/onboarding" element={<OnboardingGuard />} />
      <Route element={<SessionGate />}>
        <Route element={<AppShell />}>
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/health" element={<HealthScreen />} />
          <Route path="/health/compare" element={<CompareScreen />} />
          <Route path="/health/trends" element={<TrendsScreen />} />
          <Route path="/health/prep" element={<ConsultPrepScreen />} />
          <Route path="/health/:recordId" element={<RecordDetail />} />
          <Route path="/companion" element={<CompanionScreen />} />
          <Route path="/care" element={<CareScreen />} />
          <Route path="/care/medication/:medicationId" element={<MedicationDetail />} />
          <Route path="/family" element={<FamilyScreen />} />
          <Route path="/family/:profileId" element={<ProfileScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
