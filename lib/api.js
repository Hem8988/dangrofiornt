'use client'

export function getToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('dhangro_token')
}
export function setToken(t) { localStorage.setItem('dhangro_token', t) }
export function clearToken() { localStorage.removeItem('dhangro_token'); localStorage.removeItem('dhangro_user') }
export function setUser(u) { localStorage.setItem('dhangro_user', JSON.stringify(u)) }
export function getUser() { try { return JSON.parse(localStorage.getItem('dhangro_user')||'null') } catch { return null } }

export async function api(path, opts={}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers||{}) }
  const t = getToken()
  if (t) headers['Authorization'] = 'Bearer ' + t
  const res = await fetch('/api' + path, { ...opts, headers, body: opts.body ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)) : undefined })
  const data = await res.json().catch(()=>({}))
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}
