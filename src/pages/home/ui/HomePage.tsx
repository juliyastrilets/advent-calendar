import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { CalendarGrid } from '../../../features/advent-calendar'
import {
  readCompletedDays,
  readFirstDayTaskOpened,
  writeCompletedDays,
  writeFirstDayTaskOpened,
  writeTaskResponse,
} from '../../../features/advent-progress'
import {
  getMoscowDate,
  isAdventCalendarAvailable,
  parsePreviewDate,
} from '../../../entities/calendar-day'
import type { CalendarDate } from '../../../entities/calendar-day'
import {
  alternateUniverseFanficTask,
  artifactTask,
  artTask,
  demoTask,
  finalDanceTask,
  happyMemoriesJarTask,
  letterFromFutureTask,
  musicTask,
  musicalCipherTask,
  musicalPortraitTask,
  miniatureHeroTask,
  nonexistentSongTask,
  newYearBannerTask,
  newYearCosplayTask,
  newYearMysteryTask,
  parentCrosswordTask,
  photoTask,
  quizTask,
  secretIdentitiesTask,
  storyTask,
  storyCoverTask,
  threePortalsTask,
  teaPartyTask,
  teivatMovieNightTask,
  truthOrFictionTask,
  traditionTask,
  winterCafeTask,
  winterPaletteTask,
  winterPhotographyTask,
  windowTask,
  worldBuilderTask,
} from '../../../entities/advent-task'
import {
  CalendarScene,
  DoorScene,
  FinaleScene,
  LetterScene,
  RoomScene,
} from '../../../widgets/advent-scenes'
import type { ParallaxOffset } from '../../../widgets/advent-scenes'
import { TaskWindow, preloadTaskWindowFrame } from '../../../widgets/task-window'
import roomMusic from '../../../shared/assets/generated/magical-christmas-vibe.mp3'
import santaClausLaugh from '../../../shared/assets/generated/santa-claus-laugh.mp3'
import styles from './HomePage.module.css'

type Screen = 'door' | 'room' | 'letter' | 'calendar' | 'finale' | 'closed'
type NavigationState = { adventScreen?: Screen; taskDay?: number | null }
const ADVENT_YEAR = 2026

const paimonDialogue =
  'Привет! Вот и пришёл долгожданный декабрь. Тебя ждёт самый любимый праздник в году.'
const paimonInvitation = 'Чтобы скрасить ожидания, давай заглянем за дверь.'
const DOOR_DIALOGUE_CHARACTER_DELAY = 55
const ROOM_DIALOGUE_CHARACTER_DELAY = 55
const POUCH_PRESS_DURATION = 150
const POUCH_TRAVEL_DURATION = 300
const POUCH_OPEN_DURATION = 720
const ventiDialogue = 'Я тебя ждал. Для тебя оставили письмо. Прочти письмо, друг.'
const envelopePrompt = 'Нажми на конверт'

type DoorDialoguePhase =
  | 'entrance'
  | 'greetingPose'
  | 'typingGreeting'
  | 'readingGreeting'
  | 'fadingGreeting'
  | 'switchingPose'
  | 'invitationPause'
  | 'typingInvitation'
  | 'waitingDoor'

function getCurrentCalendarDate(): CalendarDate {
  const actualDate = getMoscowDate()
  const previewDate = parsePreviewDate(new URLSearchParams(window.location.search).get('previewDate'))

  return previewDate ?? actualDate
}

function getInitialScreen(date: CalendarDate): Screen {
  if (date.year > ADVENT_YEAR) return 'finale'
  if (date.year !== ADVENT_YEAR) return 'closed'
  if (!isAdventCalendarAvailable(date)) return 'closed'
  if (date.day === 1 && readFirstDayTaskOpened(date.year)) return 'calendar'
  return date.day > 1 ? 'calendar' : 'door'
}

