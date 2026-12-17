import { useState } from 'react'
import Dialog from './Dialog'
import { CheckIcon, PencilIcon, PlusIcon, TrashIcon, XIcon } from './Icons'
import { centsToInput, formatBRL, parseMoneyToCents } from '../utils/money'

const EMPTY = { name: '', price: '', duration: '30' }

function toPayload(form) {
  const priceCents = parseMoneyToCents(form.price)
  const durationMin = Number(form.duration)

  if (!form.name.trim()) return { error: 'Informe o nome do serviço.' }
  if (priceCents === null) return { error: 'Informe um preço válido, por exemplo 45,00.' }
  if (!Number.isInteger(durationMin) || durationMin < 5 || durationMin > 720) {
    return { error: 'A duração deve ser de 5 a 720 minutos.' }
  }

  return { data: { name: form.name.trim(), priceCents, durationMin } }
}

function ServiceFields({ form, onChange, idPrefix }) {
  return (
    <div className="service-fields">
      <label className="field">
        <span className="field-label">Nome</span>
        <input
          id={`${idPrefix}-name`}
          type="text"
          name="name"
          value={form.name}
          onChange={onChange}
          placeholder="Ex.: Corte"
          maxLength={40}
          autoComplete="off"
        />
      </label>
      <label className="field">
        <span className="field-label">Preço (R$)</span>
        <input
          type="text"
          name="price"
          value={form.price}
          onChange={onChange}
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
          onChange={onChange}
          min="5"
          max="720"
          step="5"
        />
      </label>
    </div>
  )
}

function ServiceRow({ service, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: service.name,
    price: centsToInput(service.priceCents),
    duration: String(service.durationMin),
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const save = async (event) => {
    event.preventDefault()
    const { data, error: validationError } = toPayload(form)

    if (validationError) {
      setError(validationError)
      return
    }

    setBusy(true)
    const saved = await onUpdate(service.id, data)
    setBusy(false)

    if (saved) {
      setEditing(false)
      setError('')
    }
  }

  if (editing) {
    return (
      <li className="service-row is-editing">
        <form onSubmit={save} className="stack">
          <ServiceFields form={form} onChange={handleChange} idPrefix={`edit-${service.id}`} />
          <p className="form-error" role="alert" hidden={!error}>
            {error}
          </p>
          <div className="row-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              <CheckIcon size={16} /> Salvar
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
              Cancelar
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="service-row">
      <div className="service-info">
        <strong>{service.name}</strong>
        <span className="muted small">
          {formatBRL(service.priceCents)} · {service.durationMin} min
        </span>
      </div>

      <div className="row-actions">
        {confirming ? (
          <>
            <span className="confirm-text">Excluir?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                await onDelete(service.id)
                setBusy(false)
              }}
            >
              Excluir
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="icon-button"
              onClick={() => setEditing(true)}
              aria-label={`Editar ${service.name}`}
            >
              <PencilIcon size={18} />
            </button>
            <button
              type="button"
              className="icon-button icon-button-danger"
              onClick={() => setConfirming(true)}
              aria-label={`Excluir ${service.name}`}
            >
              <TrashIcon size={18} />
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export default function ServicesDialog({ services, onCreate, onUpdate, onDelete, onClose }) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const { data, error: validationError } = toPayload(form)

    if (validationError) {
      setError(validationError)
      return
    }

    setBusy(true)
    const saved = await onCreate(data)
    setBusy(false)

    if (saved) {
      setForm(EMPTY)
      setError('')
    }
  }

  return (
    <Dialog title="Meus serviços" onClose={onClose}>
      <p className="muted small">
        Cadastre o que você oferece. O preço e a duração são gravados em cada atendimento; mudar o
        preço depois não altera o histórico.
      </p>

      <form className="stack" onSubmit={handleSubmit}>
        <ServiceFields form={form} onChange={handleChange} idPrefix="new" />
        <p className="form-error" role="alert" hidden={!error}>
          {error}
        </p>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          <PlusIcon size={18} /> Adicionar serviço
        </button>
      </form>

      {services.length === 0 ? (
        <p className="state muted small">Nenhum serviço cadastrado ainda.</p>
      ) : (
        <ul className="service-list">
          {services.map((service) => (
            <ServiceRow key={service.id} service={service} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </ul>
      )}

      <button type="button" className="btn btn-ghost" onClick={onClose}>
        <XIcon size={16} /> Fechar
      </button>
    </Dialog>
  )
}
