import { ISLANDS, ORBS, WORLD_RADIUS } from './skyData.js'

const MAP_SIZE = 148
const MAP_R = 64

function worldToMap(x, z) {
  const scale = MAP_R / (WORLD_RADIUS + 8)
  return {
    left: MAP_SIZE / 2 + x * scale,
    top: MAP_SIZE / 2 + z * scale,
  }
}

export default function Minimap({
  visitedIds,
  collectedOrbIds,
  planeArrowRef,
  orbDotRefs,
  onFastTravel,
}) {
  return (
    <aside className="si-minimap" aria-label="Sky Islands map — click an island to fast travel">
      <div className="si-minimap-ring" aria-hidden="true" />
      <div className="si-minimap-inner" aria-hidden="true" />

      {/* Subtle orb blips */}
      {ORBS.map((orb) => {
        const pos = worldToMap(orb.x, orb.z)
        const taken = collectedOrbIds.includes(orb.id)
        return (
          <span
            key={orb.id}
            ref={(el) => {
              if (orbDotRefs?.current) orbDotRefs.current[orb.id] = el
            }}
            className={`si-map-orb${taken ? ' is-collected' : ''}`}
            style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
            aria-hidden="true"
          />
        )
      })}

      {/* Clickable fast-travel island dots */}
      {ISLANDS.map((island) => {
        const pos = worldToMap(island.x, island.z)
        const visited = visitedIds.includes(island.id)
        return (
          <button
            key={island.id}
            type="button"
            className={`si-map-island${visited ? ' is-visited' : ''}`}
            style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
            onClick={() => onFastTravel(island)}
            title={`Fast travel to ${island.label}`}
            aria-label={`Fast travel to ${island.label}${visited ? ' (visited)' : ''}`}
          >
            <span className="si-map-label">{island.label}</span>
          </button>
        )
      })}

      {/* Live player arrow (positioned directly in rAF/useFrame) */}
      <div className="si-map-player" ref={planeArrowRef} aria-hidden="true">
        <svg viewBox="0 0 18 18" width="16" height="16">
          <path d="M9 1 L15 16 L9 12.5 L3 16 Z" fill="#12324A" stroke="#F8F5EC" strokeWidth="1.5" />
        </svg>
      </div>

      <span className="si-map-caption">Click island to warp</span>
    </aside>
  )
}

export { worldToMap }
