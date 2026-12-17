import { useState } from 'react'
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  PencilIcon,
  TrashIcon,
  UndoIcon,
  XIcon,
} from './Icons'
import { formatFullDate, formatWeekday, pluralize } from '../utils/date'
import { formatBRL } from '../utils/money'
import { STATUS_LABELS, getStatus } from '../utils/status'

const STATUS_ICONS = { done: CheckIcon, no_show: AlertIcon, cancelled: XIcon, scheduled: ClockIcon }

function AppointmentItem({ appointment, isNext, onSetStatus, onEdit, onRemove }) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const status = getStatus(appointment)
  const StatusIcon = STATUS_ICONS[status]

  const run = async (action) => {
    setBusy(true)
    await action()
    setBusy(false)
    setConfirming(false)
  }

  return (
    <li
      className={`appointment status-${status}${isNext ? ' is-next' : ''}`}
      aria-busy={busy}
    >
      <time className="appointment-time" dateTime={appointment.time}>
        {appointment.time}
      </time>

      <div className="appointment-body">
        <strong className="appointment-client">{appointment.client}</strong>
        <span className="appointment-meta">
          <span className="tag">{appointment.note}</span>
          {appointment.priceCents != null ? (
            <span className="tag tag-price">{formatBRL(appointment.priceCents)}</span>
          ) : null}
          {appointment.durationMin ? <span className="tag">{appointment.durationMin} min</span> : null}
          {isNext ? <span className="badge">Próximo</span> : null}
          {status !== 'scheduled' ? (
            <span className={`badge badge-${status}`}>
              <StatusIcon size={12} /> {STATUS_LABELS[status]}
            </span>
          ) : null}
        </span>
      </div>

      <div className="appointment-actions">
        {confirming ? (
          <>
            <span className="confirm-text">Excluir?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={() => run(() => onRemove(appointment.id))}
            >
              Excluir
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            {status === 'scheduled' ? (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  disabled={busy}
                  onClick={() => run(() => onSetStatus(appointment, 'done'))}
                >
                  <CheckIcon size={16} /> Concluir
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-warning"
                  disabled={busy}
                  onClick={() => run(() => onSetStatus(appointment, 'no_show'))}
                >
                  <AlertIcon size={16} /> Faltou
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                disabled={busy}
                onClick={() => run(() => onSetStatus(appointment, 'scheduled'))}
              >
                <UndoIcon size={16} /> Reabrir
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              disabled={busy}
              onClick={() => onEdit(appointment)}
              aria-label={`Editar horário de ${appointment.client} às ${appointment.time}`}
            >
              <PencilIcon size={18} />
            </button>
            <button
              type="button"
              className="icon-button icon-button-danger"
              disabled={busy}
              onClick={() => setConfirming(true)}
              aria-label={`Excluir horário de ${appointment.client} às ${appointment.time}`}
            >
              <TrashIcon size={18} />
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export default function DayAgenda({
  selectedDate,
  isToday,
  appointments,
  nextId,
  loading,
  loadError,
  onRetry,
  onChangeDate,
  onStepDay,
  onGoToday,
  onSetStatus,
  onEdit,
  onRemove,
}) {
  return (
    <section className="panel agenda-panel" aria-labelledby="agenda-title">
      <header className="panel-head">
        <div>
          <p className="eyebrow">
            {isToday ? 'Hoje · ' : ''}
            {formatWeekday(selectedDate)}
          </p>
          <h2 id="agenda-title">{formatFullDate(selectedDate)}</h2>
          <p className="muted small" aria-live="polite">
            {loading ? 'Carregando…' : pluralize(appointments.length, 'horário', 'horários')}
          </p>
        </div>

        <div className="day-nav">
          <button
            type="button"
            className="icon-button"
            onClick={() => onStepDay(-1)}
            aria-label="Dia anterior"
          >
            <ChevronLeftIcon size={20} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onGoToday}
            disabled={isToday}
          >
            Hoje
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onStepDay(1)}
            aria-label="Próximo dia"
          >
            <ChevronRightIcon size={20} />
          </button>
          <input
            type="date"
            className="date-input"
            value={selectedDate}
            onChange={(event) => onChangeDate(event.target.value)}
            aria-label="Escolher data"
          />
        </div>
      </header>

      {loading ? (
        <ul className="appointment-list" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <li key={item} className="appointment skeleton" />
          ))}
        </ul>
      ) : loadError ? (
        <div className="state state-error" role="alert">
          <AlertIcon size={28} />
          <p>Não foi possível carregar a agenda do servidor.</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
            Tentar novamente
          </button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="state">
          <CalendarIcon size={32} />
          <p>
            <strong>Dia livre por enquanto.</strong>
          </p>
          <p className="muted small">Adicione um horário no formulário para começar a agenda.</p>
        </div>
      ) : (
        <ul className="appointment-list">
          {appointments.map((appointment) => (
            <AppointmentItem
              key={appointment.id}
              appointment={appointment}
              isNext={appointment.id === nextId}
              onSetStatus={onSetStatus}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
