import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { BackButton } from '../../../shared/ui/back-button'
import roomBackgroundWithFireplace from '../../../shared/assets/generated/scene-02-room-fireplace-base-no-snow.jpg'
import ventiSpriteSheet from '../../../shared/assets/generated/venti/venti-idle-spritesheet.png'
import ventiFirstFrame from '../../../shared/assets/generated/venti/venti-idle-first-frame.png'
import finaleNewYearBackground from '../../../shared/assets/generated/finale-snowy-courtyard-background.jpg'
import finaleCharactersAnimation from '../../../shared/assets/generated/finale-characters-toast-animation.webp'
import finaleCharactersPoster from '../../../shared/assets/generated/finale-characters-toast-poster.png'
import finaleTableForeground from '../../../shared/assets/generated/finale-table-foreground.png'
import doorBackground from '../../../shared/assets/generated/scene-01-doorway-no-lanterns.jpg'
import doorBackgroundPlaceholder from '../../../shared/assets/generated/scene-01-doorway-loading-placeholder.jpg'
import doorOpeningBackground from '../../../shared/assets/generated/scene-01-door-opening-background-no-lanterns.png'
import doorSprite from '../../../shared/assets/generated/scene-01-door-sprite.png'
import handleSprite from '../../../shared/assets/generated/door-handle-sprite.png'
import doorCreak from '../../../shared/assets/generated/door-opening-sfx.mp3'
import paimonSprite from '../../../shared/assets/generated/paimon-sprite.png'
import speechFrame from '../../../shared/assets/generated/speech-frame.png'
import envelopeSprite from '../../../shared/assets/generated/envelope-sprite.png'
import letterBackground from '../../../shared/assets/generated/scene-03-letter-background.jpg'
import letterGifts from '../../../shared/assets/generated/letter-gifts.png'
import santaLetterFrame from './santa-letter-frame.png'
import goldStar from './gold-star.svg'
import snowflakePattern from '../../../shared/assets/generated/snowflake-pattern.svg'
import calendarBackground from '../../../shared/assets/generated/scene-04-calendar-lantern-bg.jpg'
import lanternPendulum from '../../../shared/assets/generated/lantern-pendulum.png'
import fireplaceFlame from '../../../shared/assets/generated/fireplace-flicker.gif'
import snowSparkles from '../../../shared/assets/generated/snow-sparkles-sprite.png'
import snowfallTile from '../../../shared/assets/generated/snowfall-tile.png'
import winterDoorMusic from '../../../shared/assets/generated/top-flow-christmas-spirit.mp3'
import finaleMusic from '../../../shared/assets/generated/deck-the-halls-b.mp3'
import calendarMusic from '../../../shared/assets/generated/twin-musicom-canon-and-variation.mp3'
import { RoomWindowSnowfall } from './RoomWindowSnowfall'
import { FinaleFireworks } from './FinaleFireworks'
import { PaimonAnimation } from './PaimonAnimation'
import { VentiAnimation } from './VentiAnimation'
import styles from './AdventScenes.module.css'

const treeLightPositions = [
  { x: 55, y: 8, delay: -0.2, duration: 2.3 },
  { x: 36, y: 16, delay: -1.4, duration: 2.8 },
  { x: 74, y: 17, delay: -2.1, duration: 2.1 },
  { x: 26, y: 27, delay: -0.8, duration: 3.1 },
  { x: 52, y: 30, delay: -2.5, duration: 2.5 },
  { x: 84, y: 29, delay: -1.7, duration: 2.7 },
  { x: 18, y: 40, delay: -2.8, duration: 2.4 },
  { x: 44, y: 43, delay: -0.5, duration: 3.2 },
  { x: 69, y: 44, delay: -1.2, duration: 2.2 },
  { x: 92, y: 45, delay: -2.3, duration: 2.9 },
  { x: 10, y: 57, delay: -1.9, duration: 2.6 },
  { x: 34, y: 59, delay: -0.9, duration: 2.1 },
  { x: 58, y: 60, delay: -2.6, duration: 3.3 },
  { x: 82, y: 63, delay: -0.3, duration: 2.5 },
  { x: 23, y: 74, delay: -2.2, duration: 2.8 },
  { x: 49, y: 77, delay: -1.1, duration: 2.4 },
  { x: 73, y: 80, delay: -2.9, duration: 3 },
  { x: 93, y: 82, delay: -0.7, duration: 2.3 },
]

