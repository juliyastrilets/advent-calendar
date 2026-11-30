import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import styles from './PaimonAnimation.module.css'
import idleSheet from '../../../shared/assets/generated/paimon/idle-sheet.png'
import welcomeSheet from '../../../shared/assets/generated/paimon/welcome-sheet.png'
import pointingSheet from '../../../shared/assets/generated/paimon/pointing-sheet.png'
import fallbackImage from '../../../shared/assets/generated/paimon-sprite.png'

type PaimonAnimationState = 'idle' | 'welcome' | 'pointing'

interface PaimonAnimationProps {
  animation: PaimonAnimationState
  visible: boolean
  className?: string
  onAnimationComplete?: (animation: 'welcome') => void
  onPointerEnter?: () => void
}

const FRAME_WIDTH = 320
const FRAME_HEIGHT = 480
const FRAME_RATE = 12
const IDLE_SEQUENCE = [
  ...[0, 1, 2, 3, 4, 5].flatMap((frame) => [frame, frame, frame]),
  6, 7, 8, 9,
  ...[10, 11, 12, 13, 14, 15].flatMap((frame) => [frame, frame, frame]),
]

const ANIMATIONS: Record<PaimonAnimationState, { frames: number; loop: boolean; sequence?: number[] }> = {
  idle: { frames: 16, loop: true, sequence: IDLE_SEQUENCE },
  welcome: { frames: 8, loop: false },
  pointing: { frames: 8, loop: false },
}

const ANIMATION_SHEETS: Record<PaimonAnimationState, string> = {
  idle: idleSheet,
  welcome: welcomeSheet,
  pointing: pointingSheet,
}

export function PaimonAnimation({ animation, className, onAnimationComplete, onPointerEnter, visible }: PaimonAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sheetImagesRef = useRef<Partial<Record<PaimonAnimationState, HTMLImageElement>>>({})
  const [loadedAnimation, setLoadedAnimation] = useState<PaimonAnimationState | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)
  const isReady = loadedAnimation === animation

  useEffect(() => {
    let mounted = true
    const cachedImage = sheetImagesRef.current[animation]
    const canReuseCachedImage = cachedImage && (!cachedImage.complete || cachedImage.naturalWidth > 0)
    const image = canReuseCachedImage ? cachedImage : new Image()
    sheetImagesRef.current[animation] = image
    image.fetchPriority = 'low'

    if (image.complete && image.naturalWidth > 0) {
      setLoadedAnimation(animation)
    } else {
      setLoadedAnimation(null)
      image.onload = () => {
        if (mounted) setLoadedAnimation(animation)
      }
      image.onerror = () => {
        console.error(`Не удалось загрузить кадры Паймон: ${image.src}`)
      }
      if (!canReuseCachedImage) image.src = ANIMATION_SHEETS[animation]
    }

    return () => {
      mounted = false
      image.onload = null
      image.onerror = null
    }
  }, [animation])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncPreference = () => setReducedMotion(preference.matches)
    syncPreference()
    preference.addEventListener('change', syncPreference)
    return () => preference.removeEventListener('change', syncPreference)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const config = ANIMATIONS[animation]
    if (!canvas || !context || !isReady || !visible) return

    const image = sheetImagesRef.current[animation]
    if (!image) return
    const deviceScale = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(FRAME_WIDTH * deviceScale)
    canvas.height = Math.round(FRAME_HEIGHT * deviceScale)
    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    const sequence = config.sequence ?? Array.from({ length: config.frames }, (_, frame) => frame)
    const shouldAnimate = !reducedMotion
    const frameDuration = 1000 / FRAME_RATE
    let framePosition = 0
    let frameStartedAt: number | null = null
    let requestId = 0
    let completionSent = false

    const draw = (frame: number) => {
      context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT)
      context.drawImage(
        image,
        (frame % 4) * FRAME_WIDTH,
        Math.floor(frame / 4) * FRAME_HEIGHT,
        FRAME_WIDTH,
        FRAME_HEIGHT,
        0,
        0,
        FRAME_WIDTH,
        FRAME_HEIGHT,
      )
    }

    const complete = () => {
      if (completionSent || animation === 'idle' || animation === 'pointing') return
      completionSent = true
      onAnimationComplete?.('welcome')
    }

    const paintFrame = (timestamp: number) => {
      if (document.hidden) return
      if (frameStartedAt === null) frameStartedAt = timestamp
      if (shouldAnimate && timestamp - frameStartedAt >= frameDuration) {
        const elapsedFrames = Math.floor((timestamp - frameStartedAt) / frameDuration)
        frameStartedAt += elapsedFrames * frameDuration
        framePosition += elapsedFrames
        if (config.loop) framePosition %= sequence.length
        else if (framePosition >= sequence.length) {
          framePosition = sequence.length - 1
          draw(sequence[framePosition])
          complete()
          return
        }
        draw(sequence[sequence[framePosition]])
      }
      requestId = window.requestAnimationFrame(paintFrame)
    }

    const firstFrame = reducedMotion && !config.loop ? sequence[sequence.length - 1] : sequence[0]
    draw(firstFrame)
    if (reducedMotion) framePosition = sequence.length - 1
    if (shouldAnimate) requestId = window.requestAnimationFrame(paintFrame)
    else complete()

    const resume = () => {
      window.cancelAnimationFrame(requestId)
      frameStartedAt = null
      draw(sequence[Math.min(framePosition, sequence.length - 1)])
      if (!document.hidden && shouldAnimate) requestId = window.requestAnimationFrame(paintFrame)
    }
    document.addEventListener('visibilitychange', resume)

    return () => {
      window.cancelAnimationFrame(requestId)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [animation, isReady, onAnimationComplete, reducedMotion, visible])

  const style = { '--paimon-visible': visible ? 1 : 0 } as CSSProperties
  return (
    <div className={`${styles.character} ${className ?? ''}`} style={style} aria-hidden="true" onPointerEnter={onPointerEnter}>
      {!isReady && <img className={styles.fallback} src={fallbackImage} alt="" fetchPriority="low" />}
      <canvas ref={canvasRef} className={`${styles.canvas} ${isReady ? styles.canvasReady : ''}`} />
    </div>
  )
}