export function HomePage() {
  const [calendarDate, setCalendarDate] = useState(getCurrentCalendarDate)
  const isDoorOpeningPreview =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('previewDoorOpening') === '1'
  const isFinalePreview =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('previewFinale') === '1'
  const calendarDateRef = useRef(calendarDate)
  const calendarAvailable = isAdventCalendarAvailable(calendarDate)
  const [screen, setScreen] = useState<Screen>(() =>
    isFinalePreview ? 'finale' : getInitialScreen(calendarDate),
  )
  const [completedDays, setCompletedDays] = useState<number[]>(() =>
    readCompletedDays(calendarDate.year),
  )
  const [taskDay, setTaskDay] = useState<number | null>(null)
  const [openingDay, setOpeningDay] = useState<number | null>(null)
  const [isPouchOpening, setIsPouchOpening] = useState(false)
  const [openingOffset, setOpeningOffset] = useState({ x: 0, y: 0 })
  const [visibleDoorDialogueCharacters, setVisibleDoorDialogueCharacters] = useState(0)
  const [doorDialoguePhase, setDoorDialoguePhase] = useState<DoorDialoguePhase>(() =>
    isDoorOpeningPreview ? 'waitingDoor' : 'entrance',
  )
  const [visibleRoomDialogueCharacters, setVisibleRoomDialogueCharacters] = useState(0)
  const [isRoomPromptVisible, setIsRoomPromptVisible] = useState(false)
  const promptVisible = doorDialoguePhase === 'waitingDoor'
  const [isDoorOpening, setIsDoorOpening] = useState(false)
  const [isEnvelopeOpening, setIsEnvelopeOpening] = useState(false)
  const [isRoomMusicEnabled, setIsRoomMusicEnabled] = useState(true)
  const [isRoomMusicPlaying, setIsRoomMusicPlaying] = useState(false)
  const [isSantaLaughPlaying, setIsSantaLaughPlaying] = useState(false)
  const [motion, setMotion] = useState<ParallaxOffset>({ x: 0, y: 0 })
  const [progressNotice, setProgressNotice] = useState('')
  const stageRef = useRef<HTMLDivElement>(null)
  const roomMusicRef = useRef<HTMLAudioElement>(null)
  const santaClausLaughRef = useRef<HTMLAudioElement>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const openingTimerRef = useRef<number | null>(null)
  const returnFocusDayRef = useRef<number | null>(null)

  useEffect(() => {
    const audio = roomMusicRef.current
    if (!audio) return

    const isRoomSequence = screen === 'room' || screen === 'letter'
    if (!isRoomSequence) {
      audio.pause()
      audio.currentTime = 0
      return
    }

    if (!isRoomMusicEnabled || isSantaLaughPlaying) {
      audio.pause()
      return
    }

    if (!audio.paused) return

    const timer = window.setTimeout(() => {
      audio.volume = 0.28
      void audio.play().catch(() => undefined)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [screen, isRoomMusicEnabled, isSantaLaughPlaying])

  useEffect(() => {
    if (screen !== 'calendar') return

    const timer = window.setTimeout(preloadTaskWindowFrame, 1200)
    return () => window.clearTimeout(timer)
  }, [screen])

  useEffect(() => {
    const refreshCalendarDate = () => {
      const nextDate = getCurrentCalendarDate()
      const previousDate = calendarDateRef.current
      if (
        nextDate.year === previousDate.year &&
        nextDate.month === previousDate.month &&
        nextDate.day === previousDate.day
      ) {
        return
      }

      calendarDateRef.current = nextDate
      setCalendarDate(nextDate)
      if (nextDate.year !== previousDate.year) {
        setCompletedDays(readCompletedDays(nextDate.year))
      }
      const nextScreen = getInitialScreen(nextDate)
      const becameAvailable =
        isAdventCalendarAvailable(nextDate) !== isAdventCalendarAvailable(previousDate)
      const firstDayPassed =
        previousDate.month === 12 && previousDate.day === 1 && nextDate.month === 12 && nextDate.day > 1

      if (becameAvailable || firstDayPassed) {
        if (firstDayPassed && transitionTimerRef.current !== null) {
          window.clearTimeout(transitionTimerRef.current)
          transitionTimerRef.current = null
        }
        setScreen(nextScreen)
        window.history.replaceState(
          { adventScreen: nextScreen, taskDay: null } satisfies NavigationState,
          '',
          `${window.location.pathname}${window.location.search}#${nextScreen}`,
        )
      }
    }

    const intervalId = window.setInterval(refreshCalendarDate, 60_000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    const initialScreen = getInitialScreen(calendarDate)
    window.history.replaceState(
      { adventScreen: initialScreen, taskDay: null } satisfies NavigationState,
      '',
      `${window.location.pathname}${window.location.search}#${initialScreen}`,
    )

    function handlePopState(event: PopStateEvent) {
      if (openingTimerRef.current !== null) {
        window.clearTimeout(openingTimerRef.current)
        openingTimerRef.current = null
        setOpeningDay(null)
        setIsPouchOpening(false)
      }

      const navigationState = event.state as NavigationState | null
      const requestedScreen = navigationState?.adventScreen ?? initialScreen
      const isIntroScreen = ['door', 'room', 'letter'].includes(requestedScreen)
      const skipIntro = calendarDate.month === 12 && calendarDate.day > 1 && isIntroScreen
      const nextScreen = skipIntro ? 'calendar' : requestedScreen
      if (skipIntro) {
        window.history.replaceState(
          { adventScreen: 'calendar', taskDay: null } satisfies NavigationState,
          '',
          `${window.location.pathname}${window.location.search}#calendar`,
        )
      }
      if (nextScreen === 'door') {
        setVisibleDoorDialogueCharacters(0)
        setDoorDialoguePhase(isDoorOpeningPreview ? 'waitingDoor' : 'entrance')
        setIsDoorOpening(false)
      }
      if (nextScreen === 'room') {
        setIsEnvelopeOpening(false)
        setVisibleRoomDialogueCharacters(0)
        setIsRoomPromptVisible(false)
      }
      setScreen(nextScreen)
      setTaskDay(navigationState?.taskDay ?? null)
      if (!navigationState?.taskDay && returnFocusDayRef.current !== null) {
        const dayToFocus = returnFocusDayRef.current
        window.setTimeout(() => {
          document.querySelector<HTMLButtonElement>(`[data-advent-day="${dayToFocus}"]`)?.focus()
        }, 0)
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [calendarAvailable, calendarDate, isDoorOpeningPreview])

  useEffect(() => {
    if (screen !== 'door' || isDoorOpening || doorDialoguePhase === 'waitingDoor') return

    let delay = 0
    let nextPhase: DoorDialoguePhase | null = null
    let typingTextLength = 0

    switch (doorDialoguePhase) {
      case 'entrance':
        delay = 600
        nextPhase = 'greetingPose'
        break
      case 'greetingPose':
        delay = 600
        nextPhase = 'typingGreeting'
        break
      case 'typingGreeting':
        typingTextLength = paimonDialogue.length
        if (visibleDoorDialogueCharacters < typingTextLength) delay = DOOR_DIALOGUE_CHARACTER_DELAY
        else nextPhase = 'readingGreeting'
        break
      case 'readingGreeting':
        delay = 3600
        nextPhase = 'fadingGreeting'
        break
      case 'fadingGreeting':
        delay = 220
        nextPhase = 'switchingPose'
        break
      case 'switchingPose':
        delay = 140
        nextPhase = 'invitationPause'
        break
      case 'invitationPause':
        delay = 200
        nextPhase = 'typingInvitation'
        break
      case 'typingInvitation':
        typingTextLength = paimonInvitation.length
        if (visibleDoorDialogueCharacters < typingTextLength) delay = DOOR_DIALOGUE_CHARACTER_DELAY
        else nextPhase = 'waitingDoor'
        break
    }

    const phaseTimer = window.setTimeout(() => {
      if (
        (doorDialoguePhase === 'typingGreeting' || doorDialoguePhase === 'typingInvitation') &&
        visibleDoorDialogueCharacters < typingTextLength
      ) {
        setVisibleDoorDialogueCharacters((count) => count + 1)
      } else if (nextPhase) {
        if (nextPhase === 'typingInvitation') setVisibleDoorDialogueCharacters(0)
        setDoorDialoguePhase(nextPhase)
      }
    }, delay)

    return () => window.clearTimeout(phaseTimer)
  }, [doorDialoguePhase, isDoorOpening, isDoorOpeningPreview, screen, visibleDoorDialogueCharacters])

  useEffect(() => {
    if (screen !== 'room') return

    let characterIndex = 0
    let typingTimerId: number | null = null
    let promptTimerId: number | null = null
    const startTypingTimerId = window.setTimeout(() => {
      typingTimerId = window.setInterval(() => {
        characterIndex += 1
        setVisibleRoomDialogueCharacters(characterIndex)

        if (characterIndex >= ventiDialogue.length && typingTimerId !== null) {
          window.clearInterval(typingTimerId)
          promptTimerId = window.setTimeout(() => setIsRoomPromptVisible(true), 2000)
        }
      }, ROOM_DIALOGUE_CHARACTER_DELAY)
    }, 2000)

    return () => {
      window.clearTimeout(startTypingTimerId)
      if (typingTimerId !== null) window.clearInterval(typingTimerId)
      if (promptTimerId !== null) window.clearTimeout(promptTimerId)
    }
  }, [screen])

  useEffect(
    () => () => {
      if (transitionTimerRef.current !== null) window.clearTimeout(transitionTimerRef.current)
      if (openingTimerRef.current !== null) window.clearTimeout(openingTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    function handleSystemBack(event: KeyboardEvent) {
      const canReturn = taskDay !== null || ['room', 'letter', 'calendar'].includes(screen)
      if (event.key === 'Escape' && canReturn) {
        event.preventDefault()
        window.history.back()
      }
    }

    window.addEventListener('keydown', handleSystemBack)
    return () => window.removeEventListener('keydown', handleSystemBack)
  }, [screen, taskDay])

  function navigateTo(nextScreen: Screen) {
    window.history.pushState(
      { adventScreen: nextScreen, taskDay: null } satisfies NavigationState,
      '',
      `${window.location.pathname}${window.location.search}#${nextScreen}`,
    )
    setTaskDay(null)
    if (nextScreen === 'room') {
      setVisibleRoomDialogueCharacters(0)
      setIsRoomPromptVisible(false)
    }
    setScreen(nextScreen)
  }

  function handleOpenDoor() {
    if (!promptVisible || isDoorOpening) return
    setIsDoorOpening(true)
    if (isDoorOpeningPreview) return

    transitionTimerRef.current = window.setTimeout(() => navigateTo('room'), 620)
  }

  function playRoomMusic() {
    const audio = roomMusicRef.current
    if (!audio || !isRoomMusicEnabled) return

    if (!audio.paused) return

    audio.volume = 0.28
    void audio.play().catch(() => undefined)
  }

  function toggleRoomMusic() {
    const audio = roomMusicRef.current
    if (!audio) return

    if (!audio.paused) {
      setIsRoomMusicEnabled(false)
      audio.pause()
      return
    }

    setIsRoomMusicEnabled(true)
    audio.volume = 0.28
    void audio.play().catch(() => undefined)
  }

  function handleSantaLaughEnded() {
    setIsSantaLaughPlaying(false)
    if (screen === 'room' || screen === 'letter') playRoomMusic()
  }

  function handleOpenEnvelope() {
    if (isEnvelopeOpening) return

    const backgroundAudio = roomMusicRef.current
    backgroundAudio?.pause()

    const laughAudio = santaClausLaughRef.current
    if (laughAudio) {
      laughAudio.currentTime = 0
      laughAudio.volume = 0.72
      setIsSantaLaughPlaying(true)
      void laughAudio.play().catch(() => {
        setIsSantaLaughPlaying(false)
        playRoomMusic()
      })
    }

    setIsEnvelopeOpening(true)
    transitionTimerRef.current = window.setTimeout(() => navigateTo('letter'), 520)
  }

  function handleOpenDay(day: number, button: HTMLButtonElement) {
    if (openingDay !== null) return
    const stage = stageRef.current
    if (!stage) return

    const stageBounds = stage.getBoundingClientRect()
    const pouchBounds = button.getBoundingClientRect()
    returnFocusDayRef.current = day
    setOpeningOffset({
      x: stageBounds.left + stageBounds.width / 2 - (pouchBounds.left + pouchBounds.width / 2),
      y: stageBounds.top + stageBounds.height / 2 - (pouchBounds.top + pouchBounds.height / 2),
    })
    setIsPouchOpening(false)
    setOpeningDay(day)
    openingTimerRef.current = window.setTimeout(() => {
      setIsPouchOpening(true)
      openingTimerRef.current = window.setTimeout(() => {
        window.history.pushState(
          { adventScreen: 'calendar', taskDay: day } satisfies NavigationState,
          '',
          `${window.location.pathname}${window.location.search}#day-${day}`,
        )
        setOpeningDay(null)
        setIsPouchOpening(false)
        setTaskDay(day)
        if (day === 1) writeFirstDayTaskOpened(calendarDate.year)
      }, POUCH_OPEN_DURATION)
    }, POUCH_PRESS_DURATION + POUCH_TRAVEL_DURATION)
  }

  function handleCompleteDay(day: number, response?: string) {
    const wasResponseSaved = response ? writeTaskResponse(calendarDate.year, day, response) : true
    const nextCompletedDays = [...new Set([...completedDays, day])].sort(
      (first, second) => first - second,
    )
    setCompletedDays(nextCompletedDays)
    const wasProgressSaved = writeCompletedDays(calendarDate.year, nextCompletedDays)
    setProgressNotice(
      wasProgressSaved && wasResponseSaved
        ? response
          ? 'Ответ сохранён. Задание выполнено.'
          : 'Прогресс сохранён на этом устройстве.'
        : 'Задание выполнено, но не удалось сохранить данные в этом браузере.',
    )

    if (day === 31) {
      window.history.replaceState(
        { adventScreen: 'finale', taskDay: null } satisfies NavigationState,
        '',
        `${window.location.pathname}${window.location.search}#finale`,
      )
      setTaskDay(null)
      setScreen('finale')
      return
    }

    window.history.back()
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!stageRef.current) return
    const bounds = stageRef.current.getBoundingClientRect()
    const xRatio = (event.clientX - bounds.left) / bounds.width - 0.5
    const yRatio = (event.clientY - bounds.top) / bounds.height - 0.5
    const motionRange = event.pointerType === 'touch' ? 3 : 7
    setMotion({ x: Math.round(xRatio * motionRange), y: Math.round(yRatio * motionRange) })
  }

  const greetingPhase =
    doorDialoguePhase === 'typingGreeting' ||
    doorDialoguePhase === 'readingGreeting' ||
    doorDialoguePhase === 'fadingGreeting'
  const invitationPhase =
    doorDialoguePhase === 'switchingPose' ||
    doorDialoguePhase === 'invitationPause' ||
    doorDialoguePhase === 'typingInvitation' ||
    doorDialoguePhase === 'waitingDoor'
  const dialogue = greetingPhase
    ? paimonDialogue.slice(0, visibleDoorDialogueCharacters)
    : doorDialoguePhase === 'waitingDoor'
      ? paimonInvitation
      : invitationPhase && doorDialoguePhase === 'typingInvitation'
        ? paimonInvitation.slice(0, visibleDoorDialogueCharacters)
        : ''
  const dialogueVisible =
    doorDialoguePhase === 'typingGreeting' ||
    doorDialoguePhase === 'readingGreeting' ||
    doorDialoguePhase === 'fadingGreeting' ||
    doorDialoguePhase === 'typingInvitation' ||
    doorDialoguePhase === 'waitingDoor'
  const isPaimonVisible = doorDialoguePhase !== 'entrance'
  const isInviting = invitationPhase
  const dialogueFading = doorDialoguePhase === 'fadingGreeting'
  const dialogueAnnouncement =
    doorDialoguePhase === 'readingGreeting'
      ? paimonDialogue
      : doorDialoguePhase === 'waitingDoor'
        ? paimonInvitation
        : ''
  const task =
    taskDay === demoTask.day
      ? demoTask
      : taskDay === photoTask.day
        ? photoTask
        : taskDay === musicTask.day
          ? musicTask
          : taskDay === quizTask.day
            ? quizTask
            : taskDay === artTask.day
              ? artTask
              : taskDay === windowTask.day
                ? windowTask
                : taskDay === storyTask.day
                  ? storyTask
                  : taskDay === traditionTask.day
                    ? traditionTask
                    : taskDay === artifactTask.day
                      ? artifactTask
                      : taskDay === musicalCipherTask.day
                        ? musicalCipherTask
                        : taskDay === newYearMysteryTask.day
                          ? newYearMysteryTask
                          : taskDay === secretIdentitiesTask.day
                            ? secretIdentitiesTask
                            : taskDay === winterPaletteTask.day
                              ? winterPaletteTask
                              : taskDay === winterCafeTask.day
                                ? winterCafeTask
                                : taskDay === parentCrosswordTask.day
                                  ? parentCrosswordTask
                                  : taskDay === newYearBannerTask.day
                                    ? newYearBannerTask
                                    : taskDay === teaPartyTask.day
                                      ? teaPartyTask
                                      : taskDay === nonexistentSongTask.day
                                        ? nonexistentSongTask
                                        : taskDay === worldBuilderTask.day
                                          ? worldBuilderTask
                                          : taskDay === winterPhotographyTask.day
                                            ? winterPhotographyTask
                                            : taskDay === teivatMovieNightTask.day
                                              ? teivatMovieNightTask
                                              : taskDay === alternateUniverseFanficTask.day
                                                ? alternateUniverseFanficTask
                                                : taskDay === newYearCosplayTask.day
                                                  ? newYearCosplayTask
                                                  : taskDay === musicalPortraitTask.day
                                                    ? musicalPortraitTask
                                                    : taskDay === letterFromFutureTask.day
                                                      ? letterFromFutureTask
                                                      : taskDay === storyCoverTask.day
                                                        ? storyCoverTask
                                                        : taskDay === threePortalsTask.day
                                                          ? threePortalsTask
                                                          : taskDay === truthOrFictionTask.day
                                                            ? truthOrFictionTask
                                                            : taskDay === miniatureHeroTask.day
                                                              ? miniatureHeroTask
                                                              : taskDay === happyMemoriesJarTask.day
                                                                ? happyMemoriesJarTask
                                                                : taskDay === finalDanceTask.day
                                                                  ? finalDanceTask
                                                                  : null

  return (
    <main className={styles.app}>
      <audio
        ref={roomMusicRef}
        src={roomMusic}
        loop
        preload="none"
        onPlay={() => setIsRoomMusicPlaying(true)}
        onPause={() => setIsRoomMusicPlaying(false)}
        aria-hidden="true"
      />
      <audio
        ref={santaClausLaughRef}
        src={santaClausLaugh}
        preload="metadata"
        onEnded={handleSantaLaughEnded}
        aria-hidden="true"
      />
      <div className={styles.atmosphere} aria-hidden="true" />
      <div
        ref={stageRef}
        className={styles.stage}
        onPointerMove={screen === 'finale' ? undefined : handlePointerMove}
        onPointerLeave={screen === 'finale' ? undefined : () => setMotion({ x: 0, y: 0 })}
      >
        {screen === 'closed' && (
          <section className={styles.closedState} aria-labelledby="closed-title">
            <h1 id="closed-title">Адвент-календарь откроется 1 декабря</h1>
            <p>Скоро начнётся месяц маленьких чудес.</p>
          </section>
        )}

        {screen === 'door' && (
          <DoorScene
            dialogue={dialogue}
            dialogueVisible={dialogueVisible}
            dialogueFading={dialogueFading}
            dialogueAnnouncement={dialogueAnnouncement}
            isPaimonVisible={isPaimonVisible}
            isHandleEnabled={promptVisible && !isDoorOpening}
            isOpening={isDoorOpening}
            isInviting={isInviting}
            motion={motion}
            onOpenDoor={handleOpenDoor}
          />
        )}

        {screen === 'room' && (
          <RoomScene
            motion={motion}
            isEnvelopeOpening={isEnvelopeOpening}
            isMusicPlaying={isRoomMusicPlaying}
            dialogue={isRoomPromptVisible
              ? envelopePrompt
              : ventiDialogue.slice(0, visibleRoomDialogueCharacters)}
            isDialogueComplete={
              isRoomPromptVisible || visibleRoomDialogueCharacters >= ventiDialogue.length
            }
            isPromptVisible={isRoomPromptVisible}
            onBack={() => window.history.back()}
            onOpenEnvelope={handleOpenEnvelope}
            onToggleMusic={toggleRoomMusic}
          />
        )}

        {screen === 'letter' && (
          <LetterScene
            motion={motion}
            onStartCalendar={() => navigateTo('calendar')}
          />
        )}

        {screen === 'calendar' && (
          <CalendarScene isOpening={openingDay !== null}>
            <CalendarGrid
              date={calendarDate}
              completedDays={completedDays}
              openingDay={openingDay}
              isPouchOpening={isPouchOpening}
              isTaskOpen={taskDay !== null}
              openingOffset={openingOffset}
              onOpenDay={handleOpenDay}
            />
            {progressNotice && (
              <p className={styles.progressNotice} role="status">
                {progressNotice}
              </p>
            )}
            {taskDay !== null && (
              <TaskWindow
                day={taskDay}
                task={task}
                isCompleted={completedDays.includes(taskDay)}
                onClose={() => window.history.back()}
                onComplete={handleCompleteDay}
              />
            )}
          </CalendarScene>
        )}

        {screen === 'finale' && <FinaleScene />}
      </div>
      {import.meta.env.DEV && !isFinalePreview && (
        <p className={styles.previewHint}>
          {isDoorOpeningPreview ? (
            <>Режим двери: нажми на ручку, чтобы оставить дверь открытой</>
          ) : (
            <>
              Предпросмотр дат: добавь <code>?previewDate=2026-12-01</code> или{' '}
              <code>?previewDate=2026-12-31</code>
            </>
          )}
        </p>
      )}
    </main>
  )
}
