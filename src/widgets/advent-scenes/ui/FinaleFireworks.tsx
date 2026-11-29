import { useEffect, useRef } from 'react'
import styles from './FinaleFireworks.module.css'

interface FireworkParticle {
  x: number
  y: number
  velocityX: number
  velocityY: number
  age: number
  lifetime: number
  size: number
  drag: number
  tailLength: number
  trail: Array<{ x: number; y: number }>
  twinklePhase: number
  twinkleRate: number
  color: string
  twinkles: boolean
  secondary: boolean
}

interface FireworkBurst {
  x: number
  y: number
  age: number
  lifetime: number
  flashColor: string
  particles: FireworkParticle[]
}

const fireworkColors = ['#FFD36A', '#FFF5D6', '#8CD5FF']
const fireworkTailColors: Record<string, [string, string]> = {
  '#FFD36A': ['rgba(255, 211, 106, 0)', 'rgba(255, 211, 106, 0.72)'],
  '#FFF5D6': ['rgba(255, 245, 214, 0)', 'rgba(255, 245, 214, 0.72)'],
  '#8CD5FF': ['rgba(140, 213, 255, 0)', 'rgba(140, 213, 255, 0.72)'],
}
const maximumBursts = 3

export function FinaleFireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motionPreference.matches) return

    let animationFrame = 0
    let lastFrame = 0
    let nextBurstAt = 0
    let width = 0
    let height = 0
    let bursts: FireworkBurst[] = []

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect()
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      width = bounds.width
      height = bounds.height
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    const resizeObserver = new ResizeObserver(resizeCanvas)
    resizeObserver.observe(canvas)
    resizeCanvas()

    const chooseBurstPosition = () => {
      let position = { x: width * 0.5, y: height * 0.07 }
      for (let attempt = 0; attempt < 20; attempt += 1) {
        position = {
          x: width * (0.34 + Math.random() * 0.3),
          y: height * (0.04 + Math.random() * 0.065),
        }
        const isSeparated = bursts.every(
          (burst) => Math.hypot(position.x - burst.x, position.y - burst.y) >= width * 0.13,
        )
        if (isSeparated) break
      }
      return position
    }

    const launchBurst = (centerX: number, centerY: number) => {
      const scale = width / 640
      const lifetime = 2.4 + Math.random() * 0.45
      const particleCount = 100 + Math.floor(Math.random() * 25)
      const secondaryCount = 12 + Math.floor(Math.random() * 5)
      const flashColor = fireworkColors[Math.floor(Math.random() * fireworkColors.length)] ?? '#FFD36A'
      const particles: FireworkParticle[] = []
      const baseSpeed = 92 * scale

      for (let index = 0; index < particleCount + secondaryCount; index += 1) {
        const secondary = index >= particleCount
        const count = secondary ? secondaryCount : particleCount
        const indexInRing = secondary ? index - particleCount : index
        const angularStep = (Math.PI * 2) / count
        const angle = indexInRing * angularStep + (Math.random() - 0.5) * angularStep * 0.18
        const speedVariation = 0.925 + Math.random() * 0.15
        const speed = baseSpeed * speedVariation * (secondary ? 0.48 : 1)
        const x = centerX
        const y = centerY

        particles.push({
          x,
          y,
          velocityX: Math.cos(angle) * speed,
          velocityY: Math.sin(angle) * speed,
          age: 0,
          lifetime: secondary ? 0.75 + Math.random() * 0.35 : lifetime,
          size: (secondary ? 0.22 + Math.random() * 0.13 : 0.3 + Math.random() * 0.3) * scale,
          drag: secondary ? 1.1 + Math.random() * 0.15 : 0.38 + Math.random() * 0.08,
          tailLength: (secondary ? 4 + Math.random() * 3 : 8 + Math.random() * 8) * scale,
          trail: [{ x, y }],
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleRate: 5 + Math.random() * 4,
          color: fireworkColors[Math.floor(Math.random() * fireworkColors.length)] ?? '#FFD36A',
          twinkles: secondary || Math.random() < 0.2,
          secondary,
        })
      }

      bursts.push({
        x: centerX,
        y: centerY,
        age: 0,
        lifetime,
        flashColor,
        particles,
      })
    }

    const clipToSky = () => {
      context.beginPath()
      context.moveTo(width * 0.28, 0)
      context.lineTo(width * 0.69, 0)
      context.lineTo(width * 0.69, height * 0.12)
      context.lineTo(width * 0.63, height * 0.2)
      context.lineTo(width * 0.34, height * 0.2)
      context.lineTo(width * 0.28, height * 0.12)
      context.closePath()
      context.clip()
    }

    const drawFlash = (burst: FireworkBurst) => {
      const scale = width / 640
      const flashDuration = 0.13
      if (burst.age >= flashDuration) return

      const progress = burst.age / flashDuration
      const radius = 5 * scale
      const flash = context.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, radius)
      flash.addColorStop(0, 'rgba(255, 255, 248, 0.88)')
      flash.addColorStop(0.18, burst.flashColor)
      flash.addColorStop(1, 'rgba(255, 218, 150, 0)')

      context.globalAlpha = 1 - progress
      context.fillStyle = flash
      context.shadowColor = burst.flashColor
      context.shadowBlur = 4 * scale
      context.beginPath()
      context.arc(burst.x, burst.y, radius, 0, Math.PI * 2)
      context.fill()
      context.shadowBlur = 0
    }

    const drawParticle = (particle: FireworkParticle) => {
      const progress = Math.min(particle.age / particle.lifetime, 1)
      const fade = Math.min(1, particle.age / 0.07) * (1 - progress) ** 1.35
      const twinkle = particle.twinkles
        ? 0.55 + 0.45 * (0.5 + Math.sin(particle.age * particle.twinkleRate + particle.twinklePhase) * 0.5)
        : 1
      const opacity = fade * twinkle
      const trailStart = particle.trail[0]
      const trailEnd = particle.trail[particle.trail.length - 1]
      const trailGradient = trailStart && trailEnd
        ? context.createLinearGradient(trailStart.x, trailStart.y, trailEnd.x, trailEnd.y)
        : particle.color
      if (typeof trailGradient !== 'string') {
        const [transparentColor, brightColor] = fireworkTailColors[particle.color] ?? fireworkTailColors['#FFD36A']!
        trailGradient.addColorStop(0, transparentColor)
        trailGradient.addColorStop(1, brightColor)
      }
      context.globalAlpha = opacity * (particle.secondary ? 0.45 : 0.68)
      context.strokeStyle = trailGradient
      context.lineWidth = Math.max(particle.size, 0.45)
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.shadowColor = particle.color
      context.shadowBlur = particle.secondary ? 1.5 : 2.5
      context.beginPath()
      particle.trail.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y)
        else context.lineTo(point.x, point.y)
      })
      context.stroke()

      context.globalAlpha = opacity
      context.fillStyle = particle.twinkles ? '#FFF5D6' : particle.color
      context.shadowColor = particle.color
      context.shadowBlur = particle.secondary ? 2 : 3
      context.beginPath()
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      context.fill()
      context.shadowBlur = 0
    }

    const draw = (timestamp: number) => {
      const deltaTime = lastFrame === 0 ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.04)
      lastFrame = timestamp
      context.clearRect(0, 0, width, height)

      if (timestamp >= nextBurstAt) {
        const availableSlots = maximumBursts - bursts.length
        if (availableSlots === 0) {
          nextBurstAt = timestamp + 250
        } else {
          const volleySize = Math.min(availableSlots, 2 + Math.floor(Math.random() * 2))
          for (let index = 0; index < volleySize; index += 1) {
            const position = chooseBurstPosition()
            launchBurst(position.x, position.y)
          }
          nextBurstAt = timestamp + 2000 + Math.random() * 2000
        }
      }

      context.save()
      clipToSky()

      for (const burst of bursts) {
        burst.age += deltaTime
        if (burst.age >= burst.lifetime) continue
        drawFlash(burst)

        for (const particle of burst.particles) {
          particle.age += deltaTime
          if (particle.age >= particle.lifetime) continue
          const damping = Math.exp(-particle.drag * deltaTime)
          particle.velocityX *= damping
          particle.velocityY = particle.velocityY * damping + (particle.secondary ? 4 : 8) * (width / 640) * deltaTime
          particle.x += particle.velocityX * deltaTime
          particle.y += particle.velocityY * deltaTime
          particle.trail.push({ x: particle.x, y: particle.y })
          while (
            particle.trail.length > 2 &&
            Math.hypot(
              particle.x - particle.trail[1]!.x,
              particle.y - particle.trail[1]!.y,
            ) > particle.tailLength
          ) {
            particle.trail.shift()
          }
          drawParticle(particle)
        }
      }
      bursts = bursts.filter((burst) => burst.age < burst.lifetime)

      context.restore()
      animationFrame = window.requestAnimationFrame(draw)
    }

    animationFrame = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(animationFrame)
      resizeObserver.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className={styles.fireworks} aria-hidden="true" />
}
