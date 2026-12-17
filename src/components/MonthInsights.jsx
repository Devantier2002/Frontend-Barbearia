import { formatBRL } from '../utils/money'
import { pluralize } from '../utils/date'

const percent = (value) => `${Math.round(value * 100)}%`

function Tile({ label, value, hint, tone }) {
  return (
    <article className="stat" data-tone={tone}>
      <strong>{value}</strong>
      <span>{label}</span>
      {hint ? <small>{hint}</small> : null}
    </article>
  )
}

/** Barras horizontais: uma série, valor escrito na ponta, base reta e ponta arredondada. */
function ServiceBars({ services, useRevenue }) {
  const max = Math.max(...services.map((service) => (useRevenue ? service.revenue : service.count)), 1)

  return (
    <ul className="hbars">
      {services.map((service) => {
        const amount = useRevenue ? service.revenue : service.count

        return (
          <li
            key={service.name}
            title={`${service.name}: ${pluralize(service.count, 'atendimento', 'atendimentos')}, ${formatBRL(service.revenue)}`}
          >
            <span className="hbar-label">{service.name}</span>
            <span className="hbar-track">
              <span className="hbar-fill" style={{ width: `${(amount / max) * 100}%` }} />
            </span>
            <span className="hbar-value">{useRevenue ? formatBRL(amount) : amount}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Colunas por hora do dia; só a hora mais cheia ganha o número (rotular tudo vira ruído). */
function HourColumns({ hours }) {
  const used = hours.map((count, hour) => ({ hour, count })).filter((item) => item.count > 0)

  if (used.length === 0) return null

  const first = used[0].hour
  const last = used[used.length - 1].hour
  const range = hours.slice(first, last + 1).map((count, index) => ({ hour: first + index, count }))
  const max = Math.max(...range.map((item) => item.count))

  return (
    <ul className="vcols" role="list">
      {range.map(({ hour, count }) => (
        <li key={hour} title={`${hour}h: ${pluralize(count, 'atendimento', 'atendimentos')}`}>
          <span className="vcol-value">{count === max ? count : ''}</span>
          <span className="vcol-bar" style={{ height: `${(count / max) * 100}%` }} data-empty={count === 0} />
          <span className="vcol-label">{hour}h</span>
        </li>
      ))}
    </ul>
  )
}

export default function MonthInsights({ insights }) {
  const { counts, revenue, expected, ticket, noShowRate, topServices, hours, doneWithoutPrice, completion } =
    insights
  const hasRevenue = revenue > 0
  const hasHours = hours.some((count) => count > 0)

  return (
    <div className="insights">
      <div className="stat-row stat-row-4">
        <Tile
          label="Receita do mês"
          value={formatBRL(revenue)}
          hint={pluralize(counts.done, 'concluído', 'concluídos')}
          tone="gold"
        />
        <Tile
          label="A receber"
          value={formatBRL(expected)}
          hint={pluralize(counts.scheduled, 'agendado', 'agendados')}
          tone="neutral"
        />
        <Tile
          label="Ticket médio"
          value={ticket == null ? '—' : formatBRL(ticket)}
          hint="por atendimento concluído"
          tone="neutral"
        />
        <Tile
          label="Faltas"
          value={noShowRate == null ? '—' : percent(noShowRate)}
          hint={`${pluralize(counts.no_show, 'falta', 'faltas')} · ${pluralize(counts.cancelled, 'cancelado', 'cancelados')}`}
          tone="warning"
        />
      </div>

      {doneWithoutPrice > 0 ? (
        <p className="muted small insights-note">
          {pluralize(doneWithoutPrice, 'atendimento concluído está', 'atendimentos concluídos estão')} sem
          preço e {doneWithoutPrice === 1 ? 'não entra' : 'não entram'} na receita. Edite o horário para
          informar o valor.
        </p>
      ) : null}

      <div
        className="progress"
        role="img"
        aria-label={`${percent(completion)} dos atendimentos do mês concluídos`}
      >
        <div className="progress-track">
          <div className="progress-fill" style={{ width: percent(completion) }} />
        </div>
        <span>{percent(completion)} concluído</span>
      </div>

      {topServices.length > 0 || hasHours ? (
        <div className="insight-grid">
          {topServices.length > 0 ? (
            <section aria-labelledby="top-services-title">
              <h3 id="top-services-title">{hasRevenue ? 'Receita por serviço' : 'Atendimentos por serviço'}</h3>
              <ServiceBars services={topServices} useRevenue={hasRevenue} />
            </section>
          ) : null}

          {hasHours ? (
            <section aria-labelledby="peak-hours-title">
              <h3 id="peak-hours-title">Horários de pico</h3>
              <HourColumns hours={hours} />
            </section>
          ) : null}
        </div>
      ) : (
        <p className="muted small">
          Conclua atendimentos para ver a receita por serviço e os horários de pico.
        </p>
      )}

      {topServices.length > 0 || hasHours ? (
        <details className="data-table">
          <summary>Ver os dados em tabela</summary>
          {topServices.length > 0 ? (
            <table>
              <caption>Serviços concluídos no mês</caption>
              <thead>
                <tr>
                  <th scope="col">Serviço</th>
                  <th scope="col">Atendimentos</th>
                  <th scope="col">Receita</th>
                </tr>
              </thead>
              <tbody>
                {topServices.map((service) => (
                  <tr key={service.name}>
                    <th scope="row">{service.name}</th>
                    <td>{service.count}</td>
                    <td>{formatBRL(service.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {hasHours ? (
            <table>
              <caption>Atendimentos por hora de início</caption>
              <thead>
                <tr>
                  <th scope="col">Hora</th>
                  <th scope="col">Atendimentos</th>
                </tr>
              </thead>
              <tbody>
                {hours.map((count, hour) =>
                  count > 0 ? (
                    <tr key={hour}>
                      <th scope="row">{hour}h</th>
                      <td>{count}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          ) : null}
        </details>
      ) : null}
    </div>
  )
}
