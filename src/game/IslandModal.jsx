import { useEffect, useRef } from 'react'
import { ABOUT, EXPERIENCE, PROFILE } from '../data/portfolio.js'

export default function IslandModal({ island, visitedCount, totalCount, onClose, onSkip }) {
  const cardRef = useRef(null)

  useEffect(() => {
    if (cardRef.current) cardRef.current.focus()
  }, [island])

  if (!island) return null

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="island-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-card modal-scroll" tabIndex={-1} ref={cardRef}>
        <div className="modal-top">
          <span className="chapter-tag">
            {island.label} · {visitedCount} of {totalCount} islands
          </span>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Take off and close card"
          >
            ×
          </button>
        </div>

        <h2 id="island-modal-title">{island.title}</h2>

        {island.kind === 'about' && (
          <>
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
          </>
        )}

        {island.kind === 'project' && island.project && (
          <>
            <p className="body-text">{island.project.description}</p>
            <ul className="tech-list" aria-label="Technologies used">
              {island.project.tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </>
        )}

        {island.kind === 'work' && (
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
        )}

        {island.kind === 'contact' && (
          <>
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
          </>
        )}

        <div className="card-actions">
          {island.kind === 'project' && island.project?.url && (
            <a
              href={island.project.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Try it live <span aria-hidden="true">↗</span>
            </a>
          )}
          {island.kind === 'project' && !island.project?.url && (
            <span className="status-badge">No live link yet</span>
          )}
          {island.kind === 'contact' && (
            <>
              <a href={PROFILE.emailHref} className="btn btn-primary">
                Email me
              </a>
              <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost">
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
              <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn btn-ghost">
                GitHub <span aria-hidden="true">↗</span>
              </a>
            </>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Take off
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSkip}>
            Portfolio →
          </button>
        </div>
      </div>
    </div>
  )
}
