import axiosClient from './axiosClient'

/** Largest PDF / PowerPoint a teacher can upload (the server takes up to 200 MB per file). */
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024

const tooBig = (file) => {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`“${file.name}” is ${(file.size / 1048576).toFixed(0)} MB. The largest file you can upload is ${MAX_UPLOAD_BYTES / 1048576} MB — please compress it and try again.`)
  }
}

/** Sends a file as a normal upload (not base64). Big files on a slow connection take long: wait up to 30 minutes. */
const postFile = (url, form, onProgress) => axiosClient.post(url, form, {
  headers: { 'Content-Type': 'multipart/form-data' }, // axios adds the boundary
  timeout: 30 * 60 * 1000,
  onUploadProgress: onProgress
    ? (e) => { if (e.total) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100))) }
    : undefined,
})

/**
 * Sessions API Service
 * Handles session endpoints:
 * - GET /api/teacher/sessions
 * - GET /api/teacher/sessions/upcoming
 * - GET /api/teacher/sessions/past
 * - GET /api/teacher/sessions/:sessionId/students
 * - GET /api/teacher/sessions/:sessionId/ratings
 * - GET /api/teacher/sessions/:id
 */
export const sessionsApi = {
  /**
   * Fetch all teacher sessions
   * Endpoint: GET /api/teacher/sessions
   * @param {Object} [params] - Optional query parameters
   * @returns {Promise<{ success: boolean, data: { message: string, count: number, sessions: Array } }>}
   */
  async getSessions(params = {}) {
    return await axiosClient.get('/api/teacher/sessions', { params })
  },

  /**
   * Fetch upcoming teacher sessions
   * Endpoint: GET /api/teacher/sessions/upcoming
   * @param {Object} [params] - Optional query parameters
   * @returns {Promise<{ success: boolean, data: { message: string, count: number, sessions: Array } }>}
   */
  async getUpcomingSessions(params = {}) {
    return await axiosClient.get('/api/teacher/sessions/upcoming', { params })
  },

  /**
   * Fetch past teacher sessions
   * Endpoint: GET /api/teacher/sessions/past
   * @param {Object} [params] - Optional query parameters
   * @returns {Promise<{ success: boolean, data: { message: string, count: number, sessions: Array } }>}
   */
  async getPastSessions(params = {}) {
    return await axiosClient.get('/api/teacher/sessions/past', { params })
  },

  /**
   * Fetch enrolled students for a specific session
   * Endpoint: GET /api/teacher/sessions/:sessionId/students
   * @param {string|number} sessionId - Session ID
   * @param {Object} [params] - Optional query parameters
   * @returns {Promise<{ success: boolean, data: { message: string, count: number, students: Array } }>}
   */
  async getSessionStudents(sessionId, params = {}) {
    return await axiosClient.get(`/api/teacher/sessions/${sessionId}/students`, { params })
  },

  /**
   * Fetch student ratings for a specific session
   * Endpoint: GET /api/teacher/sessions/:sessionId/ratings
   * @param {string|number} sessionId - Session ID
   * @param {Object} [params] - Optional query parameters
   * @returns {Promise<{ success: boolean, data: { message: string, data: { session: Object, averageOverallRating: number, totalRatedStudents: number, students: Array } } }>}
   */
  async getSessionRatings(sessionId, params = {}) {
    return await axiosClient.get(`/api/teacher/sessions/${sessionId}/ratings`, { params })
  },

  /**
   * Fetch single session details by ID
   * Endpoint: GET /api/teacher/sessions/:id
   * @param {string|number} id - Session ID
   */
  async getSessionById(id) {
    return await axiosClient.get(`/api/teacher/sessions/${id}`)
  },

  /**
   * Save the teacher's explanation PDF as a Base64 data URL
   * Endpoint: POST /api/teacher/sessions/:id/explanation-pdf
   * @param {string|number} id - Session ID
   * @param {File} file - Teacher explanation PDF
   * @param {Object|string} [extraData] - Optional payload options (e.g. { session_link: '' })
   * @param {(percent: number) => void} [onProgress] - Called while the file uploads (0–100)
   */
  /** GET /api/teacher/sessions/:id/files → { files: [{ id, url, name }] } (file 1 first) */
  async listFiles(id) {
    return await axiosClient.get(`/api/teacher/sessions/${id}/files`)
  },

  /** POST /api/teacher/sessions/:id/files — adds one more PDF / PPTX (sent as a file) → { files } */
  async addFile(id, file, onProgress) {
    tooBig(file)
    const form = new FormData()
    form.append('name', file.name)
    form.append('file', file)
    return await postFile(`/api/teacher/sessions/${id}/files`, form, onProgress)
  },

  /** DELETE /api/teacher/sessions/:id/files/:fileId ("main" = file 1) → { files } */
  async removeFile(id, fileId) {
    return await axiosClient.delete(`/api/teacher/sessions/${id}/files/${fileId}`)
  },

  async uploadExplanationPdf(id, file, extraData = {}, onProgress) {
    tooBig(file)
    const session_link =
      typeof extraData === 'string'
        ? extraData
        : (extraData?.session_link ?? '')
    const form = new FormData()
    if (session_link) form.append('session_link', session_link)
    form.append('teacher_explanation_pdf', file)
    return await postFile(`/api/teacher/sessions/${id}/explanation-pdf`, form, onProgress)
  },
}

/**
 * The teacher rates every student after every session (1–5 stars + a comment) — required.
 * GET /api/teacher/sessions/student-ratings/pending → { pending: [session + students], minComment }
 * GET /api/teacher/sessions/:id/student-ratings     → { session, minComment }
 * PUT /api/teacher/sessions/:id/student-ratings     { ratings: [{ studentId, stars, comment }] }
 */
export const studentRatingsApi = {
  pending: () => axiosClient.get('/api/teacher/sessions/student-ratings/pending'),
  get: (sessionId) => axiosClient.get(`/api/teacher/sessions/${sessionId}/student-ratings`),
  save: (sessionId, ratings) => axiosClient.put(`/api/teacher/sessions/${sessionId}/student-ratings`, { ratings }),
}

export default sessionsApi