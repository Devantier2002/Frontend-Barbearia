// Por padrão a API é chamada no mesmo endereço do site ("/api/..."):
//  - em desenvolvimento, o Vite encaminha para o backend local (vite.config.js);
//  - na Vercel, o vercel.json encaminha para o backend.
// Assim o cookie de login é "do próprio site", o que o Safari/iPhone aceita.
// Para apontar direto para outro endereço, defina VITE_API_BASE_URL.
// (O nome antigo, VITE_API_URL, é ignorado de propósito: ele ainda existe nas
// configurações da Vercel apontando direto para o backend, o que faria o cookie de
// login voltar a ser de terceiros.)
const API_URL = import.meta.env.VITE_API_BASE_URL ?? ''
const REQUEST_TIMEOUT_MS = 20000

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function withTimeout(signal) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)

  if (!signal) return timeout
  // AbortSignal.any ainda não existe em navegadores mais antigos (ex.: iOS < 17.4).
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout])
  return signal
}

async function request(path, { method = 'GET', body, signal, token, message, statusMessages } = {}) {
  const headers = {}

  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response

  try {
    const options = { method, signal: withTimeout(signal), headers, credentials: 'include' }
    if (body !== undefined) options.body = JSON.stringify(body)

    response = await fetch(`${API_URL}${path}`, options)
  } catch (error) {
    if (signal?.aborted) throw error
    if (error.name === 'TimeoutError') {
      throw new ApiError('O servidor demorou para responder. Tente novamente.', 0)
    }
    throw new ApiError('Sem conexão com o servidor. Verifique sua internet.', 0)
  }

  if (!response.ok) {
    throw new ApiError(statusMessages?.[response.status] || message || 'Algo deu errado.', response.status)
  }

  if (response.status === 204) return null

  return response.json().catch(() => null)
}

export const fetchAppointmentsForMonth = (month, signal) =>
  request(`/api/appointments?month=${month}`, {
    signal,
    message: 'Não foi possível carregar a agenda.',
  })

export const createAppointment = (appointment) =>
  request('/api/appointments', {
    method: 'POST',
    body: appointment,
    message: 'Não foi possível salvar o agendamento.',
  })

export const updateAppointment = (id, changes) =>
  request(`/api/appointments/${id}`, {
    method: 'PATCH',
    body: changes,
    message: 'Não foi possível atualizar o agendamento.',
  })

export const deleteAppointment = (id) =>
  request(`/api/appointments/${id}`, {
    method: 'DELETE',
    message: 'Não foi possível excluir o agendamento.',
  })

export const loginWithServer = (username, password) =>
  request('/api/auth/login', {
    method: 'POST',
    body: { username, password },
    message: 'Não foi possível entrar agora. Tente novamente em instantes.',
    statusMessages: {
      400: 'Informe usuário e senha.',
      401: 'Usuário ou senha inválidos.',
    },
  })

export const validateSession = (token) =>
  request('/api/auth/session', { token, message: 'Sessão inválida.' })

export const logoutSession = (token) =>
  request('/api/auth/logout', { method: 'POST', token })

export const fetchServices = (signal) =>
  request('/api/services', { signal, message: 'Não foi possível carregar os serviços.' })

export const createService = (service) =>
  request('/api/services', {
    method: 'POST',
    body: service,
    message: 'Não foi possível salvar o serviço.',
    statusMessages: { 409: 'Já existe um serviço com esse nome (ou o limite de 50 foi atingido).' },
  })

export const updateService = (id, changes) =>
  request(`/api/services/${id}`, {
    method: 'PATCH',
    body: changes,
    message: 'Não foi possível atualizar o serviço.',
    statusMessages: { 409: 'Já existe um serviço com esse nome.' },
  })

export const deleteService = (id) =>
  request(`/api/services/${id}`, {
    method: 'DELETE',
    message: 'Não foi possível excluir o serviço.',
  })
