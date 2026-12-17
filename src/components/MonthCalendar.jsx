import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from './Icons'
import {
  formatDayMonth,
  formatMonthLabel,
  getDaysInMonth,
  getFirstWeekday,
  pluralize,
} from '../utils/date'

const WEEKDAYS = [
  { short: 'D', full: 'Domingo' },
  { short: 'S', full: 'Segunda' },
  { short: 'T', full: 'Terça' },
  { short: 'Q', full: 'Quarta' },
  { short: 'Q', full: 'Quinta' },
  { short: 'S', full: 'Sexta' },
  { short: 'S', full: 'Sábado' },
]

function getLevel(count) {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 4) return 2
  return 3
}

export default function MonthCalendar({
  selectedDate,
  today,
  summary,
  dayTotals,
  onSelectDate,
  onStepMonth,
}) {
  const days = getDaysInMonth(selectedDate)
  const leadingBlanks = getFirstWeekday(selectedDate)
  const completion = summary.total ? Math.round((summary.done / summary.total) * 100) : 0

  return (
    <section className="panel month-panel" aria-labelledby="month-title">
      <header className="panel-head">
        <div>
          <p className="eyebrow">Dashboard mensal</p>
          <h2 id="month-title">{formatMonthLabel(selectedDate)}</h2>
        </div>

        <div className="day-nav">
          <button
            type="button"
            className="icon-button"
            onClick={() => onStepMonth(-1)}
            aria-label="Mês anterior"
          >
            <ChevronLeftIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onStepMonth(1)}
            aria-label="Próximo mês"
          >
            <ChevronRightIcon size={20} />
          </button>
        </div>
      </header>

      <div className="stat-row">
        <article className="stat">
          <strong>{summary.total}</strong>
          <span>Total no mês</span>
        </article>
        <article className="stat stat-success">
          <strong>{summary.done}</strong>
          <span>Concluídos</span>
        </article>
        <article className="stat stat-warning">
          <strong>{summary.pending}</strong>
          <span>Pendentes</span>
        </article>
      </div>

      <div className="progress" role="img" aria-label={`${completion}% dos atendimentos concluídos`}>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${completion}%` }} />
        </div>
        <span>{completion}% concluído</span>
      </div>

      <div className="calendar" role="group" aria-label="Escolher dia do mês">
        {WEEKDAYS.map((weekday) => (
          <abbr key={weekday.full} className="calendar-weekday" title={weekday.full}>
            {weekday.short}
          </abbr>
        ))}

        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}

        {days.map((day) => {
          const stats = dayTotals[day]
          const count = stats?.total || 0
          const allDone = count > 0 && stats.done === count
          const isSelected = day === selectedDate
          const isToday = day === today
          const dayNumber = Number(day.slice(8))

          return (
            <button
              key={day}
              type="button"
              className={`calendar-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
              data-level={getLevel(count)}
              onClick={() => onSelectDate(day)}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatDayMonth(day)}, ${
                count ? pluralize(count, 'horário', 'horários') : 'sem horários'
              }`}
            >
              <span className="calendar-number">{dayNumber}</span>
              {count ? (
                <span className={`calendar-count${allDone ? ' is-complete' : ''}`}>
                  {allDone ? <CheckIcon size={12} /> : count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <p className="calendar-legend muted small">
        Quanto mais dourado o dia, mais movimento. <CheckIcon size={12} /> indica dia totalmente
        concluído.
      </p>
    </section>
  )
}