const finaleGreetingLines = [
  'С наступающим Новым годом!',
  'Пусть он принесёт новые приключения,',
  'яркие встречи и исполнение',
  'самых заветных желаний!',
] as const

function preloadImages(sources: string[]) {
  for (const src of sources) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = src
  }
}

export interface ParallaxOffset {
  x: number
  y: number
}

interface SceneMotionProps {
  motion: ParallaxOffset
}

interface DoorSceneProps extends SceneMotionProps {
  dialogue: string
  dialogueVisible: boolean
  dialogueFading: boolean
  dialogueAnnouncement: string
  isPaimonVisible: boolean
  isInviting: boolean
  isHandleEnabled: boolean
  isOpening: boolean
  onOpenDoor: () => void
}

export function DoorScene({
  dialogue,
  dialogueAnnouncement,
  dialogueFading,
  dialogueVisible,
  isInviting,
  isPaimonVisible,
  isHandleEnabled,
  isOpening,
  motion,
  onOpenDoor,
}: DoorSceneProps) {
  const musicRef = useRef<HTMLAudioElement>(null)
  const doorCreakRef = useRef<HTMLAudioElement>(null)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [welcomeComplete, setWelcomeComplete] = useState(false)
  const [isDoorBackgroundReady, setIsDoorBackgroundReady] = useState(false)
  const [isDoorImageReady, setIsDoorImageReady] = useState(false)
  const [isHandleImageReady, setIsHandleImageReady] = useState(false)
  const isDoorSceneReady = isDoorBackgroundReady && isDoorImageReady
  const isDoorInteractiveReady = isDoorSceneReady && isHandleImageReady

  const handlePaimonAnimationComplete = useCallback(() => {
    setWelcomeComplete(true)
  }, [])

  const handlePaimonPointerEnter = useCallback(() => {
    if (!isInviting && welcomeComplete) setWelcomeComplete(false)
  }, [isInviting, welcomeComplete])

  useEffect(() => {
    if (!isHandleEnabled) return

    const audio = musicRef.current
    if (!audio) return

    let isMounted = true
    const timer = window.setTimeout(() => {
      audio.volume = 0.28
      void audio.play().then(
        () => {
          if (isMounted) setMusicPlaying(true)
        },
        () => {
          if (isMounted) setMusicPlaying(false)
        },
      )
    }, 500)

    return () => {
      isMounted = false
      window.clearTimeout(timer)
      audio.pause()
      audio.currentTime = 0
    }
  }, [isHandleEnabled])

  useEffect(() => {
    if (!isHandleEnabled) return

    preloadImages([doorOpeningBackground, roomBackgroundWithFireplace, ventiFirstFrame, ventiSpriteSheet])
  }, [isHandleEnabled])

  function toggleMusic() {
    const audio = musicRef.current
    if (!audio) return

    if (audio.paused) {
      void audio.play().then(
        () => setMusicPlaying(true),
        () => setMusicPlaying(false),
      )
      return
    }

    audio.pause()
    setMusicPlaying(false)
  }

  function handleDoorClick() {
    const audio = doorCreakRef.current
    if (audio) {
      audio.currentTime = 0
      audio.volume = 0.48
      void audio.play().catch(() => undefined)
    }

    onOpenDoor()
  }

  return (
    <div
      className={`${styles.scene} ${isOpening ? styles.doorSceneOpening : ''} ${isDoorSceneReady ? styles.doorBackgroundLoaded : ''}`}
      style={getMotionStyle(motion)}
    >
      <audio ref={musicRef} src={winterDoorMusic} loop preload="none" aria-hidden="true" />
      <audio ref={doorCreakRef} src={doorCreak} preload="none" aria-hidden="true" />
      <img
        className={`${styles.background} ${styles.staticBackground} ${styles.doorBackgroundPlaceholder}`}
        src={doorBackgroundPlaceholder}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
      />
      <img
        className={`${styles.background} ${styles.staticBackground} ${styles.doorBackground} ${isDoorSceneReady ? styles.doorBackgroundReady : ''}`}
        src={doorBackground}
        alt=""
        decoding="async"
        fetchPriority="high"
        onLoad={() => setIsDoorBackgroundReady(true)}
      />
      {isOpening && (
        <img
          className={`${styles.background} ${styles.staticBackground} ${styles.doorOpeningBackground} ${styles.doorOpeningBackgroundVisible}`}
          src={doorOpeningBackground}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
        />
      )}
      <span
        className={`${styles.lanternShade} ${styles.leftLanternShade}`}
        aria-hidden="true"
      />
      <span
        className={`${styles.lanternShade} ${styles.rightLanternShade}`}
        aria-hidden="true"
      />
      <span
        className={`${styles.lanternGlow} ${styles.leftLanternGlow}`}
        aria-hidden="true"
      />
      <span
        className={`${styles.lanternGlow} ${styles.rightLanternGlow}`}
        aria-hidden="true"
      />
      <img className={`${styles.doorLantern} ${styles.leftDoorLantern}`} src={lanternPendulum} alt="" aria-hidden="true" fetchPriority="low" />
      <img className={`${styles.doorLantern} ${styles.rightDoorLantern}`} src={lanternPendulum} alt="" aria-hidden="true" fetchPriority="low" />
      <div className={`${styles.doorAssembly} ${isOpening ? styles.doorOpening : ''}`}>
        <img
          className={`${styles.door} ${isDoorSceneReady ? styles.doorReady : ''}`}
          src={doorSprite}
          alt=""
          decoding="async"
          fetchPriority="high"
          onLoad={() => setIsDoorImageReady(true)}
        />
        <button
          className={`${styles.handleButton} ${isDoorInteractiveReady ? styles.handleVisible : ''} ${isHandleEnabled && isDoorInteractiveReady ? styles.handleEnabled : ''}`}
          type="button"
          aria-label="Нажми на ручку двери"
          disabled={!isHandleEnabled || !isDoorInteractiveReady}
          onClick={handleDoorClick}
        >
          <img
            className={`${styles.handle} ${isOpening ? styles.handleTurning : ''}`}
            src={handleSprite}
            alt=""
            decoding="async"
            fetchPriority="high"
            onLoad={() => setIsHandleImageReady(true)}
          />
        </button>
      </div>
      <div
        className={`${styles.outdoorSnowfall} ${styles.outdoorSnowfallFar} ${isOpening ? styles.outdoorSnowfallMasked : ''}`}
        aria-hidden="true"
      >
        <div
          className={`${styles.fallingSnow} ${styles.snowfallFar}`}
          style={{ backgroundImage: `url(${snowfallTile})` }}
        />
      </div>
      {!isOpening && isPaimonVisible && (
        <PaimonAnimation
          animation={isInviting ? 'pointing' : welcomeComplete ? 'idle' : 'welcome'}
          visible
          onAnimationComplete={handlePaimonAnimationComplete}
          onPointerEnter={handlePaimonPointerEnter}
        />
      )}
      <div
        className={`${styles.outdoorSnowfall} ${styles.outdoorSnowfallNear} ${isOpening ? styles.outdoorSnowfallMasked : ''}`}
        aria-hidden="true"
      >
        <div
          className={`${styles.fallingSnow} ${styles.snowfallNear}`}
          style={{ backgroundImage: `url(${snowfallTile})` }}
        />
      </div>
      {!isOpening && (
        <section
          className={`${styles.speech} ${dialogueVisible ? styles.speechVisible : ''} ${dialogueFading ? styles.speechFading : ''}`}
          aria-label="Реплика Паймон"
          aria-hidden={!dialogueVisible}
        >
          <img className={styles.speechFrame} src={speechFrame} alt="" aria-hidden="true" fetchPriority="low" />
          <p aria-hidden="true">
            <span className={styles.speechText}>
              {Array.from(dialogue).map((character, index) => (
                <span className={styles.speechCharacter} key={`${index}-${character}`}>
                  {character}
                </span>
              ))}
            </span>
          </p>
          <span className={styles.srOnly} aria-live="polite">
            {dialogueAnnouncement}
          </span>
        </section>
      )}
      <img className={styles.sparkles} src={snowSparkles} alt="" aria-hidden="true" fetchPriority="low" />
      <button
        className={`${styles.musicToggle} ${musicPlaying ? styles.musicPlaying : ''}`}
        type="button"
        aria-label={musicPlaying ? 'Выключить новогоднюю музыку' : 'Включить новогоднюю музыку'}
        aria-pressed={musicPlaying}
        onClick={toggleMusic}
      >
        ♫
      </button>
      <div className={styles.doorTransitionCurtain} aria-hidden="true" />
    </div>
  )
}

