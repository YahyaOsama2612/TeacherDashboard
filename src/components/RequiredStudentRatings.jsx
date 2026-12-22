import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { studentRatingsApi } from '../api/sessionsApi'
import { useTeacherData } from '../context/TeacherDataContext'
import { plural } from '../lib/format'
import { RateStudentsForm, sessionMeta } from './modals/RateStudentsModal'
import { useLive } from '../lib/live'

/* After every session the teacher marks each student present or absent, and rates every student who was present
   (stars + a comment; absent students aren't rated): when one of the teacher's sessions is over and a student is still
   unmarked, or present without a rating, this window opens over every page and can't be closed until every student is
   rated with stars and a comment. Several sessions waiting → one after the other, oldest first.
   Not while the teacher is in a class (the workspace page) — it opens when they leave it.
   GET /api/teacher/sessions/student-ratings/pending */

export default function RequiredStudentRatings() {
  const { pathname } = useLocation()
  const { showToast } = useTeacherData()
  const [pending, setPending] = useState([])
  const [minComment, setMinComment] = useState(0)

  const load = useCallback(() => studentRatingsApi.pending()
    .then((r) => { setPending(r?.data?.pending || []); setMinComment(r?.data?.minComment ?? 0) })
    .catch(() => {}), []) // never lock the teacher out because this check failed

  // on every page change (a class may have just ended) and every 2 minutes
  useEffect(() => { load() }, [load, pathname])
  useLive(load)
  useEffect(() => {
    const t = setInterval(load, 2 * 60 * 1000)
    return () => clearInterval(t)
  }, [load])

  const teaching = pathname.startsWith('/workspace')
  const current = pending[0]
  if (!current || teaching) return null
  const more = pending.length - 1

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-gray-900/70 backdrop-blur-sm sm:p-4 fade-in">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[94vh] sm:max-h-[90vh] overflow-hidden flex flex-col" role="dialog" aria-modal="true" aria-labelledby="req-rate-title">
        <div className="bg-amber-50 px-6 py-4 border-b border-amber-100 shrink-0">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 mb-1">
            <i className="fa-solid fa-lock mr-1"></i> Required after every session{more ? ` · ${plural(more, 'more session')} waiting` : ''}
          </p>
          <h3 id="req-rate-title" className="text-lg font-bold text-gray-900">Rate your students — {current.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{sessionMeta(current)}</p>
          <p className="text-xs text-gray-600 mt-2">Mark every student present or absent. Give each student who was present 1–5 stars{minComment ? ` and a comment (at least ${minComment} characters)` : '; a comment is optional'} — absent students aren&apos;t rated. Admins and the student&apos;s assistant see it.</p>
        </div>
        <RateStudentsForm
          key={current.id}
          session={current}
          minComment={minComment}
          saveLabel={more ? 'Save & next session' : 'Save ratings'}
          onSaved={() => { showToast('Ratings saved', 'fa-star'); setPending((p) => p.slice(1)); load() }}
        />
      </div>
    </div>
  )
}
