import { useEffect, useMemo, useState } from 'react'
import { studentRatingsApi } from '../../api/sessionsApi'
import { portalApi } from '../../api/portalApi'
import { useTeacherData } from '../../context/TeacherDataContext'
import { fmtDate, fmtTime, plural } from '../../lib/format'
import { Avatar, Modal, ModalHeader, Spinner } from '../ui'

/* The teacher marks every student who JOINED a session present or absent and gives 1–5 stars and a comment (all required;
   the server says how long the comment must be). A student who never pressed Join isn't marked or rated: they're listed
   apart as "didn't join". RateStudentsForm is used by the required window (can't be closed) and by "Rate students". */

const ATT = {
  present: { label: 'Present', cls: 'bg-green-50 text-green-700 border-green-200' },
  absent: { label: 'Absent', cls: 'bg-red-50 text-red-700 border-red-200' },
  not_marked: { label: 'Not marked', cls: 'bg-gray-50 text-gray-500 border-gray-200' },
}
const STAR_WORDS = ['', 'Needs a lot of help', 'Below expectations', 'Okay', 'Good', 'Excellent']

function StarPicker({ value, onChange, name }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label={`Stars for ${name}`} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n === 1 ? '' : 's'}`}
          onClick={() => onChange(n)} onMouseEnter={() => setHover(n)}
          className={`text-xl leading-none transition-transform hover:scale-110 ${shown >= n ? 'text-yellow-400' : 'text-gray-300'}`}>
          <i className={shown >= n ? 'fa-solid fa-star' : 'fa-regular fa-star'}></i>
        </button>
      ))}
      <span className="ml-2 text-xs font-semibold text-gray-500 min-w-[9rem]">{shown ? STAR_WORDS[shown] : 'Choose 1–5 stars'}</span>
    </div>
  )
}

const marked = (a) => a === 'present' || a === 'absent'

/** Attendance + stars (+ an optional comment) for every student; onSaved(result) after a save. */
export function RateStudentsForm({ session: given, minComment = 0, onSaved, footerNote, saveLabel = 'Save ratings' }) {
  // only students who joined (an older backend sends everyone without the flag)
  const session = useMemo(() => ({ ...given, students: (given.students || []).filter((st) => st.joined !== false) }), [given])
  const notJoined = given.notJoined || (given.students || []).filter((st) => st.joined === false)
  const [draft, setDraft] = useState(() => Object.fromEntries(session.students.map((st) => [st.id, {
    stars: st.rating?.stars || 0, comment: st.rating?.comment || '', attendance: marked(st.attendance) ? st.attendance : '',
  }])))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tried, setTried] = useState(false)
  // any change clears the "fill everything in" message (each card still shows what it's missing)
  const set = (id, patch) => { setError(''); setDraft((d) => ({ ...d, [id]: { ...d[id], ...patch } })) }
  const commentOk = (id) => !minComment || (draft[id]?.comment || '').trim().length >= minComment
  const done = (id) => marked(draft[id]?.attendance) && draft[id]?.stars >= 1 && commentOk(id)
  const doneCount = session.students.filter((st) => done(st.id)).length
  const all = doneCount === session.students.length

  const save = async () => {
    setTried(true)
    if (!all) { setError(`Mark every student present or absent and give each 1–5 stars${minComment ? ` and a comment of at least ${minComment} characters` : ''}.`); return }
    setSaving(true)
    setError('')
    try {
      // attendance first (only what changed): marking present takes a live session from the student's balance, as on the attendance page
      const changed = session.students.filter((st) => draft[st.id].attendance !== st.attendance).map((st) => ({ studentId: st.id, status: draft[st.id].attendance }))
      if (changed.length) await portalApi.saveAttendance(session.id, changed)
      const res = await studentRatingsApi.save(session.id, session.students.map((st) => ({ studentId: st.id, stars: draft[st.id].stars, comment: draft[st.id].comment.trim() })))
      onSaved?.(res?.data)
    } catch (e) {
      setError(e?.message || 'Could not save the ratings — try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="p-4 sm:p-6 overflow-y-auto space-y-3">
        {notJoined.length > 0 && (
          <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-600">
            <p className="font-bold text-gray-700"><i className="fa-solid fa-user-slash mr-1.5 text-gray-400"></i>Didn&apos;t join — not marked or rated</p>
            <p className="mt-1">{notJoined.map((st) => st.name).join(', ')}</p>
          </div>
        )}
        {session.students.length === 0 && <p className="text-sm text-gray-500 text-center py-4">Nobody joined this session, so there&apos;s no one to rate.</p>}
        {session.students.map((st) => {
          const d = draft[st.id] || { stars: 0, comment: '' }
          const short = (d.comment || '').trim().length
          const missing = tried && !done(st.id)
          const noAtt = tried && !marked(d.attendance)
          return (
            <div key={st.id} className={`rounded-2xl border p-4 ${missing ? 'border-red-300 bg-red-50/40' : done(st.id) ? 'border-green-200 bg-green-50/30' : 'border-gray-200 bg-white'}`}>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <Avatar name={st.name} />
                <p className="font-bold text-gray-900 flex-1 min-w-0 truncate">{st.name}</p>
                <span className={`inline-flex rounded-xl border p-0.5 ${noAtt ? 'border-red-300' : 'border-gray-200'}`} role="radiogroup" aria-label={`Attendance of ${st.name}`}>
                  {['present', 'absent'].map((a) => (
                    <button key={a} type="button" role="radio" aria-checked={d.attendance === a} onClick={() => set(st.id, { attendance: a })}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${d.attendance === a ? (a === 'present' ? 'bg-green-600 text-white' : 'bg-red-600 text-white') : 'text-gray-500 hover:bg-gray-100'}`}>
                      {ATT[a].label}
                    </button>
                  ))}
                </span>
                {done(st.id) && <i className="fa-solid fa-circle-check text-green-600" aria-label="Done"></i>}
              </div>
              {noAtt && <p className="text-[11px] font-semibold text-red-600 mb-1">Mark {st.name.split(' ')[0]} present or absent</p>}
              <StarPicker value={d.stars} name={st.name} onChange={(n) => set(st.id, { stars: n })} />
              <label className="block mt-2">
                <span className="sr-only">Comment about {st.name}{minComment ? ' (required)' : ' (optional)'}</span>
                <textarea value={d.comment} onChange={(e) => set(st.id, { comment: e.target.value })} rows={2} maxLength={2000}
                  placeholder={d.attendance === 'absent' ? `${minComment ? '' : 'Optional: '}Why ${st.name.split(' ')[0]} left early or missed the class, what to catch up on…` : `${minComment ? '' : 'Optional: '}How ${st.name.split(' ')[0]} did today — understanding, participation, what to work on…`}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-math-red" />
              </label>
              {minComment > 0 ? (
                <p className={`text-[11px] ${short && short < minComment ? 'text-red-600' : 'text-gray-400'}`}>
                  {short < minComment ? `Comment required — ${minComment - short} more character${minComment - short === 1 ? '' : 's'} needed` : `${short} characters`}
                </p>
              ) : <p className="text-[11px] text-gray-400">Comment optional</p>}
            </div>
          )
        })}
      </div>
      <div className="border-t border-gray-100 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-white">
        <div className="text-xs text-gray-500 min-w-0">
          <b className={all ? 'text-green-700' : 'text-gray-800'}>{doneCount} of {plural(session.students.length, 'student')}</b> rated
          {footerNote && <span className="block text-gray-400">{footerNote}</span>}
          {error && <span className="block text-red-600 font-semibold">{error}</span>}
        </div>
        <button type="button" onClick={save} disabled={saving}
          className="bg-math-red hover:bg-math-red-hover text-white font-bold py-2.5 px-5 rounded-xl transition-colors disabled:opacity-60 inline-flex items-center gap-2">
          {saving ? <><i className="fa-solid fa-circle-notch animate-spin"></i> Saving…</> : <><i className="fa-solid fa-star"></i> {saveLabel}</>}
        </button>
      </div>
    </>
  )
}

