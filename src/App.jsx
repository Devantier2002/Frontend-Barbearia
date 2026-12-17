import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  createAppointment,
  deleteAppointment,
  fetchAppointmentsForMonth,
  loginWithServer,
  logoutSession,
  updateAppointment,
  validateSession,
} from './api'
import AppointmentForm from './components/AppointmentForm'
import DayAgenda from './components/DayAgenda'
import { LogOutIcon, ScissorsIcon } from './components/Icons'
import LoginScreen from './components/LoginScreen'
import MonthCalendar from './components/MonthCalendar'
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

  const monthSummary = useMemo(() => {
    const total = monthAppointments.length
    const done = monthAppointments.filter((appointment) => appointment.done).length

    return { total, done, pending: total - done }
  }, [monthAppointments])

  const daySummary = useMemo(() => {
    const total = dayAppointments.length
    const done = dayAppointments.filter((appointment) => appointment.done).length

    return { total, done, pending: total - done }
  }, [dayAppointments])

  const dayTotals = useMemo(
    () =>
      monthAppointments.reduce((accumulator, appointment) => {
        const entry = accumulator[appointment.date] || { total: 0, done: 0 }
        entry.total += 1
        if (appointment.done) entry.done += 1
        accumulator[appointment.date] = entry
        return accumulator
      }, {}),
    [monthAppointments],
  )

  const isToday = selectedDate === today

  // Primeiro atendimento pendente de hoje que ainda não passou do horário atual.
  const nextAppointment = useMemo(() => {
    if (!isToday) return null
    const currentTime = getTimeString(now)

    return (
      dayAppointments.find((appointment) => !appointment.done && appointment.time >= currentTime) ||
      null
    )
  }, [dayAppointments, isToday, now])

  const takenTimes = useMemo(
    () => dayAppointments.map((appointment) => appointment.time),
    [dayAppointments],
  )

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
        note: form.note.trim() || 'Atendimento',
      })

      setAppointments((current) => [created, ...current])
      pushToast(`Horário de ${created.client} adicionado às ${created.time}.`)
      return true
    } catch (error) {
      handleApiError(error)
      return false
    }
  }

  const handleToggleDone = async (appointment) => {
    try {
      const updated = await updateAppointment(appointment.id, { done: !appointment.done })

      setAppointments((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    } catch (error) {
      if (error.status === 404) {
        // Foi removido em outro aparelho: sincroniza a lista em vez de mostrar um erro confuso.
        setReloadKey((current) => current + 1)
      }
      handleApiError(error)
    }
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

          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <LogOutIcon size={16} />
            Sair
          </button>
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
                {loading ? 'carregando agenda…' : pluralize(daySummary.total, 'horário', 'horários')}
              </p>
            </div>

            <dl className="hero-stats">
              <div className="stat">
                <dt>A atender</dt>
                <dd>{daySummary.pending}</dd>
              </div>
              <div className="stat stat-success">
                <dt>Concluídos</dt>
                <dd>{daySummary.done}</dd>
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
              takenTimes={takenTimes}
              onSubmit={handleCreate}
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
              onToggle={handleToggleDone}
              onRemove={handleRemove}
            />
          </div>

          <MonthCalendar
            selectedDate={selectedDate}
            today={today}
            summary={monthSummary}
            dayTotals={dayTotals}
            onSelectDate={setSelectedDate}
            onStepMonth={(months) => setSelectedDate((current) => shiftMonth(current, months))}
          />
        </main>
      </div>

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}

export default App
