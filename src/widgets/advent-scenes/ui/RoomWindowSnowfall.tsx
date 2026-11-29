import { useEffect, useRef } from 'react'
import windowMask from './window-mask.png'
import styles from './RoomWindowSnowfall.module.css'

const sceneWidth = 788
const sceneHeight = 1400
const flakeCount = 160

interface Snowflake {
  x: number
  y: number
  radius: number
  speed: number
  opacity: number
  phase: number
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function createSnowflake(): Snowflake {
  return {
    x: randomBetween(420, 730),
    y: randomBetween(0, 470),
    radius: randomBetween(0.5, 2.4),
    speed: randomBetween(13, 45),
    opacity: randomBetween(0.35, 0.95),
    phase: randomBetween(0, Math.PI * 2),
  }
}

export function RoomWindowSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = sceneWidth * pixelRatio
    canvas.height = sceneHeight * pixelRatio
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    const mask = new Image()
    mask.src = windowMask

    const flakes = Array.from({ length: flakeCount }, createSnowflake)
    let animationFrame = 0
    let lastTime = 0
    let isActive = true

    const draw = (time: number) => {
      if (!isActive) return

      const delta = lastTime === 0 ? 0 : Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      context.clearRect(0, 0, sceneWidth, sceneHeight)

      flakes.forEach((flake) => {
        flake.y += flake.speed * delta
        flake.x += Math.sin(time * 0.001 + flake.phase) * 8 * delta

        if (flake.y > 470) {
          flake.y = -8
          flake.x = randomBetween(420, 730)
        }

        context.fillStyle = `rgba(235, 247, 255, ${flake.opacity})`
        context.beginPath()
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
        context.fill()
      })

      if (mask.complete && mask.naturalWidth > 0) {
        context.globalCompositeOperation = 'destination-in'
        context.drawImage(mask, 0, 0, sceneWidth, sceneHeight)
        context.globalCompositeOperation = 'source-over'
      } else {
        context.clearRect(0, 0, sceneWidth, sceneHeight)
      }

      animationFrame = window.requestAnimationFrame(draw)
    }

    if (mask.complete && mask.naturalWidth > 0) {
      animationFrame = window.requestAnimationFrame(draw)
    } else {
      mask.onload = () => {
        animationFrame = window.requestAnimationFrame(draw)
      }
    }

    return () => {
      isActive = false
      window.cancelAnimationFrame(animationFrame)
      mask.onload = null
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      width={sceneWidth}
      height={sceneHeight}
      aria-hidden="true"
    />
  )
}
