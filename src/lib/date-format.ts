const moscowDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' })
const dayAndMonth = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long' })
const month = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', month: 'long' })
const moscowTime = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export const today = () => moscowDate.format(new Date())

export function formatDateTime(timestamp: number) {
  return `${formatDate(moscowDate.format(timestamp))}, ${moscowTime.format(timestamp)}`
}

export function formatDate(date: string, mode: 'date' | 'relative' | 'month' = 'date') {
  const current = today()
  const value = new Date(`${date}T00:00:00Z`)
  if (mode === 'relative') {
    if (date === current) return 'Сегодня'
    const yesterday = new Date(`${current}T00:00:00Z`)
    yesterday.setUTCDate(yesterday.getUTCDate() - 1)
    if (date === yesterday.toISOString().slice(0, 10)) return 'Вчера'
  }
  const label = (mode === 'month' ? month : dayAndMonth).format(value)
  const year = date.slice(0, 4)
  return year === current.slice(0, 4) ? label : `${label} ${year}`
}
