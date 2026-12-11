<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none absolute inset-0 z-15 h-full w-full"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  theme: 'day' | 'night'
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let rafId = 0

interface Particle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
  phase: number
  speed: number
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let width = 0
  let height = 0
  const particles: Particle[] = []
  const count = 12
  let lastFrameTime = 0
  const FRAME_INTERVAL = 1000 / 15 // 降頻至 15fps 省電不發燙

  function resize() {
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = rect.width
    height = rect.height
    canvas.width = Math.max(1, Math.floor(width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function seed() {
    particles.length = 0
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * (width || 400),
        y: Math.random() * (height || 800),
        r: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.25,
        vy: props.theme === 'night' ? -(0.18 + Math.random() * 0.32) : 0.1 + Math.random() * 0.2,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025
      })
    }
  }

  resize()
  seed()
  window.addEventListener('resize', resize)

  function draw(now = 0) {
    if (!ctx) return
    if (document.hidden) {
      rafId = requestAnimationFrame(draw)
      return
    }
    if (now - lastFrameTime < FRAME_INTERVAL) {
      rafId = requestAnimationFrame(draw)
      return
    }
    lastFrameTime = now
    ctx.clearRect(0, 0, width, height)

    const isNight = props.theme === 'night'
    for (const p of particles) {
      p.phase += p.speed
      p.x += p.vx + Math.sin(p.phase) * 0.18
      p.y += p.vy

      if (p.y < -10) {
        p.y = height + 10
        p.x = Math.random() * width
      } else if (p.y > height + 10) {
        p.y = -10
        p.x = Math.random() * width
      }
      if (p.x < -10) p.x = width + 10
      if (p.x > width + 10) p.x = -10

      const pulse = 0.55 + Math.sin(p.phase * 1.4) * 0.45
      const a = p.alpha * pulse

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = isNight
        ? `rgba(255, 206, 108, ${a.toFixed(3)})`
        : `rgba(255, 250, 232, ${(a * 0.85).toFixed(3)})`
      ctx.fill()
    }

    rafId = requestAnimationFrame(draw)
  }

  rafId = requestAnimationFrame(draw)

  watch(
    () => props.theme,
    () => {
      seed()
    }
  )

  onBeforeUnmount(() => {
    cancelAnimationFrame(rafId)
    window.removeEventListener('resize', resize)
  })
})
</script>
