import { DateTime } from 'luxon'
export function interval(a, zone) {
  const tz = a.zone || zone,
    day = DateTime.fromISO(a.date, { zone: tz })
  if (!day.isValid) throw Error('Invalid date or timezone')
  if (!a.time) return [+day, +day.plus({ days: 1 })]
  let start = DateTime.fromISO(a.date + 'T' + a.time, { zone: tz })
  let end = a.end
    ? DateTime.fromISO(a.date + 'T' + a.end, { zone: tz })
    : start.plus({ minutes: Number(a.duration) || 30 })
  if (
    !start.isValid ||
    !end.isValid ||
    start.toFormat('HH:mm') !== a.time ||
    (a.end && end.toFormat('HH:mm') !== a.end)
  )
    throw Error('Invalid local time or daylight-saving gap')
  if (end <= start) end = end.plus({ days: 1 })
  return [+start, +end]
}
export function conflicts(items, zone) {
  let result = [],
    active = []
  let ranges = items
    .filter(
      (a) =>
        a.date &&
        (a.time || a.kind === 'Event' || a.allDay) &&
        a.status !== 'Cancelled',
    )
    .map((a) => ({ a, t: interval(a, zone) }))
    .sort((a, b) => a.t[0] - b.t[0])
  for (let event of ranges) {
    active = active.filter((x) => x.t[1] > event.t[0])
    for (let x of active) result.push([x.a, event.a])
    active.push(event)
  }
  return result
}
export function nextDate(a) {
  let d = DateTime.fromISO(a.date, { zone: a.zone || 'UTC' })
  let next =
    a.repeat === 'month'
      ? d.plus({ months: 1 }).set({
          day: Math.min(a.anchor || d.day, d.plus({ months: 1 }).daysInMonth),
        })
      : a.repeat === 'year'
        ? d.plus({ years: 1 })
        : d.plus({ days: Number(a.repeat) })
  if (!next.isValid || next <= d) throw Error('Invalid recurrence')
  return next.toISODate()
}
