export const STATUS_ORDER = ['scheduled', 'done', 'no_show', 'cancelled']

export const STATUS_LABELS = {
  scheduled: 'Agendado',
  done: 'Concluído',
  no_show: 'Faltou',
  cancelled: 'Cancelado',
}

/** Compatível com registros antigos, que só tinham o campo booleano `done`. */
export function getStatus(appointment) {
  return appointment.status ?? (appointment.done ? 'done' : 'scheduled')
}
