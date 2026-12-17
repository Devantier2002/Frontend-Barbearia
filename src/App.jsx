import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  createAppointment,
  createService,
  deleteAppointment,
  deleteService,
  fetchAppointmentsForMonth,
  fetchServices,
  loginWithServer,
  logoutSession,
  updateAppointment,
  updateService,
  validateSession,
} from './api'
import AppointmentForm from './components/AppointmentForm'
import DayAgenda from './components/DayAgenda'
import EditAppointmentDialog from './components/EditAppointmentDialog'
import { LogOutIcon, ScissorsIcon, TagIcon } from './components/Icons'
import LoginScreen from './components/LoginScreen'
import MonthCalendar from './components/MonthCalendar'
import ServicesDialog from './components/ServicesDialog'
import Toasts from './components/Toasts'
import {
  formatFullDate,
  formatUserName,
  getGreeting,
  getLocalISODate,
  getMonthKey,
  getTimeString,
  pluralize,
  shiftDate,
  shiftMonth,
} from './utils/date'
import { computeInsights, summarizeDay } from './utils/insights'
import { formatBRL } from './utils/money'
import { getStatus } from './utils/status'

const SESSION_PLACEHOLDER_TOKEN = 'cookie-session'
const TOAST_DURATION_MS = 4500

function App() {
  const [now, setNow] = useState(() => new Date())
  const today = getLocalISODate(now)

  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(today)
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [services, setServices] = useState([])
  const [editing, setEditing] = useState(null)
  const [servicesOpen, setServicesOpen] = useState(false)
  const [toasts, setToasts] = useState([])
  const toastId = useRef(0)

  // Mantém "hoje" e o destaque de "Próximo" atualizados sem precisar recarregar a página.
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(interval)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (message, type = 'success') => {
      toastId.current += 1
      const id = toastId.current

      setToasts((current) => [...current.slice(-2), { id, message, type }])
      setTimeout(() => dismissToast(id), TOAST_DURATION_MS)
    },
    [dismissToast],
  )

  const handleApiError = useCallback(
    (error) => {
      if (error.status === 401) {
        setIsAuthenticated(false)
        pushToast('Sua sessão expirou. Entre novamente.', 'error')
        return
      }

      pushToast(error.message, 'error')
    },
    [pushToast],
  )

  useEffect(() => {
    validateSession(SESSION_PLACEHOLDER_TOKEN)
      .then((session) => {
        setUser(session?.user ?? null)
        setIsAuthenticated(true)
      })
      .catch(() => setIsAuthenticated(false))
      .finally(() => setAuthLoading(false))
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined
    }

    const controller = new AbortController()

    fetchServices(controller.signal)
      .then(setServices)
      // O catálogo é opcional: sem ele o formulário usa os atalhos padrão.
      .catch(() => null)

    return () => controller.abort()
  }, [isAuthenticated])

  const monthKey = getMonthKey(selectedDate)

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined
    }

    const controller = new AbortController()

    async function loadAppointments() {
      setLoading(true)
      setLoadError(false)

      try {
        setAppointments(await fetchAppointmentsForMonth(monthKey, controller.signal))
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error.status === 401) {
            // Sessão expirou (ou foi encerrada em outro aparelho): volta para o login.
            setIsAuthenticated(false)
          } else {
            setLoadError(true)
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadAppointments()

    return () => controller.abort()
  }, [isAuthenticated, monthKey, reloadKey])

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((appointment) => appointment.date === selectedDate)
        .sort((first, second) => first.time.localeCompare(second.time)),
    [appointments, selectedDate],
  )

  const monthAppointments = useMemo(
    () => appointments.filter((appointment) => getMonthKey(appointment.date) === monthKey),
    [appointments, monthKey],
  )

  const insights = useMemo(() => computeInsights(monthAppointments), [monthAppointments])

  const daySummary = useMemo(() => summarizeDay(dayAppointments), [dayAppointments])

  const dayTotals = useMemo(
    () =>
      monthAppointments.reduce((accumulator, appointment) => {
        const status = getStatus(appointment)
        if (status === 'cancelled') return accumulator

        const entry = accumulator[appointment.date] || { total: 0, done: 0 }
        entry.total += 1
        if (status === 'done') entry.done += 1
        accumulator[appointment.date] = entry
        return accumulator
      }, {}),
    [monthAppointments],
  )

  const isToday = selectedDate === today

  // Primeiro atendimento agendado de hoje que ainda não passou do horário atual.
  const nextAppointment = useMemo(() => {
    if (!isToday) return null
    const currentTime = getTimeString(now)

    return (
      dayAppointments.find(
        (appointment) => getStatus(appointment) === 'scheduled' && appointment.time >= currentTime,
      ) || null
    )
  }, [dayAppointments, isToday, now])

  const handleLogin = async (username, password) => {
    const session = await loginWithServer(username, password)
    setUser(session?.user ?? null)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    logoutSession(SESSION_PLACEHOLDER_TOKEN).catch(() => null)
    setIsAuthenticated(false)
    setUser(null)
    setAppointments([])
    setServices([])
    setEditing(null)
    setServicesOpen(false)
    setLoadError(false)
    setSelectedDate(getLocalISODate())
  }

  const handleChangeDate = (value) => {
    // O campo de data nativo devolve '' quando o usuário limpa o valor.
    if (value) setSelectedDate(value)
  }

  const handleCreate = async (form) => {
    try {
      const created = await createAppointment({
        date: selectedDate,
        client: form.client.trim(),
        time: form.time,
        note: form.note.trim(),
        serviceId: form.serviceId ?? undefined,
        priceCents: form.priceCents ?? undefined,
        durationMin: form.durationMin ?? undefined,
      })

      setAppointments((current) => [created, ...current])
      pushToast(`Horário de ${created.client} adicionado às ${created.time}.`)
      return true
    } catch (error) {
      handleApiError(error)
      return false
    }
  }

  const replaceAppointment = (updated) => {
    setAppointments((current) => current.map((item) => (item.id === updated.id ? updated : item)))
  }

  const syncAfterMissing = (error) => {
    if (error.status === 404) {
      // Foi removido em outro aparelho: sincroniza a lista em vez de mostrar um erro confuso.
      setReloadKey((current) => current + 1)
    }
  }

  const handleSetStatus = async (appointment, status) => {
    try {
      replaceAppointment(await updateAppointment(appointment.id, { status }))
    } catch (error) {
      syncAfterMissing(error)
      handleApiError(error)
    }
  }

  const handleEditSave = async (appointment, changes) => {
    try {
      const updated = await updateAppointment(appointment.id, changes)

      if (getMonthKey(updated.date) === monthKey) {
        replaceAppointment(updated)
      } else {
        // Mudou para outro mês: sai da lista carregada.
        setAppointments((current) => current.filter((item) => item.id !== updated.id))
        pushToast(`Horário movido para ${formatFullDate(updated.date)}.`)
      }

      return true
    } catch (error) {
      syncAfterMissing(error)
      handleApiError(error)
      return false
    }
  }

  const handleCreateService = async (data) => {
    try {
      const created = await createService(data)
      setServices((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      )
      return true
    } catch (error) {
      handleApiError(error)
      return false
    }
  }

  const handleUpdateService = async (id, data) => {
    try {
      const updated = await updateService(id, data)
      setServices((current) =>
        current
          .map((item) => (item.id === id ? updated : item))
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      )
      return true
    } catch (error) {
      handleApiError(error)
      return false
    }
  }

  const handleDeleteService = async (id) => {
    try {
      await deleteService(id)
    } catch (error) {
      if (error.status !== 404) {
        handleApiError(error)
        return false
      }
    }

    setServices((current) => current.filter((item) => item.id !== id))
    // Atendimentos antigos mantêm o preço; só perdem o vínculo com o serviço.
    setReloadKey((current) => current + 1)
    return true
  }

  const handleRemove = async (id) => {
    try {
      await deleteAppointment(id)
    } catch (error) {
      // 404 = já não existe, então o resultado desejado (sumir da agenda) foi alcançado.
      if (error.status !== 404) {
        handleApiError(error)
        return
      }
    }

    setAppointments((current) => current.filter((appointment) => appointment.id !== id))
    pushToast('Horário excluído.')
  }

  if (authLoading) {
    return (
      <main className="auth-screen">
        <p className="muted" role="status">
          <span className="spinner" aria-hidden="true" /> Verificando sessão…
        </p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} />
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </>
    )
  }

  return (
    <>
      <div className="pole-bar" aria-hidden="true" />

      <div className="app-shell">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark brand-mark-sm" aria-hidden="true">
              <ScissorsIcon size={20} />
            </span>
            <div>
              <p className="brand-name">Barbearia</p>
              <p className="brand-sub">Agenda do barbeiro</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setServicesOpen(true)}
            >
              <TagIcon size={16} />
              Serviços
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOutIcon size={16} />
              Sair
            </button>
          </div>
        </header>

        <main>
          <section className="hero" aria-label="Resumo do dia">
            <div className="hero-text">
              <h1>
                {getGreeting(now)}
                {user ? `, ${formatUserName(user.username)}` : ''}!
              </h1>
              <p className="muted">
                {isToday ? 'Hoje, ' : ''}
                {formatFullDate(selectedDate)}
                {' · '}
                {loading ? 'carregando agenda…' : pluralize(dayAppointments.length, 'horário', 'horários')}
              </p>
            </div>

            <dl className="hero-stats">
              <div className="stat">
                <dt>A atender</dt>
                <dd>{daySummary.scheduled}</dd>
              </div>
              <div className="stat stat-success">
                <dt>Concluídos</dt>
                <dd>{daySummary.done}</dd>
              </div>
              <div className="stat">
                <dt>Receita do dia</dt>
                <dd>{formatBRL(daySummary.revenue)}</dd>
              </div>
              <div className="stat stat-next">
                <dt>{nextAppointment ? `Próximo · ${nextAppointment.client}` : 'Próximo'}</dt>
                <dd>{nextAppointment ? nextAppointment.time : '—'}</dd>
              </div>
            </dl>
          </section>

          <div className="layout-grid">
            <AppointmentForm
              selectedDate={selectedDate}
              dayAppointments={dayAppointments}
              services={services}
              onSubmit={handleCreate}
              onManageServices={() => setServicesOpen(true)}
            />

            <DayAgenda
              selectedDate={selectedDate}
              isToday={isToday}
              appointments={dayAppointments}
              nextId={nextAppointment?.id}
              loading={loading}
              loadError={loadError}
              onRetry={() => setReloadKey((current) => current + 1)}
              onChangeDate={handleChangeDate}
              onStepDay={(days) => setSelectedDate((current) => shiftDate(current, days))}
              onGoToday={() => setSelectedDate(today)}
              onSetStatus={handleSetStatus}
              onEdit={setEditing}
              onRemove={handleRemove}
            />
          </div>

          <MonthCalendar
            selectedDate={selectedDate}
            today={today}
            insights={insights}
            dayTotals={dayTotals}
            onSelectDate={setSelectedDate}
            onStepMonth={(months) => setSelectedDate((current) => shiftMonth(current, months))}
          />
        </main>
      </div>

      {servicesOpen && (
        <ServicesDialog
          services={services}
          onCreate={handleCreateService}
          onUpdate={handleUpdateService}
          onDelete={handleDeleteService}
          onClose={() => setServicesOpen(false)}
        />
      )}

      {editing && (
        <EditAppointmentDialog
          appointment={editing}
          services={services}
          onSave={handleEditSave}
          onClose={() => setEditing(null)}
        />
      )}

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}

export default App
