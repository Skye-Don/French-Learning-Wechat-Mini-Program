/** 日期与时间格式化（统一按北京时间处理，与云端一致） */

const pad = (n) => (n < 10 ? '0' + n : '' + n)

/** 返回北京时间的 YYYY-MM-DD */
function beijingDate(input) {
  const d = input ? new Date(input) : new Date()
  const utc = d.getTime() + d.getTimezoneOffset() * 60000
  const bj = new Date(utc + 8 * 3600000)
  return `${bj.getFullYear()}-${pad(bj.getMonth() + 1)}-${pad(bj.getDate())}`
}

/** YYYY-MM-DD → 「11月23日」 */
function humanDate(dateStr) {
  if (!dateStr) return ''
  const [, m, d] = dateStr.split('-')
  return `${Number(m)}月${Number(d)}日`
}

/** 相对时间：「今天 / 昨天 / 3 天前」 */
function relativeDay(dateStr) {
  const today = beijingDate()
  if (dateStr === today) return '今天'
  const diff = Math.round((new Date(today) - new Date(dateStr)) / 86400000)
  if (diff === 1) return '昨天'
  if (diff > 1 && diff < 30) return `${diff} 天前`
  return humanDate(dateStr)
}

/** 生成最近 n 天的日期数组（含今天，升序） */
function recentDays(n) {
  const out = []
  const today = new Date(beijingDate() + 'T00:00:00')
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000)
    out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
  }
  return out
}

/** 月历网格：返回当月每天的状态数据 */
function monthGrid(year, month, markedDates) {
  const first = new Date(year, month - 1, 1)
  const daysInMonth = new Date(year, month, 0).getDate()
  const startWeekday = (first.getDay() + 6) % 7 // 周一为 0
  const cells = []
  for (let i = 0; i < startWeekday; i++) cells.push({ empty: true, key: 'e' + i })
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${pad(month)}-${pad(d)}`
    cells.push({
      key,
      day: d,
      marked: markedDates.indexOf(key) > -1,
      isToday: key === beijingDate(),
    })
  }
  return cells
}

/** 本周（周一起）的 7 天，返回 [{ date, day, label, isToday, marked }] */
function weekGrid(markedDates) {
  const today = beijingDate()
  const t = new Date(today + 'T00:00:00')
  const offset = (t.getDay() + 6) % 7 // 周一为 0
  const monday = new Date(t.getTime() - offset * 86400000)
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  const out = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getTime() + i * 86400000)
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    out.push({
      key,
      date: key,
      day: d.getDate(),
      label: labels[i],
      isToday: key === today,
      marked: (markedDates || []).indexOf(key) > -1,
      future: d.getTime() > new Date(today + 'T00:00:00').getTime(),
    })
  }
  return out
}

/** 两周之间的日期范围文案，如「11 月 23 – 29 日」 */
function weekRangeText(cells) {
  if (!cells || !cells.length) return ''
  const a = cells[0].date.split('-')
  const b = cells[cells.length - 1].date.split('-')
  if (a[1] === b[1]) return `${Number(a[1])} 月 ${Number(a[2])} – ${Number(b[2])} 日`
  return `${Number(a[1])}/${Number(a[2])} – ${Number(b[1])}/${Number(b[2])}`
}

module.exports = {
  beijingDate, humanDate, relativeDay, recentDays, monthGrid, weekGrid, weekRangeText, pad,
}
