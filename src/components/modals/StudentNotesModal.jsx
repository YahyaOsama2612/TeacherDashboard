import { useCallback } from 'react'
import portalApi from '../../api/portalApi'
import { Modal, ModalHeader } from '../ui'
import StudentNotesPanel from '../StudentNotesPanel'

/* The teacher's notes on a student (append-only) and the student's timeline & history.
   /api/teacher/students/:id/notes (GET, POST) and /timeline — only students in the teacher's sessions. */
export default function StudentNotesModal({ student, onClose, startTab }) {
  const loadNotes = useCallback(() => portalApi.getStudentNotes(student.id).then((r) => r?.data?.notes || []), [student.id])
  const addNote = useCallback((note) => portalApi.addStudentNote(student.id, note), [student.id])
  const loadTimeline = useCallback(() => portalApi.getStudentTimeline(student.id).then((r) => r?.data), [student.id])
  return (
    <Modal onClose={onClose} labelledBy="notes-title" maxWidth="max-w-3xl">
      <ModalHeader id="notes-title" title={`${student.name} — Notes & history`} icon="fa-solid fa-note-sticky"
        meta="Add a note after a class: what went well, what to work on. Notes can't be edited later." onClose={onClose} />
      <div className="p-4 sm:p-6 overflow-y-auto">
        <StudentNotesPanel loadNotes={loadNotes} addNote={addNote} loadTimeline={loadTimeline} startTab={startTab} />
      </div>
    </Modal>
  )
}