interface RoomSceneProps extends SceneMotionProps {
  dialogue: string
  isDialogueComplete: boolean
  isEnvelopeOpening: boolean
  isMusicPlaying: boolean
  isPromptVisible: boolean
  onBack: () => void
  onOpenEnvelope: () => void
  onToggleMusic: () => void
}

export function RoomScene({
  motion,
  dialogue,
  isDialogueComplete,
  isEnvelopeOpening,
  isMusicPlaying,
  isPromptVisible,
  onBack,
  onOpenEnvelope,
  onToggleMusic,
}: RoomSceneProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadImages([letterBackground, santaLetterFrame, letterGifts])
    }, 900)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className={`${styles.scene} ${styles.roomReveal}`} style={getMotionStyle(motion)}>
      <img className={`${styles.background} ${styles.staticBackground}`} src={roomBackgroundWithFireplace} alt="" fetchPriority="high" />
      <RoomWindowSnowfall />
      <span className={`${styles.roomCandleGlow} ${styles.roomCandleGlowLeft}`} aria-hidden="true" />
      <span className={`${styles.roomCandleGlow} ${styles.roomCandleGlowRight}`} aria-hidden="true" />
      <div className={styles.treeLights} aria-hidden="true">
        {treeLightPositions.map(({ x, y, delay, duration }, index) => (
          <span
            className={styles.treeLight}
            key={index}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
            }}
          />
        ))}
      </div>
      <div className={styles.roomFireplaceFlame} aria-hidden="true" />
      <BackButton onClick={onBack} />
      <button
        className={`${styles.musicToggle} ${styles.roomMusicToggle} ${isMusicPlaying ? styles.musicPlaying : ''}`}
        type="button"
        aria-label={isMusicPlaying ? 'Выключить новогоднюю музыку' : 'Включить новогоднюю музыку'}
        aria-pressed={isMusicPlaying}
        onClick={onToggleMusic}
      >
        ♫
      </button>
      <VentiAnimation />
      {dialogue.length > 0 && (
        <section
          className={styles.roomDialogue}
          aria-label={isPromptVisible ? 'Подсказка Венти' : 'Реплика Венти'}
        >
          <img className={styles.speechFrame} src={speechFrame} alt="" aria-hidden="true" fetchPriority="low" />
          <p aria-hidden="true">
            <span className={styles.roomDialogueText}>{dialogue}</span>
          </p>
          <span className={styles.srOnly} aria-live="polite">
            {isDialogueComplete ? dialogue : ''}
          </span>
        </section>
      )}
      <button
        className={`${styles.envelopeButton} ${isPromptVisible ? styles.envelopePromptVisible : ''} ${isEnvelopeOpening ? styles.envelopeOpening : ''}`}
        type="button"
        aria-label="Открыть письмо в конверте"
        disabled={!isPromptVisible || isEnvelopeOpening}
        onClick={onOpenEnvelope}
      >
        <img className={styles.envelope} src={envelopeSprite} alt="" />
        <span className={styles.envelopeShimmer} aria-hidden="true" />
      </button>
      <img className={styles.sparkles} src={snowSparkles} alt="" aria-hidden="true" fetchPriority="low" />
      <div className={styles.roomTransitionCurtain} aria-hidden="true" />
    </div>
  )
}

