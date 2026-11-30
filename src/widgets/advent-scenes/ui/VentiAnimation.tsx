import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import spriteSheet from '../../../shared/assets/generated/venti/venti-idle-spritesheet.png'
import fallbackImage from '../../../shared/assets/generated/venti/venti-idle-first-frame.png'
import styles from './AdventScenes.module.css'

const FRAME_WIDTH = 295
const FRAME_HEIGHT = 408
const FRAME_COUNT = 9
const FRAME_DURATION = 220
const NEXT_CYCLE_MIN = 2000
const NEXT_CYCLE_RANGE = 2000

export function VentiAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const image = new Image()
    imageRef.current = image
    image.onload = () => setIsReady(true)
    image.onerror = () => console.error(`Не удалось загрузить спрайт-лист Венти: ${spriteSheet}`)
    image.src = spriteSheet

    return () => {
      image.onload = null
      image.onerror = null
      image.src = ''
      imageRef.current = null
    }
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncPreference = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', syncPreference)
    return () => preference.removeEventListener('change', syncPreference)
  }, [])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const image = imageRef.current
    if (!canvas || !context || !image || !isReady) return

    canvas.width = FRAME_WIDTH
    canvas.height = FRAME_HEIGHT
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    const draw = (frame: number) => {
      context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT)
      context.drawImage(
        image,
        (frame % 3) * FRAME_WIDTH,
        Math.floor(frame / 3) * FRAME_HEIGHT,
        FRAME_WIDTH,
        FRAME_HEIGHT,
        0,
        0,
        FRAME_WIDTH,
        FRAME_HEIGHT,
      )
    }

    let animationFrame = 0
    let cycleTimer = 0
    let animationStartedAt: number | null = null
    let currentFrame = -1

    const scheduleNextCycle = () => {
      window.clearTimeout(cycleTimer)
      if (reducedMotion || document.hidden) return
      cycleTimer = window.setTimeout(
        startAnimation,
        NEXT_CYCLE_MIN + Math.random() * NEXT_CYCLE_RANGE,
      )
    }

    const animate = (timestamp: number) => {
      if (document.hidden) return
      if (animationStartedAt === null) animationStartedAt = timestamp
      const frame = Math.floor((timestamp - animationStartedAt) / FRAME_DURATION)
      if (frame >= FRAME_COUNT) {
        draw(0)
        currentFrame = 0
        animationFrame = 0
        scheduleNextCycle()
        return
      }
      if (frame !== currentFrame) {
        draw(frame)
        currentFrame = frame
      }
      animationFrame = window.requestAnimationFrame(animate)
    }

    function startAnimation() {
      window.cancelAnimationFrame(animationFrame)
      animationStartedAt = null
      currentFrame = -1
      animationFrame = window.requestAnimationFrame(animate)
    }

    const resetCycle = () => {
      window.clearTimeout(cycleTimer)
      window.cancelAnimationFrame(animationFrame)
      animationStartedAt = null
      currentFrame = 0
      draw(0)
      if (!reducedMotion && !document.hidden) startAnimation()
    }

    draw(0)
    if (!reducedMotion && !document.hidden) startAnimation()
    document.addEventListener('visibilitychange', resetCycle)

    return () => {
      window.clearTimeout(cycleTimer)
      window.cancelAnimationFrame(animationFrame)
      document.removeEventListener('visibilitychange', resetCycle)
    }
  }, [isReady, reducedMotion])

  return (
    <>
      {!isReady && (
        <img className={styles.roomVenti} src={fallbackImage} alt="Венти сидит в кресле" />
      )}
      <canvas
        ref={canvasRef}
        className={`${styles.roomVenti} ${styles.roomVentiCanvas} ${isReady ? styles.roomVentiCanvasReady : ''}`}
        role="img"
        aria-label="Венти сидит в кресле"
      />
    </>
  )
}
