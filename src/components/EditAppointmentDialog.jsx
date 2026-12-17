import { useState } from 'react'
import Dialog from './Dialog'
import { centsToInput, parseMoneyToCents } from '../utils/money'
import { STATUS_LABELS, STATUS_ORDER, getStatus } from '../utils/status'

export default function EditAppointmentDialog({ appointment, services, onSave, onClose }) {
  const [form, setForm] = useState({
    client: appointment.client,
    date: appointment.date,
    time: appointment.time,
    note: appointment.note,
    serviceId: appointment.serviceId == null ? '' : String(appointment.serviceId),
    price: centsToInput(appointment.priceCents),
    duration: appointment.durationMin == null ? '' : String(appointment.durationMin),
    status: getStatus(appointment),
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleServiceChange = (event) => {
    const value = event.target.value
    const service = services.find((item) => String(item.id) === value)

    setForm((current) =>
      service
        ? {
            ...current,
            serviceId: value,
            note: service.name,
            price: centsToInput(service.priceCents),
            duration: String(service.durationMin),
          }
        : { ...current, serviceId: '' },
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const priceCents = form.price.trim() ? parseMoneyToCents(form.price) : null
    const durationMin = form.duration.trim() ? Number(form.duration) : null

    if (!form.client.trim()) return setError('Informe o nome do cliente.')
    if (!form.date || !form.time) return setError('Informe a data e o horário.')
    if (form.price.trim() && priceCents === null) return setError('Preço inválido. Exemplo: 45,00.')
    if (durationMin !== null && (!Number.isInteger(durationMin) || durationMin < 5 || durationMin > 720)) {
      return setError('A duração deve ser de 5 a 720 minutos.')
    }

    const next = {
      client: form.client.trim(),
      date: form.date,
      time: form.time,
      note: form.note.trim() || 'Atendimento',
      serviceId: form.serviceId ? Number(form.serviceId) : null,
      priceCents,
      durationMin,
      status: form.status,
    }

    // Envia só o que mudou.
    const changes = {}
    for (const [key, value] of Object.entries(next)) {
      const current = key === 'status' ? getStatus(appointment) : appointment[key]
      if ((current ?? null) !== value) changes[key] = value
    }

    if (Object.keys(changes).length === 0) {
      onClose()
      return
    }

    setError('')
    setSaving(true)
    const saved = await onSave(appointment, changes)
    setSaving(false)

    if (saved) onClose()
  }

  return (
    <Dialog title="Editar horário" onClose={onClose}>
      <form className="stack" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Cliente</span>
          <input
            type="text"
            name="client"
            value={form.client}
            onChange={handleChange}
            maxLength={60}
            autoComplete="off"
            required
          />
        </label>

        <div className="two-columns">
          <label className="field">
            <span className="field-label">Data</span>
            <input type="date" name="date" value={form.date} onChange={handleChange} required />
          </label>
          <label className="field">
            <span className="field-label">Horário</span>
            <input type="time" name="time" value={form.time} onChange={handleChange} required />
          </label>
        </div>

        {services.length > 0 ? (
          <label className="field">
            <span className="field-label">Serviço do catálogo</span>
            <select value={form.serviceId} onChange={handleServiceChange}>
              <option value="">Personalizado</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="field">
          <span className="field-label">Descrição do serviço</span>
          <input
            type="text"
            name="note"
            value={form.note}
            onChange={handleChange}
            maxLength={80}
            autoComplete="off"
          />
        </label>

        <div className="two-columns">
          <label className="field">
            <span className="field-label">Preço (R$)</span>
            <input
              type="text"
              name="price"
              value={form.price}
              onChange={handleChange}
              inputMode="decimal"
              placeholder="45,00"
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
            />
          </label>
        </div>

        <fieldset className="field status-field">
          <legend className="field-label">Situação</legend>
          <div className="chips">
            {STATUS_ORDER.map((status) => (
              <button
                key={status}
                type="button"
                className="chip"
                aria-pressed={form.status === status}
                onClick={() => setForm((current) => ({ ...current, status }))}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </fieldset>

        <p className="form-error" role="alert" hidden={!error}>
          {error}
        </p>

        <div className="row-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <span className="spinner" aria-hidden="true" /> : null}
            {saving ? 'Salvando…' : 'Salvar alterações'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialog>
  )
}
