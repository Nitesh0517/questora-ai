import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { AssistantPage } from './pages/AssistantPage'
import { ExploreEventsPage } from './pages/ExploreEventsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { OrganiserDashboardPage } from './pages/OrganiserDashboardPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReadinessPage } from './pages/ReadinessPage'
import { SettingsPage } from './pages/SettingsPage'
import { SignupPage } from './pages/SignupPage'
import { TeamFinderPage } from './pages/TeamFinderPage'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/events" element={<ExploreEventsPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/readiness" element={<ReadinessPage />} />
              <Route path="/teams" element={<TeamFinderPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/organiser" element={<OrganiserDashboardPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
