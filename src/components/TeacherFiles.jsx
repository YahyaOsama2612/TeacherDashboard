import { useEffect, useRef, useState } from 'react'
import { DOC_ACCEPT, isDocFile } from '../lib/docs'
import { useTeacherData } from '../context/TeacherDataContext'
import sessionsApi from '../api/sessionsApi'

/**
 * The teacher's files for one session: several PDFs / PowerPoints (handwritten notes, extra worksheets…).
 * Shows what is already shared (open / remove), takes several new files at once (click or drop) and uploads
 * them one after another. Students who attended see every file on their session page; the admin sees them
 * in the teacher report.
 *   GET / POST / DELETE /api/teacher/sessions/:id/files
 */
export default function TeacherFiles({ s, hint }) {
  const { showToast, updateTeacherFiles } = useTeacherData()
  const fallback = s.raw.teacher_files || (s.raw.teacher_explanation_pdf ? [{ id: 'main', url: s.raw.teacher_explanation_pdf, name: 'Your explanation PDF' }] : [])
  const [files, setFiles] = useState(fallback)
  const [queue, setQueue] = useState([])            // chosen, not uploaded yet
  const [busy, setBusy] = useState(null)            // { index, total, progress }
  const [removing, setRemoving] = useState(null)
  const [error, setError] = useState('')
  const input = useRef(null)

  // the latest list from the server (another device may have changed it)
  useEffect(() => {
    let alive = true
    sessionsApi.listFiles(s.id).then((r) => { if (alive && r?.data?.files) setFiles(r.data.files) }).catch(() => {})
    return () => { alive = false }
  }, [s.id])

  const sync = (list) => { setFiles(list); updateTeacherFiles(s.id, list) }

  const pick = (list) => {
    const chosen = [...(list || [])]
    if (!chosen.length) return
    const bad = chosen.filter((f) => !isDocFile(f))
    const good = chosen.filter(isDocFile)
    setError(bad.length ? `${bad.map((f) => `“${f.name}”`).join(', ')} ${bad.length > 1 ? 'are' : 'is'} not a PDF or PowerPoint (PPTX) — left out.` : '')
    setQueue((q) => [...q, ...good.filter((f) => !q.some((x) => x.name === f.name && x.size === f.size))])
  }

  const upload = async () => {
    if (!queue.length) return
    setError('')
    let done = 0
    for (let i = 0; i < queue.length; i++) {
      setBusy({ index: i + 1, total: queue.length, progress: 0 })
      try {
        const r = await sessionsApi.addFile(s.id, queue[i], (p) => setBusy({ index: i + 1, total: queue.length, progress: p }))
        if (r?.data?.files) sync(r.data.files)
        done++
      } catch (err) {
        setError(err?.message || `Could not upload “${queue[i].name}”.`)
        break
      }
    }
    setQueue((q) => q.slice(done))
    setBusy(null)
    if (done) showToast(done > 1 ? `${done} files shared with your students` : 'File shared with your students', 'fa-paper-plane')
  }

  const remove = async (f) => {
    if (!window.confirm(`Remove “${f.name}”? Students won't see it any more.`)) return
    setRemoving(f.id)
    setError('')
    try {
      const r = await sessionsApi.removeFile(s.id, f.id)
      sync(r?.data?.files || files.filter((x) => x.id !== f.id))
      showToast('File removed', 'fa-trash')
    } catch (err) {
      setError(err?.message || 'Could not remove the file.')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <div>
      {files.length > 0 && (
        <ul className="space-y-1.5 mb-2">
          {files.map((f, i) => (
            <li key={f.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-green-100 bg-green-50/60">
              <span className="w-8 h-8 shrink-0 rounded-lg bg-white text-math-success flex items-center justify-center text-sm font-bold">{i + 1}</span>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-grow">
                <span className="block text-sm font-semibold text-gray-800 truncate">{f.name}</span>
                <span className="block text-[11px] text-math-success">Shared with students</span>
              </a>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 shrink-0 rounded-lg text-gray-400 hover:text-math-blue hover:bg-white flex items-center justify-center" aria-label={`Open ${f.name}`}><i className="fa-solid fa-up-right-from-square text-xs"></i></a>
              <button onClick={() => remove(f)} disabled={!!busy || removing === f.id} className="w-8 h-8 shrink-0 rounded-lg text-gray-400 hover:text-red-600 hover:bg-white flex items-center justify-center disabled:opacity-50" aria-label={`Remove ${f.name}`}>
                <i className={`fa-solid ${removing === f.id ? 'fa-circle-notch animate-spin' : 'fa-trash'} text-xs`}></i>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files) }} disabled={!!busy}
        className="w-full border-2 border-dashed border-gray-300 hover:border-math-red hover:bg-red-50/40 rounded-xl p-5 text-center transition-colors disabled:opacity-60">
        <i className="fa-solid fa-cloud-arrow-up text-2xl text-gray-400 mb-2"></i>
        <p className="text-sm font-semibold text-gray-700">{files.length ? 'Add more files' : 'Drop your files here or click to choose'}</p>
        <p className="text-[11px] text-gray-400">PDF or PowerPoint — you can choose several at once{hint ? `. ${hint}` : ''}</p>
      </button>
      <input ref={input} type="file" accept={DOC_ACCEPT} multiple className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = '' }} />

      {queue.length > 0 && (
        <div className="mt-3 rounded-xl border border-gray-200 p-3">
          <ul className="space-y-1">
            {queue.map((f, i) => (
              <li key={`${f.name}-${f.size}`} className="flex items-center gap-2 text-sm">
                <i className={`fa-solid ${busy && busy.index === i + 1 ? 'fa-circle-notch animate-spin text-math-red' : 'fa-file-arrow-up text-gray-400'}`}></i>
                <span className="truncate flex-grow">{f.name}</span>
                <span className="text-[11px] text-gray-400 shrink-0">{(f.size / 1048576).toFixed(1)} MB</span>
                {!busy && <button onClick={() => setQueue((q) => q.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-600 shrink-0" aria-label={`Don't upload ${f.name}`}><i className="fa-solid fa-xmark"></i></button>}
              </li>
            ))}
          </ul>
          <button onClick={upload} disabled={!!busy} className="mt-3 w-full px-4 py-2.5 text-sm font-bold text-white bg-math-red hover:bg-math-red-hover rounded-xl shadow-sm flex items-center justify-center gap-2 disabled:opacity-70">
            <i className={`fa-solid ${busy ? 'fa-circle-notch animate-spin' : 'fa-paper-plane'}`}></i>
            {busy ? `Uploading ${busy.index} of ${busy.total}${busy.progress < 100 ? ` · ${busy.progress}%` : ' · saving…'}` : `Share ${queue.length} file${queue.length > 1 ? 's' : ''} with students`}
          </button>
        </div>
      )}
      {error && <p className="text-xs font-semibold text-red-600 mt-2" role="alert">{error}</p>}
    </div>
  )
}
