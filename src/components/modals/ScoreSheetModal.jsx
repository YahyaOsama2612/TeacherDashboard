import { useCallback, useEffect, useMemo, useState } from 'react'
import portalApi from '../../api/portalApi'
import { Modal, ModalHeader, Spinner } from '../ui'

/* A student's score sheet for the teacher — the same sheet the student sees under Reports (Subjects | EXAM | Diagnose),
   read-only: every lesson with attendance, the lesson's quizzes (Quiz 1–2) and its extra homework (Quiz 3–4), mistakes.
   GET /api/teacher/students/:id/report/quizzes · /extra-homework · /report/exams · /report/diagnostic-exam */

const fmtShort = (d) => {
  if (!d) return ''
  const x = new Date(String(d).replace(' ', 'T'))
  return Number.isNaN(x.getTime()) ? '' : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const percentOf = (q) => (typeof q.score === 'number' && q.totalScore ? Math.round((q.score / q.totalScore) * 100) : null)
const isDone = (q) => q.status === 'attend' && typeof q.score === 'number'
const isPassed = (q) => isDone(q) && (typeof q.passScore !== 'number' || q.score >= q.passScore)
const mistakesOf = (q) => q.mistakesCount ?? (q.mistakes || []).length ?? 0
const NO_LESSON = '__no_lesson__'
const HW_PASS = 50
const hwState = (h) => (h.score != null ? (Number(h.score) >= HW_PASS ? 'pass' : 'fail') : h.missed ? 'missed' : h.status === 'assigned' ? 'todo' : 'submitted')
const list = (r) => { const d = r?.data; return Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : [] }

const CHIP = {
  pass: 'text-green-700 bg-green-50 border-green-200',
  fail: 'text-red-700 bg-red-50 border-red-200',
  todo: 'text-slate-500 bg-white border-slate-200 border-dashed',
  missed: 'text-slate-400 bg-slate-50 border-slate-200 border-dashed',
  sent: 'text-blue-700 bg-blue-50 border-blue-200',
}
const Chip = ({ tone, children, title, onClick }) => (
  <button type="button" onClick={onClick} title={title}
    className={`min-w-[54px] px-2 py-1 rounded-lg text-xs font-bold border hover:-translate-y-px transition-transform ${CHIP[tone]}`}>{children}</button>
)
const When = ({ children }) => <span className="block text-[10px] text-slate-400 font-semibold mt-0.5 whitespace-nowrap">{children}</span>

function Kpi({ label, value, sub, tone = '' }) {
  const color = tone === 'green' ? 'text-green-700' : tone === 'red' ? 'text-red-700' : tone === 'amber' ? 'text-amber-600' : 'text-slate-900'
  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-2xl font-extrabold leading-tight ${color}`}>{value}</p>
      <p className="text-[11px] text-slate-400 truncate">{sub}</p>
    </div>
  )
}
const Tab = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick}
    className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border ${on ? 'bg-math-red text-white border-math-red shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:border-math-red'}`}>{children}</button>
)

