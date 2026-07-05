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
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Link href="/" className="flex items-center gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 grid place-items-center text-white font-black">D</div>
            <div className="font-black">Dhangro</div>
          </Link>
          <CardTitle>Sign in</CardTitle>
          <p className="text-sm text-muted-foreground">Super Admin, Whitelabel, Distributor, Retailer/Advisor</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div><Label>Email</Label><Input value={email} onChange={e=>setEmail(e.target.value)}/></div>
          <div><Label>Password</Label><Input type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doLogin()}/></div>
          <Button className="w-full" onClick={doLogin} disabled={loading}>{loading?'Signing in...':'Sign in'}</Button>
          <div className="text-xs text-muted-foreground">Demo: admin@dhangro.com / Admin@12345</div>
        </CardContent>
      </Card>
    </div>
  )
}
export default Login