interface LetterSceneProps extends SceneMotionProps {
  onStartCalendar: () => void
}

export function LetterScene({ motion, onStartCalendar }: LetterSceneProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadImages([
        calendarBackground,
        lanternPendulum,
        fireplaceFlame,
        paimonSprite,
        snowSparkles,
        snowfallTile,
      ])
    }, 900)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className={`${styles.scene} ${styles.letterScene}`} style={getMotionStyle(motion)}>
      <img className={styles.background} src={letterBackground} alt="" fetchPriority="high" />
      <div
        className={`${styles.fallingSnow} ${styles.snowfallFar}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      <article className={styles.letterCard}>
        <svg className={styles.letterOrnament} viewBox="0 0 500 800" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="#a77d32" strokeWidth="2">
            <rect x="16" y="16" width="468" height="768" rx="30" />
            <rect x="22" y="22" width="456" height="756" rx="26" opacity="0.48" />
            <path d="M38 132V58Q38 38 58 38H132M50 91V66Q50 50 66 50H91" />
            <path d="M368 38H442Q462 38 462 58V132M409 50H434Q450 50 450 66V91" />
            <path d="M38 668V742Q38 762 58 762H132M50 709V734Q50 750 66 750H91" />
            <path d="M368 762H442Q462 762 462 742V668M409 750H434Q450 750 450 734V709" />
            <path d="M42 104c25-5 32-22 34-47 5 25 22 32 47 34-25 5-32 22-34 47-5-25-22-32-47-34Z" />
            <path d="M458 104c-25-5-32-22-34-47-5 25-22 32-47 34 25 5 32 22 34 47 5-25 22-32 47-34Z" />
            <path d="M42 696c25 5 32 22 34 47 5-25 22-32 47-34-25-5-32-22-34-47-5 25-22 32-47 34Z" />
            <path d="M458 696c-25 5-32 22-34 47-5-25-22-32-47-34 25-5 32-22 34-47 5 25 22 32 47 34Z" />
            <path d="M250 24v25m0 702v25M24 400h25m402 0h25" />
            <circle cx="250" cy="38" r="6" />
            <circle cx="250" cy="762" r="6" />
            <circle cx="38" cy="400" r="6" />
            <circle cx="462" cy="400" r="6" />
          </g>
          <g fill="#b18a43">
            <path d="m250 58 5 12 12 5-12 5-5 12-5-12-12-5 12-5z" />
            <path d="m250 708 5 12 12 5-12 5-5 12-5-12-12-5 12-5z" />
            <circle cx="93" cy="93" r="3" />
            <circle cx="407" cy="93" r="3" />
            <circle cx="93" cy="707" r="3" />
            <circle cx="407" cy="707" r="3" />
          </g>
        </svg>
        <div className={styles.letterCopy}>
          <p className={styles.letterGreeting}>Дорогой друг!</p>
          <p>
            Декабрь уже стучится в дверь, и каждый день приближает нас к самому волшебному
            празднику года. Чтобы ожидание было ярким и нескучным, я приготовил для тебя сюрпризы,
            загадки и головоломки.
          </p>
          <p>Ты уже догадался? Это адвент-календарь — целый месяц маленьких чудес!</p>
          <p>Ну что, начнём?</p>
          <p className={styles.signature}>Твой Дед Мороз</p>
        </div>
        <img
          className={styles.giftIllustration}
          src={letterGifts}
          alt="Новогодние подарки в сине-золотых коробках"
        />
        <button className={styles.startButton} type="button" onClick={onStartCalendar}>
          <span
            className={`${styles.startButtonSnowflakes} ${styles.startButtonSnowflakesLeft}`}
            aria-hidden="true"
          >
            <img src={snowflakePattern} alt="" />
            <img src={snowflakePattern} alt="" />
          </span>
          <img className={styles.startButtonStar} src={goldStar} alt="" aria-hidden="true" />
          <span>Давай начнём</span>
          <img className={styles.startButtonStar} src={goldStar} alt="" aria-hidden="true" />
          <span
            className={`${styles.startButtonSnowflakes} ${styles.startButtonSnowflakesRight}`}
            aria-hidden="true"
          >
            <img src={snowflakePattern} alt="" />
            <img src={snowflakePattern} alt="" />
          </span>
        </button>
      </article>
      <img className={styles.letterFrame} src={santaLetterFrame} alt="" aria-hidden="true" />
      <div
        className={`${styles.fallingSnow} ${styles.snowfallNear} ${styles.letterSnowfallNear}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      <img className={styles.sparkles} src={snowSparkles} alt="" aria-hidden="true" fetchPriority="low" />
    </div>
  )
}

