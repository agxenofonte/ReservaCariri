import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import CustomerPortal from './pages/CustomerPortal'
import PlatformAdminPage from './pages/PlatformAdmin'
import { ApiError, getRestaurantSession, logoutRestaurant, type RestaurantOwner } from './src/api'

export type Page = 'landing' | 'login' | 'dashboard' | 'customer' | 'platformAdmin'
type RestaurantAccessMode = 'login' | 'register'

export default function App() {
  const [page, setPage] = useState<Page>('landing')
  const [restaurantAccessMode, setRestaurantAccessMode] =
    useState<RestaurantAccessMode>('login')
  const [owner, setOwner] = useState<RestaurantOwner | null>(null)

  useEffect(() => {
    let active = true
    getRestaurantSession()
      .then((session) => {
        if (active) {
          setOwner(session)
          setPage('dashboard')
        }
      })
      .catch((error: unknown) => {
        if (!(error instanceof ApiError) || error.status !== 401) {
          console.error('Não foi possível restaurar a sessão do restaurante.', error)
        }
      })
    return () => { active = false }
  }, [])

  async function logout() {
    try {
      await logoutRestaurant()
      setOwner(null)
      setPage('landing')
    } catch (error) {
      console.error('Não foi possível encerrar a sessão do restaurante.', error)
      window.alert(error instanceof Error ? error.message : 'Não foi possível sair.')
    }
  }

  return (
    <>
      {page === 'landing' && (
        <Landing
          onLogin={() => {
            setRestaurantAccessMode('login')
            setPage('login')
          }}
          onRestaurant={() => {
            setRestaurantAccessMode('register')
            setPage('login')
          }}
          onReserve={() => setPage('customer')}
          onAdmin={() => setPage('platformAdmin')}
        />
      )}
      {page === 'customer' && (
        <CustomerPortal onBack={() => setPage('landing')} />
      )}
      {page === 'login' && (
        <Login
          initialMode={restaurantAccessMode}
          onBack={() => setPage('landing')}
          onLogin={(authenticatedOwner) => {
            setOwner(authenticatedOwner)
            setPage('dashboard')
          }}
        />
      )}
      {page === 'dashboard' && owner && (
        <Dashboard owner={owner} onLogout={() => { void logout() }} />
      )}
      {page === 'platformAdmin' && (
        <PlatformAdminPage onBack={() => setPage('landing')} />
      )}
    </>
  )
}
