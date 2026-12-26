function localParts(instant: Date, timeZone: string): Record<string, number> {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  return Object.fromEntries(
    formatter
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  )
}
function value(parts: Record<string, number>, key: string): number {
  const number = parts[key]
  if (number === undefined) throw new Error('Invalid local date')
  return number
}
function zonedInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  timeZone: string,
): Date {
  const wall = Date.UTC(year, month - 1, day, hour)
  let instant = wall
  // Resolve the offset at the target date, including a DST change since the source date.
  for (let attempt = 0; attempt < 3; attempt++) {
    const parts = localParts(new Date(instant), timeZone)
    const represented = Date.UTC(
      value(parts, 'year'),
      value(parts, 'month') - 1,
      value(parts, 'day'),
      value(parts, 'hour'),
      value(parts, 'minute'),
      value(parts, 'second'),
    )
    instant += wall - represented
  }
  return new Date(instant)
}
export function businessDayFollowUp(
  source: Date,
  days: number,
  timeZone: string,
): Date {
  if (!Number.isInteger(days) || days < 1 || days > 30)
    throw new Error('Invalid business-day delay')
  const parts = localParts(source, timeZone)
  const calendar = new Date(
    Date.UTC(
      value(parts, 'year'),
      value(parts, 'month') - 1,
      value(parts, 'day'),
      12,
    ),
  )
  while (days > 0) {
    calendar.setUTCDate(calendar.getUTCDate() + 1)
    if (calendar.getUTCDay() !== 0 && calendar.getUTCDay() !== 6) days--
  }
  return zonedInstant(
    calendar.getUTCFullYear(),
    calendar.getUTCMonth() + 1,
    calendar.getUTCDate(),
    9,
    timeZone,
  )
}
