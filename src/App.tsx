import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { InstallPrompt } from './components/InstallPrompt'
import Login from './pages/Login'
import Groups from './pages/Groups'
import GroupDetail from './pages/GroupDetail'
import Stats from './pages/Stats'
import TelegramConnect from './pages/TelegramConnect'

const LAST_GROUP_KEY = 'tanksplit_last_group_id'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <p className="text-sm text-text-muted">Loading…</p>
      </div>
    )
  }
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function GroupsIndex() {
  const lastGroup = localStorage.getItem(LAST_GROUP_KEY)
  return <Navigate to={lastGroup ? `/groups/${lastGroup}` : '/groups/list'} replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <GroupsIndex />
          </RequireAuth>
        }
      />
      <Route
        path="/groups/list"
        element={
          <RequireAuth>
            <Groups />
          </RequireAuth>
        }
      />
      <Route
        path="/groups/:groupId"
        element={
          <RequireAuth>
            <GroupDetail />
          </RequireAuth>
        }
      />
      <Route
        path="/groups/:groupId/stats"
        element={
          <RequireAuth>
            <Stats />
          </RequireAuth>
        }
      />
      <Route
        path="/telegram"
        element={
          <RequireAuth>
            <TelegramConnect />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <InstallPrompt />
    </AuthProvider>
  )
}
