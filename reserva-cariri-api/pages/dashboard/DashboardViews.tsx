import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import Icon from '../../components/Icon'
import StatusBadge from '../../components/StatusBadge'
import {
  createId,
  availableSeats,
  localDate,
  type Activity,
  type Customer,
  type DemoData,
  type Dish,
  type MusicEvent,
  type Reservation,
  type ReservationStatus,
  type ReviewResponse,
  type TeamMember,
} from './model'
import { DEMO_RESTAURANTS } from '../customer/demoRestaurants'

export type UpdateDemoData = (update: (current: DemoData) => DemoData) => void

const inputClass =
  'w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20'
const primaryButton =
  'rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton =
  'rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted'
const menuCategories = ['Entrada', 'Prato Principal', 'Porção', 'Bebida', 'Drink', 'Sobremesa', 'Outra']

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
    </label>
  )
}

function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-card p-6 shadow-xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id="dialog-title" className="font-display text-xl font-semibold text-foreground">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Icon d="M6 18L18 6M6 6l12 12" size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

function formatDate(value: string, options?: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR', options)
}

function getCustomer(data: DemoData, id: string): Customer | undefined {
  return data.customers.find((customer) => customer.id === id)
}

function trackActivity(data: DemoData, type: string, description: string): Activity[] {
  return [
    { id: createId(), type, description, createdAt: new Date().toISOString() },
    ...data.activities,
  ].slice(0, 30)
}

function dateOffset(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)
  value.setDate(value.getDate() + days)
  return localDate(value)
}

function getWeekDates(date: string): string[] {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)
  const mondayOffset = (value.getDay() + 6) % 7
  value.setDate(value.getDate() - mondayOffset)
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(value)
    current.setDate(current.getDate() + index)
    return localDate(current)
  })
}

function getTimeSlots(): string[] {
  return [
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
    '21:00', '21:30', '22:00',
  ]
}

