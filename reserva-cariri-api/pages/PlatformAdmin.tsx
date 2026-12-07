import { useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  createPlatformAccount,
  createPlatformRestaurant,
  getPlatformAccounts,
  getPlatformAdminSession,
  getPlatformAdminSetupStatus,
  getPlatformRestaurants,
  loginPlatformAdmin,
  logoutPlatformAdmin,
  setupPlatformAdmin,
  updatePlatformAccount,
  updatePlatformRestaurant,
  type PlatformAccount,
  type PlatformAdmin,
  type PlatformRestaurant,
} from '../src/api'

interface PlatformAdminProps {
  onBack: () => void
}

type AccessMode = 'loading' | 'setup' | 'login' | 'panel' | 'error'
type Section = 'restaurants' | 'accounts'

interface RestaurantForm {
  nome: string
  endereco: string
  telefone: string
  categoria: string
  capacidade: string
  slug: string
  active: boolean
}

const emptyRestaurantForm: RestaurantForm = {
  nome: '',
  endereco: '',
  telefone: '',
  categoria: '',
  capacidade: '40',
  slug: '',
  active: true,
}

const inputClass =
  'w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'
const buttonClass =
  'rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60'

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function PlatformAdminPage({ onBack }: PlatformAdminProps) {
  const [mode, setMode] = useState<AccessMode>('loading')
  const [admin, setAdmin] = useState<PlatformAdmin | null>(null)
  const [section, setSection] = useState<Section>('restaurants')
  const [restaurants, setRestaurants] = useState<PlatformRestaurant[]>([])
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [restaurantForm, setRestaurantForm] = useState(emptyRestaurantForm)
  const [editingRestaurant, setEditingRestaurant] = useState<string | null>(null)
  const [accountEmail, setAccountEmail] = useState('')
  const [accountPassword, setAccountPassword] = useState('')
  const [accountPasswordConfirmation, setAccountPasswordConfirmation] = useState('')
  const [accountRestaurantId, setAccountRestaurantId] = useState('')
  const [editingAccount, setEditingAccount] = useState<PlatformAccount | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadData() {
    const [restaurantRows, accountRows] = await Promise.all([
      getPlatformRestaurants(),
      getPlatformAccounts(),
    ])
    setRestaurants(restaurantRows)
    setAccounts(accountRows)
  }

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const status = await getPlatformAdminSetupStatus()
        if (!active) return
        if (status.setup_required) {
          setMode('setup')
          return
        }

        try {
          const currentAdmin = await getPlatformAdminSession()
          if (!active) return
          setAdmin(currentAdmin)
          setMode('panel')
          await loadData()
        } catch (sessionError) {
          if (!active) return
          if (sessionError instanceof ApiError && sessionError.status === 401) {
            setMode('login')
          } else {
            setError(messageFrom(sessionError))
            setMode('error')
          }
        }
      } catch (statusError) {
        if (active) {
          setError(messageFrom(statusError))
          setMode('error')
        }
      }
    }

    void restoreSession()
    return () => { active = false }
  }, [])

  async function submitAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (mode === 'setup' && password !== confirmation) {
      setError('As senhas não correspondem.')
      return
    }

    setBusy(true)
    try {
      const currentAdmin = mode === 'setup'
        ? await setupPlatformAdmin(email, password)
        : await loginPlatformAdmin(email, password)
      setAdmin(currentAdmin)
      setMode('panel')
      await loadData()
    } catch (accessError) {
      setError(messageFrom(accessError))
    } finally {
      setBusy(false)
    }
  }

  async function submitRestaurant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const payload = {
      ...restaurantForm,
      capacidade: Number(restaurantForm.capacidade),
      active: restaurantForm.active,
    }
    try {
      if (editingRestaurant) {
        await updatePlatformRestaurant(editingRestaurant, payload)
        setNotice('Restaurante atualizado.')
      } else {
        await createPlatformRestaurant(payload)
        setNotice('Restaurante cadastrado e publicado no portal do cliente.')
      }
      setRestaurantForm(emptyRestaurantForm)
      setEditingRestaurant(null)
      await loadData()
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setBusy(false)
    }
  }

  async function toggleRestaurant(restaurant: PlatformRestaurant) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await updatePlatformRestaurant(restaurant.id, {
        nome: restaurant.nome,
        endereco: restaurant.endereco,
        telefone: restaurant.telefone,
        categoria: restaurant.categoria,
        capacidade: restaurant.capacidade,
        slug: restaurant.slug ?? slugify(restaurant.nome),
        active: !restaurant.active,
      })
      setNotice(restaurant.active ? 'Restaurante desativado.' : 'Restaurante reativado.')
      await loadData()
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setBusy(false)
    }
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (accountPassword && accountPassword !== accountPasswordConfirmation) {
      setError('As senhas não correspondem.')
      return
    }
    setBusy(true)
    try {
      if (editingAccount) {
        await updatePlatformAccount(editingAccount.id, {
          email: accountEmail,
          ...(accountPassword ? { password: accountPassword } : {}),
        })
        setNotice('Conta de gerente atualizada.')
      } else {
        await createPlatformAccount(accountRestaurantId, accountEmail, accountPassword)
        setNotice('Conta de gerente criada.')
      }
      resetAccountForm()
      await loadData()
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setBusy(false)
    }
  }

  async function toggleAccount(account: PlatformAccount) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await updatePlatformAccount(account.id, { active: !account.active })
      setNotice(account.active ? 'Conta desativada e sessões encerradas.' : 'Conta reativada.')
      await loadData()
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setBusy(false)
    }
  }

  function resetAccountForm() {
    setAccountEmail('')
    setAccountPassword('')
    setAccountPasswordConfirmation('')
    setAccountRestaurantId('')
    setEditingAccount(null)
  }

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await logoutPlatformAdmin()
      setAdmin(null)
      setMode('login')
    } catch (logoutError) {
      setError(messageFrom(logoutError))
    } finally {
      setBusy(false)
    }
  }

  function editRestaurant(restaurant: PlatformRestaurant) {
    setEditingRestaurant(restaurant.id)
    setRestaurantForm({
      nome: restaurant.nome,
      endereco: restaurant.endereco,
      telefone: restaurant.telefone,
      categoria: restaurant.categoria,
      capacidade: String(restaurant.capacidade),
      slug: restaurant.slug ?? slugify(restaurant.nome),
      active: restaurant.active,
    })
  }

  function editAccount(account: PlatformAccount) {
    setEditingAccount(account)
    setAccountEmail(account.email)
    setAccountPassword('')
    setAccountPasswordConfirmation('')
    setAccountRestaurantId(account.restaurant_id)
  }

  if (mode === 'loading') {
    return <main className="grid min-h-screen place-items-center text-muted-foreground">Carregando administração...</main>
  }

  if (mode === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5">
        <section className="w-full max-w-md rounded-3xl border border-border bg-card p-7 shadow-lg">
          <h1 className="font-display text-2xl font-semibold">Administração indisponível</h1>
          <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>
          <div className="mt-6 flex gap-3">
            <button className={buttonClass} onClick={() => window.location.reload()}>Tentar novamente</button>
            <button className="rounded-xl border border-border px-4 py-2.5 text-sm" onClick={onBack}>Voltar ao site</button>
          </div>
        </section>
      </main>
    )
  }

  if (mode === 'setup' || mode === 'login') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
        <section className="w-full max-w-md rounded-3xl border border-border bg-card p-7 shadow-lg sm:p-9">
          <button onClick={onBack} className="mb-8 text-sm text-muted-foreground hover:text-foreground">
            ← Voltar ao site
          </button>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">ReservaCariri</p>
          <h1 className="mt-2 font-display text-3xl font-semibold">
            {mode === 'setup' ? 'Configurar administração' : 'Administração da plataforma'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {mode === 'setup'
              ? 'Crie a conta administrativa inicial. Essa configuração fica disponível apenas uma vez.'
              : 'Entre para administrar restaurantes e contas de gerente.'}
          </p>
          <form onSubmit={submitAccess} className="mt-7 space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">
              E-mail
              <input
                type="email"
                required
                autoComplete="username"
                className={inputClass}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Senha
              <input
                type="password"
                required
                minLength={mode === 'setup' ? 12 : 1}
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                className={inputClass}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {mode === 'setup' && <span className="block text-xs text-muted-foreground">Use pelo menos 12 caracteres.</span>}
            </label>
            {mode === 'setup' && (
              <label className="block space-y-1.5 text-sm font-medium">
                Confirme a senha
                <input
                  type="password"
                  required
                  minLength={12}
                  autoComplete="new-password"
                  className={inputClass}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </label>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" className={`${buttonClass} w-full`} disabled={busy}>
              {busy ? 'Aguarde...' : mode === 'setup' ? 'Criar administrador' : 'Entrar'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">ReservaCariri</p>
            <h1 className="font-display text-2xl font-semibold">Administração da plataforma</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{admin?.email}</span>
            <button className="rounded-xl border border-border px-3 py-2 text-sm" onClick={onBack}>Voltar ao site</button>
            <button className="rounded-xl border border-border px-3 py-2 text-sm" onClick={() => { void signOut() }} disabled={busy}>Sair</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

        <nav className="mb-6 flex gap-2" aria-label="Seções administrativas">
          {([
            ['restaurants', 'Restaurantes'],
            ['accounts', 'Contas de gerente'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setSection(key); setError(''); setNotice('') }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                section === key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {section === 'restaurants' ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="font-display text-xl font-semibold">Restaurantes cadastrados</h2>
                <p className="mt-1 text-sm text-muted-foreground">Restaurantes ativos aparecem no portal do cliente.</p>
              </div>
              <div className="divide-y divide-border">
                {restaurants.map((restaurant) => (
                  <article key={restaurant.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{restaurant.nome}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{restaurant.endereco}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Slug: {restaurant.slug ?? 'não configurado'} · {restaurant.manager_count} gerente(s) · {restaurant.active ? 'Ativo' : 'Desativado'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => editRestaurant(restaurant)}>Editar</button>
                      <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => { void toggleRestaurant(restaurant) }} disabled={busy}>
                        {restaurant.active ? 'Desativar' : 'Reativar'}
                      </button>
                    </div>
                  </article>
                ))}
                {!restaurants.length && <p className="px-5 py-8 text-sm text-muted-foreground">Nenhum restaurante cadastrado.</p>}
              </div>
            </section>

            <form onSubmit={submitRestaurant} className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div>
                <h2 className="font-display text-xl font-semibold">
                  {editingRestaurant ? 'Editar restaurante' : 'Cadastrar restaurante'}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">O slug define o endereço público do conteúdo.</p>
              </div>
              <label className="block space-y-1.5 text-sm font-medium">Nome
                <input required minLength={2} className={inputClass} value={restaurantForm.nome} onChange={(event) => {
                  const nome = event.target.value
                  setRestaurantForm((current) => ({ ...current, nome, slug: slugify(nome) }))
                }} />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">Endereço
                <input required minLength={3} className={inputClass} value={restaurantForm.endereco} onChange={(event) => setRestaurantForm((current) => ({ ...current, endereco: event.target.value }))} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm font-medium">Telefone
                  <input required minLength={8} className={inputClass} value={restaurantForm.telefone} onChange={(event) => setRestaurantForm((current) => ({ ...current, telefone: event.target.value }))} />
                </label>
                <label className="block space-y-1.5 text-sm font-medium">Categoria
                  <input required minLength={2} className={inputClass} value={restaurantForm.categoria} onChange={(event) => setRestaurantForm((current) => ({ ...current, categoria: event.target.value }))} />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm font-medium">Capacidade
                  <input required type="number" min={1} max={5000} className={inputClass} value={restaurantForm.capacidade} onChange={(event) => setRestaurantForm((current) => ({ ...current, capacidade: event.target.value }))} />
                </label>
                <label className="block space-y-1.5 text-sm font-medium">Slug público
                  <input required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} value={restaurantForm.slug} onChange={(event) => setRestaurantForm((current) => ({ ...current, slug: event.target.value }))} />
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" className={buttonClass} disabled={busy}>
                  {busy ? 'Salvando...' : editingRestaurant ? 'Salvar alterações' : 'Cadastrar restaurante'}
                </button>
                {editingRestaurant && (
                  <button type="button" className="rounded-xl border border-border px-4 py-2.5 text-sm" onClick={() => {
                    setEditingRestaurant(null)
                    setRestaurantForm(emptyRestaurantForm)
                  }}>Cancelar</button>
                )}
              </div>
            </form>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="font-display text-xl font-semibold">Contas de gerente</h2>
                <p className="mt-1 text-sm text-muted-foreground">Cada conta acessa apenas o restaurante associado.</p>
              </div>
              <div className="divide-y divide-border">
                {accounts.map((account) => (
                  <article key={account.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <h3 className="font-semibold">{account.email}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{account.restaurant_name} · {account.active ? 'Ativa' : 'Desativada'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => editAccount(account)}>Editar</button>
                      <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => { void toggleAccount(account) }} disabled={busy}>
                        {account.active ? 'Desativar' : 'Reativar'}
                      </button>
                    </div>
                  </article>
                ))}
                {!accounts.length && <p className="px-5 py-8 text-sm text-muted-foreground">Nenhuma conta de gerente cadastrada.</p>}
              </div>
            </section>

            <form onSubmit={submitAccount} className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <div>
                <h2 className="font-display text-xl font-semibold">
                  {editingAccount ? 'Editar conta de gerente' : 'Criar conta de gerente'}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">A senha deve ter pelo menos 12 caracteres.</p>
              </div>
              {!editingAccount && (
                <label className="block space-y-1.5 text-sm font-medium">Restaurante
                  <select required className={inputClass} value={accountRestaurantId} onChange={(event) => setAccountRestaurantId(event.target.value)}>
                    <option value="">Selecione um restaurante</option>
                    {restaurants.filter((restaurant) => restaurant.active && restaurant.slug).map((restaurant) => (
                      <option key={restaurant.id} value={restaurant.id}>{restaurant.nome}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block space-y-1.5 text-sm font-medium">E-mail
                <input required type="email" autoComplete="username" className={inputClass} value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                {editingAccount ? 'Nova senha (opcional)' : 'Senha'}
                <input
                  required={!editingAccount}
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  className={inputClass}
                  value={accountPassword}
                  onChange={(event) => setAccountPassword(event.target.value)}
                />
              </label>
              {(!editingAccount || accountPassword) && (
                <label className="block space-y-1.5 text-sm font-medium">Confirme a senha
                  <input
                    required={!editingAccount || Boolean(accountPassword)}
                    type="password"
                    minLength={12}
                    autoComplete="new-password"
                    className={inputClass}
                    value={accountPasswordConfirmation}
                    onChange={(event) => setAccountPasswordConfirmation(event.target.value)}
                  />
                </label>
              )}
              <div className="flex gap-2">
                <button type="submit" className={buttonClass} disabled={busy}>
                  {busy ? 'Salvando...' : editingAccount ? 'Salvar alterações' : 'Criar conta'}
                </button>
                {editingAccount && (
                  <button type="button" className="rounded-xl border border-border px-4 py-2.5 text-sm" onClick={resetAccountForm}>Cancelar</button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  )
}
