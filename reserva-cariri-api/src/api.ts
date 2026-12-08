import type { Dish, MusicEvent } from '../pages/dashboard/model'

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? ''

export interface RestaurantOwner {
  email: string
  restaurant_id: string
  restaurant_slug: string
  restaurant_name: string
}

export interface RestaurantRegistration {
  nome: string
  endereco: string
  telefone: string
  categoria: string
  capacidade: number
  email: string
  password: string
}

export interface PlatformAdmin {
  email: string
}

export interface PlatformRestaurant {
  id: string
  nome: string
  endereco: string
  telefone: string
  categoria: string
  capacidade: number
  slug: string | null
  active: boolean
  manager_count: number
}

export interface PlatformRestaurantInput {
  nome: string
  endereco: string
  telefone: string
  categoria: string
  capacidade: number
  slug: string
  active: boolean
}

export interface PublicRestaurant {
  id: string
  nome: string
  endereco: string
  telefone: string
  categoria: string
  capacidade: number
  slug: string
}

export interface PlatformAccount {
  id: string
  email: string
  restaurant_id: string
  restaurant_name: string
  active: boolean
}

export interface ApiReviewResponse {
  review_author: string
  response: string
  updated_at: string
}

export interface RestaurantContent {
  dishes: Dish[]
  music_events: MusicEvent[]
  review_responses: ApiReviewResponse[]
}

export interface RestaurantContentResponse extends RestaurantContent {
  configured: boolean
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    let detail = `Erro HTTP ${response.status}`
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      detail = `Erro HTTP ${response.status}`
    }
    throw new ApiError(detail, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export function loginRestaurant(email: string, password: string) {
  return apiRequest<RestaurantOwner>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function registerRestaurant(registration: RestaurantRegistration) {
  return apiRequest<RestaurantOwner>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(registration),
  })
}

export function getRestaurantSession() {
  return apiRequest<RestaurantOwner>('/auth/me')
}

export function logoutRestaurant() {
  return apiRequest<void>('/auth/logout', { method: 'POST' })
}

export function getPlatformAdminSetupStatus() {
  return apiRequest<{ setup_required: boolean }>('/platform-admin/setup-status')
}

export function setupPlatformAdmin(email: string, password: string) {
  return apiRequest<PlatformAdmin>('/platform-admin/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function loginPlatformAdmin(email: string, password: string) {
  return apiRequest<PlatformAdmin>('/platform-admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function getPlatformAdminSession() {
  return apiRequest<PlatformAdmin>('/platform-admin/me')
}

export function logoutPlatformAdmin() {
  return apiRequest<void>('/platform-admin/logout', { method: 'POST' })
}

export function getPlatformRestaurants() {
  return apiRequest<PlatformRestaurant[]>('/platform-admin/restaurants', {
    cache: 'no-store',
  })
}

export function createPlatformRestaurant(
  restaurant: PlatformRestaurantInput,
) {
  return apiRequest<PlatformRestaurant>('/platform-admin/restaurants', {
    method: 'POST',
    body: JSON.stringify(restaurant),
  })
}

export function updatePlatformRestaurant(
  id: string,
  restaurant: PlatformRestaurantInput,
) {
  return apiRequest<PlatformRestaurant>(
    `/platform-admin/restaurants/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(restaurant),
    },
  )
}

export function getPlatformAccounts() {
  return apiRequest<PlatformAccount[]>('/platform-admin/accounts', {
    cache: 'no-store',
  })
}

export function createPlatformAccount(
  restaurantId: string,
  email: string,
  password: string,
) {
  return apiRequest<PlatformAccount>('/platform-admin/accounts', {
    method: 'POST',
    body: JSON.stringify({
      restaurant_id: restaurantId,
      email,
      password,
    }),
  })
}

export function updatePlatformAccount(
  id: string,
  updates: { email?: string; password?: string; active?: boolean },
) {
  return apiRequest<PlatformAccount>(
    `/platform-admin/accounts/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    },
  )
}

export function getPublicRestaurants() {
  return apiRequest<PublicRestaurant[]>('/public/restaurants', {
    cache: 'no-store',
  })
}

export function getOwnerContent() {
  return apiRequest<RestaurantContentResponse>('/owner/content', { cache: 'no-store' })
}

export function saveOwnerContent(content: RestaurantContent) {
  return apiRequest<RestaurantContentResponse>('/owner/content', {
    method: 'PUT',
    body: JSON.stringify(content),
  })
}

export function getPublicRestaurantContent(slug: string) {
  return apiRequest<RestaurantContentResponse>(
    `/public/restaurants/${encodeURIComponent(slug)}/content`,
    { cache: 'no-store' },
  )
}
