const storagePrefix = 'winter-advent-progress'
const responseStoragePrefix = 'winter-advent-response'
const firstDayTaskOpenedPrefix = 'winter-advent-first-day-task-opened'

function getStorageKey(year: number): string {
  return `${storagePrefix}-${year}`
}

export function readCompletedDays(year: number): number[] {
  try {
    const storedValue = window.localStorage.getItem(getStorageKey(year))
    if (!storedValue) return []

    const parsedValue: unknown = JSON.parse(storedValue)
    if (!Array.isArray(parsedValue)) return []

    return parsedValue.filter(
      (day): day is number => Number.isInteger(day) && day >= 1 && day <= 31,
    )
  } catch {
    return []
  }
}

export function writeCompletedDays(year: number, days: number[]): boolean {
  try {
    window.localStorage.setItem(getStorageKey(year), JSON.stringify(days))
    return true
  } catch {
    return false
  }
}

export function writeTaskResponse(year: number, day: number, response: string): boolean {
  try {
    window.localStorage.setItem(`${responseStoragePrefix}-${year}-${day}`, response)
    return true
  } catch {
    return false
  }
}

export function readFirstDayTaskOpened(year: number): boolean {
  try {
    return window.localStorage.getItem(`${firstDayTaskOpenedPrefix}-${year}`) === 'true'
  } catch {
    return false
  }
}

export function writeFirstDayTaskOpened(year: number): boolean {
  try {
    window.localStorage.setItem(`${firstDayTaskOpenedPrefix}-${year}`, 'true')
    return true
  } catch {
    return false
  }
}
