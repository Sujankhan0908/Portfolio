// Zero-dependency procedural Web Audio helper (off by default)
class SkyAudio {
  constructor() {
    this.ctx = null
    this.enabled = false
    this.windGain = null
    this.windFilter = null
  }

  ensureContext() {
    if (this.ctx) return this.ctx
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    const ctx = new AudioCtx()
    this.ctx = ctx

    // Gentle filtered noise wind loop
    const bufferSize = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 340
    filter.Q.value = 0.7

    const gain = ctx.createGain()
    gain.gain.value = 0

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start()

    this.windFilter = filter
    this.windGain = gain
    return ctx
  }

  setEnabled(on) {
    this.enabled = on
    if (on) {
      const ctx = this.ensureContext()
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
    } else if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15)
    }
  }

  updateWind(speedRatio, paused) {
    if (!this.ctx || !this.windGain || !this.windFilter) return
    const now = this.ctx.currentTime
    const targetGain = !this.enabled || paused ? 0 : 0.015 + speedRatio * 0.032
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.12)
    this.windFilter.frequency.setTargetAtTime(280 + speedRatio * 460, now, 0.14)
  }

  playOrb(index = 0) {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const freqs = [523.25, 587.33, 659.25, 783.99, 880]
    const f = freqs[index % freqs.length]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.18)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.3)
  }

  playLand() {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    ;[392.0, 493.88, 587.33].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now + i * 0.06)
      gain.gain.setValueAtTime(0.001, now + i * 0.06)
      gain.gain.linearRampToValueAtTime(0.06, now + i * 0.06 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.65)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.06)
      osc.stop(now + i * 0.06 + 0.7)
    })
  }

  playFireworkPop() {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(220 + Math.random() * 140, now)
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.22)
    gain.gain.setValueAtTime(0.035, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.26)
  }
}

export const skyAudio = new SkyAudio()
