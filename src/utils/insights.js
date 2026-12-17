import { getStatus } from './status'

/**
 * Indicadores do mês a partir dos agendamentos carregados.
 * - Receita = soma do preço dos atendimentos CONCLUÍDOS (o que de fato aconteceu).
 * - A receber = preço dos que ainda estão agendados.
 * - Taxa de faltas = faltas / (concluídos + faltas). Cancelados e agendados ficam de fora:
 *   cancelar com antecedência não é "furo" e quem ainda vai ser atendido não conta.
 */
export function computeInsights(appointments) {
  const counts = { scheduled: 0, done: 0, no_show: 0, cancelled: 0 }
  const services = new Map()
  const hours = Array(24).fill(0)
  let revenue = 0
  let expected = 0
  let pricedDone = 0
  let doneWithoutPrice = 0

  for (const appointment of appointments) {
    const status = getStatus(appointment)
    counts[status] += 1

    if (status === 'done') {
      const price = appointment.priceCents
      if (price == null) {
        doneWithoutPrice += 1
      } else {
        revenue += price
        pricedDone += 1
      }

      const name = appointment.note || 'Atendimento'
      const entry = services.get(name) || { name, revenue: 0, count: 0 }
      entry.revenue += price ?? 0
      entry.count += 1
      services.set(name, entry)
    }

    if (status === 'scheduled' && appointment.priceCents != null) {
      expected += appointment.priceCents
    }

    if (status !== 'cancelled') {
      hours[Number(appointment.time.slice(0, 2))] += 1
    }
  }

  const attended = counts.done + counts.no_show
  const active = counts.scheduled + counts.done + counts.no_show

  return {
    counts,
    active,
    revenue,
    expected,
    doneWithoutPrice,
    ticket: pricedDone ? Math.round(revenue / pricedDone) : null,
    noShowRate: attended ? counts.no_show / attended : null,
    completion: active ? counts.done / active : 0,
    topServices: [...services.values()]
      .sort((a, b) => b.revenue - a.revenue || b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5),
    hours,
  }
}

export function summarizeDay(appointments) {
  let done = 0
  let scheduled = 0
  let missed = 0
  let revenue = 0

  for (const appointment of appointments) {
    const status = getStatus(appointment)

    if (status === 'done') {
      done += 1
      revenue += appointment.priceCents ?? 0
    } else if (status === 'scheduled') {
      scheduled += 1
    } else if (status === 'no_show') {
      missed += 1
    }
  }

  return { done, scheduled, missed, revenue }
}
