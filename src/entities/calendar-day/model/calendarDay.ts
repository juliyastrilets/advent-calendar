export interface CalendarDate {
  year: number
  month: number
  day: number
}

export type AdventDayStatus = 'future' | 'today' | 'past'

export function getMoscowDate(now = new Date()): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Europe/Moscow',
    year: 'numeric',
  }).formatToParts(now)

  const getPart = (type: 'day' | 'month' | 'year') => {
    const value = parts.find((part) => part.type === type)?.value
    return Number(value)
  }

  return {
    year: getPart('year'),
    month: getPart('month'),
    day: getPart('day'),
  }
}

export function getAdventDayStatus(day: number, currentDate: CalendarDate): AdventDayStatus {
  if (day > currentDate.day) return 'future'
  if (day < currentDate.day) return 'past'
  return 'today'
}

export function isAdventCalendarAvailable(date: CalendarDate): boolean {
  return date.month === 12
}

export function parsePreviewDate(value: string | null): CalendarDate | null {
  if (!value) return null

  const match = /^(\d{4})-12-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const day = Number(match[2])
  if (!Number.isInteger(day) || day < 1 || day > 31) return null

  return { year, month: 12, day }
}
