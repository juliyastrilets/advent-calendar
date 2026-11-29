import type { CSSProperties } from 'react'
import { getAdventDayStatus } from '../../../entities/calendar-day'
import type { CalendarDate } from '../../../entities/calendar-day'
import completedMark from '../../../shared/assets/generated/day-completed-icon.png'
import pouchClosed from '../../../shared/assets/generated/pouch-closed-sprite.png'
import pouchOpen from '../../../shared/assets/generated/pouch-open-sprite.png'
import openingSparkles from '../../../shared/assets/generated/snow-sparkles-sprite.png'
import styles from './CalendarGrid.module.css'

interface CalendarGridProps {
  date: CalendarDate
  completedDays: number[]
  openingDay: number | null
  isPouchOpening: boolean
  isTaskOpen: boolean
  openingOffset: { x: number; y: number }
  onOpenDay: (day: number, button: HTMLButtonElement) => void
}

const visibleDayCount = 9
const lastCalendarDay = 31

export function CalendarGrid({
  date,
  completedDays,
  openingDay,
  isPouchOpening,
  isTaskOpen,
  openingOffset,
  onOpenDay,
}: CalendarGridProps) {
  const firstDay = Math.min(date.day, lastCalendarDay - visibleDayCount + 1)
  const lastDay = firstDay + visibleDayCount - 1
  const days = Array.from({ length: visibleDayCount }, (_, index) => firstDay + index)

  return (
    <section className={styles.calendar} aria-label="Адвент-календарь">
      <header className={styles.heading}>
        <h1 className={styles.title}>Твоя новогодняя сказка</h1>
      </header>

      <div
        className={`${styles.days} ${openingDay !== null || isTaskOpen ? styles.daysOpening : ''}`}
        aria-label={`Дни ${firstDay}–${lastDay} декабря`}
      >
        {days.map((day) => {
          const status = getAdventDayStatus(day, date)
          const isCompleted = completedDays.includes(day)
          const isOpening = openingDay === day
          const openingStyle = isOpening
            ? ({
                '--opening-x': `${openingOffset.x}px`,
                '--opening-y': `${openingOffset.y}px`,
              } as CSSProperties)
            : undefined

          return (
            <button
              aria-label={`${day} декабря${status === 'future' ? ', пока закрыт' : ''}${isCompleted ? ', выполнено' : ''}`}
              aria-disabled={status === 'future'}
              className={`${styles.day} ${styles[status]} ${isOpening ? styles.opening : ''} ${isOpening && isPouchOpening ? styles.pouchOpening : ''}`}
              data-advent-day={day}
              disabled={status === 'future' || openingDay !== null}
              key={day}
              onClick={(event) => onOpenDay(day, event.currentTarget)}
              style={openingStyle}
              type="button"
            >
              <span className={styles.pouchStack}>
                <img
                  alt=""
                  className={`${styles.pouch} ${isOpening && isPouchOpening ? styles.pouchCloseTransition : ''}`}
                  src={isCompleted ? pouchOpen : pouchClosed}
                />
                  <span className={styles.snowflake} aria-hidden="true">
                    ❄
                  </span>
                {isOpening && isPouchOpening && (
                  <img alt="" className={`${styles.pouch} ${styles.pouchOpenTransition}`} src={pouchOpen} />
                )}
                {isOpening && isPouchOpening && (
                  <img alt="" className={styles.openingSparkles} src={openingSparkles} />
                )}
              </span>
              <span className={styles.number} aria-hidden="true">{day}</span>
              {isCompleted && <img alt="Выполнено" className={styles.completed} src={completedMark} />}
            </button>
          )
        })}
      </div>

    </section>
  )
}
