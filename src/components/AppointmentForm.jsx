import { useState } from 'react'
import { AlertIcon, PlusIcon } from './Icons'
import { formatDayMonth } from '../utils/date'

const SERVICES = ['Corte', 'Barba', 'Corte + Barba', 'Sobrancelha', 'Pigmentação']
const INITIAL_FORM = { client: '', time: '08:00', note: '' }

export default function AppointmentForm({ selectedDate, takenTimes, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [timeTouched, setTimeTouched] = useState(false)

  const hasConflict = timeTouched && Boolean(form.time) && takenTimes.includes(form.time)
  const canSubmit = form.client.trim().length > 0 && Boolean(form.time) && !submitting

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit) return

    setSubmitting(true)
    const saved = await onSubmit(form)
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
        <input
          type="time"
          name="time"
          value={form.time}
          onChange={(event) => {
            setTimeTouched(true)
            handleChange(event)
          }}
          required
        />
        <span className="field-hint warning" role="status" hidden={!hasConflict}>
          <AlertIcon size={14} />
          Já existe um atendimento às {form.time} neste dia.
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
          onChange={handleChange}
          placeholder="Corte, barba, sobrancelha…"
          autoComplete="off"
          maxLength={80}
        />
        <div className="chips" role="group" aria-label="Serviços rápidos">
          {SERVICES.map((service) => (
            <button
              key={service}
              type="button"
              className="chip"
              aria-pressed={form.note === service}
              onClick={() => setForm((current) => ({ ...current, note: service }))}
            >
              {service}
            </button>
          ))}
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-lg" disabled={!canSubmit}>
        {submitting ? <span className="spinner" aria-hidden="true" /> : <PlusIcon size={18} />}
        {submitting ? 'Salvando…' : 'Adicionar horário'}
      </button>
    </form>
  )
}