/* One quiz / homework, opened from its chip */
function Detail({ item, onClose }) {
  if (!item) return null
  const { quiz, hw } = item
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/40 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-5" role="dialog" aria-modal="true">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-400">{quiz ? quiz.lesson?.name || 'Quiz' : `Extra homework · ${hw.lessonName || ''}`}</p>
            <h4 className="text-lg font-extrabold text-slate-900">{quiz ? quiz.quizName : hw.title}</h4>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Close"><i className="fa-solid fa-xmark text-xl"></i></button>
        </div>
        {quiz ? (
          <div className="grid grid-cols-3 gap-2 mt-3 text-center">
            {[['Score', isDone(quiz) ? `${quiz.score}/${quiz.totalScore}` : '—'], ['Result', isDone(quiz) ? `${percentOf(quiz)}% · ${isPassed(quiz) ? 'passed' : 'below pass'}` : quiz.status === 'absent' ? 'Not solved' : 'In progress'], ['Mistakes', isDone(quiz) ? mistakesOf(quiz) : '—']].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 border border-slate-100 p-2"><p className="text-[10px] font-bold uppercase text-slate-400">{k}</p><p className="text-sm font-extrabold text-slate-800">{v}</p></div>
            ))}
          </div>
        ) : (
          <div className="mt-3 text-sm text-slate-700 space-y-1">
            <p>Status: <b>{{ pass: 'Passed', fail: 'Below 50%', missed: 'Missed — past the due date', todo: 'To do', submitted: 'Sent — waiting for the grade' }[hwState(hw)]}</b>{hw.score != null ? ` · ${hw.score}%` : ''}</p>
            {hw.dueDate && <p>Due {fmtShort(hw.dueDate)}{hw.submittedAt ? ` · sent ${fmtShort(hw.submittedAt)}` : ''}</p>}
            {hw.feedback && <p className="text-slate-600">“{hw.feedback}”</p>}
          </div>
        )}
        {quiz && isDone(quiz) && fmtShort(quiz.date) && <p className="text-xs text-slate-400 mt-2">Taken {fmtShort(quiz.date)}</p>}
        {quiz?.mistakes?.length > 0 && (
          <ol className="mt-4 space-y-3">
            {quiz.mistakes.map((m, i) => (
              <li key={m.questionId || i} className="rounded-xl border border-red-100 bg-red-50/40 p-3">
                <p className="text-[11px] font-bold text-red-700 mb-1">Mistake {i + 1}</p>
                {m.question && <p className="text-sm text-slate-800">{typeof m.question === 'string' ? m.question : m.question.question}</p>}
                {(m.image || m.question?.image) && <img src={m.image || m.question?.image} alt="" className="mt-1 max-h-56 rounded-lg border border-slate-200 bg-white" loading="lazy" />}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

function Subjects({ studentId }) {
  const [state, setState] = useState({ loading: true, error: '', rep: null, hw: [] })
  const [courseId, setCourseId] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(null)

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    Promise.all([
      portalApi.getStudentReport(studentId, 'quizzes', courseId),
      portalApi.getStudentExtraHomework(studentId).catch(() => null),
    ]).then(([rep, hw]) => {
      const payload = hw?.data?.data || hw?.data || {}
      const now = Date.now()
      const homework = (Array.isArray(payload.homework) ? payload.homework : []).map((h) => {
        const due = h.dueDate ? new Date(h.dueDate).getTime() : null
        return { ...h, missed: h.status === 'assigned' && due != null && due < now }
      })
      setState({ loading: false, error: '', rep: rep?.data || null, hw: homework })
    }).catch((e) => setState({ loading: false, error: e?.message || 'Could not load the sheet', rep: null, hw: [] }))
  }, [studentId, courseId])
  useEffect(() => { load() }, [load])

  const rep = state.rep
  const quizzes = useMemo(() => list({ data: rep }), [rep])
  const courses = rep?.courses || []
  const attendedList = useMemo(() => rep?.attendedLessons || [], [rep])
  const attendedIds = useMemo(() => new Set(attendedList.map((l) => l.id)), [attendedList])
  const q = search.trim().toLowerCase()
  const filtered = quizzes.filter((x) => !q || x.quizName?.toLowerCase().includes(q) || x.lesson?.name?.toLowerCase().includes(q))
  const filteredHw = state.hw.filter((h) => h.lessonId && (!courseId || h.courseId === courseId) && (!q || h.title?.toLowerCase().includes(q) || h.lessonName?.toLowerCase().includes(q)))

  const rows = useMemo(() => {
    const map = new Map()
    filtered.forEach((quiz) => {
      const key = quiz.lesson?.id || NO_LESSON
      if (!map.has(key)) map.set(key, { key, lesson: quiz.lesson, attended: false, quizzes: [], hw: [] })
      const row = map.get(key)
      row.attended = row.attended || Boolean(quiz.attendedLesson)
      row.quizzes.push(quiz)
    })
    filteredHw.forEach((h) => {
      if (!map.has(h.lessonId)) map.set(h.lessonId, { key: h.lessonId, lesson: { id: h.lessonId, name: h.lessonName || 'Lesson' }, attended: attendedIds.has(h.lessonId), quizzes: [], hw: [] })
      map.get(h.lessonId).hw.push(h)
    })
    attendedList.forEach((l) => {
      if (map.has(l.id) || (courseId && l.courseId !== courseId) || (q && !l.name?.toLowerCase().includes(q))) return
      map.set(l.id, { key: l.id, lesson: { id: l.id, name: l.name, description: l.description }, attended: true, quizzes: [], hw: [] })
    })
    return [...map.values()].sort((a, b) => (a.key === NO_LESSON ? 1 : b.key === NO_LESSON ? -1 : String(a.lesson?.name).localeCompare(String(b.lesson?.name), undefined, { numeric: true })))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizzes, state.hw, attendedList, courseId, search])

  const quizSlots = Math.max(2, ...rows.map((r) => r.quizzes.length))
  const hwSlots = Math.max(2, ...rows.map((r) => r.hw.length))
  const cols = quizSlots + hwSlots

  const stats = useMemo(() => {
    const lessonMap = new Map()
    quizzes.forEach((x) => { if (x.lesson?.id) lessonMap.set(x.lesson.id, lessonMap.get(x.lesson.id) || Boolean(x.attendedLesson)) })
    attendedList.forEach((l) => { if (!courseId || l.courseId === courseId) lessonMap.set(l.id, true) })
    const done = quizzes.filter(isDone)
    const pcts = done.map(percentOf).filter((v) => v !== null)
    return {
      lessons: lessonMap.size, attended: [...lessonMap.values()].filter(Boolean).length, total: quizzes.length, done: done.length,
      missed: quizzes.filter((x) => x.status === 'absent').length,
      avg: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null, below: done.filter((x) => !isPassed(x)).length,
    }
  }, [quizzes, attendedList, courseId])
  const attPct = stats.lessons ? Math.round((stats.attended / stats.lessons) * 100) : null
  const courseName = courses.find((c) => c.id === courseId)?.name
  const lessonRows = rows.filter((r) => r.key !== NO_LESSON)
  const otherRow = rows.find((r) => r.key === NO_LESSON)

  if (state.loading && !rep) return <Spinner label="Loading the score sheet…" />
  if (state.error && !rep) return <p className="text-sm text-red-600">{state.error}</p>

  const lessonRow = (row) => {
    const mistakes = row.quizzes.reduce((s, x) => s + mistakesOf(x), 0)
    const other = row.key === NO_LESSON
    return (
      <tr key={row.key} className="hover:bg-slate-50/60">
        <td className="px-4 py-3 border-b border-slate-100">
          {other ? <p className="font-semibold text-slate-500">Quizzes without a lesson</p> : <>
            <p className="font-semibold text-slate-800">{row.lesson.name}</p>
            {row.lesson.description && <p className="line-clamp-1 text-[11px] text-slate-400">{row.lesson.description}</p>}
          </>}
        </td>
        <td className="px-3 py-3 border-b border-slate-100 text-center text-xs font-semibold whitespace-nowrap">
          {other ? <span className="text-slate-300">—</span> : row.attended ? <span className="text-green-700">✓ Attended</span> : <span className="text-red-700">✕ Absent</span>}
        </td>
        {Array.from({ length: cols }, (_, i) => {
          const isHw = i >= quizSlots
          const quiz = !isHw ? row.quizzes[i] : null
          const hw = isHw ? row.hw[i - quizSlots] : null
          let cell = <span className="text-slate-300" title={isHw ? 'No extra homework on this lesson' : 'No quiz here'}>—</span>
          if (quiz) {
            const pct = percentOf(quiz)
            const tone = quiz.status === 'absent' ? 'missed' : isDone(quiz) ? (isPassed(quiz) ? 'pass' : 'fail') : 'todo'
            cell = <><Chip tone={tone} title={`${quiz.quizName} — click for details`} onClick={() => setOpen({ quiz })}>{quiz.status === 'absent' ? 'Missed' : isDone(quiz) ? `${pct ?? quiz.score}${pct !== null ? '%' : ''}` : 'To do'}</Chip>{isDone(quiz) && fmtShort(quiz.date) && <When>{fmtShort(quiz.date)}</When>}</>
          } else if (hw) {
            const st = hwState(hw)
            cell = <><Chip tone={st === 'pass' ? 'pass' : st === 'fail' ? 'fail' : st === 'submitted' ? 'sent' : st === 'missed' ? 'missed' : 'todo'} title={`Extra homework: ${hw.title}`} onClick={() => setOpen({ hw })}>
              {st === 'pass' || st === 'fail' ? `${hw.score}%` : st === 'missed' ? 'Missed' : st === 'submitted' ? 'Sent' : 'To do'}</Chip>
              <When>{st === 'todo' || st === 'missed' ? (hw.dueDate ? `due ${fmtShort(hw.dueDate)}` : 'H.W') : `H.W${hw.submittedAt ? ` · ${fmtShort(hw.submittedAt)}` : ''}`}</When></>
          }
          return <td key={i} className={`px-3 py-3 border-b border-slate-100 text-center ${i === quizSlots ? 'border-l border-l-slate-100' : ''}`}>{cell}</td>
        })}
        <td className="px-3 py-3 border-b border-slate-100 text-center"><span className={`text-sm font-bold ${mistakes ? 'text-red-700' : 'text-slate-300'}`}>{mistakes || '—'}</span></td>
      </tr>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Lessons" value={stats.lessons} sub={`${plural(stats.total, 'quiz', 'quizzes')} in total`} />
        <Kpi label="Attendance" value={attPct === null ? '—' : `${attPct}%`} sub={`${stats.attended} of ${stats.lessons} lessons attended`} tone={stats.lessons && stats.attended / stats.lessons >= 0.7 ? 'green' : 'amber'} />
        <Kpi label="Quizzes done" value={`${stats.done}/${stats.total}`} sub={`${stats.total - stats.done} still to do${stats.missed ? ` · ${stats.missed} missed` : ''}`} />
        <Kpi label="Average quiz score" value={stats.avg === null ? '—' : `${stats.avg}%`} sub={`${stats.below} below the pass mark`} tone={stats.avg === null ? '' : stats.below ? 'red' : 'green'} />
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <Tab on={!courseId} onClick={() => setCourseId('')}>All subjects</Tab>
          {courses.map((c) => <Tab key={c.id} on={courseId === c.id} onClick={() => setCourseId(c.id)}>{c.name}</Tab>)}
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search quiz or lesson" aria-label="Search quiz or lesson"
          className="lg:w-72 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-math-red" />
      </div>
      {rows.length ? (
        <>
          <section className={`bg-white rounded-2xl border border-slate-200 overflow-hidden ${state.loading ? 'opacity-60' : ''}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="text-left px-4 py-2.5 border-b border-slate-100 sm:min-w-[240px]">Lesson</th>
                    <th className="px-3 py-2.5 border-b border-slate-100">Attended</th>
                    {Array.from({ length: cols }, (_, i) => (
                      <th key={i} className={`px-3 py-2.5 border-b border-slate-100 whitespace-nowrap ${i === quizSlots ? 'border-l border-l-slate-200' : ''}`}>
                        Quiz {i + 1}{i >= quizSlots && <span className="block text-[9px] font-bold text-slate-400 normal-case tracking-normal">Extra H.W</span>}
                      </th>
                    ))}
                    <th className="px-3 py-2.5 border-b border-slate-100">Mistakes</th>
                  </tr>
                </thead>
                <tbody>
                  {lessonRows.length > 0 && <tr><td colSpan={cols + 3} className="bg-red-50/60 text-math-red text-[11.5px] font-extrabold uppercase tracking-wide px-4 py-2">{courseName || 'All subjects'} · {plural(lessonRows.length, 'lesson')}</td></tr>}
                  {lessonRows.map(lessonRow)}
                  {otherRow && <><tr><td colSpan={cols + 3} className="bg-red-50/60 text-math-red text-[11.5px] font-extrabold uppercase tracking-wide px-4 py-2">Other quizzes</td></tr>{lessonRow(otherRow)}</>}
                </tbody>
              </table>
            </div>
          </section>
          <p className="text-xs text-slate-400">Green = passed · red = below the pass mark · dashed = still to do · click a quiz for its date, score and mistakes. After a lesson's quizzes come its extra homework (H.W): Quiz 3 and Quiz 4.</p>
        </>
      ) : <p className="text-sm text-slate-400 text-center py-8">No lessons on this student's sheet yet.</p>}
      <Detail item={open} onClose={() => setOpen(null)} />
    </div>
  )
}

/* EXAM / Diagnose: one row per paper */
function Papers({ studentId, kind }) {
  const [state, setState] = useState({ loading: true, error: '', rows: [] })
  useEffect(() => {
    let alive = true
    portalApi.getStudentReport(studentId, kind === 'diagnostic' ? 'diagnostic-exam' : 'exams')
      .then((r) => alive && setState({ loading: false, error: '', rows: list(r) }))
      .catch((e) => alive && setState({ loading: false, error: e?.message || 'Could not load', rows: [] }))
    return () => { alive = false }
  }, [studentId, kind])
  if (state.loading) return <Spinner label="Loading…" />
  if (state.error) return <p className="text-sm text-red-600">{state.error}</p>
  const rows = state.rows.map((r) => ({ ...r, name: r.examName || r.diagnosticExamName || r.name || 'Untitled', mistakes: r.mistakesCount ?? (r.mistakes || []).length }))
  if (!rows.length) return <p className="text-sm text-slate-400 text-center py-8">No {kind === 'diagnostic' ? 'diagnostic tests' : 'exams'} yet.</p>
  return (
    <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {['Name', 'Status', 'Score', 'Mistakes', 'Date'].map((h) => <th key={h} className="text-left px-4 py-2.5 border-b border-slate-100">{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const done = r.status === 'attend' && typeof r.score === 'number'
              const pass = done && (typeof r.passScore !== 'number' || r.score >= r.passScore)
              return (
                <tr key={r.examId || r.diagnosticExamId || r.id} className="border-b border-slate-100">
                  <td className="px-4 py-2.5"><b className="text-slate-800">{r.name}</b>{r.courseName && <span className="block text-[11px] text-slate-400">{r.courseName}</span>}</td>
                  <td className="px-4 py-2.5 text-xs font-semibold">{done ? <span className="text-green-700">Taken</span> : r.status === 'waiting' ? <span className="text-amber-600">In progress</span> : <span className="text-slate-400">Not taken</span>}</td>
                  <td className="px-4 py-2.5">{done ? <Chip tone={pass ? 'pass' : 'fail'}>{r.score}{r.totalScore ? ` / ${r.totalScore}` : ''}</Chip> : '—'}</td>
                  <td className="px-4 py-2.5"><span className={done && r.mistakes ? 'text-red-700 font-bold' : 'text-slate-300'}>{done ? r.mistakes || '—' : '—'}</span></td>
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{done ? fmtShort(r.date) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function ScoreSheetModal({ student, onClose }) {
  const [tab, setTab] = useState('subjects')
  return (
    <Modal onClose={onClose} labelledBy="sheet-title" maxWidth="max-w-6xl">
      <ModalHeader id="sheet-title" title={`${student.name} — Score sheet`} icon="fa-solid fa-table-list"
        meta="Attendance and every quiz — when it was taken, the score and the mistakes" onClose={onClose} />
      <div className="p-4 sm:p-6 overflow-y-auto bg-slate-50/60 space-y-4">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1" role="tablist">
          {[['subjects', 'Subjects'], ['exams', 'EXAM'], ['diagnostic', 'Diagnose']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold ${tab === k ? 'bg-white text-math-red shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{l}</button>
          ))}
        </div>
        {tab === 'subjects' ? <Subjects studentId={student.id} /> : <Papers studentId={student.id} kind={tab === 'exams' ? 'exam' : 'diagnostic'} />}
      </div>
    </Modal>
  )
}
