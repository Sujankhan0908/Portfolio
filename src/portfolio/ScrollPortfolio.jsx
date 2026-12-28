import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Particles from './Particles.jsx'
import HeroPlane from './HeroPlane.jsx'
import { ABOUT, CHAPTERS, EXPERIENCE, PROFILE } from '../data/portfolio.js'

gsap.registerPlugin(ScrollTrigger)

// Track window pointer coordinates over the whole page so HTML never blocks 3D hover
function GlobalPointer() {
  const pointer = useThree((s) => s.pointer)
  useEffect(() => {
    const onMove = (e) => {
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      pointer.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2)
    }
    const onLeave = () => pointer.set(0, 0)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [pointer])
  return null
}

function ChapterContent({ chapter, onOpenGame, heroCardRef }) {
  if (chapter.id === 'hero') {
    return (
      <div className="hero-content" ref={heroCardRef}>
        <h1 className="sr-only">{PROFILE.name}</h1>
        <p className="hero-meta-row">
          <span className="hero-role">{PROFILE.title}</span>
          <span className="hero-sep" aria-hidden="true">·</span>
          <span className="hero-meta">{PROFILE.location}</span>
        </p>
        <div className="hero-actions">
          <a href="#about" className="btn btn-primary btn-sm">
            Explore work
          </a>
          {onOpenGame && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenGame}>
              Play plane game
            </button>
          )}
        </div>
        <p className="hero-hint">
          Scroll to reshape · Hold to pull · Release to burst
        </p>
      </div>
    )
  }

  if (chapter.id === 'about') {
    return (
      <div className="card">
        <span className="chapter-tag">{chapter.label}</span>
        <h2>About Me</h2>
        {ABOUT.paragraphs.map((p, idx) => (
          <p key={idx} className="body-text">
            {p}
          </p>
        ))}
        <div className="sub-section">
          <h3>Education</h3>
          <ul className="edu-list">
            {ABOUT.education.map((edu) => (
              <li key={edu.school}>
                <div className="edu-head">
                  {edu.url ? (
                    <a href={edu.url} target="_blank" rel="noreferrer" className="inline-link">
                      {edu.school}
                    </a>
                  ) : (
                    <strong>{edu.school}</strong>
                  )}
                  <span className="period">{edu.period}</span>
                </div>
                <p className="edu-degree">{edu.degree}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  if (chapter.project) {
    const proj = chapter.project
    return (
      <div className="card">
        <span className="chapter-tag">{chapter.label}</span>
        <h2>{proj.chapterTitle}</h2>
        <p className="body-text">{proj.description}</p>
        <ul className="tech-list" aria-label="Technologies used">
          {proj.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="card-actions">
          {proj.url ? (
            <a
              href={proj.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Try it live <span aria-hidden="true">↗</span>
            </a>
          ) : (
            <span className="status-badge">No live link yet</span>
          )}
        </div>
      </div>
    )
  }

  if (chapter.id === 'experience') {
    return (
      <div className="card card-wide">
        <span className="chapter-tag">{chapter.label}</span>
        <h2>Work Experience</h2>
        <div className="exp-list">
          {EXPERIENCE.map((job) => (
            <article key={job.company} className="exp-item">
              <div className="exp-head">
                <h3>
                  {job.url ? (
                    <a href={job.url} target="_blank" rel="noreferrer" className="inline-link">
                      {job.company}
                    </a>
                  ) : (
                    job.company
                  )}
                </h3>
                <span className="period">{job.period}</span>
              </div>
              <p className="exp-role">{job.role}</p>
              <ul>
                {job.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    )
  }

  // Contact chapter
  return (
    <div className="card">
      <span className="chapter-tag">{chapter.label}</span>
      <h2>Contact</h2>
      <p className="body-text">
        Feel free to reach out regarding internships, freelance work, collaborations, or
        creative 3D web projects.
      </p>
      <dl className="contact-list">
        <div>
          <dt>Email</dt>
          <dd>
            <a href={PROFILE.emailHref} className="inline-link">
              {PROFILE.email}
            </a>
          </dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            <a href={PROFILE.phoneHref} className="inline-link">
              {PROFILE.phone}
            </a>
          </dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>{PROFILE.location}</dd>
        </div>
      </dl>
      <div className="card-actions">
        <a href={PROFILE.emailHref} className="btn btn-primary">
          Email me
        </a>
        <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost">
          LinkedIn <span aria-hidden="true">↗</span>
        </a>
        <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn btn-ghost">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </div>
      <p className="copyright">{PROFILE.copyright}</p>
    </div>
  )
}

export default function ScrollPortfolio({ onOpenGame, skipIntro = false }) {
  const rootRef = useRef(null)
  const barRef = useRef(null)
  const headerRef = useRef(null)
  const heroCardRef = useRef(null)
  const heroBoundsRef = useRef({ navBottom: 72, cardTop: 600 })
  const heroLayoutRef = useRef(null)
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const introProgressRef = useRef(skipIntro || reducedMotion ? 1 : 0)
  const planeHotspotRef = useRef(null)
  const progressRef = useRef(0)
  const interactionRef = useRef({ holding: false, holdStart: 0, burstQueue: 0 })
  const [holding, setHolding] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [planeHovered, setPlaneHovered] = useState(false)

  // Measure actual navbar bottom and hero card top so SUJAN/KHAN fit strictly between them
  useEffect(() => {
    const measure = () => {
      const header = headerRef.current
      const card = heroCardRef.current
      const navBottom = header ? header.getBoundingClientRect().bottom : 72
      const winH = window.innerHeight || 768
      // Use card's settled bottom layout height so GSAP entrance transforms never distort fit
      const cardH = card ? card.offsetHeight : 138
      const padBottom = window.innerWidth <= 859 ? 16 : 22
      const cardTop = winH - padBottom - cardH
      heroBoundsRef.current = { navBottom, cardTop }
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (ro && headerRef.current) ro.observe(headerRef.current)
    if (ro && heroCardRef.current) ro.observe(heroCardRef.current)
    window.addEventListener('resize', measure)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure)
    }
    return () => {
      window.removeEventListener('resize', measure)
      if (ro) ro.disconnect()
    }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // GSAP ScrollTrigger for scroll progress, progress bar, and section reveals
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    const ctx = gsap.context(() => {
      const root = rootRef.current
      if (!root) return

      ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          progressRef.current = self.progress
          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${self.progress})`
          }
          const idx = Math.round(self.progress * (CHAPTERS.length - 1))
          setActiveIndex((prev) => (prev === idx ? prev : idx))
        },
      })

      const sections = gsap.utils.toArray('.chapter', root)
      sections.forEach((sec, idx) => {
        const inner = sec.querySelector('.chapter-inner')
        if (!inner) return
        if (reducedMotion) {
          gsap.set(inner, { opacity: 1, y: 0 })
          return
        }
        if (idx === 0) {
          // Hero card is visible immediately from frame 0
          gsap.set(inner, { opacity: 1, y: 0 })
        } else {
          gsap.fromTo(
            inner,
            { opacity: 0, y: 42 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: sec,
                start: 'top 76%',
                end: 'top 38%',
                scrub: 0.45,
              },
            }
          )
        }
      })
    }, rootRef)

    // Recalculate after fonts finish loading so heights match cleanly
    const refresh = () => ScrollTrigger.refresh()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refresh)
    }

    return () => ctx.revert()
  }, [reducedMotion])

  // Hold-to-pull, release-to-burst pointer handlers
  const startHold = useCallback(
    (e) => {
      if (reducedMotion) return
      if (e.target && e.target.closest('a, button, nav, input, textarea, [data-no-pull]')) return
      interactionRef.current.holding = true
      interactionRef.current.holdStart = performance.now()
      setHolding(true)
    },
    [reducedMotion]
  )

  const endHold = useCallback(() => {
    if (!interactionRef.current.holding) return
    const heldMs = performance.now() - interactionRef.current.holdStart
    const charge = Math.min(1.35, 0.72 + (heldMs / 900) * 0.63)
    interactionRef.current.holding = false
    interactionRef.current.burstQueue = charge
    setHolding(false)
  }, [])

  const startHoldButton = useCallback(() => {
    if (reducedMotion) return
    interactionRef.current.holding = true
    interactionRef.current.holdStart = performance.now()
    setHolding(true)
  }, [reducedMotion])

  useEffect(() => {
    window.addEventListener('pointerup', endHold)
    window.addEventListener('pointercancel', endHold)
    window.addEventListener('blur', endHold)
    return () => {
      window.removeEventListener('pointerup', endHold)
      window.removeEventListener('pointercancel', endHold)
      window.removeEventListener('blur', endHold)
    }
  }, [endHold])

  const scrollToChapter = (id) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
    }
  }

  return (
    <div
      className={`portfolio-shell${holding ? ' is-holding' : ''}`}
      onPointerDown={startHold}
      ref={rootRef}
    >
      <a href="#about" className="skip-link">
        Skip to content
      </a>

      {/* Fixed light sky-to-ivory backdrop + particle canvas */}
      <div className="sky-bg" aria-hidden="true">
        <Canvas
          camera={{ position: [0, 0, 8.2], fov: 44 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <AdaptiveDpr />
          <GlobalPointer />
          <Particles
            progressRef={progressRef}
            interactionRef={interactionRef}
            heroBoundsRef={heroBoundsRef}
            heroLayoutRef={heroLayoutRef}
            introProgressRef={introProgressRef}
          />
          {onOpenGame && (
            <HeroPlane
              heroLayoutRef={heroLayoutRef}
              introProgressRef={introProgressRef}
              progressRef={progressRef}
              hotspotRef={planeHotspotRef}
              skipIntro={skipIntro}
              reducedMotion={reducedMotion}
              hovered={planeHovered}
            />
          )}
        </Canvas>
      </div>

      {/* Interactive accessible hotspot synced to the circling 3D paper plane */}
      {onOpenGame && (
        <button
          ref={planeHotspotRef}
          type="button"
          className={`plane-hotspot${planeHovered ? ' is-hovered' : ''}`}
          data-no-pull
          onClick={onOpenGame}
          onMouseEnter={() => setPlaneHovered(true)}
          onMouseLeave={() => setPlaneHovered(false)}
          onFocus={() => setPlaneHovered(true)}
          onBlur={() => setPlaneHovered(false)}
          aria-label="Play Sky Islands game"
        >
          <span className="plane-tooltip">Play game</span>
        </button>
      )}

      {/* Top scroll progress bar */}
      <div className="scroll-progress" ref={barRef} aria-hidden="true" />

      {/* Minimal top header */}
      <header className="site-header" ref={headerRef} data-no-pull>
        <button
          type="button"
          className="brand"
          onClick={() => scrollToChapter('hero')}
          aria-label="Scroll to top"
        >
          <span className="brand-dot" aria-hidden="true" />
          <span>{PROFILE.shortName}</span>
        </button>

        <nav className="header-nav" aria-label="Portfolio sections">
          {CHAPTERS.slice(1).map((c, idx) => (
            <button
              key={c.id}
              type="button"
              className={`nav-link${activeIndex === idx + 1 ? ' is-active' : ''}`}
              onClick={() => scrollToChapter(c.id)}
              aria-current={activeIndex === idx + 1 ? 'true' : undefined}
            >
              {c.navLabel}
            </button>
          ))}
        </nav>

        {onOpenGame && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={onOpenGame}>
            Plane game
          </button>
        )}
      </header>

      {/* Right-edge chapter dots for quick navigation */}
      <nav className="chapter-dots" aria-label="Section progress" data-no-pull>
        {CHAPTERS.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            className={`dot${activeIndex === idx ? ' is-active' : ''}`}
            onClick={() => scrollToChapter(c.id)}
            aria-label={`Go to ${c.navLabel}`}
            aria-current={activeIndex === idx ? 'true' : undefined}
            title={c.navLabel}
          />
        ))}
      </nav>

      {/* Subtle interactive pull/burst hint (shown after hero; hero card already states it) */}
      {!reducedMotion && activeIndex > 0 && (
        <button
          type="button"
          className={`pulse-pill${holding ? ' is-holding' : ''}`}
          data-no-pull
          onPointerDown={startHoldButton}
          onPointerUp={endHold}
          onPointerLeave={endHold}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault()
              startHoldButton()
            }
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault()
              endHold()
            }
          }}
        >
          <span className="pulse-dot" aria-hidden="true" />
          {holding ? 'Pulling… release to burst' : 'Hold to pull · Release to burst'}
        </button>
      )}

      {/* Semantic HTML sections alternating left & right opposite the particle shape */}
      <main>
        {CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            id={chapter.id}
            className={`chapter align-${chapter.align}`}
          >
            <div className="chapter-inner">
              <ChapterContent
                chapter={chapter}
                onOpenGame={onOpenGame}
                heroCardRef={chapter.id === 'hero' ? heroCardRef : undefined}
              />
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
