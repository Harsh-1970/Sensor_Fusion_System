import React, { useEffect, useRef } from 'react'

const AudioVisualizer = ({ isActive }) => {
  const canvasRef = useRef(null)
  const animationRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height
    const barCount = 32
    const barWidth = width / barCount
    const gap = 1.5

    const drawBars = () => {
      ctx.clearRect(0, 0, width, height)

      if (!isActive) {
        ctx.fillStyle = 'rgba(255,255,255,0.2)'
        ctx.font = '12px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('No Audio', width / 2, height / 2)
        animationRef.current = requestAnimationFrame(drawBars)
        return
      }

      for (let i = 0; i < barCount; i++) {
        // Random heights for visual effect
        const heightPercent = Math.random() * 0.7 + 0.15
        const barHeight = height * heightPercent
        const x = i * (barWidth + gap)
        const y = height - barHeight

        // White shades based on height
        const opacity = 0.2 + (barHeight / height) * 0.5
        ctx.fillStyle = `rgba(255,255,255,${opacity})`
        ctx.shadowBlur = 4
        ctx.shadowColor = `rgba(255,255,255,0.1)`
        ctx.fillRect(x, y, barWidth, barHeight)
      }

      animationRef.current = requestAnimationFrame(drawBars)
    }

    drawBars()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isActive])

  return (
    <div className="bg-[#0d0d0d] rounded-xl p-3 border border-white/5">
      <h3 className="text-white/40 text-sm font-medium mb-2">Audio</h3>
      <canvas
        ref={canvasRef}
        width={300}
        height={120}
        className="w-full rounded-lg bg-[#0d0d0d]"
      />
    </div>
  )
}

export default AudioVisualizer