interface CalendarSceneProps {
  children: ReactNode
  isOpening: boolean
}

export function CalendarScene({ children, isOpening }: CalendarSceneProps) {
  const musicRef = useRef<HTMLAudioElement>(null)
  const [isMusicPlaying, setIsMusicPlaying] = useState(false)

  useEffect(() => {
    const audio = musicRef.current
    if (!audio) return

    const timer = window.setTimeout(() => {
      audio.volume = 0.28
      void audio.play().then(
        () => setIsMusicPlaying(true),
        () => setIsMusicPlaying(false),
      )
    }, 1200)

    return () => {
      window.clearTimeout(timer)
      audio.pause()
      audio.currentTime = 0
    }
  }, [])

  function toggleMusic() {
    const audio = musicRef.current
    if (!audio) return

    if (!audio.paused) {
      audio.pause()
      setIsMusicPlaying(false)
      return
    }

    audio.volume = 0.28
    void audio.play().then(
      () => setIsMusicPlaying(true),
      () => setIsMusicPlaying(false),
    )
  }

  return (
    <div className={`${styles.scene} ${isOpening ? styles.calendarOpening : ''}`}>
      <audio ref={musicRef} src={calendarMusic} loop preload="none" aria-hidden="true" />
      <img
        className={`${styles.background} ${styles.calendarBackground}`}
        src={calendarBackground}
        alt=""
        fetchPriority="high"
      />
      <div className={styles.fireplaceGlow} aria-hidden="true" />
      <img className={styles.fireplaceFlame} src={fireplaceFlame} alt="" aria-hidden="true" fetchPriority="low" />
      <div className={styles.calendarOrnament} aria-hidden="true" />
      <div className={`${styles.calendarLanternGlow} ${styles.calendarLanternGlowLeft}`} aria-hidden="true" />
      <div className={`${styles.calendarLanternGlow} ${styles.calendarLanternGlowRight}`} aria-hidden="true" />
      <div className={`${styles.calendarLanternGlow} ${styles.calendarLanternGlowWindow}`} aria-hidden="true" />
      <img className={styles.calendarLanternSprite} src={lanternPendulum} alt="" aria-hidden="true" fetchPriority="low" />
      <img className={styles.calendarLanternSpriteRight} src={lanternPendulum} alt="" aria-hidden="true" fetchPriority="low" />
      <img className={styles.calendarLanternSpriteWindow} src={lanternPendulum} alt="" aria-hidden="true" fetchPriority="low" />
      <div
        className={`${styles.fallingSnow} ${styles.snowfallFar} ${styles.calendarSnowfall} ${styles.calendarSnowfallFar}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      <div
        className={`${styles.fallingSnow} ${styles.snowfallNear} ${styles.calendarSnowfall} ${styles.calendarSnowfallNear}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      {isOpening && <div className={styles.calendarTransitionBackdrop} aria-hidden="true" />}
      {children}
      <img className={styles.calendarPaimon} src={paimonSprite} alt="Паймон сопровождает календарь" fetchPriority="low" />
      <img className={styles.sparkles} src={snowSparkles} alt="" aria-hidden="true" fetchPriority="low" />
      <button
        className={`${styles.musicToggle} ${styles.calendarMusicToggle} ${isMusicPlaying ? styles.musicPlaying : ''}`}
        type="button"
        aria-label={isMusicPlaying ? 'Выключить музыку календаря' : 'Включить музыку календаря'}
        aria-pressed={isMusicPlaying}
        onClick={toggleMusic}
      >
        ♫
      </button>
    </div>
  )
}

export function FinaleScene() {
  const musicRef = useRef<HTMLAudioElement>(null)
  const [isMusicPlaying, setIsMusicPlaying] = useState(false)
  const [isBackgroundReady, setIsBackgroundReady] = useState(false)
  const [isForegroundReady, setIsForegroundReady] = useState(false)
  const [isCharacterPosterReady, setIsCharacterPosterReady] = useState(false)
  const [isCharacterAnimationReady, setIsCharacterAnimationReady] = useState(false)
  const isFinaleArtworkReady = isBackgroundReady && isForegroundReady

  useEffect(() => {
    const audio = musicRef.current
    if (!audio || !isFinaleArtworkReady) return

    const timer = window.setTimeout(() => {
      audio.volume = 0.28
      void audio.play().then(
        () => setIsMusicPlaying(true),
        () => setIsMusicPlaying(false),
      )
    }, 1200)

    return () => {
      window.clearTimeout(timer)
      audio.pause()
      audio.currentTime = 0
    }
  }, [isFinaleArtworkReady])

  function toggleMusic() {
    const audio = musicRef.current
    if (!audio) return

    if (!audio.paused) {
      audio.pause()
      setIsMusicPlaying(false)
      return
    }

    audio.volume = 0.28
    void audio.play().then(
      () => setIsMusicPlaying(true),
      () => setIsMusicPlaying(false),
    )
  }

  const greetingLines = finaleGreetingLines.map((line) => (
    <span className={styles.finaleGreetingLine} key={line} aria-hidden="true">
      {line}
    </span>
  ))

  return (
    <div className={`${styles.scene} ${styles.finale}`}>
      <audio ref={musicRef} src={finaleMusic} loop preload="none" aria-hidden="true" />
      <img
        className={`${styles.finaleArtwork} ${isBackgroundReady ? styles.finaleArtworkReady : ''}`}
        src={finaleNewYearBackground}
        alt="Новогодний заснеженный двор с украшенной ёлкой"
        fetchPriority="high"
        onLoad={() => setIsBackgroundReady(true)}
      />
      <FinaleFireworks />
      <div
        className={`${styles.fallingSnow} ${styles.snowfallFar}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      <div className={`${styles.finaleCharacters} ${isCharacterPosterReady ? styles.finaleCharactersReady : ''}`} aria-hidden="true">
        <img
          className={styles.finaleCharactersPoster}
          src={finaleCharactersPoster}
          alt=""
          fetchPriority="low"
          onLoad={() => setIsCharacterPosterReady(true)}
        />
        <picture className={`${styles.finaleCharactersAnimation} ${isCharacterAnimationReady ? styles.finaleCharactersAnimationReady : ''}`}>
          <source media="(prefers-reduced-motion: reduce)" srcSet={finaleCharactersPoster} />
          <source type="image/webp" srcSet={finaleCharactersAnimation} />
          <img
            src={finaleCharactersPoster}
            alt=""
            fetchPriority="low"
            onLoad={() => setIsCharacterAnimationReady(true)}
          />
        </picture>
      </div>
      <img
        className={`${styles.finaleForeground} ${isFinaleArtworkReady ? styles.finaleForegroundReady : ''}`}
        src={finaleTableForeground}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        onLoad={() => setIsForegroundReady(true)}
      />
      <p
        className={`${styles.finaleGreeting} ${isFinaleArtworkReady ? styles.finaleGreetingVisible : ''}`}
        aria-label={finaleGreetingLines.join(' ')}
      >
        {greetingLines}
      </p>
      <div
        className={`${styles.fallingSnow} ${styles.snowfallNear}`}
        style={{ backgroundImage: `url(${snowfallTile})` }}
        aria-hidden="true"
      />
      <button
        className={`${styles.musicToggle} ${isMusicPlaying ? styles.musicPlaying : ''}`}
        type="button"
        aria-label={isMusicPlaying ? 'Выключить музыку на финальном экране' : 'Включить музыку на финальном экране'}
        aria-pressed={isMusicPlaying}
        onClick={toggleMusic}
      >
        ♫
      </button>
    </div>
  )
}

function getMotionStyle(motion: ParallaxOffset): CSSProperties {
  return {
    '--motion-x': `${motion.x}px`,
    '--motion-y': `${motion.y}px`,
  } as CSSProperties
}
