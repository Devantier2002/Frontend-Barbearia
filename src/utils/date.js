export function getLocalISODate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function parseISODate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function getMonthKey(isoDate) {
  return isoDate.slice(0, 7)
}

export function getDaysInMonth(isoDate) {
  const [year, month] = isoDate.split('-').map(Number)
  const totalDays = new Date(year, month, 0).getDate()

  return Array.from({ length: totalDays }, (_, index) => {
    const day = String(index + 1).padStart(2, '0')
    return `${getMonthKey(isoDate)}-${day}`
  })
}

/** Dia da semana (0 = domingo) do primeiro dia do mês da data informada. */
export function getFirstWeekday(isoDate) {
  const [year, month] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, 1).getDay()
}

export function shiftDate(isoDate, days) {
  const date = parseISODate(isoDate)
  date.setDate(date.getDate() + days)
  return getLocalISODate(date)
}

/** Avança/volta meses mantendo o dia (ajustado ao último dia do mês, se preciso). */
export function shiftMonth(isoDate, months) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const target = new Date(year, month - 1 + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, lastDay))

  return getLocalISODate(target)
}

const weekdayFormatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' })
const fullDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const dayMonthFormatter = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' })

export const formatWeekday = (isoDate) => weekdayFormatter.format(parseISODate(isoDate))
export const formatFullDate = (isoDate) => fullDateFormatter.format(parseISODate(isoDate))
export const formatMonthLabel = (isoDate) => {
  const label = monthFormatter.format(parseISODate(isoDate))
  return label.charAt(0).toUpperCase() + label.slice(1)
}
export const formatDayMonth = (isoDate) => dayMonthFormatter.format(parseISODate(isoDate))

export function getGreeting(date = new Date()) {
  const hour = date.getHours()

  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function getTimeString(date = new Date()) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`
}

/** "joao.silva" -> "Joao" (primeiro nome, com a inicial maiúscula). */
export function formatUserName(username = '') {
  const firstName = username.split(/[\s._-]+/)[0] || username
  return firstName.charAt(0).toUpperCase() + firstName.slice(1)
}
