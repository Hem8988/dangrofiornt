'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { api, setToken, setUser } from '@/lib/api'
import Link from 'next/link'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('admin@dhangro.com')
  const [password, setPassword] = useState('Admin@12345')
  const [loading, setLoading] = useState(false)

  const doLogin = async () => {
    setLoading(true)
    try {
      const res = await api('/auth/login', { method: 'POST', body: { email, password } })
      setToken(res.token); setUser(res.user)
      toast.success('Welcome ' + (res.user?.name || ''))
      const role = res.user?.role
      if (role === 'super_admin' || role === 'staff') router.push('/admin')
      else if (role === 'whitelabel_admin') router.push('/whitelabel')
      else if (role === 'distributor') router.push('/distributor')
      else router.push('/retailer')
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-blue-700 via-emerald-500 to-orange-500 p-4 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-400/40 blur-3xl"></div>
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-blue-500/40 blur-3xl"></div>
      <Card className="w-full max-w-md relative shadow-2xl">
        <CardHeader>
          <Link href="/" className="flex items-center gap-2 mb-2"><img src={LOGO} alt="Dhangro" className="h-12 w-auto"/></Link>
          <CardTitle>Sign in</CardTitle>
          <p className="text-sm text-muted-foreground">Super Admin • Whitelabel • Distributor • Retailer/Advisor</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div><Label>Email</Label><Input value={email} onChange={e=>setEmail(e.target.value)}/></div>
          <div><Label>Password</Label><Input type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doLogin()}/></div>
          <Button className="w-full bg-gradient-to-r from-blue-600 via-emerald-500 to-orange-500 text-white font-bold" onClick={doLogin} disabled={loading}>{loading?'Signing in...':'Sign in'}</Button>
          <div className="text-xs text-muted-foreground text-center">Demo: admin@dhangro.com / Admin@12345</div>
          <div className="text-sm text-center border-t pt-3">New here? <Link href="/register" className="font-bold text-blue-700 hover:underline">Create Customer</Link> <span className="text-muted-foreground">or</span> <Link href="/register?type=partner" className="font-bold text-emerald-700 hover:underline">Become Partner</Link></div>
        </CardContent>
      </Card>
    </div>
  )
}
export default Login
