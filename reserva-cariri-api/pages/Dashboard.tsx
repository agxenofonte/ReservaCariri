import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import {
  getOwnerContent,
  saveOwnerContent,
  type RestaurantContent,
  type RestaurantOwner,
} from '../src/api'
import { DEMO_RESTAURANTS } from './customer/demoRestaurants'
import NyxPanel from './dashboard/NyxPanel'
import {
  Agenda,
  CustomersView,
  MusicView,
  MenuView,
  Overview,
  ReportsView,
  ReservationDialog,
  ReservationsView,
  ReviewsView,
  SettingsView,
  TeamView,
  saveReservation,
  type UpdateDemoData,
} from './dashboard/DashboardViews'
import {
  buildSeedData,
  readDemoData,
  STORAGE_KEY,
  localDate,
  type DemoData,
  type Reservation,
} from './dashboard/model'

type View =
  | 'overview'
  | 'agenda'
  | 'reservas'
  | 'clientes'
  | 'cardapio'
  | 'avaliacoes'
  | 'musica'
  | 'equipe'
  | 'nyx'
  | 'relatorios'
  | 'configuracoes'

interface DashboardProps {
  owner: RestaurantOwner
  onLogout: () => void
}

const navItems: { id: View; label: string; icon: string }[] = [
  { id: 'overview', label: 'Visão Geral', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'agenda', label: 'Agenda', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { id: 'reservas', label: 'Reservas', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { id: 'clientes', label: 'Clientes', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
  { id: 'cardapio', label: 'Cardápio', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
  { id: 'avaliacoes', label: 'Avaliações', icon: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z' },
  { id: 'musica', label: 'Música ao vivo', icon: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm12-2a3 3 0 11-6 0 3 3 0 016 0z' },
  { id: 'equipe', label: 'Equipe', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
  { id: 'nyx', label: 'NYX', icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2' },
  { id: 'relatorios', label: 'Relatórios', icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { id: 'configuracoes', label: 'Configurações', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
]

const viewTitles: Record<View, string> = {
  overview: 'Visão Geral',
  agenda: 'Agenda',
  reservas: 'Reservas',
  clientes: 'Clientes',
  cardapio: 'Cardápio',
  avaliacoes: 'Avaliações',
  musica: 'Música ao vivo',
  equipe: 'Equipe',
  nyx: 'NYX – Assistente de Reservas',
  relatorios: 'Relatórios',
  configuracoes: 'Configurações',
}

function initialRestaurantContent(slug: string): RestaurantContent {
  const restaurant = DEMO_RESTAURANTS.find((item) => item.id === slug)
  if (!restaurant) {
    return { dishes: [], music_events: [], review_responses: [] }
  }

  const categories: Record<string, string> = {
    Entradas: 'Entrada',
    'Pratos principais': 'Prato Principal',
    Porções: 'Porção',
    Bebidas: 'Bebida',
    Drinks: 'Drink',
    Sobremesas: 'Sobremesa',
    Outros: 'Outra',
  }
  const dishes = Object.entries(restaurant.menu).flatMap(([category, items]) =>
    items.map((item, index) => ({
      id: `seed-${slug}-${category}-${index}`,
      name: item.name,
      category: categories[category] ?? 'Outra',
      price: item.price,
      available: true,
      description: item.description,
    })),
  )
  const music_events = Object.entries(restaurant.music).flatMap(([weekday, event]) => {
    if (!event) return []
    const date = new Date()
    const offset = (Number(weekday) - date.getDay() + 7) % 7 || 7
    date.setDate(date.getDate() + offset)
    return [{
      id: `seed-${slug}-music-${weekday}`,
      date: localDate(date),
      time: '20:00',
      artist: event.artist,
      style: event.style,
    }]
  })

  return { dishes, music_events, review_responses: [] }
}

function Sidebar({
  view,
  restaurantName,
  onView,
  onLogout,
}: {
  view: View
  restaurantName: string
  onView: (view: View) => void
  onLogout: () => void
}) {
  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col overflow-y-auto bg-primary">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="font-display text-sm font-semibold text-white">ReservaCariri</span>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onView(item.id)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${view === item.id ? 'bg-white/20 font-medium text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
          >
            <Icon d={item.icon} size={16} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="border-t border-white/10 px-3 pb-5 pt-4">
        <div className="mb-4 flex items-center gap-3 px-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
            {restaurantName[0]?.toUpperCase() ?? 'R'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-medium text-white">{restaurantName}</div>
            <div className="text-xs text-white/50">Conta autenticada</div>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" size={16} />
          Sair
        </button>
      </div>
    </aside>
  )
}

function Topbar({
  title,
  restaurantName,
  pendingCount,
  onNotifications,
}: {
  title: string
  restaurantName: string
  pendingCount: number
  onNotifications: () => void
}) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-8">
      <h1 className="font-display text-lg font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-5">
        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800">Conta autenticada</span>
        <button
          type="button"
          onClick={onNotifications}
          title={pendingCount ? `${pendingCount} reserva(s) aguardando confirmação` : 'Nenhuma reserva pendente'}
          aria-label={pendingCount ? `${pendingCount} reservas pendentes` : 'Notificações'}
          className="relative text-muted-foreground transition-colors hover:text-foreground"
        >
          <Icon d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          {pendingCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">{pendingCount}</span>}
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
            {restaurantName[0]?.toUpperCase() ?? 'R'}
          </div>
          <span className="hidden text-sm font-medium text-foreground sm:block">{restaurantName}</span>
        </div>
      </div>
    </header>
  )
}

export default function Dashboard({ owner, onLogout }: DashboardProps) {
  const [initialData] = useState(readDemoData)
  const [demo, setDemo] = useState<DemoData>(initialData.data)
  const [loadWarning] = useState<string | null>(initialData.warning)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [contentError, setContentError] = useState<string | null>(null)
  const [contentReady, setContentReady] = useState(false)
  const [contentLoadAttempt, setContentLoadAttempt] = useState(0)
  const [view, setView] = useState<View>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [reservationEditor, setReservationEditor] = useState<{
    reservation?: Reservation
    date?: string
    time?: string
  } | null>(null)
  const savedContentRef = useRef<string | null>(null)
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve())

  const restaurantProfile = DEMO_RESTAURANTS.find(
    (restaurant) => restaurant.id === owner.restaurant_slug,
  )

  useEffect(() => {
    let active = true
    setContentReady(false)
    setContentError(null)
    getOwnerContent()
      .then((content) => {
        if (!active) return
        const loadedContent = content.configured
          ? {
              dishes: content.dishes,
              music_events: content.music_events,
              review_responses: content.review_responses,
            }
          : initialRestaurantContent(owner.restaurant_slug)
        const contentSnapshot: RestaurantContent = {
          dishes: content.dishes,
          music_events: content.music_events,
          review_responses: content.review_responses,
        }
        savedContentRef.current = JSON.stringify(contentSnapshot)
        setDemo((current) => ({
          ...current,
          dishes: loadedContent.dishes,
          musicEvents: loadedContent.music_events,
          reviewResponses: loadedContent.review_responses.map((response) => ({
            restaurantId: owner.restaurant_slug,
            reviewAuthor: response.review_author,
            response: response.response,
            updatedAt: response.updated_at,
          })),
          settings: {
            ...current.settings,
            name: owner.restaurant_name,
            ...(restaurantProfile
              ? {
                  address: `${restaurantProfile.address}, ${restaurantProfile.city} - CE`,
                  category: restaurantProfile.category,
                  capacity: restaurantProfile.capacity,
                  openingTime: restaurantProfile.openingTime,
                  closingTime: restaurantProfile.closingTime,
                }
              : {}),
          },
        }))
        setContentReady(true)
      })
      .catch((error: unknown) => {
        if (!active) return
        console.error('Não foi possível carregar os dados do restaurante.', error)
        setContentError(
          error instanceof Error ? error.message : 'Falha ao carregar os dados do restaurante.',
        )
      })
    return () => { active = false }
  }, [owner.restaurant_id, owner.restaurant_name, owner.restaurant_slug, restaurantProfile, contentLoadAttempt])

  const managedContent: RestaurantContent = {
    dishes: demo.dishes,
    music_events: demo.musicEvents,
    review_responses: demo.reviewResponses
      .filter((response) => response.restaurantId === owner.restaurant_slug)
      .map((response) => ({
        review_author: response.reviewAuthor,
        response: response.response,
        updated_at: response.updatedAt,
      })),
  }
  const managedContentSnapshot = JSON.stringify(managedContent)

  function persistManagedContent(content: RestaurantContent, snapshot: string) {
    saveQueueRef.current = saveQueueRef.current
      .then(async () => {
        await saveOwnerContent(content)
        savedContentRef.current = snapshot
        setContentError(null)
      })
      .catch((error: unknown) => {
        console.error('Não foi possível sincronizar o conteúdo do restaurante.', error)
        setContentError(
          error instanceof Error ? error.message : 'Falha ao salvar no servidor.',
        )
      })
  }

  useEffect(() => {
    if (!contentReady || savedContentRef.current === managedContentSnapshot) return
    const timer = window.setTimeout(() => {
      persistManagedContent(managedContent, managedContentSnapshot)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [contentReady, managedContentSnapshot])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demo))
      setStorageWarning(null)
    } catch (error) {
      console.error('Não foi possível salvar as alterações da demonstração.', error)
      setStorageWarning('Não foi possível salvar no navegador. As alterações podem se perder ao fechar esta página.')
    }
  }, [demo])

  const updateDemoData: UpdateDemoData = (update) => setDemo(update)
  const openReservation = (reservation: Reservation) => setReservationEditor({ reservation })
  const createReservation = (date?: string, time?: string) => setReservationEditor({ date, time })
  const pendingCount = demo.reservations.filter((reservation) => reservation.status === 'pendente').length

  function saveReservationFromDialog(reservation: Reservation): string | null {
    const result = saveReservation(demo, reservation)
    if (result.error) return result.error
    if (result.data) setDemo(result.data)
    return null
  }

  function navigate(nextView: View) {
    setView(nextView)
    setSidebarOpen(false)
  }

  return (
    <div className="flex min-h-screen bg-background">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className={`fixed inset-y-0 left-0 z-40 transition-transform lg:sticky lg:top-0 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar view={view} restaurantName={owner.restaurant_name} onView={navigate} onLogout={onLogout} />
      </div>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center border-b border-border bg-card px-4 lg:hidden">
          <button type="button" aria-label="Abrir menu" onClick={() => setSidebarOpen(true)} className="mr-3 text-foreground">
            <Icon d="M4 6h16M4 12h16M4 18h16" />
          </button>
          <span className="font-display font-semibold text-foreground">{viewTitles[view]}</span>
        </div>
        <div className="hidden lg:block">
          <Topbar
            title={viewTitles[view]}
            restaurantName={owner.restaurant_name}
            pendingCount={pendingCount}
            onNotifications={() => navigate('reservas')}
          />
        </div>

        {(storageWarning || loadWarning || contentError || view !== 'nyx') && (
          <div className={`mx-5 mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-xs sm:mx-8 ${storageWarning || loadWarning || contentError ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'border border-blue-100 bg-blue-50 text-blue-900'}`} role={storageWarning || loadWarning || contentError ? 'alert' : 'status'}>
            <Icon d={storageWarning || loadWarning || contentError ? 'M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z' : 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'} size={15} />
            <span>{contentError ? `Erro ao sincronizar conteúdo do restaurante: ${contentError}` : storageWarning ?? loadWarning ?? 'Cardápio, atrações e respostas são sincronizados com o servidor. Reservas e outros dados da apresentação continuam demonstrativos neste navegador.'}</span>
            {contentError && contentReady && (
              <button
                type="button"
                className="shrink-0 font-semibold underline"
                onClick={() => persistManagedContent(managedContent, managedContentSnapshot)}
              >
                Tentar salvar novamente
              </button>
            )}
          </div>
        )}

        <main className="flex-1">
          {!contentReady && ['cardapio', 'avaliacoes', 'musica'].includes(view) && (
            <section className="m-5 rounded-2xl border border-border bg-card p-8 text-center sm:m-8">
              <p className="font-medium text-foreground">
                {contentError ?? 'Carregando o conteúdo do restaurante...'}
              </p>
              {contentError && (
                <button
                  type="button"
                  className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  onClick={() => setContentLoadAttempt((attempt) => attempt + 1)}
                >
                  Tentar novamente
                </button>
              )}
            </section>
          )}
          {view === 'overview' && <Overview data={demo} onNavigate={navigate} onEditReservation={openReservation} onCreateReservation={createReservation} />}
          {view === 'agenda' && <Agenda data={demo} onEditReservation={openReservation} onCreateReservation={createReservation} />}
          {view === 'reservas' && (
            <ReservationsView
              data={demo}
              onUpdate={updateDemoData}
              onEdit={openReservation}
              onCreate={() => createReservation()}
            />
          )}
          {view === 'clientes' && <CustomersView data={demo} onUpdate={updateDemoData} />}
          {view === 'cardapio' && contentReady && <MenuView data={demo} onUpdate={updateDemoData} />}
          {view === 'avaliacoes' && contentReady && <ReviewsView data={demo} onUpdate={updateDemoData} restaurantSlug={owner.restaurant_slug} />}
          {view === 'musica' && contentReady && <MusicView data={demo} onUpdate={updateDemoData} />}
          {view === 'equipe' && <TeamView data={demo} onUpdate={updateDemoData} />}
          {view === 'nyx' && <NyxPanel />}
          {view === 'relatorios' && <ReportsView data={demo} />}
          {view === 'configuracoes' && <SettingsView data={demo} onUpdate={updateDemoData} onReset={() => { setDemo(buildSeedData()); setView('overview') }} />}
        </main>
      </div>

      {reservationEditor && (
        <ReservationDialog
          data={demo}
          initial={reservationEditor.reservation}
          initialDate={reservationEditor.date}
          initialTime={reservationEditor.time}
          onClose={() => setReservationEditor(null)}
          onSave={saveReservationFromDialog}
        />
      )}
    </div>
  )
}
