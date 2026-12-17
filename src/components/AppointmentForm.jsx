import { useMemo, useState } from 'react'
import { AlertIcon, PlusIcon, TagIcon } from './Icons'
import { formatDayMonth } from '../utils/date'
import { centsToInput, formatBRL, parseMoneyToCents } from '../utils/money'
import { getStatus } from '../utils/status'

// Usados só enquanto o barbeiro ainda não cadastrou os próprios serviços.
const FALLBACK_SERVICES = ['Corte', 'Barba', 'Corte + Barba', 'Sobrancelha', 'Pigmentação']
const DEFAULT_DURATION_MIN = 30
const INITIAL_FORM = { client: '', time: '08:00', note: '', serviceId: '', price: '', duration: '' }

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const fromMinutes = (total) =>
  `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`

export default function AppointmentForm({
  selectedDate,
  dayAppointments,
  services,
  onSubmit,
  onManageServices,
}) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')

  // Conflito = os intervalos [início, início + duração) se sobrepõem. Sem duração, assume 30 min.
  const conflict = useMemo(() => {
    if (!touched || !form.time) return null

    const start = toMinutes(form.time)
    const end = start + (Number(form.duration) || DEFAULT_DURATION_MIN)

    return (
      dayAppointments.find((appointment) => {
        if (getStatus(appointment) === 'cancelled') return false

        const otherStart = toMinutes(appointment.time)
        const otherEnd = otherStart + (appointment.durationMin || DEFAULT_DURATION_MIN)

        return start < otherEnd && otherStart < end
      }) || null
    )
  }, [dayAppointments, form.time, form.duration, touched])

  const canSubmit = form.client.trim().length > 0 && Boolean(form.time) && !submitting

  const handleChange = (event) => {
    const { name, value } = event.target
    if (name === 'time' || name === 'duration') setTouched(true)
    setForm((current) => ({ ...current, [name]: value }))
  }

  const pickService = (service) => {
    setTouched(true)
    setForm((current) => ({
      ...current,
      serviceId: String(service.id),
      note: service.name,
      price: centsToInput(service.priceCents),
      duration: String(service.durationMin),
    }))
  }

  const pickFallback = (name) =>
    setForm((current) => ({ ...current, serviceId: '', note: name }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit) return

    const priceCents = form.price.trim() ? parseMoneyToCents(form.price) : null
    const durationMin = form.duration.trim() ? Number(form.duration) : null

    if (form.price.trim() && priceCents === null) {
      setError('Preço inválido. Exemplo: 45,00.')
      return
    }
    if (durationMin !== null && (!Number.isInteger(durationMin) || durationMin < 5 || durationMin > 720)) {
      setError('A duração deve ser de 5 a 720 minutos.')
      return
    }

    setError('')
    setSubmitting(true)
    const saved = await onSubmit({
      client: form.client,
      time: form.time,
      note: form.note,
      serviceId: form.serviceId ? Number(form.serviceId) : null,
      priceCents,
      durationMin,
    })
    setSubmitting(false)

    if (saved) {
      // Mantém o horário para facilitar o lançamento de vários atendimentos seguidos.
      setForm((current) => ({ ...INITIAL_FORM, time: current.time }))
    }
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <header>
        <h2>Novo horário</h2>
        <p className="muted small">
          Será salvo em <strong>{formatDayMonth(selectedDate)}</strong>.
        </p>
      </header>

      <label className="field">
        <span className="field-label">Cliente</span>
        <input
          type="text"
          name="client"
          value={form.client}
          onChange={handleChange}
          placeholder="Nome do cliente"
          autoComplete="off"
          maxLength={60}
          required
        />
      </label>

      <label className="field">
        <span className="field-label">Horário</span>
        <input type="time" name="time" value={form.time} onChange={handleChange} required />
        <span className="field-hint warning" role="status" hidden={!conflict}>
          <AlertIcon size={14} />
          {conflict
            ? `Conflita com ${conflict.client} (${conflict.time}–${fromMinutes(
                toMinutes(conflict.time) + (conflict.durationMin || DEFAULT_DURATION_MIN),
              )}).`
            : ''}
        </span>
      </label>

      <div className="field">
        <label className="field-label" htmlFor="service-input">
          Serviço
        </label>
        <input
          id="service-input"
          type="text"
          name="note"
          value={form.note}
          onChange={(event) => {
            // Digitar à mão desfaz a ligação com o serviço do catálogo.
            setForm((current) => ({ ...current, note: event.target.value, serviceId: '' }))
          }}
          placeholder="Corte, barba, sobrancelha…"
          autoComplete="off"
          maxLength={80}
        />

        <div className="chips" role="group" aria-label="Serviços rápidos">
          {services.length > 0
            ? services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className="chip"
                  aria-pressed={form.serviceId === String(service.id)}
                  onClick={() => pickService(service)}
                >
                  {service.name} · {formatBRL(service.priceCents)}
                </button>
              ))
            : FALLBACK_SERVICES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="chip"
                  aria-pressed={form.note === name}
                  onClick={() => pickFallback(name)}
                >
                  {name}
                </button>
              ))}
        </div>

        <button type="button" className="link-button" onClick={onManageServices}>
          <TagIcon size={14} />
          {services.length > 0 ? 'Gerenciar serviços e preços' : 'Cadastrar serviços com preço'}
        </button>
      </div>

      <div className="two-columns">
        <label className="field">
          <span className="field-label">Preço (R$)</span>
          <input
            type="text"
            name="price"
            value={form.price}
            onChange={handleChange}
            inputMode="decimal"
            placeholder="Opcional"
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span className="field-label">Duração (min)</span>
          <input
            type="number"
            name="duration"
            value={form.duration}
            onChange={handleChange}
            min="5"
            max="720"
            step="5"
            placeholder={String(DEFAULT_DURATION_MIN)}
          />
        </label>
      </div>

      <p className="form-error" role="alert" hidden={!error}>
        {error}
      </p>

      <button type="submit" className="btn btn-primary btn-lg" disabled={!canSubmit}>
        {submitting ? <span className="spinner" aria-hidden="true" /> : <PlusIcon size={18} />}
        {submitting ? 'Salvando…' : 'Adicionar horário'}
      </button>
    </form>
  )
}
