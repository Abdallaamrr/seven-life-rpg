import React, { useState } from 'react'
import { LockKeyhole, Sparkles, ZoomIn, ZoomOut } from 'lucide-react'
import { Row, State, balance, done } from './engine'
export function skillReady(s: State, a: Row, seen: string[] = []) {
  if (seen.includes(a.id) || a.bin) return false
  if (a.kind !== 'Skill') return done(a)
  return (
    balance(s, a.world) >= Number(a['xp required'] || 0) &&
    (a.deps || []).every((id) => {
      let parent = s.rows.find((b) => b.id === id)
      return parent && skillReady(s, parent, [...seen, a.id])
    })
  )
}
export default function SkillTree({ world, s, editing, edit, move, add }) {
  let [zoom, set] = useState(1),
    [offset, pan] = useState([0, 0]),
    [drag, start] = useState<any>(null),
    [delta, shift] = useState([0, 0])
  let nodes = s.rows.filter(
    (a) => !a.bin && a.world === world.id && a.kind === 'Skill',
  )
  let point = (a, i) => [
    (a.left ?? (i % 2) * 175 + 15) + (drag?.id === a.id ? delta[0] : 0),
    (a.top ?? Math.floor(i / 2) * 92 + 15) + (drag?.id === a.id ? delta[1] : 0),
  ]
  function begin(e, a?) {
    if (a && !editing) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    start({ x: e.clientX, y: e.clientY, id: a?.id })
    shift([0, 0])
  }
  return (
    <>
      <div className="tools">
        <button onClick={add}>+ Skill</button>
        {!!nodes.length && (
          <>
            <button
              title="Zoom out"
              onClick={() => set(Math.max(0.35, zoom - 0.15))}
            >
              <ZoomOut />
            </button>
            <button
              title="Zoom in"
              onClick={() => set(Math.min(2, zoom + 0.15))}
            >
              <ZoomIn />
            </button>
            <button
              onClick={() => {
                pan([0, 0])
                set(1)
              }}
            >
              Reset
            </button>
          </>
        )}
      </div>
      {!!nodes.length && (
        <div
          className="tree"
          onPointerDown={(e) => begin(e)}
          onPointerMove={(e) => {
            if (drag)
              shift([(e.clientX - drag.x) / zoom, (e.clientY - drag.y) / zoom])
          }}
          onPointerUp={(e) => {
            if (!drag) return
            let i = nodes.findIndex((a) => a.id === drag.id)
            if (i === -1) pan([offset[0] + delta[0], offset[1] + delta[1]])
            else if (Math.hypot(...delta) > 4) {
              let [left, top] = point(nodes[i], i)
              move({ ...nodes[i], left, top })
            } else edit(nodes[i])
            start(null)
            shift([0, 0])
          }}
          onPointerCancel={() => {
            start(null)
            shift([0, 0])
          }}
        >
          <div
            style={{
              transformOrigin: '0 0',
              transform:
                'scale(' +
                zoom +
                ') translate(' +
                (offset[0] + (drag?.id ? 0 : delta[0])) +
                'px,' +
                (offset[1] + (drag?.id ? 0 : delta[1])) +
                'px)',
            }}
          >
            <svg style={{ position: 'absolute', overflow: 'visible' }}>
              {nodes.map((a, i) =>
                a.deps?.map((id) => {
                  let j = nodes.findIndex((b) => b.id === id)
                  if (j < 0) return null
                  let [x, y] = point(a, i),
                    [u, v] = point(nodes[j], j)
                  return (
                    <line
                      key={a.id + id}
                      x1={x + 72}
                      y1={y + 25}
                      x2={u + 72}
                      y2={v + 25}
                      stroke={world.color}
                      strokeDasharray="4 3"
                    />
                  )
                }),
              )}
            </svg>
            {nodes.map((a, i) => {
              let [left, top] = point(a, i),
                ok = skillReady(s, a)
              return (
                <button
                  key={a.id}
                  style={{ left, top, borderColor: ok ? world.color : '' }}
                  onPointerDown={(e) => begin(e, a)}
                  onClick={(e) => {
                    if (!editing || !e.detail) edit(a)
                  }}
                >
                  {ok ? <Sparkles /> : <LockKeyhole />}
                  <span>
                    {a.icon} {a.title}
                    <small>
                      {ok
                        ? 'Unlocked'
                        : (a['xp required'] || 0) + ' XP • Locked'}
                    </small>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
