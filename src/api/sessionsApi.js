import axiosClient from './axiosClient'

/** Largest PDF a teacher can upload (the server accepts 60 MB of base64 JSON ≈ 44 MB of file). */
export const MAX_UPLOAD_BYTES = 44 * 1024 * 1024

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

  /** POST /api/teacher/sessions/:id/files — adds one more PDF / PPTX → { files } */
  async addFile(id, file, onProgress) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(`“${file.name}” is ${(file.size / 1048576).toFixed(0)} MB. The largest file you can upload is ${MAX_UPLOAD_BYTES / 1048576} MB — please compress it and try again.`)
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error(`Could not read “${file.name}”.`)))
      reader.onerror = () => reject(reader.error || new Error(`Could not read “${file.name}”.`))
      reader.readAsDataURL(file)
    })
    return await axiosClient.post(`/api/teacher/sessions/${id}/files`, { file: dataUrl, name: file.name }, {
      timeout: 10 * 60 * 1000,
      onUploadProgress: onProgress ? (e) => { if (e.total) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100))) } : undefined,
    })
  },

  /** DELETE /api/teacher/sessions/:id/files/:fileId ("main" = file 1) → { files } */
  async removeFile(id, fileId) {
    return await axiosClient.delete(`/api/teacher/sessions/${id}/files/${fileId}`)
  },

  async uploadExplanationPdf(id, file, extraData = {}, onProgress) {
    // The server takes up to 60 MB of JSON; a file is sent as base64 (about 4/3 of its size).
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(`This file is ${(file.size / 1048576).toFixed(0)} MB. The largest file you can upload is ${MAX_UPLOAD_BYTES / 1048576} MB — please compress the PDF and try again.`)
    }
    const pdfDataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('Could not read the selected PDF.'))
          return
        }
        resolve(reader.result)
      }
      reader.onerror = () => reject(reader.error || new Error('Could not read the selected PDF.'))
      reader.readAsDataURL(file)
    })

    const session_link =
      typeof extraData === 'string'
        ? extraData
        : (extraData?.session_link ?? '')

    // Big handwritten PDFs take longer than the usual 30 s on a slow connection: wait up to 10 minutes.
    return await axiosClient.post(`/api/teacher/sessions/${id}/explanation-pdf`, {
      teacher_explanation_pdf: pdfDataUrl,
      session_link,
    }, {
      timeout: 10 * 60 * 1000,
      onUploadProgress: onProgress
        ? (e) => { if (e.total) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100))) }
        : undefined,
    })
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