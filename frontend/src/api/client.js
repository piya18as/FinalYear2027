import axios from 'axios'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

export function getErrorMessage(error, fallback = 'Request failed. Please try again.') {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : ''
        return field ? `${field}: ${item.msg}` : item.msg
      })
      .join('; ')
  }

  if (error?.message) {
    return error.message
  }

  return fallback
}

export async function getHealthStatus() {
  const { data } = await apiClient.get('/health')
  return data
}

export async function getDatabaseStatus() {
  const { data } = await apiClient.get('/database-status')
  return data
}

export async function registerUser(payload) {
  const { data } = await apiClient.post('/api/v1/users/', payload)
  return data
}

export async function loginUser(payload) {
  const { data } = await apiClient.post('/api/v1/auth/login', payload)
  return data
}

export async function getUsers() {
  const { data } = await apiClient.get('/api/v1/users/')
  return data
}

export async function submitDiabetesAssessment(payload) {
  const { data } = await apiClient.post('/api/v1/diabetes/assess', payload)
  return data
}

export async function submitHeartAssessment(payload) {
  const { data } = await apiClient.post('/api/v1/heart/assess', payload)
  return data
}

export async function getAssessmentHistory(userId) {
  const { data } = await apiClient.get('/api/v1/history/', {
    params: userId ? { user_id: userId } : undefined,
  })
  return data
}

export async function getConversations(userId) {
  const { data } = await apiClient.get('/api/v1/conversations/', {
    params: userId ? { user_id: userId } : undefined,
  })
  return data
}

export async function createConversation(payload) {
  const { data } = await apiClient.post('/api/v1/conversations/', payload)
  return data
}

export async function updateConversation(conversationId, payload) {
  const { data } = await apiClient.put(
    `/api/v1/conversations/${conversationId}`,
    payload
  )
  return data
}
