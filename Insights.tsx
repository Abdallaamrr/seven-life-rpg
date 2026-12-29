import React from 'react'
import { done } from './engine'
export default function Insights({ items, edit, write, commit }) {
  let entities = items.filter((a) => a.kind === 'Entity'),
    tasks = items.filter((a) =>
      ['Team task', 'Experiment', 'Deliverable'].includes(a.kind),
    ),
    invoices = items.filter((a) => a.kind === 'Invoice')
  let people = [
      ...new Set<string>(tasks.map((a) => a.assignee || 'Unassigned')),
    ],
    pos = (i) => [
      210 + 140 * Math.cos((2 * Math.PI * i) / entities.length),
      148 + 99 * Math.sin((2 * Math.PI * i) / entities.length),
    ]
  return (
    <>
      {entities.length > 0 && (
        <section className="card">
          <h3>Knowledge graph</h3>
          <p>
            Select a node to edit. Choose another entity as its linked parent to
            connect them.
          </p>
          <svg viewBox="0 0 420 300" width="100%" style={{ maxHeight: 340 }}>
            {entities.map((a, i) => {
              let j = entities.findIndex((b) => b.id === a.parent)
              if (j < 0) return null
              return (
                <line
                  key={a.id}
                  x1={pos(i)[0]}
                  y1={pos(i)[1]}
                  x2={pos(j)[0]}
                  y2={pos(j)[1]}
                  stroke="var(--gold)"
                  strokeWidth="2"
                />
              )
            })}
            {entities.map((a, i) => (
              <g
                key={a.id}
                onClick={() => edit(a)}
                tabIndex={0}
                role="button"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') edit(a)
                }}
                style={{ cursor: 'pointer' }}
                transform={'translate(' + pos(i).join(',') + ')'}
              >
                <circle r="24" fill="var(--panel)" stroke="var(--accent)" />
                <text fill="var(--gold)" textAnchor="middle" y="5">
                  {i + 1}
                </text>
                <text
                  fill="var(--text)"
                  fontSize="11"
                  y="39"
                  textAnchor="middle"
                >
                  {a.title.slice(0, 22)}
                </text>
              </g>
            ))}
          </svg>
        </section>
      )}
      {tasks.length > 0 && (
        <div className="card">
          <h3>Workload</h3>
          {people.map((person) => {
            let mine = tasks.filter(
                (a) => (a.assignee || 'Unassigned') === person,
              ),
              pending = mine.filter((a) => !done(a))
            return (
              <p key={person}>
                {person} · {pending.length} open of {mine.length} ·{' '}
                {pending.reduce((v, a) => v + Number(a.duration || 0), 0)}{' '}
                estimated minutes
                <meter value={mine.length - pending.length} max={mine.length} />
              </p>
            )
          })}
        </div>
      )}
      {invoices.length > 0 && (
        <section className="card">
          <h3>Outstanding invoices</h3>
          {invoices.map((a) => {
            let paid = items
              .filter(
                (b) =>
                  b.kind === 'Payment' &&
                  b.parent === a.id &&
                  b.currency === a.currency,
              )
              .reduce((v, b) => v + Math.round(b.amount * 100), 0)
            return (
              <div className="line" key={a.id}>
                <button onClick={() => edit(a)}>{a.title}</button>
                {((Math.round(a.amount * 100) - paid) / 100).toFixed(2)}{' '}
                {a.currency} due
                <meter value={paid} max={Math.round(a.amount * 100)} />
              </div>
            )
          })}
          <p>
            Only linked payments in the invoice currency reduce its balance.
          </p>
        </section>
      )}
    </>
  )
}
