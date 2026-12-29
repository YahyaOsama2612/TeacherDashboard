import { useCallback, useEffect, useState } from 'react'

/* Notes on a student + the student's timeline (the same design as Matrix Academy).
   The same file is used by the teacher and the admin sites (keep the two copies the same; only the data functions
   passed in differ). Notes are append-only: once added they can't be edited or deleted — to update something, add a
   new note. "The student can see this note" shows it on the student site (Session history → Notes from your teachers). */

export const NOTE_CATEGORIES = [
  ['general', 'General'],
  ['trial', 'Trial'],
  ['sessions', 'Sessions'],
  ['plan', 'Curriculum plan'],
  ['behavior', 'Behavior & attitude'],
]
const CATEGORY = Object.fromEntries(NOTE_CATEGORIES)
const NOTE_MAX = 3000
const ACCENT = '#7d0a0a'

const DOT = { success: '#16a34a', danger: '#dc2626', warning: '#d97706', info: '#2563eb', brand: ACCENT, neutral: '#94a3b8' }
const KIND = {
  note: 'Note', admin_note: 'Admin note', attended: 'Attendance', absent: 'Attendance', rating: 'Rating',
  free_sessions: 'Free sessions', plan: 'Study plan', cancel_request: 'Cancel request', payment: 'Payment',
}
const BADGE = {
  gray: 'bg-slate-100 text-slate-600', info: 'bg-blue-50 text-blue-700', brand: 'bg-red-50 text-[#7d0a0a]',
}
const Badge = ({ tone = 'gray', children }) => <span className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-md ${BADGE[tone]}`}>{children}</span>

const when = (at) => {
  if (!at) return ''
  const d = new Date(at)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
const errOf = (e, fallback) => e?.response?.data?.error?.message || e?.message || fallback

function NoteItem({ n }) {
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-bold text-slate-900">{n.authorName || (n.authorRole === 'teacher' ? 'Teacher' : 'Admin')}</span>
        <Badge>{n.authorRole === 'teacher' ? 'Teacher' : 'Admin'}</Badge>
        {n.category && n.category !== 'general' && <Badge tone="info">{CATEGORY[n.category] || n.category}</Badge>}
        {n.forStudent ? <Badge tone="brand">Student can see</Badge> : <Badge>Staff only</Badge>}
      </div>
      <p className="whitespace-pre-wrap break-words text-sm text-slate-800">{n.body}</p>
      <p className="mt-1.5 text-xs text-slate-400">{when(n.createdAt)}</p>
    </li>
  )
}

function AddNote({ onAdd, defaultForStudent }) {
  const [body, setBody] = useState('')
  const [category, setCategory] = useState('general')
  const [forStudent, setForStudent] = useState(defaultForStudent)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const save = async () => {
    const text = body.trim()
    if (text.length < 2) { setError('Write the note'); return }
    setSaving(true)
    setError('')
    try {
      await onAdd({ body: text, category, forStudent })
      setBody('')
    } catch (e) {
      setError(errOf(e, 'Could not add the note.'))
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <label className="block">
        <span className="text-xs font-bold text-slate-600">New note</span>
        <textarea rows={3} maxLength={NOTE_MAX} value={body} onChange={(e) => { setBody(e.target.value); setError('') }}
          placeholder="e.g. Trial went well — strong in algebra, needs practice in geometry."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7d0a0a]/30" />
      </label>
      <p className={`text-[11px] ${error ? 'text-red-600 font-semibold' : 'text-slate-400'}`} role={error ? 'alert' : undefined}>
        {error || 'Notes can’t be edited or deleted after you add them — add a new note to update one.'}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Note type" value={category} onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm">
            {NOTE_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={forStudent} onChange={(e) => setForStudent(e.target.checked)} className="h-4 w-4 accent-[#7d0a0a]" />
            The student can see this note
          </label>
        </div>
        <button type="button" onClick={save} disabled={saving}
          className="rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-60" style={{ background: ACCENT }}>
          {saving ? 'Adding…' : '+ Add note'}
        </button>
      </div>
    </div>
  )
}

function NotesTab({ loadNotes, addNote, defaultForStudent, onAdded }) {
  const [notes, setNotes] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    loadNotes().then(setNotes).catch((e) => setError(errOf(e, 'Could not load the notes.')))
  }, [loadNotes])
  useEffect(() => { load() }, [load])
  const onAdd = async (note) => {
    await addNote(note)
    load()
    onAdded?.()
  }
  return (
    <div>
      <AddNote onAdd={onAdd} defaultForStudent={defaultForStudent} />
      {error ? <p className="text-sm text-red-600" role="alert">{error}</p>
        : !notes ? <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
        : notes.length ? <ul className="space-y-2">{notes.map((n) => <NoteItem key={n.id} n={n} />)}</ul>
        : <p className="py-8 text-center text-sm text-slate-400">No notes yet. Notes from teachers and admins show here, newest first.</p>}
    </div>
  )
}

const Tile = ({ label, value, hint }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
    <div className="text-lg font-extrabold leading-none text-slate-900">{value}</div>
    <div className="mt-1 text-xs font-semibold text-slate-500">{label}</div>
    {hint ? <div className="mt-0.5 truncate text-[11px] text-slate-400" title={hint}>{hint}</div> : null}
  </div>
)

function TimelineTab({ loadTimeline, reloadKey }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setError('')
    loadTimeline().then(setData).catch((e) => setError(errOf(e, 'Could not load the timeline.')))
  }, [loadTimeline, reloadKey])
  if (error) return <p className="text-sm text-red-600" role="alert">{error}</p>
  if (!data) return <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
  const { summary: s, events } = data
  const ses = s.sessions
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Tile label="Sessions" value={ses.total} hint={`${ses.done} done · ${ses.upcoming} upcoming`} />
        <Tile label="Attended" value={ses.attended} hint={ses.rate == null ? 'Not marked yet' : `${ses.rate}% attendance`} />
        <Tile label="Absent" value={ses.absent} />
        <Tile label="Sessions left" value={s.liveBalance ?? '—'} />
        <Tile label="Free sessions" value={s.freeSessions} />
        <Tile label="Notes" value={s.notes} />
      </div>
      <div className="space-y-1.5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm">
        <p><b className="text-slate-900">Trial: </b><span className="text-slate-600">{s.trial ? `${s.trial.note} (${when(s.trial.at)})` : 'No trial note yet — add one with the “Trial” type.'}</span></p>
        <p><b className="text-slate-900">Curriculum plan: </b><span className="text-slate-600">{s.plan ? `${s.plan.title} — ${s.plan.statusText}, ${s.plan.sessions} sessions` : s.planNote ? `${s.planNote.note} (${when(s.planNote.at)})` : 'No study plan yet — add a note with the “Curriculum plan” type.'}</span></p>
        <p><b className="text-slate-900">First session: </b><span className="text-slate-600">{ses.first || '—'}</span><b className="text-slate-900"> · Last: </b><span className="text-slate-600">{ses.last || '—'}</span></p>
      </div>
      {events.length ? (
        <ol className="relative ml-1.5 border-l border-slate-200">
          {events.map((e, i) => (
            <li key={i} className="relative pb-4 pl-5 last:pb-0">
              <span aria-hidden="true" className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white" style={{ background: DOT[e.tone] || DOT.neutral }}></span>
              <p className="text-xs text-slate-400">{when(e.at)} · {KIND[e.kind] || e.kind}{e.by ? ` · ${e.by}` : ''}</p>
              <p className="whitespace-pre-wrap break-words text-sm font-semibold text-slate-900">{e.title}</p>
              {e.kind === 'note' && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {e.category && e.category !== 'general' && <Badge tone="info">{CATEGORY[e.category] || e.category}</Badge>}
                  {e.forStudent ? <Badge tone="brand">Student can see</Badge> : <Badge>Staff only</Badge>}
                </div>
              )}
              {e.kind !== 'note' && e.detail ? <p className="whitespace-pre-wrap break-words text-sm text-slate-500">{e.detail}</p> : null}
            </li>
          ))}
        </ol>
      ) : <p className="py-8 text-center text-sm text-slate-400">Nothing yet. Sessions, notes, ratings and the study plan show here as they happen.</p>}
    </div>
  )
}

export default function StudentNotesPanel({ loadNotes, addNote, loadTimeline, defaultForStudent = false, startTab = 'notes' }) {
  const [tab, setTab] = useState(startTab)
  const [changed, setChanged] = useState(0)
  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-slate-200" role="tablist" aria-label="Notes and history">
        {[['notes', 'Notes'], ['timeline', 'Timeline & history']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-bold ${tab === k ? 'border-[#7d0a0a] text-[#7d0a0a]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{l}</button>
        ))}
      </div>
      {/* both stay mounted: a note added on one tab shows on the timeline right away */}
      <div className={tab === 'notes' ? '' : 'hidden'}>
        <NotesTab loadNotes={loadNotes} addNote={addNote} defaultForStudent={defaultForStudent} onAdded={() => setChanged((n) => n + 1)} />
      </div>
      <div className={tab === 'timeline' ? '' : 'hidden'}>
        <TimelineTab loadTimeline={loadTimeline} reloadKey={changed} />
      </div>
    </div>
  )
}