export const sessionMeta = (s) => [s.date && fmtDate(s.date), s.timeFrom && `${fmtTime(s.timeFrom)} — ${fmtTime(s.timeTo)}`, s.type].filter(Boolean).join(' • ')

/** "Rate students" from a finished session (can be closed; also changes ratings already given). */
export default function RateStudentsModal({ session: card, onClose }) {
  const { showToast } = useTeacherData()
  const [state, setState] = useState({ loading: true, error: '', session: null, minComment: 0 })
  useEffect(() => {
    let alive = true
    studentRatingsApi.get(card.id)
      .then((r) => alive && setState({ loading: false, error: '', session: r?.data?.session || null, minComment: r?.data?.minComment ?? 0 }))
      .catch((e) => alive && setState({ loading: false, error: e?.message || 'Could not load the students', session: null, minComment: 0 }))
    return () => { alive = false }
  }, [card.id])
  const s = state.session
  const title = useMemo(() => s?.name || card.lesson || 'Rate students', [s, card])
  return (
    <Modal onClose={onClose} labelledBy="rate-title" maxWidth="max-w-2xl">
      <ModalHeader id="rate-title" title={title} icon="fa-solid fa-star" meta={s ? sessionMeta(s) : ''} onClose={onClose} />
      {state.loading ? <Spinner label="Loading students…" />
        : state.error ? <p className="p-6 text-sm text-red-600">{state.error}</p>
        : !s?.students?.length && !s?.notJoined?.length ? <p className="p-6 text-sm text-gray-500">No students in this session.</p>
        : <RateStudentsForm session={s} minComment={state.minComment} onSaved={() => { showToast('Ratings saved', 'fa-star'); onClose() }} />}
    </Modal>
  )
}
