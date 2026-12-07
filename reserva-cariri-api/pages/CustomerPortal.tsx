import { useEffect, useState, type FormEvent } from 'react'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import {
  getPublicRestaurants,
  getPublicRestaurantContent,
  type PublicRestaurant,
  type RestaurantContentResponse,
} from '../src/api'
import {
  createId,
  localDate,
  readDemoData,
  STORAGE_KEY,
  type Customer,
  type DemoData,
  type Reservation,
} from './dashboard/model'
import {
  CUSTOMER_BOOKINGS_KEY,
  DEMO_RESTAURANTS,
  MENU_CATEGORIES,
  readCustomerBookings,
  type CustomerBooking,
  type DemoRestaurant,
  type MenuCategory,
} from './customer/demoRestaurants'

interface CustomerPortalProps {
  onBack: () => void
}

const inputClass =
  'w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'
const buttonClass =
  'rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50'
function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function getTimeSlots(openingTime: string, closingTime: string): string[] {
  const [openingHour, openingMinute] = openingTime.split(':').map(Number)
  const [closingHour, closingMinute] = closingTime.split(':').map(Number)
  const opening = openingHour * 60 + openingMinute
  const closing = closingHour * 60 + closingMinute
  const slots: string[] = []

  for (let minutes = opening; minutes < closing; minutes += 30) {
    slots.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`)
  }

  return slots
}

function isUpcoming(reservation: CustomerBooking): boolean {
  const today = localDate()
  if (reservation.date > today) return true
  if (reservation.date < today) return false
  return reservation.time > new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getAverageRating(restaurant: DemoRestaurant): number {
  if (!restaurant.reviews.length) return 0
  return restaurant.reviews.reduce((total, review) => total + review.rating, 0) / restaurant.reviews.length
}

function toPublishedRestaurant(
  published: PublicRestaurant,
  fallback?: DemoRestaurant,
): DemoRestaurant {
  const cities = ['Juazeiro do Norte', 'Crato', 'Barbalha']
  const city = cities.find((name) =>
    published.endereco.toLocaleLowerCase('pt-BR').includes(name.toLocaleLowerCase('pt-BR')),
  ) ?? 'Cariri'
  const address = city === 'Cariri'
    ? published.endereco
    : published.endereco.replace(
      new RegExp(`\\s*,?\\s*${city.replace(/ /g, '\\s+')}(?:\\s*-\\s*CE)?$`, 'i'),
      '',
    ).trim()

  return {
    id: published.slug,
    name: published.nome,
    category: published.categoria,
    address,
    city,
    capacity: published.capacidade,
    openingTime: fallback?.openingTime ?? '11:00',
    closingTime: fallback?.closingTime ?? '23:00',
    description: fallback?.description
      ?? 'Restaurante cadastrado no ReservaCariri. Consulte o cardápio e a programação publicados pelo estabelecimento.',
    image: fallback?.image
      ?? 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=85',
    tags: fallback?.tags ?? ['Restaurante do Cariri'],
    reviews: fallback?.reviews ?? [],
    music: fallback?.music ?? {},
    menu: fallback?.menu ?? {
      'Entradas': [],
      'Pratos principais': [],
      'Porções': [],
      'Bebidas': [],
      'Drinks': [],
      'Sobremesas': [],
      'Outros': [],
    },
  }
}

function CustomerStatus({ status }: { status: CustomerBooking['status'] }) {
  const styles = {
    confirmado: 'bg-primary/10 text-primary',
    pendente: 'bg-amber-50 text-amber-800',
    cancelado: 'bg-muted text-muted-foreground',
  }
  const labels = {
    confirmado: 'Confirmada',
    pendente: 'Aguardando confirmação',
    cancelado: 'Cancelada',
  }

  return (
    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}

function RestaurantPhoto({
  restaurant,
  className,
}: {
  restaurant: DemoRestaurant
  className: string
}) {
  return (
    <div className={`relative overflow-hidden bg-muted ${className}`}>
      <img
        src={restaurant.image}
        alt={`Ambiente do ${restaurant.name}`}
        loading="lazy"
        className="h-full w-full object-cover"
        onError={(event) => { event.currentTarget.style.display = 'none' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/5" />
      <span className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white">
        {restaurant.category} · {restaurant.city}
      </span>
    </div>
  )
}

export default function CustomerPortal({ onBack }: CustomerPortalProps) {
  const [initialData] = useState(readDemoData)
  const [initialCustomerBookings] = useState(readCustomerBookings)
  const [data, setData] = useState(initialData.data)
  const [restaurants, setRestaurants] = useState(DEMO_RESTAURANTS)
  const [catalogWarning, setCatalogWarning] = useState<string | null>(null)
  const [customerBookings, setCustomerBookings] = useState(initialCustomerBookings.bookings)
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialData.warning ?? initialCustomerBookings.warning,
  )
  const [tab, setTab] = useState<'booking' | 'manage'>('booking')
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null)
  const [menuCategory, setMenuCategory] = useState<MenuCategory>('Entradas')
  const [search, setSearch] = useState('')
  const [bookingStarted, setBookingStarted] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [date, setDate] = useState(localDate())
  const [time, setTime] = useState('')
  const [people, setPeople] = useState(2)
  const [lookupEmail, setLookupEmail] = useState('')
  const [submittedReservation, setSubmittedReservation] = useState<CustomerBooking | null>(null)
  const [error, setError] = useState('')
  const [serverContent, setServerContent] = useState<{
    slug: string
    content: RestaurantContentResponse
  } | null>(null)
  const [serverContentError, setServerContentError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getPublicRestaurants()
      .then((publishedRestaurants) => {
        if (!active) return
        const remaining = new Map(publishedRestaurants.map((restaurant) => [restaurant.slug, restaurant]))
        const catalog = DEMO_RESTAURANTS.map((demo) => {
          const published = remaining.get(demo.id)
          if (!published) return demo
          remaining.delete(demo.id)
          return toPublishedRestaurant(published, demo)
        })
        for (const published of remaining.values()) {
          catalog.push(toPublishedRestaurant(published))
        }
        setRestaurants(catalog)
        setCatalogWarning(null)
      })
      .catch((catalogError: unknown) => {
        if (!active) return
        console.error('Não foi possível carregar o catálogo publicado.', catalogError)
        setCatalogWarning('Não foi possível atualizar o catálogo; exibindo a prévia demonstrativa.')
      })
    return () => { active = false }
  }, [])

  const selectedRestaurant = restaurants.find((restaurant) => restaurant.id === selectedRestaurantId) ?? null
  const currentServerContent = serverContent?.slug === selectedRestaurantId &&
    serverContent.content.configured
    ? serverContent.content
    : null
  const serverContentUnconfigured = serverContent?.slug === selectedRestaurantId &&
    !serverContent.content.configured
  const restaurantSettings = selectedRestaurant
    ? selectedRestaurant.id === 'mesa-arte' ? data.settings : selectedRestaurant
    : null
  const restaurantBookings: CustomerBooking[] = [
    ...data.reservations.map((reservation) => {
      const customer = data.customers.find((item) => item.id === reservation.customerId)
      return {
        ...reservation,
        restaurantId: 'mesa-arte',
        customerName: customer?.name ?? 'Cliente',
        email: customer?.email ?? '',
        phone: customer?.phone ?? '',
      }
    }),
    ...customerBookings,
  ]
  const availableSlots = restaurantSettings && selectedRestaurant
    ? getTimeSlots(restaurantSettings.openingTime, restaurantSettings.closingTime)
      .filter((slot) => date !== localDate() || slot > new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }))
      .map((slot) => ({
        time: slot,
        seats: Math.max(0, restaurantSettings.capacity - restaurantBookings
          .filter((booking) =>
            booking.restaurantId === selectedRestaurant.id &&
            booking.date === date &&
            booking.time === slot &&
            booking.status !== 'cancelado',
          )
          .reduce((total, booking) => total + booking.people, 0)),
      }))
      .filter((slot) => slot.seats >= people)
    : []
  const visibleRestaurants = restaurants.filter((restaurant) =>
    `${restaurant.name} ${restaurant.category} ${restaurant.city} ${restaurant.address} ${restaurant.tags.join(' ')}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )
  const customerReservations = lookupEmail.trim()
    ? restaurantBookings
      .filter((booking) => booking.email.toLowerCase() === lookupEmail.trim().toLowerCase())
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
    : []
  const selectedEvent = currentServerContent
    ? currentServerContent.music_events.find((event) => event.date === date)
    : selectedRestaurant?.music[new Date(`${date}T12:00:00`).getDay()]

  useEffect(() => {
    if (!selectedRestaurantId) {
      setServerContent(null)
      setServerContentError(null)
      return
    }

    let active = true
    setServerContent(null)
    setServerContentError(null)
    getPublicRestaurantContent(selectedRestaurantId)
      .then((content) => {
        if (active) setServerContent({ slug: selectedRestaurantId, content })
      })
      .catch((requestError: unknown) => {
        if (!active) return
        console.error('Não foi possível carregar o conteúdo público do restaurante.', requestError)
        setServerContentError(
          requestError instanceof Error
            ? requestError.message
            : 'Falha ao carregar o conteúdo atualizado.',
        )
      })
    return () => { active = false }
  }, [selectedRestaurantId])

  function persist(next: DemoData) {
    setData(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setStorageWarning(null)
    } catch (saveError) {
      console.error('Não foi possível salvar a reserva no armazenamento local.', saveError)
      setStorageWarning('Não foi possível salvar no navegador. Esta alteração pode se perder ao fechar a página.')
    }
  }

  function persistCustomerBookings(next: CustomerBooking[]) {
    setCustomerBookings(next)
    try {
      localStorage.setItem(CUSTOMER_BOOKINGS_KEY, JSON.stringify(next))
      setStorageWarning(null)
    } catch (saveError) {
      console.error('Não foi possível salvar as reservas demonstrativas do cliente.', saveError)
      setStorageWarning('Não foi possível salvar no navegador. Esta alteração pode se perder ao fechar a página.')
    }
  }

  function getMenuItems(restaurant: DemoRestaurant, category: MenuCategory) {
    if (currentServerContent) {
      const categoryNames: Record<MenuCategory, string> = {
        'Entradas': 'Entrada',
        'Pratos principais': 'Prato Principal',
        'Porções': 'Porção',
        'Bebidas': 'Bebida',
        'Drinks': 'Drink',
        'Sobremesas': 'Sobremesa',
        'Outros': 'Outra',
      }
      return currentServerContent.dishes
        .filter((dish) => dish.available && dish.category === categoryNames[category])
        .map((dish) => ({
          name: dish.name,
          description: dish.description ?? 'Preparado na casa.',
          price: dish.price,
        }))
    }
    return restaurant.menu[category]
  }

  function fillExistingCustomer() {
    const customer = data.customers.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
    if (customer) {
      setName(customer.name)
      setPhone(customer.phone)
    }
  }

  function submitReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!selectedRestaurant || !restaurantSettings) return

    const normalizedEmail = email.trim().toLowerCase()
    if (!availableSlots.some((slot) => slot.time === time)) {
      setError('Esse horário não está mais disponível. Escolha outra opção.')
      return
    }
    if (restaurantBookings.some((booking) =>
      booking.restaurantId === selectedRestaurant.id &&
      booking.email.toLowerCase() === normalizedEmail &&
      booking.date === date &&
      booking.time === time &&
      booking.status !== 'cancelado',
    )) {
      setError('Você já tem uma solicitação ativa para esse horário. Consulte “Minhas reservas”.')
      return
    }

    const existingCustomer = data.customers.find((customer) => customer.email.toLowerCase() === normalizedEmail)
    const customer: Customer = existingCustomer
      ? { ...existingCustomer, name: name.trim(), phone: phone.trim() }
      : { id: createId(), name: name.trim(), email: normalizedEmail, phone: phone.trim() }
    const booking: CustomerBooking = {
      id: createId(),
      restaurantId: selectedRestaurant.id,
      customerId: customer.id,
      customerName: customer.name,
      email: customer.email,
      phone: customer.phone,
      date,
      time,
      people,
      status: 'pendente',
    }

    if (selectedRestaurant.id !== 'mesa-arte') {
      persistCustomerBookings([...customerBookings, booking])
    } else {
      const reservation: Reservation = {
        id: booking.id,
        customerId: customer.id,
        date,
        time,
        people,
        status: 'pendente',
        source: 'Manual',
      }
      const next: DemoData = {
        ...data,
        customers: existingCustomer
          ? data.customers.map((item) => item.id === customer.id ? customer : item)
          : [...data.customers, customer],
        reservations: [...data.reservations, reservation],
        activities: [
          {
            id: createId(),
            type: 'Solicitação de reserva',
            description: `${customer.name} – ${time}, ${people} pessoas`,
            createdAt: new Date().toISOString(),
          },
          ...data.activities,
        ].slice(0, 30),
      }
      persist(next)
    }

    setLookupEmail(normalizedEmail)
    setSubmittedReservation(booking)
    setBookingStarted(false)
  }

  function cancelReservation(reservation: CustomerBooking) {
    if (!isUpcoming(reservation)) return
    const confirmation = reservation.status === 'pendente'
      ? 'Deseja cancelar esta solicitação de reserva?'
      : 'Deseja cancelar esta reserva confirmada?'
    if (!window.confirm(confirmation)) return

    if (reservation.restaurantId !== 'mesa-arte') {
      persistCustomerBookings(customerBookings.map((booking) =>
        booking.id === reservation.id ? { ...booking, status: 'cancelado' } : booking,
      ))
      return
    }

    const next: DemoData = {
      ...data,
      reservations: data.reservations.map((item) =>
        item.id === reservation.id ? { ...item, status: 'cancelado' } : item,
      ),
      activities: [
        {
          id: createId(),
          type: 'Reserva cancelada pelo cliente',
          description: `${data.customers.find((customer) => customer.id === reservation.customerId)?.name ?? 'Cliente'} – ${reservation.time}`,
          createdAt: new Date().toISOString(),
        },
        ...data.activities,
      ].slice(0, 30),
    }
    persist(next)
  }

  function openRestaurant(restaurantId: string) {
    setSelectedRestaurantId(restaurantId)
    setMenuCategory('Entradas')
    setDate(localDate())
    setTime('')
    setBookingStarted(false)
    setSubmittedReservation(null)
    setError('')
    setTab('booking')
  }

  function backToRestaurants() {
    setSelectedRestaurantId(null)
    setBookingStarted(false)
    setSubmittedReservation(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden border-l border-border pl-3 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground sm:block">
              Experiência do cliente
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => { setTab('manage'); setSubmittedReservation(null); setError('') }}
              className="rounded-full px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/5 sm:px-4"
            >
              Minhas reservas
            </button>
            <button onClick={onBack} className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block">
              Voltar ao início
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-7 sm:px-8 sm:py-10">
        {storageWarning && <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{storageWarning}</p>}
        {catalogWarning && <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{catalogWarning}</p>}
        {selectedRestaurant && !currentServerContent && (
          <p
            role={serverContentError ? 'alert' : 'status'}
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            {serverContentError
              ? `Não foi possível carregar o conteúdo atualizado (${serverContentError}). Exibindo informações demonstrativas.`
              : serverContentUnconfigured
                ? 'Este restaurante ainda não publicou alterações. Exibindo o catálogo demonstrativo.'
                : 'Carregando o conteúdo publicado pelo restaurante; as informações demonstrativas aparecem enquanto isso.'}
          </p>
        )}

        {tab === 'manage' ? (
          <section className="mx-auto max-w-3xl rounded-[1.75rem] border border-border bg-card p-6 shadow-lg sm:p-9">
            <button
              onClick={() => setTab('booking')}
              className="mb-6 text-sm font-semibold text-primary hover:underline"
            >
              ← Voltar aos restaurantes
            </button>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Sua próxima visita</p>
            <h1 className="mt-2 font-display text-3xl font-semibold">Minhas reservas</h1>
            <p className="mb-6 mt-2 text-sm text-muted-foreground">Informe o e-mail usado ao solicitar a reserva.</p>
            <label className="mb-5 block space-y-1.5">
              <span className="text-sm font-medium">E-mail</span>
              <input
                type="email"
                className={inputClass}
                value={lookupEmail}
                onChange={(event) => setLookupEmail(event.target.value)}
                placeholder="voce@email.com"
              />
            </label>
            {lookupEmail.trim() && customerReservations.length === 0 ? (
              <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
                Nenhuma reserva encontrada para este e-mail neste navegador.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {customerReservations.map((reservation) => (
                  <article key={reservation.id} className="py-5 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {restaurants.find((restaurant) => restaurant.id === reservation.restaurantId)?.name ?? 'Restaurante'}
                        </p>
                        <p className="mt-1 font-medium capitalize">{formatDate(reservation.date)}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {reservation.time} · {reservation.people} {reservation.people === 1 ? 'pessoa' : 'pessoas'}
                        </p>
                      </div>
                      <CustomerStatus status={reservation.status} />
                    </div>
                    {reservation.status !== 'cancelado' && isUpcoming(reservation) && (
                      <button
                        className="mt-3 text-xs font-semibold text-primary hover:underline"
                        onClick={() => cancelReservation(reservation)}
                      >
                        {reservation.status === 'pendente' ? 'Cancelar solicitação' : 'Cancelar reserva'}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
            {customerReservations.length > 0 && (
              <p className="mt-5 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                Consulta demonstrativa neste navegador; não use dados pessoais reais.
              </p>
            )}
          </section>
        ) : selectedRestaurant && restaurantSettings ? bookingStarted ? (
          <section className="mx-auto w-full max-w-3xl space-y-6">
            <button
              onClick={() => { setBookingStarted(false); setError('') }}
              className="text-sm font-semibold text-primary hover:underline"
            >
              ← Voltar ao restaurante
            </button>
            <div className="rounded-[1.75rem] bg-primary p-6 text-primary-foreground shadow-lg sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Reserve sua mesa</p>
              <h1 className="mt-2 font-display text-3xl font-semibold">{restaurantSettings.name}</h1>
              <p className="mt-2 text-sm text-white/80">
                Escolha um dia e horário dentro do funcionamento: {restaurantSettings.openingTime}–{restaurantSettings.closingTime}.
              </p>
            </div>
            <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-lg sm:p-8">
              <form className="space-y-5" onSubmit={submitReservation}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="text-sm font-medium">Dia da reserva</span>
                    <input
                      required
                      type="date"
                      min={localDate()}
                      className={inputClass}
                      value={date}
                      onChange={(event) => { setDate(event.target.value); setTime('') }}
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-sm font-medium">Número de pessoas</span>
                    <input
                      required
                      type="number"
                      min="1"
                      max={restaurantSettings.capacity}
                      className={inputClass}
                      value={people}
                      onChange={(event) => { setPeople(Number(event.target.value)); setTime('') }}
                    />
                  </label>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Horário disponível</span>
                  <select required className={inputClass} value={time} onChange={(event) => setTime(event.target.value)}>
                    <option value="">Selecione um horário</option>
                    {availableSlots.map((slot) => (
                      <option key={slot.time} value={slot.time}>
                        {slot.time} · {slot.seats} {slot.seats === 1 ? 'lugar' : 'lugares'} disponíveis
                      </option>
                    ))}
                  </select>
                  {availableSlots.length === 0 && (
                    <span className="block text-xs text-amber-800">
                      Não há horários disponíveis para esse dia e quantidade de pessoas dentro do horário de funcionamento.
                    </span>
                  )}
                </label>
                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-sm font-semibold">
                    {selectedEvent
                      ? `Música ao vivo: ${selectedEvent.artist} · ${selectedEvent.style}${'time' in selectedEvent ? ` · ${selectedEvent.time}` : ''}`
                      : 'Sem música ao vivo na data escolhida.'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(date)}</p>
                </div>
                <div className="border-t border-border pt-5">
                  <h2 className="mb-3 text-sm font-semibold">Seus dados para confirmação</h2>
                  <div className="space-y-3">
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium">Nome</span>
                      <input required minLength={2} autoComplete="name" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1.5">
                        <span className="text-sm font-medium">E-mail</span>
                        <input required type="email" autoComplete="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} onBlur={fillExistingCustomer} />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Telefone</span>
                        <input required minLength={8} autoComplete="tel" className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} />
                      </label>
                    </div>
                  </div>
                </div>
                {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button className={`${buttonClass} flex-1`} disabled={!availableSlots.length}>Finalizar reserva</button>
                  <button
                    type="button"
                    className="rounded-full border border-border px-5 py-3 text-sm font-semibold text-primary hover:bg-muted"
                    onClick={() => { setBookingStarted(false); setError('') }}
                  >
                    Voltar ao restaurante
                  </button>
                </div>
                <p className="text-center text-xs text-muted-foreground">
                  Demonstração local: a solicitação fica salva neste navegador e aguarda confirmação do restaurante.
                </p>
              </form>
            </section>
          </section>
        ) : (
          <>
            <button onClick={backToRestaurants} className="text-sm font-semibold text-primary hover:underline">
              ← Escolher outro restaurante
            </button>

            {submittedReservation && (
              <section role="status" className="rounded-[1.75rem] border border-primary/20 bg-primary/5 p-6 shadow-sm sm:p-8">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Reserva solicitada</p>
                    <h2 className="mt-2 font-display text-2xl font-semibold">{restaurantSettings.name}</h2>
                    <p className="mt-2 text-sm text-foreground">
                      {submittedReservation.people} {submittedReservation.people === 1 ? 'pessoa' : 'pessoas'} · {formatDate(submittedReservation.date)} · {submittedReservation.time}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">Aguardando confirmação do restaurante.</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button className={buttonClass} onClick={() => setTab('manage')}>Minhas reservas</button>
                    <button
                      className="rounded-full border border-border bg-card px-5 py-3 text-sm font-semibold text-primary hover:bg-muted"
                      onClick={() => { setSubmittedReservation(null); setBookingStarted(true); setError('') }}
                    >
                      Reservar novamente
                    </button>
                  </div>
                </div>
              </section>
            )}

            <section className="grid overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-lg lg:grid-cols-[1.15fr_0.85fr]">
              <RestaurantPhoto restaurant={selectedRestaurant} className="min-h-64 sm:min-h-80" />
              <div className="flex flex-col justify-center p-6 sm:p-9">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  {selectedRestaurant.category} · {selectedRestaurant.city}
                </p>
                <h1 className="mt-2 font-display text-4xl font-semibold">{restaurantSettings.name}</h1>
                <p className="mt-4 leading-relaxed text-muted-foreground">{selectedRestaurant.description}</p>
                <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
                  <Icon d="M12 21s-6-4.35-6-11a6 6 0 1112 0c0 6.65-6 11-6 11zM12 10a2 2 0 100-4 2 2 0 000 4z" size={17} />
                  {selectedRestaurant.address}, {selectedRestaurant.city} - CE
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {selectedRestaurant.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="text-amber-600" aria-hidden="true">★</span>
                  <strong>{selectedRestaurant.reviews.length
                    ? getAverageRating(selectedRestaurant).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                    : '—'}</strong>
                  <span className="text-muted-foreground">
                    · {selectedRestaurant.reviews.length
                      ? `${selectedRestaurant.reviews.length} avaliações demonstrativas`
                      : 'Ainda sem avaliações'}
                  </span>
                </div>
              </div>
            </section>

            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
              <section className="min-w-0 rounded-[1.75rem] border border-border bg-card p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Feito por aqui</p>
                    <h2 className="mt-2 font-display text-2xl font-semibold">Cardápio</h2>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {currentServerContent ? 'Publicado pelo restaurante' : 'Valores demonstrativos'}
                  </span>
                </div>
                <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
                  {MENU_CATEGORIES.map((category) => (
                    <button
                      key={category}
                      onClick={() => setMenuCategory(category)}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                        menuCategory === category
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
                <div className="mt-3 divide-y divide-border">
                  {getMenuItems(selectedRestaurant, menuCategory).map((item) => (
                    <article key={item.name} className="flex items-start justify-between gap-4 py-4">
                      <div>
                        <h3 className="font-semibold">{item.name}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                      </div>
                      <span className="shrink-0 font-semibold text-primary">
                        {item.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                    </article>
                  ))}
                  {getMenuItems(selectedRestaurant, menuCategory).length === 0 && (
                    <p className="py-5 text-sm text-muted-foreground">
                      Nenhum item disponível nesta categoria.
                    </p>
                  )}
                </div>
              </section>

              <aside className="min-w-0 space-y-5">
                <section className="rounded-[1.75rem] bg-secondary p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Programação</p>
                  <h2 className="mt-2 font-display text-2xl font-semibold">Música ao vivo</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{formatDate(date)}</p>
                  {selectedEvent ? (
                    <div className="mt-4 rounded-2xl bg-card p-4">
                      <p className="font-semibold">{selectedEvent.artist}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {selectedEvent.style}{'time' in selectedEvent ? ` · ${selectedEvent.time}` : ''}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 rounded-2xl bg-card p-4 text-sm text-muted-foreground">
                      Sem música ao vivo na data escolhida.
                    </p>
                  )}
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                    Horário de funcionamento: {restaurantSettings.openingTime}–{restaurantSettings.closingTime}
                  </p>
                </section>
                {!bookingStarted && !submittedReservation && (
                  <button
                    className={`${buttonClass} w-full`}
                    onClick={() => { setBookingStarted(true); setError('') }}
                  >
                    Reservar neste restaurante
                  </button>
                )}
              </aside>
            </div>

            <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Experiências compartilhadas</p>
                  <h2 className="mt-2 font-display text-2xl font-semibold">O que dizem outros clientes</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedRestaurant.reviews.length
                      ? 'Comentários fictícios para a demonstração.'
                      : 'Ainda não há avaliações para este restaurante.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
                  <span className="text-amber-600" aria-hidden="true">★</span>
                  <strong>{selectedRestaurant.reviews.length
                    ? getAverageRating(selectedRestaurant).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                    : '—'}</strong>
                  <span className="text-xs text-muted-foreground">de 5</span>
                </div>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {!selectedRestaurant.reviews.length && (
                  <p className="rounded-2xl bg-background p-5 text-sm text-muted-foreground">
                    As avaliações aparecerão aqui quando estiverem disponíveis.
                  </p>
                )}
                {selectedRestaurant.reviews.map((review) => {
                  const response = currentServerContent?.review_responses.find(
                    (item) => item.review_author === review.author,
                  )
                  return (
                    <article key={review.author} className="rounded-2xl bg-background p-5">
                      <span className="text-sm tracking-wide text-amber-600" role="img" aria-label={`${review.rating} de 5 estrelas`}>
                        {'★'.repeat(review.rating)}
                      </span>
                      <p className="mt-3 text-sm leading-relaxed text-foreground">“{review.text}”</p>
                      <p className="mt-4 text-xs font-semibold text-muted-foreground">{review.author}</p>
                      {response && (
                        <div className="mt-4 rounded-xl border-l-2 border-primary bg-card p-3">
                          <p className="text-xs font-semibold text-primary">Resposta do {selectedRestaurant.name}</p>
                          <p className="mt-1 text-sm leading-relaxed text-foreground">{response.response}</p>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>

            {bookingStarted && (
              <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-lg sm:p-8">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Reserve sua mesa</p>
                  <h2 className="mt-2 font-display text-2xl font-semibold">{restaurantSettings.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Escolha a data, o horário e deixe um contato para confirmação.</p>
                </div>
                <form className="space-y-4" onSubmit={submitReservation}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium">Data</span>
                      <input
                        required
                        type="date"
                        min={localDate()}
                        className={inputClass}
                        value={date}
                        onChange={(event) => { setDate(event.target.value); setTime('') }}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-sm font-medium">Pessoas</span>
                      <input
                        required
                        type="number"
                        min="1"
                        max={restaurantSettings.capacity}
                        className={inputClass}
                        value={people}
                        onChange={(event) => { setPeople(Number(event.target.value)); setTime('') }}
                      />
                    </label>
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Horários disponíveis</span>
                    <select required className={inputClass} value={time} onChange={(event) => setTime(event.target.value)}>
                      <option value="">Selecione um horário</option>
                      {availableSlots.map((slot) => (
                        <option key={slot.time} value={slot.time}>
                          {slot.time} · {slot.seats} {slot.seats === 1 ? 'lugar' : 'lugares'} disponíveis
                        </option>
                      ))}
                    </select>
                    {availableSlots.length === 0 && (
                      <span className="block text-xs text-amber-800">Não há horários disponíveis para a data e quantidade de pessoas escolhidas.</span>
                    )}
                  </label>
                  <div className="rounded-2xl bg-secondary p-4">
                    <p className="text-sm font-semibold">
                      {selectedEvent
                        ? `Música ao vivo: ${selectedEvent.artist} · ${selectedEvent.style}${'time' in selectedEvent ? ` · ${selectedEvent.time}` : ''}`
                        : 'Sem música ao vivo na data escolhida.'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(date)}</p>
                  </div>
                  <div className="border-t border-border pt-4">
                    <h3 className="mb-3 text-sm font-semibold">Como podemos falar com você?</h3>
                    <div className="space-y-3">
                      <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Nome</span>
                        <input required minLength={2} autoComplete="name" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1.5">
                          <span className="text-sm font-medium">E-mail</span>
                          <input required type="email" autoComplete="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} onBlur={fillExistingCustomer} />
                        </label>
                        <label className="space-y-1.5">
                          <span className="text-sm font-medium">Telefone</span>
                          <input required minLength={8} autoComplete="tel" className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} />
                        </label>
                      </div>
                    </div>
                  </div>
                  {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button className={`${buttonClass} flex-1`} disabled={!availableSlots.length}>Solicitar reserva</button>
                    <button
                      type="button"
                      className="rounded-full border border-border px-5 py-3 text-sm font-semibold text-primary hover:bg-muted"
                      onClick={() => { setBookingStarted(false); setError('') }}
                    >
                      Voltar ao cardápio
                    </button>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    Demonstração local: as informações e reservas são fictícias e ficam salvas neste navegador.
                  </p>
                </form>
              </section>
            )}
          </>
        ) : (
          <>
            <section className="relative isolate overflow-hidden rounded-[2rem] bg-primary px-6 py-9 text-primary-foreground sm:px-10 sm:py-12 lg:px-14">
              <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border border-white/10" />
              <div className="absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
              <div className="relative max-w-3xl">
                <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-secondary">
                  SABORES E ENCONTROS NO CARIRI
                </p>
                <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
                  Escolha onde a sua próxima história acontece.
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
                  Explore restaurantes da região, descubra o cardápio e a programação musical e reserve sua mesa.
                </p>
              </div>
            </section>

            <section>
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Feito no Cariri</p>
                  <h2 className="mt-2 font-display text-3xl font-semibold">Restaurantes para descobrir</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Escolha um lugar para ver detalhes e fazer sua reserva.</p>
                </div>
                <label className="block w-full sm:max-w-xs">
                  <span className="sr-only">Buscar restaurantes</span>
                  <input
                    className={inputClass}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar por nome, cidade ou estilo"
                  />
                </label>
              </div>

              {visibleRestaurants.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleRestaurants.map((restaurant) => {
                    const eventToday = restaurant.id === 'mesa-arte'
                      ? data.musicEvents.find((event) => event.date === localDate())
                      : restaurant.music[new Date().getDay()]
                    return (
                      <article key={restaurant.id} className="overflow-hidden rounded-[1.5rem] border border-border bg-card shadow-sm transition-shadow hover:shadow-lg">
                        <RestaurantPhoto restaurant={restaurant} className="h-52" />
                        <div className="p-5">
                          <h3 className="font-display text-xl font-semibold">{restaurant.name}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">{restaurant.address} · {restaurant.city}</p>
                          <p className="mt-2 flex items-center gap-1.5 text-xs">
                            <span className="text-amber-600" aria-hidden="true">★</span>
                            <strong>{restaurant.reviews.length
                              ? getAverageRating(restaurant).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                              : '—'}</strong>
                            <span className="text-muted-foreground">
                              ({restaurant.reviews.length ? `${restaurant.reviews.length} avaliações` : 'sem avaliações'})
                            </span>
                          </p>
                          <div className="mt-4 flex min-h-14 flex-wrap content-start gap-2">
                            {restaurant.tags.map((tag) => (
                              <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">{tag}</span>
                            ))}
                          </div>
                          <p className="mt-3 min-h-10 text-xs leading-relaxed text-muted-foreground">
                            {eventToday ? `Hoje: ${eventToday.artist} · ${eventToday.style}${'time' in eventToday ? ` · ${eventToday.time}` : ''}` : 'Consulte a programação de música ao vivo.'}
                          </p>
                          <button
                            className={`${buttonClass} mt-4 w-full px-4 py-2.5`}
                            onClick={() => openRestaurant(restaurant.id)}
                          >
                            Ver restaurante
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                  Nenhum restaurante encontrado. Tente outra busca.
                </p>
              )}
            </section>
            <p className="text-center text-xs text-muted-foreground">
              Prévia de apresentação: restaurantes, fotos, cardápios e programações são ilustrativos.
            </p>
          </>
        )}
      </main>
    </div>
  )
}