export function Overview({
  data,
  onNavigate,
  onEditReservation,
  onCreateReservation,
}: {
  data: DemoData
  onNavigate: (view: 'agenda' | 'reservas') => void
  onEditReservation: (reservation: Reservation) => void
  onCreateReservation: (date?: string, time?: string) => void
}) {
  const today = localDate()
  const todayReservations = data.reservations.filter((reservation) => reservation.date === today)
  const confirmed = todayReservations.filter((reservation) => reservation.status === 'confirmado')
  const pending = todayReservations.filter((reservation) => reservation.status === 'pendente')
  const seatsBooked = confirmed.reduce((total, reservation) => total + reservation.people, 0)
  const occupancy = data.settings.capacity
    ? Math.min(100, Math.round((seatsBooked / data.settings.capacity) * 100))
    : 0
  const upcoming = todayReservations
    .filter((reservation) => reservation.status !== 'cancelado')
    .sort((a, b) => a.time.localeCompare(b.time))
  const currentTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const nextAvailable = getTimeSlots().find((time) =>
    (today !== localDate() || time > currentTime) &&
    !todayReservations.some(
      (reservation) => reservation.time === time && reservation.status !== 'cancelado',
    ),
  )
  const greeting = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite'

  const stats = [
    { label: 'Reservas hoje', value: String(todayReservations.filter((item) => item.status !== 'cancelado').length), icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { label: 'Confirmadas', value: String(confirmed.length), icon: 'M5 13l4 4L19 7' },
    { label: 'Aguardando confirmação', value: String(pending.length), icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label: 'Ocupação de lugares', value: `${occupancy}%`, icon: 'M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  ]

  return (
    <div className="space-y-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm capitalize text-muted-foreground">
            {formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h2 className="font-display text-2xl font-semibold text-foreground">
            {greeting}, {data.settings.name}
          </h2>
        </div>
        <button className={primaryButton} onClick={() => onCreateReservation(today)}>
          + Nova reserva
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon d={stat.icon} size={19} />
            </div>
            <div className="font-display text-2xl font-semibold text-foreground">{stat.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-foreground">Resumo de hoje</h2>
            <button className="text-sm font-medium text-primary hover:underline" onClick={() => onNavigate('agenda')}>
              Abrir agenda
            </button>
          </div>
          <p className="mt-4 rounded-xl bg-primary/5 p-4 text-sm leading-relaxed text-foreground">
            {confirmed.length} reservas confirmadas ocupam {seatsBooked} de {data.settings.capacity} lugares.
            {nextAvailable ? ` Próximo horário livre: ${nextAvailable}.` : ' Não há horários livres na agenda de hoje.'}
          </p>
          <div className="mt-5 space-y-3">
            {[
              ['Confirmadas', confirmed.length, 'bg-green-500'],
              ['Pendentes', pending.length, 'bg-amber-400'],
              ['Canceladas', todayReservations.filter((item) => item.status === 'cancelado').length, 'bg-red-400'],
            ].map(([label, count, color]) => (
              <div key={String(label)} className="flex items-center gap-3 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                <span className="flex-1 text-muted-foreground">{label}</span>
                <strong className="text-foreground">{count}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-6 py-5">
            <h2 className="font-display font-semibold text-foreground">Próximas reservas</h2>
            <button className="text-sm font-medium text-primary hover:underline" onClick={() => onNavigate('reservas')}>
              Ver todas
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Nenhuma reserva para hoje. Que tal cadastrar uma?</p>
          ) : (
            <div className="divide-y divide-border">
              {upcoming.slice(0, 5).map((reservation) => {
                const customer = getCustomer(data, reservation.customerId)
                return (
                  <button
                    key={reservation.id}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-muted/30"
                    onClick={() => onEditReservation(reservation)}
                  >
                    <span className="w-12 font-semibold text-foreground">{reservation.time}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{customer?.name ?? 'Cliente removido'}</span>
                      <span className="text-xs text-muted-foreground">{reservation.people} pessoas · {reservation.source}</span>
                    </span>
                    <StatusBadge status={reservation.status} />
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display font-semibold text-foreground">Atividade recente</h2>
          <button className="text-sm font-medium text-primary hover:underline" onClick={() => onNavigate('reservas')}>
            Gerenciar reservas
          </button>
        </div>
        {data.activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">As alterações feitas no painel aparecerão aqui.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {data.activities.slice(0, 3).map((activity) => (
              <div key={activity.id} className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-medium text-foreground">{activity.type}</p>
                <p className="mt-1 text-xs text-muted-foreground">{activity.description}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {new Date(activity.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export function Agenda({
  data,
  onEditReservation,
  onCreateReservation,
}: {
  data: DemoData
  onEditReservation: (reservation: Reservation) => void
  onCreateReservation: (date?: string, time?: string) => void
}) {
  const [mode, setMode] = useState<'dia' | 'semana'>('dia')
  const [selectedDate, setSelectedDate] = useState(localDate())
  const dates = getWeekDates(selectedDate)
  const dayReservations = data.reservations
    .filter((reservation) => reservation.date === selectedDate && reservation.status !== 'cancelado')
    .sort((a, b) => a.time.localeCompare(b.time))

  return (
    <div className="space-y-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button className={secondaryButton} aria-label="Dia anterior" onClick={() => setSelectedDate(dateOffset(selectedDate, mode === 'dia' ? -1 : -7))}>‹</button>
          <input
            aria-label="Data da agenda"
            className={`${inputClass} w-auto`}
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
          <button className={secondaryButton} aria-label="Próximo dia" onClick={() => setSelectedDate(dateOffset(selectedDate, mode === 'dia' ? 1 : 7))}>›</button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-muted p-1">
            {(['dia', 'semana'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setMode(value)}
                className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${mode === value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
              >
                {value}
              </button>
            ))}
          </div>
          <button className={primaryButton} onClick={() => onCreateReservation(selectedDate)}>+ Reserva</button>
        </div>
      </div>

      {mode === 'dia' ? (
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-display font-semibold capitalize text-foreground">
              {formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </h2>
          </div>
          <div className="divide-y divide-border">
            {getTimeSlots().map((time) => {
              const matches = data.reservations.filter(
                (reservation) => reservation.date === selectedDate && reservation.time === time && reservation.status !== 'cancelado',
              )
              return (
                <div key={time} className="flex items-center gap-4 px-4 py-3 sm:px-6">
                  <span className="w-12 shrink-0 text-sm font-medium text-muted-foreground">{time}</span>
                  {matches.length === 0 ? (
                    <button
                      className="flex h-10 flex-1 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                      onClick={() => onCreateReservation(selectedDate, time)}
                    >
                      + Horário disponível
                    </button>
                  ) : (
                    <div className="flex flex-1 flex-wrap gap-2">
                      {matches.map((reservation) => (
                        <button
                          key={reservation.id}
                          onClick={() => onEditReservation(reservation)}
                          className={`flex min-w-56 flex-1 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left ${reservation.status === 'confirmado' ? 'border-primary/20 bg-primary/5' : 'border-amber-200 bg-amber-50'}`}
                        >
                          <span>
                            <span className="block text-sm font-medium text-foreground">{getCustomer(data, reservation.customerId)?.name ?? 'Cliente removido'}</span>
                            <span className="text-xs text-muted-foreground">{reservation.people} pessoas</span>
                          </span>
                          <StatusBadge status={reservation.status} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
          {dates.map((date) => {
            const items = data.reservations
              .filter((reservation) => reservation.date === date && reservation.status !== 'cancelado')
              .sort((a, b) => a.time.localeCompare(b.time))
            return (
              <button
                key={date}
                onClick={() => { setSelectedDate(date); setMode('dia') }}
                className={`min-h-48 rounded-2xl border bg-card p-4 text-left transition-colors hover:border-primary/40 ${date === selectedDate ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'}`}
              >
                <span className="block text-xs capitalize text-muted-foreground">
                  {formatDate(date, { weekday: 'short' })}
                </span>
                <span className="font-display text-xl font-semibold text-foreground">
                  {formatDate(date, { day: 'numeric', month: 'short' })}
                </span>
                <span className="my-3 block text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? 'reserva' : 'reservas'}
                </span>
                <span className="space-y-1">
                  {items.slice(0, 3).map((item) => (
                    <span key={item.id} className="block truncate rounded-lg bg-primary/5 px-2 py-1 text-xs text-foreground">
                      {item.time} · {getCustomer(data, item.customerId)?.name ?? 'Cliente'}
                    </span>
                  ))}
                  {items.length > 3 && <span className="text-xs text-muted-foreground">+{items.length - 3} mais</span>}
                </span>
              </button>
            )
          })}
        </section>
      )}
    </div>
  )
}

export function ReservationsView({
  data,
  onUpdate,
  onEdit,
  onCreate,
}: {
  data: DemoData
  onUpdate: UpdateDemoData
  onEdit: (reservation: Reservation) => void
  onCreate: () => void
}) {
  const [filter, setFilter] = useState<'todos' | ReservationStatus>('todos')
  const [search, setSearch] = useState('')
  const [actionError, setActionError] = useState('')
  const filtered = data.reservations
    .filter((reservation) => filter === 'todos' || reservation.status === filter)
    .filter((reservation) => {
      const name = getCustomer(data, reservation.customerId)?.name ?? ''
      return name.toLowerCase().includes(search.toLowerCase())
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time))

  function setStatus(reservation: Reservation, status: ReservationStatus) {
    const customer = getCustomer(data, reservation.customerId)
    if (status === 'confirmado') {
      const competing = data.reservations.filter((item) =>
        item.id !== reservation.id &&
        item.date === reservation.date &&
        item.time === reservation.time &&
        item.status !== 'cancelado',
      )
      const remaining = availableSeats(data, reservation.date, reservation.time, reservation.id)
      if (reservation.people > remaining) {
        setActionError(`Não foi possível confirmar: restam ${remaining} lugares nesse horário.`)
        return
      }
      if (competing.some((item) => item.customerId === reservation.customerId)) {
        setActionError('Este cliente já tem uma reserva ativa nesse dia e horário.')
        return
      }
    }
    setActionError('')
    onUpdate((current) => ({
      ...current,
      reservations: current.reservations.map((item) => item.id === reservation.id ? { ...item, status } : item),
      activities: trackActivity(current, status === 'cancelado' ? 'Reserva cancelada' : 'Reserva confirmada', `${customer?.name ?? 'Cliente'} – ${reservation.time}, ${reservation.people} pessoas`),
    }))
  }

  return (
    <div className="space-y-5 p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className={`${inputClass} max-w-xs`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por cliente"
          aria-label="Buscar reservas por cliente"
        />
        <div className="flex flex-wrap gap-2">
          {(['todos', 'confirmado', 'pendente', 'cancelado'] as const).map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-xl px-3 py-2 text-sm font-medium capitalize ${filter === value ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'}`}
            >
              {value === 'todos' ? 'Todas' : value}
            </button>
          ))}
        </div>
        <button className={`${primaryButton} ml-auto`} onClick={onCreate}>+ Nova reserva</button>
      </div>
      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Nenhuma reserva encontrada com esses filtros.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="bg-muted/60">
                <tr>{['Cliente', 'Data', 'Horário', 'Pessoas', 'Origem', 'Status', 'Ações'].map((title) => <th key={title} className="px-5 py-3.5 text-left text-xs font-medium text-muted-foreground">{title}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((reservation) => {
                  const customer = getCustomer(data, reservation.customerId)
                  return (
                    <tr key={reservation.id} className="hover:bg-muted/30">
                      <td className="px-5 py-3.5 font-medium text-foreground">{customer?.name ?? 'Cliente removido'}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">{formatDate(reservation.date)}</td>
                      <td className="px-5 py-3.5 text-foreground">{reservation.time}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">{reservation.people}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">{reservation.source}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={reservation.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <button className="text-xs font-medium text-primary hover:underline" onClick={() => onEdit(reservation)}>Editar</button>
                          {reservation.status === 'pendente' && <button className="text-xs font-medium text-green-700 hover:underline" onClick={() => setStatus(reservation, 'confirmado')}>Confirmar</button>}
                          {reservation.status !== 'cancelado' && <button className="text-xs text-red-600 hover:underline" onClick={() => setStatus(reservation, 'cancelado')}>Cancelar</button>}
                          {reservation.status === 'cancelado' && <button className="text-xs font-medium text-green-700 hover:underline" onClick={() => setStatus(reservation, 'confirmado')}>Reativar</button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function CustomerForm({
  customer,
  onClose,
  onSave,
}: {
  customer?: Customer
  onClose: () => void
  onSave: (customer: Customer) => string | null
}) {
  const [name, setName] = useState(customer?.name ?? '')
  const [email, setEmail] = useState(customer?.email ?? '')
  const [phone, setPhone] = useState(customer?.phone ?? '')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = onSave({ id: customer?.id ?? createId(), name: name.trim(), email: email.trim(), phone: phone.trim() })
    if (result) setError(result)
    else onClose()
  }

  return (
    <Dialog title={customer ? 'Editar cliente' : 'Novo cliente'} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nome"><input required minLength={2} className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="E-mail"><input required type="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field label="Telefone"><input required minLength={8} className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} onClick={onClose}>Voltar</button>
          <button className={primaryButton}>Salvar cliente</button>
        </div>
      </form>
    </Dialog>
  )
}

export function CustomersView({ data, onUpdate }: { data: DemoData; onUpdate: UpdateDemoData }) {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Customer | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [history, setHistory] = useState<Customer | null>(null)
  const customers = data.customers
    .filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))

  function saveCustomer(customer: Customer): string | null {
    const duplicate = data.customers.some((item) => item.email.toLowerCase() === customer.email.toLowerCase() && item.id !== customer.id)
    if (duplicate) return 'Já existe um cliente cadastrado com esse e-mail.'
    onUpdate((current) => {
      const exists = current.customers.some((item) => item.id === customer.id)
      return {
        ...current,
        customers: exists
          ? current.customers.map((item) => item.id === customer.id ? customer : item)
          : [...current.customers, customer],
        activities: trackActivity(current, exists ? 'Cliente atualizado' : 'Novo cliente', customer.name),
      }
    })
    return null
  }

  return (
    <div className="space-y-5 p-5 sm:p-8">
      <div className="flex flex-wrap gap-3">
        <input className={`${inputClass} max-w-sm`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar nome, e-mail ou telefone" aria-label="Buscar clientes" />
        <button className={`${primaryButton} ml-auto`} onClick={() => setShowNew(true)}>+ Novo cliente</button>
      </div>
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        {customers.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Nenhum cliente encontrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="bg-muted/60"><tr>{['Cliente', 'Telefone', 'Visitas', 'Última visita', 'Perfil', 'Ações'].map((title) => <th key={title} className="px-5 py-3.5 text-left text-xs font-medium text-muted-foreground">{title}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {customers.map((customer) => {
                  const visits = data.reservations.filter((reservation) => reservation.customerId === customer.id && reservation.status === 'confirmado')
                  const latest = visits.map((reservation) => reservation.date).sort().at(-1)
                  const profile = visits.length >= 8 ? 'VIP' : visits.length >= 4 ? 'Frequente' : visits.length ? 'Regular' : 'Novo'
                  return (
                    <tr key={customer.id} className="hover:bg-muted/30">
                      <td className="px-5 py-3.5"><div className="font-medium text-foreground">{customer.name}</div><div className="text-xs text-muted-foreground">{customer.email}</div></td>
                      <td className="px-5 py-3.5 text-muted-foreground">{customer.phone}</td>
                      <td className="px-5 py-3.5 font-medium text-foreground">{visits.length}</td>
                      <td className="px-5 py-3.5 text-muted-foreground">{latest ? formatDate(latest) : 'Ainda não visitou'}</td>
                      <td className="px-5 py-3.5"><span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{profile}</span></td>
                      <td className="px-5 py-3.5"><div className="flex gap-3"><button className="text-xs font-medium text-primary hover:underline" onClick={() => setHistory(customer)}>Histórico</button><button className="text-xs font-medium text-primary hover:underline" onClick={() => setEditing(customer)}>Editar</button></div></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {(showNew || editing) && <CustomerForm customer={editing ?? undefined} onClose={() => { setShowNew(false); setEditing(null) }} onSave={saveCustomer} />}
      {history && (
        <Dialog title={`Histórico · ${history.name}`} onClose={() => setHistory(null)} wide>
          {data.reservations.filter((reservation) => reservation.customerId === history.id).length === 0 ? (
            <p className="text-sm text-muted-foreground">Este cliente ainda não tem reservas registradas.</p>
          ) : (
            <div className="divide-y divide-border">
              {data.reservations.filter((reservation) => reservation.customerId === history.id).sort((a, b) => b.date.localeCompare(a.date)).map((reservation) => (
                <div key={reservation.id} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="text-sm font-medium text-foreground">{formatDate(reservation.date)} às {reservation.time}</p><p className="text-xs text-muted-foreground">{reservation.people} pessoas · {reservation.source}</p></div>
                  <StatusBadge status={reservation.status} />
                </div>
              ))}
            </div>
          )}
        </Dialog>
      )}
    </div>
  )
}

function DishForm({
  dish,
  onClose,
  onSave,
}: {
  dish?: Dish
  onClose: () => void
  onSave: (dish: Dish) => string | null
}) {
  const [name, setName] = useState(dish?.name ?? '')
  const [category, setCategory] = useState(dish?.category ?? 'Prato Principal')
  const [description, setDescription] = useState(dish?.description ?? '')
  const [price, setPrice] = useState(dish?.price.toString() ?? '')
  const [available, setAvailable] = useState(dish?.available ?? true)
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = onSave({
      id: dish?.id ?? createId(),
      name: name.trim(),
      category,
      description: description.trim(),
      price: Number(price),
      available,
    })
    if (result) setError(result)
    else onClose()
  }

  return (
    <Dialog title={dish ? 'Editar item do cardápio' : 'Novo item do cardápio'} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nome"><input required minLength={2} className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Descrição"><textarea maxLength={240} className={inputClass} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <Field label="Categoria">
          <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)}>
            {menuCategories.map((value) => <option key={value}>{value}</option>)}
          </select>
        </Field>
        <Field label="Preço (R$)"><input required type="number" min="0.01" step="0.01" className={inputClass} value={price} onChange={(event) => setPrice(event.target.value)} /></Field>
        <label className="flex items-center gap-3 text-sm text-foreground"><input type="checkbox" checked={available} onChange={(event) => setAvailable(event.target.checked)} /> Disponível para pedidos</label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" className={secondaryButton} onClick={onClose}>Voltar</button><button className={primaryButton}>Salvar item</button></div>
      </form>
    </Dialog>
  )
}

export function MenuView({ data, onUpdate }: { data: DemoData; onUpdate: UpdateDemoData }) {
  const [category, setCategory] = useState('Todas')
  const [editing, setEditing] = useState<Dish | null>(null)
  const [showNew, setShowNew] = useState(false)
  const categories = [
    'Todas',
    ...menuCategories,
    ...new Set(data.dishes.map((dish) => dish.category).filter((value) => !menuCategories.includes(value))),
  ]
  const dishes = data.dishes.filter((dish) => category === 'Todas' || dish.category === category)

  function saveDish(dish: Dish): string | null {
    const duplicate = data.dishes.some((item) => item.name.toLowerCase() === dish.name.toLowerCase() && item.id !== dish.id)
    if (duplicate) return 'Já existe um item do cardápio com esse nome.'
    onUpdate((current) => {
      const exists = current.dishes.some((item) => item.id === dish.id)
      return {
        ...current,
        dishes: exists ? current.dishes.map((item) => item.id === dish.id ? dish : item) : [...current.dishes, dish],
        activities: trackActivity(current, exists ? 'Item do cardápio atualizado' : 'Novo item do cardápio', dish.name),
      }
    })
    return null
  }

  function toggleDish(dish: Dish) {
    onUpdate((current) => ({
      ...current,
      dishes: current.dishes.map((item) => item.id === dish.id ? { ...item, available: !item.available } : item),
      activities: trackActivity(current, dish.available ? 'Item indisponível' : 'Item disponível', dish.name),
    }))
  }

  return (
    <div className="space-y-5 p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((value) => <button key={value} onClick={() => setCategory(value)} className={`rounded-xl px-3 py-2 text-sm font-medium ${category === value ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'}`}>{value}</button>)}
        <button className={`${primaryButton} ml-auto`} onClick={() => setShowNew(true)}>+ Novo item</button>
      </div>
      {dishes.length === 0 ? (
        <section className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Nenhum prato cadastrado nesta categoria.</section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dishes.map((dish) => (
            <article key={dish.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="font-semibold text-foreground">{dish.name}</h2><p className="mt-1 text-xs text-muted-foreground">{dish.category}</p></div>
                <button aria-label={`Editar ${dish.name}`} className="text-xs font-medium text-primary hover:underline" onClick={() => setEditing(dish)}>Editar</button>
              </div>
              {dish.description && <p className="mt-2 text-sm text-muted-foreground">{dish.description}</p>}
              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="font-display text-lg font-semibold text-primary">{dish.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={dish.available}
                  aria-label={`${dish.available ? 'Desativar' : 'Ativar'} ${dish.name}`}
                  onClick={() => toggleDish(dish)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${dish.available ? 'bg-primary' : 'bg-border'}`}
                >
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${dish.available ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
              <p className={`mt-2 text-xs ${dish.available ? 'text-green-700' : 'text-muted-foreground'}`}>{dish.available ? 'Disponível' : 'Indisponível'}</p>
            </article>
          ))}
        </div>
      )}
      {(showNew || editing) && <DishForm dish={editing ?? undefined} onClose={() => { setShowNew(false); setEditing(null) }} onSave={saveDish} />}
    </div>
  )
}

export function ReviewsView({
  data,
  onUpdate,
  restaurantSlug,
}: {
  data: DemoData
  onUpdate: UpdateDemoData
  restaurantSlug: string
}) {
  const restaurant = DEMO_RESTAURANTS.find((item) => item.id === restaurantSlug)
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  const restaurantId = restaurantSlug
  const restaurantName = restaurant?.name ?? 'seu restaurante'
  const reviews = restaurant?.reviews ?? []

  function saveResponse(reviewAuthor: string) {
    const existing = data.reviewResponses.find((item) =>
      item.restaurantId === restaurantId && item.reviewAuthor === reviewAuthor,
    )
    const response = (drafts[reviewAuthor] ?? existing?.response ?? '').trim()
    if (!response) return

    const nextResponse: ReviewResponse = {
      restaurantId,
      reviewAuthor,
      response,
      updatedAt: new Date().toISOString(),
    }
    onUpdate((current) => ({
      ...current,
      reviewResponses: [
        ...current.reviewResponses.filter((item) =>
          item.restaurantId !== restaurantId || item.reviewAuthor !== reviewAuthor,
        ),
        nextResponse,
      ],
      activities: trackActivity(current, 'Resposta a avaliação', `${restaurantName} respondeu ${reviewAuthor}`),
    }))
  }

  return (
    <div className="space-y-5 p-5 sm:p-8">
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold text-foreground">Avaliações dos clientes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Responda às avaliações demonstrativas do {restaurantName}. As respostas ficam salvas no servidor e aparecem no portal público.
        </p>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        {reviews.map((review) => {
          const savedResponse = data.reviewResponses.find((item) =>
            item.restaurantId === restaurantId && item.reviewAuthor === review.author,
          )
          return (
            <article key={review.author} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-foreground">{review.author}</h3>
                  <p className="mt-1 text-xs text-amber-700">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} · {review.rating}/5</p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">Demonstrativa</span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">“{review.text}”</p>
              <form
                className="mt-5 space-y-3 border-t border-border pt-4"
                onSubmit={(event) => { event.preventDefault(); saveResponse(review.author) }}
              >
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Resposta do restaurante</span>
                  <textarea
                    required
                    minLength={2}
                    maxLength={600}
                    rows={3}
                    className={inputClass}
                    value={drafts[review.author] ?? savedResponse?.response ?? ''}
                    onChange={(event) => setDrafts((current) => ({ ...current, [review.author]: event.target.value }))}
                    placeholder="Escreva uma resposta pública..."
                  />
                </label>
                <button className={primaryButton}>{savedResponse ? 'Atualizar resposta' : 'Publicar resposta'}</button>
              </form>
            </article>
          )
        })}
      </div>
      {reviews.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Não há avaliações demonstrativas para este restaurante.
        </p>
      )}
    </div>
  )
}

export function MusicView({ data, onUpdate }: { data: DemoData; onUpdate: UpdateDemoData }) {
  const [date, setDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return localDate(tomorrow)
  })
  const [time, setTime] = useState(data.settings.openingTime)
  const [artist, setArtist] = useState('')
  const [style, setStyle] = useState('')
  const [error, setError] = useState('')
  const upcomingEvents = [...data.musicEvents]
    .filter((event) => event.date >= localDate())
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const currentTime = new Date().toTimeString().slice(0, 5)
    if (date < localDate() || (date === localDate() && time <= currentTime)) {
      setError('Escolha uma data e horário futuros.')
      return
    }
    if (time < data.settings.openingTime || time >= data.settings.closingTime) {
      setError(`Escolha um horário entre ${data.settings.openingTime} e ${data.settings.closingTime}.`)
      return
    }
    if (data.musicEvents.some((item) => item.date === date)) {
      setError('Já existe uma atração cadastrada para esse dia.')
      return
    }

    const musicEvent: MusicEvent = {
      id: createId(),
      date,
      time,
      artist: artist.trim(),
      style: style.trim(),
    }
    onUpdate((current) => ({
      ...current,
      musicEvents: [...current.musicEvents, musicEvent],
      activities: trackActivity(current, 'Atração musical cadastrada', `${musicEvent.artist} · ${date} ${time}`),
    }))
    setArtist('')
    setStyle('')
  }

  function removeEvent(musicEvent: MusicEvent) {
    if (!window.confirm(`Remover a atração ${musicEvent.artist}?`)) return
    onUpdate((current) => ({
      ...current,
      musicEvents: current.musicEvents.filter((item) => item.id !== musicEvent.id),
      activities: trackActivity(current, 'Atração musical removida', `${musicEvent.artist} · ${musicEvent.date}`),
    }))
  }

  return (
    <div className="grid items-start gap-5 p-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:p-8">
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold text-foreground">Cadastrar atração</h2>
        <p className="mt-1 text-sm text-muted-foreground">A programação fica visível no portal do cliente.</p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <Field label="Data"><input required type="date" min={localDate()} className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} /></Field>
          <Field label="Horário">
            <input
              required
              type="time"
              min={date === localDate() && new Date().toTimeString().slice(0, 5) > data.settings.openingTime
                ? new Date().toTimeString().slice(0, 5)
                : data.settings.openingTime}
              max={data.settings.closingTime}
              className={inputClass}
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </Field>
          <Field label="Atração"><input required minLength={2} maxLength={100} className={inputClass} value={artist} onChange={(event) => setArtist(event.target.value)} placeholder="Ex.: Trio Raízes do Cariri" /></Field>
          <Field label="Estilo musical"><input required minLength={2} maxLength={80} className={inputClass} value={style} onChange={(event) => setStyle(event.target.value)} placeholder="Ex.: Forró pé de serra" /></Field>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className={primaryButton}>Adicionar à programação</button>
        </form>
      </section>
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">Próximas atrações</h2>
          <p className="mt-1 text-sm text-muted-foreground">Horário de funcionamento: {data.settings.openingTime}–{data.settings.closingTime}</p>
        </div>
        {upcomingEvents.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">Nenhuma atração cadastrada.</p>
        ) : upcomingEvents.map((musicEvent) => (
          <article key={musicEvent.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
            <div>
              <h3 className="font-semibold text-foreground">{musicEvent.artist}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{musicEvent.style}</p>
              <p className="mt-2 text-xs font-medium text-primary">{formatDate(musicEvent.date)} · {musicEvent.time}</p>
            </div>
            <button type="button" className="text-sm font-medium text-red-700 hover:underline" onClick={() => removeEvent(musicEvent)}>Remover</button>
          </article>
        ))}
      </section>
    </div>
  )
}

function TeamForm({
  member,
  onClose,
  onSave,
}: {
  member?: TeamMember
  onClose: () => void
  onSave: (member: TeamMember) => void
}) {
  const [name, setName] = useState(member?.name ?? '')
  const [role, setRole] = useState(member?.role ?? '')
  const [access, setAccess] = useState<TeamMember['access']>(member?.access ?? 'Operador')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ id: member?.id ?? createId(), name: name.trim(), role: role.trim(), access, active: member?.active ?? true })
    onClose()
  }

  return (
    <Dialog title={member ? 'Editar membro' : 'Novo membro'} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nome"><input required minLength={2} className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Cargo"><input required className={inputClass} value={role} onChange={(event) => setRole(event.target.value)} placeholder="Ex.: Atendente" /></Field>
        <Field label="Nível de acesso">
          <select className={inputClass} value={access} onChange={(event) => setAccess(event.target.value as TeamMember['access'])}>
            {(['Admin', 'Operador', 'Visualizador'] as const).map((value) => <option key={value}>{value}</option>)}
          </select>
        </Field>
        <p className="text-xs text-muted-foreground">Os membros e permissões são apenas demonstrativos e ficam salvos neste navegador.</p>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className={secondaryButton} onClick={onClose}>Voltar</button><button className={primaryButton}>Salvar membro</button></div>
      </form>
    </Dialog>
  )
}

export function TeamView({ data, onUpdate }: { data: DemoData; onUpdate: UpdateDemoData }) {
  const [editing, setEditing] = useState<TeamMember | null>(null)
  const [showNew, setShowNew] = useState(false)

  function saveMember(member: TeamMember) {
    onUpdate((current) => {
      const exists = current.team.some((item) => item.id === member.id)
      return {
        ...current,
        team: exists ? current.team.map((item) => item.id === member.id ? member : item) : [...current.team, member],
        activities: trackActivity(current, exists ? 'Membro atualizado' : 'Novo membro', member.name),
      }
    })
  }

  function toggleMember(member: TeamMember) {
    onUpdate((current) => ({
      ...current,
      team: current.team.map((item) => item.id === member.id ? { ...item, active: !item.active } : item),
      activities: trackActivity(current, member.active ? 'Acesso desativado' : 'Acesso ativado', member.name),
    }))
  }

  return (
    <div className="space-y-5 p-5 sm:p-8">
      <div className="flex justify-end"><button className={primaryButton} onClick={() => setShowNew(true)}>+ Novo membro</button></div>
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-muted/60"><tr>{['Membro', 'Cargo', 'Acesso', 'Status', 'Ações'].map((title) => <th key={title} className="px-5 py-3.5 text-left text-xs font-medium text-muted-foreground">{title}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {data.team.map((member) => (
                <tr key={member.id} className="hover:bg-muted/30">
                  <td className="px-5 py-3.5 font-medium text-foreground">{member.name}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{member.role}</td>
                  <td className="px-5 py-3.5"><span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{member.access}</span></td>
                  <td className="px-5 py-3.5"><span className={`rounded-lg px-2.5 py-1 text-xs font-medium ${member.active ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>{member.active ? 'Ativo' : 'Inativo'}</span></td>
                  <td className="px-5 py-3.5"><div className="flex gap-3"><button className="text-xs font-medium text-primary hover:underline" onClick={() => setEditing(member)}>Editar</button><button className="text-xs font-medium text-primary hover:underline" onClick={() => toggleMember(member)}>{member.active ? 'Desativar' : 'Ativar'}</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {(showNew || editing) && <TeamForm member={editing ?? undefined} onClose={() => { setShowNew(false); setEditing(null) }} onSave={saveMember} />}
    </div>
  )
}

export function ReportsView({ data }: { data: DemoData }) {
  const [period, setPeriod] = useState(30)
  const rangeStart = dateOffset(localDate(), -(period - 1))
  const reservations = useMemo(
    () => data.reservations.filter((reservation) => reservation.date >= rangeStart && reservation.date <= localDate()),
    [data.reservations, rangeStart],
  )
  const confirmed = reservations.filter((reservation) => reservation.status === 'confirmado')
  const canceled = reservations.filter((reservation) => reservation.status === 'cancelado')
  const people = confirmed.reduce((total, reservation) => total + reservation.people, 0)

  function exportCsv() {
    const rows = [
      ['Data', 'Horário', 'Cliente', 'Pessoas', 'Status', 'Origem'],
      ...reservations.map((reservation) => [
        reservation.date,
        reservation.time,
        getCustomer(data, reservation.customerId)?.name ?? 'Cliente removido',
        String(reservation.people),
        reservation.status,
        reservation.source,
      ]),
    ]
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `reservacariri-relatorio-${localDate()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-xl font-semibold text-foreground">Desempenho das reservas</h2><p className="mt-1 text-sm text-muted-foreground">Dados demonstrativos do período selecionado.</p></div>
        <div className="flex gap-2">
          <select className={`${inputClass} w-auto`} value={period} onChange={(event) => setPeriod(Number(event.target.value))} aria-label="Período do relatório">
            <option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={90}>Últimos 90 dias</option>
          </select>
          <button className={primaryButton} onClick={exportCsv}>Exportar CSV</button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['Reservas no período', reservations.length], ['Confirmadas', confirmed.length], ['Canceladas', canceled.length], ['Pessoas atendidas', people]].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 font-display text-3xl font-semibold text-foreground">{value}</p></div>
        ))}
      </div>
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-6 py-4"><h3 className="font-display font-semibold text-foreground">Reservas confirmadas · {Math.min(period, 14)} dias mais recentes</h3></div>
        <div className="divide-y divide-border">
          {Array.from({ length: Math.min(period, 14) }, (_, index) => dateOffset(localDate(), -Math.min(period - 1, 13) + index)).map((date) => {
            const count = reservations.filter((reservation) => reservation.date === date && reservation.status === 'confirmado').length
            const maximum = Math.max(1, ...reservations.map((reservation) => reservations.filter((item) => item.date === reservation.date && item.status === 'confirmado').length))
            return (
              <div key={date} className="flex items-center gap-4 px-6 py-3">
                <span className="w-28 shrink-0 text-sm text-muted-foreground">{formatDate(date, { day: 'numeric', month: 'short' })}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(count / maximum) * 100}%` }} /></div>
                <span className="w-20 text-right text-sm font-medium text-foreground">{count} {count === 1 ? 'reserva' : 'reservas'}</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export function SettingsView({
  data,
  onUpdate,
  onReset,
}: {
  data: DemoData
  onUpdate: UpdateDemoData
  onReset: () => void
}) {
  const [settings, setSettings] = useState(data.settings)
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onUpdate((current) => ({
      ...current,
      settings,
      activities: trackActivity(current, 'Configurações atualizadas', settings.name),
    }))
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="max-w-3xl space-y-5 p-5 sm:p-8">
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-xl font-semibold text-foreground">Dados do restaurante</h2>
        <p className="mb-6 mt-1 text-sm text-muted-foreground">Informações e capacidade usadas nesta demonstração.</p>
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Nome do restaurante"><input required minLength={2} className={inputClass} value={settings.name} onChange={(event) => setSettings({ ...settings, name: event.target.value })} /></Field>
          <Field label="Endereço"><input required minLength={3} className={inputClass} value={settings.address} onChange={(event) => setSettings({ ...settings, address: event.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefone"><input required minLength={8} className={inputClass} value={settings.phone} onChange={(event) => setSettings({ ...settings, phone: event.target.value })} /></Field>
            <Field label="Categoria"><input required minLength={2} className={inputClass} value={settings.category} onChange={(event) => setSettings({ ...settings, category: event.target.value })} /></Field>
            <Field label="Capacidade por horário"><input required type="number" min="1" max="5000" className={inputClass} value={settings.capacity} onChange={(event) => setSettings({ ...settings, capacity: Number(event.target.value) })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Abertura"><input required type="time" className={inputClass} value={settings.openingTime} onChange={(event) => setSettings({ ...settings, openingTime: event.target.value })} /></Field>
              <Field label="Fechamento"><input required type="time" className={inputClass} value={settings.closingTime} onChange={(event) => setSettings({ ...settings, closingTime: event.target.value })} /></Field>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <p className="text-xs text-muted-foreground">Essas configurações ficam salvas localmente neste navegador.</p>
            <button className={primaryButton}>Salvar alterações</button>
          </div>
          {saved && <p role="status" className="text-sm font-medium text-green-700">Configurações salvas.</p>}
        </form>
      </section>
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h3 className="font-semibold text-amber-900">Ambiente de demonstração</h3>
        <p className="mt-1 text-sm text-amber-800">Reservas, clientes, cardápio, equipe e configurações deste painel não são sincronizados com a API nem com outros dispositivos.</p>
        <button
          type="button"
          className="mt-4 rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
          onClick={() => {
            if (window.confirm('Restaurar os dados de exemplo? Todas as alterações feitas nesta demonstração serão perdidas.')) {
              onReset()
            }
          }}
        >
          Restaurar dados de exemplo
        </button>
      </section>
    </div>
  )
}

export function ReservationDialog({
  data,
  initial,
  initialDate,
  initialTime,
  onClose,
  onSave,
}: {
  data: DemoData
  initial?: Reservation
  initialDate?: string
  initialTime?: string
  onClose: () => void
  onSave: (reservation: Reservation) => string | null
}) {
  const [customerId, setCustomerId] = useState(initial?.customerId ?? data.customers[0]?.id ?? '')
  const [date, setDate] = useState(initial?.date ?? initialDate ?? localDate())
  const [time, setTime] = useState(initial?.time ?? initialTime ?? '19:00')
  const [people, setPeople] = useState(initial?.people ?? 2)
  const [status, setStatus] = useState<ReservationStatus>(initial?.status ?? 'pendente')
  const [source, setSource] = useState<Reservation['source']>(initial?.source ?? 'Manual')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = onSave({
      id: initial?.id ?? createId(),
      customerId,
      date,
      time,
      people,
      status,
      source,
    })
    if (result) setError(result)
    else onClose()
  }

  return (
    <Dialog title={initial ? 'Editar reserva' : 'Nova reserva'} onClose={onClose}>
      {data.customers.length === 0 ? (
        <div className="space-y-4"><p className="text-sm text-muted-foreground">Cadastre um cliente antes de criar uma reserva.</p><button className={primaryButton} onClick={onClose}>Entendi</button></div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Cliente"><select required className={inputClass} value={customerId} onChange={(event) => setCustomerId(event.target.value)}>{data.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data"><input required type="date" min={initial ? undefined : localDate()} className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} /></Field>
            <Field label="Horário"><input required type="time" className={inputClass} value={time} onChange={(event) => setTime(event.target.value)} /></Field>
            <Field label="Pessoas"><input required type="number" min="1" max="100" className={inputClass} value={people} onChange={(event) => setPeople(Number(event.target.value))} /></Field>
            <Field label="Origem"><select className={inputClass} value={source} onChange={(event) => setSource(event.target.value as Reservation['source'])}>{(['Manual', 'WhatsApp', 'Telefone', 'NYX'] as const).map((value) => <option key={value}>{value}</option>)}</select></Field>
          </div>
          <Field label="Status"><select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as ReservationStatus)}>{(['pendente', 'confirmado', 'cancelado'] as const).map((value) => <option key={value}>{value}</option>)}</select></Field>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2"><button type="button" className={secondaryButton} onClick={onClose}>Voltar</button><button className={primaryButton}>Salvar reserva</button></div>
        </form>
      )}
    </Dialog>
  )
}

export function saveReservation(
  data: DemoData,
  reservation: Reservation,
): { data?: DemoData; error?: string } {
  const overlapping = data.reservations.filter((item) =>
    item.id !== reservation.id &&
    item.date === reservation.date &&
    item.time === reservation.time &&
    item.status !== 'cancelado',
  )
  const existing = data.reservations.find((item) => item.id === reservation.id)
  if (
    reservation.status !== 'cancelado' &&
    overlapping.some((item) => item.customerId === reservation.customerId)
  ) {
    return { error: 'Este cliente já tem uma reserva ativa nesse dia e horário.' }
  }
  const remaining = availableSeats(data, reservation.date, reservation.time, reservation.id)
  if (reservation.status !== 'cancelado' && reservation.people > remaining) {
    return {
      error: `Capacidade excedida. Restam ${remaining} lugares nesse horário.`,
    }
  }

  const customer = getCustomer(data, reservation.customerId)
  const exists = Boolean(existing)
  const nextReservations = exists
    ? data.reservations.map((item) => item.id === reservation.id ? reservation : item)
    : [...data.reservations, reservation]
  return {
    data: {
      ...data,
      reservations: nextReservations,
      activities: trackActivity(
        data,
        exists ? 'Reserva atualizada' : 'Nova reserva',
        `${customer?.name ?? 'Cliente'} – ${reservation.time}, ${reservation.people} pessoas`,
      ),
    },
  }
}
