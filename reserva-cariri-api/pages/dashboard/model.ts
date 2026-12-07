export type ReservationStatus = 'confirmado' | 'pendente' | 'cancelado'
export type ReservationSource = 'Manual' | 'WhatsApp' | 'Telefone' | 'NYX'

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
}

export interface Reservation {
  id: string
  customerId: string
  date: string
  time: string
  people: number
  status: ReservationStatus
  source: ReservationSource
}

export interface Dish {
  id: string
  name: string
  category: string
  price: number
  available: boolean
  description?: string
}

export interface MusicEvent {
  id: string
  date: string
  time: string
  artist: string
  style: string
}

export interface ReviewResponse {
  restaurantId: string
  reviewAuthor: string
  response: string
  updatedAt: string
}

export interface TeamMember {
  id: string
  name: string
  role: string
  access: 'Admin' | 'Operador' | 'Visualizador'
  active: boolean
}

export interface RestaurantSettings {
  name: string
  address: string
  phone: string
  category: string
  capacity: number
  openingTime: string
  closingTime: string
}

export interface Activity {
  id: string
  type: string
  description: string
  createdAt: string
}

export interface DemoData {
  version: 1
  customers: Customer[]
  reservations: Reservation[]
  dishes: Dish[]
  musicEvents: MusicEvent[]
  reviewResponses: ReviewResponse[]
  team: TeamMember[]
  settings: RestaurantSettings
  activities: Activity[]
}

export const STORAGE_KEY = 'reservacariri.restaurant-demo.v1'

export function availableSeats(data: DemoData, date: string, time: string, excludeId?: string): number {
  const occupied = data.reservations
    .filter((reservation) =>
      reservation.id !== excludeId &&
      reservation.date === date &&
      reservation.time === time &&
      reservation.status !== 'cancelado',
    )
    .reduce((total, reservation) => total + reservation.people, 0)
  return Math.max(0, data.settings.capacity - occupied)
}

export function localDate(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createId(): string {
  return crypto.randomUUID()
}

export function buildSeedData(): DemoData {
  const customers: Customer[] = [
    { id: 'customer-joao', name: 'João Silva', email: 'joao.silva@example.com', phone: '(88) 9 9812-3456' },
    { id: 'customer-maria', name: 'Maria Santos', email: 'maria.santos@example.com', phone: '(88) 9 9765-4321' },
    { id: 'customer-lucas', name: 'Lucas Ferreira', email: 'lucas.ferreira@example.com', phone: '(88) 9 9543-2100' },
    { id: 'customer-ana', name: 'Ana Bezerra', email: 'ana.bezerra@example.com', phone: '(88) 9 9234-5678' },
    { id: 'customer-carlos', name: 'Carlos Melo', email: 'carlos.melo@example.com', phone: '(88) 9 9876-0011' },
    { id: 'customer-familia', name: 'Família Alves', email: 'familia.alves@example.com', phone: '(88) 9 9456-7890' },
    { id: 'customer-pedro', name: 'Pedro Costa', email: 'pedro.costa@example.com', phone: '(88) 9 9321-6540' },
  ]
  const today = new Date()
  const date = (offset: number) => {
    const value = new Date(today)
    value.setDate(value.getDate() + offset)
    return localDate(value)
  }
  const nextWeekday = (weekday: number) => {
    const value = new Date(today)
    const offset = (weekday - today.getDay() + 7) % 7 || 7
    value.setDate(value.getDate() + offset)
    return localDate(value)
  }

  return {
    version: 1,
    customers,
    reservations: [
      { id: 'reservation-1', customerId: customers[0].id, date: date(0), time: '19:00', people: 4, status: 'confirmado', source: 'NYX' },
      { id: 'reservation-2', customerId: customers[1].id, date: date(0), time: '19:30', people: 2, status: 'pendente', source: 'WhatsApp' },
      { id: 'reservation-3', customerId: customers[2].id, date: date(0), time: '20:00', people: 6, status: 'confirmado', source: 'NYX' },
      { id: 'reservation-4', customerId: customers[3].id, date: date(0), time: '20:30', people: 3, status: 'confirmado', source: 'Telefone' },
      { id: 'reservation-5', customerId: customers[4].id, date: date(1), time: '19:00', people: 5, status: 'pendente', source: 'NYX' },
      { id: 'reservation-6', customerId: customers[5].id, date: date(-1), time: '12:00', people: 6, status: 'confirmado', source: 'Manual' },
      { id: 'reservation-7', customerId: customers[6].id, date: date(-1), time: '13:00', people: 2, status: 'cancelado', source: 'Telefone' },
    ],
    dishes: [
      { id: 'dish-1', name: 'Baião de Dois', category: 'Prato Principal', price: 48.9, available: true, description: 'Feijão-de-corda, arroz, queijo coalho e carne de sol.' },
      { id: 'dish-2', name: 'Carne de Sol ao Molho', category: 'Prato Principal', price: 64.9, available: true, description: 'Acompanha macaxeira e molho da casa.' },
      { id: 'dish-3', name: 'Escondidinho de Carne de Sol', category: 'Prato Principal', price: 52.9, available: true, description: 'Purê de macaxeira gratinado com queijo coalho.' },
      { id: 'dish-4', name: 'Galinha Caipira', category: 'Prato Principal', price: 57.9, available: false, description: 'Receita regional com temperos da casa.' },
      { id: 'dish-5', name: 'Caldinho de Feijão', category: 'Entrada', price: 18.9, available: true, description: 'Servido com cheiro-verde e torradas.' },
      { id: 'dish-6', name: 'Pamonha Salgada', category: 'Entrada', price: 14.9, available: true, description: 'Pamonha cremosa preparada na casa.' },
      { id: 'dish-7', name: 'Cartola', category: 'Sobremesa', price: 22.9, available: true, description: 'Banana, queijo coalho e canela.' },
      { id: 'dish-8', name: 'Cuscuz com Leite', category: 'Sobremesa', price: 16.9, available: true, description: 'Cuscuz de milho servido com leite.' },
      { id: 'dish-9', name: 'Macaxeira Frita', category: 'Porção', price: 26.9, available: true, description: 'Porção crocante com molho da casa.' },
      { id: 'dish-10', name: 'Queijo Coalho na Brasa', category: 'Porção', price: 29.9, available: true, description: 'Queijo dourado com mel de engenho.' },
      { id: 'dish-11', name: 'Cajuína', category: 'Bebida', price: 10, available: true, description: 'Bebida tradicional de caju, servida gelada.' },
      { id: 'dish-12', name: 'Suco de Cajá', category: 'Bebida', price: 12.9, available: true, description: 'Suco natural preparado na hora.' },
      { id: 'dish-13', name: 'Caipirinha de Rapadura', category: 'Drink', price: 26, available: true, description: 'Cachaça, limão e rapadura da região.' },
      { id: 'dish-14', name: 'Caju Amigo', category: 'Drink', price: 28.9, available: true, description: 'Cachaça artesanal, caju e limão.' },
    ],
    musicEvents: [
      { id: 'music-1', date: nextWeekday(5), time: '20:00', artist: 'Trio Raízes do Cariri', style: 'Forró pé de serra' },
      { id: 'music-2', date: nextWeekday(6), time: '20:30', artist: 'João do Acordeon', style: 'Forró tradicional' },
    ],
    reviewResponses: [],
    team: [
      { id: 'team-1', name: 'Rodrigo Figueiredo', role: 'Gerente', access: 'Admin', active: true },
      { id: 'team-2', name: 'Camila Nunes', role: 'Atendente', access: 'Operador', active: true },
      { id: 'team-3', name: 'Rafael Oliveira', role: 'Garçom', access: 'Visualizador', active: true },
      { id: 'team-4', name: 'Juliana Carvalho', role: 'Atendente', access: 'Operador', active: true },
      { id: 'team-5', name: 'Marcos Pinheiro', role: 'Chef', access: 'Visualizador', active: false },
    ],
    settings: {
      name: 'Mesa & Arte',
      address: 'Rua São Pedro, 120, Centro, Juazeiro do Norte - CE',
      phone: '(88) 9 9999-0000',
      category: 'Regional',
      capacity: 40,
      openingTime: '12:00',
      closingTime: '23:00',
    },
    activities: [
      { id: 'activity-1', type: 'Nova reserva', description: 'Maria Santos – 19:30, 2 pessoas', createdAt: new Date().toISOString() },
      { id: 'activity-2', type: 'Reserva confirmada', description: 'João Silva – 19:00, 4 pessoas', createdAt: new Date(Date.now() - 18 * 60_000).toISOString() },
      { id: 'activity-3', type: 'Reserva cancelada', description: 'Pedro Costa – 13:00, 2 pessoas', createdAt: new Date(Date.now() - 60 * 60_000).toISOString() },
    ],
  }
}

function isMusicEvent(value: unknown): value is MusicEvent {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'string' &&
    'date' in value && typeof value.date === 'string' &&
    'time' in value && typeof value.time === 'string' &&
    'artist' in value && typeof value.artist === 'string' &&
    'style' in value && typeof value.style === 'string'
}

function isReviewResponse(value: unknown): value is ReviewResponse {
  return typeof value === 'object' && value !== null &&
    'restaurantId' in value && typeof value.restaurantId === 'string' &&
    'reviewAuthor' in value && typeof value.reviewAuthor === 'string' &&
    'response' in value && typeof value.response === 'string' &&
    'updatedAt' in value && typeof value.updatedAt === 'string'
}

export function readDemoData(): { data: DemoData; warning: string | null } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return { data: buildSeedData(), warning: null }

    const data: unknown = JSON.parse(stored)
    if (
      typeof data === 'object' &&
      data !== null &&
      'version' in data &&
      data.version === 1 &&
      'customers' in data &&
      Array.isArray(data.customers) &&
      'reservations' in data &&
      Array.isArray(data.reservations) &&
      'dishes' in data &&
      Array.isArray(data.dishes) &&
      'team' in data &&
      Array.isArray(data.team) &&
      'settings' in data &&
      typeof data.settings === 'object' &&
      data.settings !== null &&
      'activities' in data &&
      Array.isArray(data.activities) &&
      (!('musicEvents' in data) || (Array.isArray(data.musicEvents) && data.musicEvents.every(isMusicEvent))) &&
      (!('reviewResponses' in data) || (Array.isArray(data.reviewResponses) && data.reviewResponses.every(isReviewResponse)))
    ) {
      const savedData = data as DemoData
      const seedData = buildSeedData()
      const savedCategories = new Set(savedData.dishes.map((dish) => dish.category))
      const missingCategoryItems = seedData.dishes.filter((dish) => !savedCategories.has(dish.category))
      return {
        data: {
          ...savedData,
          dishes: [...savedData.dishes, ...missingCategoryItems],
          musicEvents: savedData.musicEvents ?? seedData.musicEvents,
          reviewResponses: savedData.reviewResponses ?? [],
        },
        warning: null,
      }
    }

    return {
      data: buildSeedData(),
      warning: 'Os dados salvos da demonstração não puderam ser lidos. Uma nova demonstração foi iniciada.',
    }
  } catch (error) {
    console.error('Não foi possível carregar os dados locais da demonstração.', error)
    return {
      data: buildSeedData(),
      warning: 'O armazenamento local está indisponível. As alterações podem não persistir após fechar a página.',
    }
  }
}
