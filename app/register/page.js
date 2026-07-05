'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { CheckCircle2, ArrowRight, ShieldCheck, Wallet, TrendingUp, Users } from 'lucide-react'
import { api, setToken, setUser } from '@/lib/api'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

function RegisterInner() {
  const search = useSearchParams()
  const router = useRouter()
  const initialTab = search.get('type') === 'partner' ? 'b2b' : 'b2c'
  const [tab, setTab] = useState(initialTab)
  const [platform, setPlatform] = useState({ b2bRegistrationEnabled: true, b2cRegistrationEnabled: true, b2bRegistrationFee: {} })
  const [b2c, setB2c] = useState({ name:'', email:'', mobile:'', password:'', city:'', state:'' })
  const [b2b, setB2b] = useState({ name:'', email:'', mobile:'', password:'', city:'', state:'', partnerType:'retailer', referralCode:'' })
  const [loading, setLoading] = useState(false)

  useEffect(() => { api('/public/platform').then(setPlatform).catch(()=>{}) }, [])

  const submitB2c = async () => {
    if (!b2c.email || !b2c.password || !b2c.name || !b2c.mobile) { toast.error('All fields required'); return }
    setLoading(true)
    try {
      await api('/public/register/b2c', { method:'POST', body: b2c })
      toast.success('Account created! Please login.')
      router.push('/login')
    } catch(e){ toast.error(e.message) } finally { setLoading(false) }
  }
  const submitB2b = async () => {
    if (!b2b.email || !b2b.password || !b2b.name || !b2b.mobile) { toast.error('All fields required'); return }
    setLoading(true)
    try {
      const res = await api('/public/register/b2b', { method:'POST', body: b2b })
      toast.success('Partner registered! ' + (res.requiresKyc ? 'Please complete KYC to activate.' : 'Please login.'))
      router.push('/login')
    } catch(e){ toast.error(e.message) } finally { setLoading(false) }
  }

  const partnerFee = platform.b2bRegistrationFee?.[b2b.partnerType]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-orange-50">
      <header className="bg-white/95 backdrop-blur border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/"><img src={LOGO} alt="Dhangro" className="h-10"/></Link>
          <div className="text-sm">Already have an account? <Link href="/login" className="font-bold text-blue-700 hover:underline">Sign in</Link></div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-10 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="shadow-xl">
            <CardHeader>
              <CardTitle className="text-2xl">Register with Dhangro</CardTitle>
              <p className="text-sm text-muted-foreground">Choose the right account type below — Customer or Partner.</p>
            </CardHeader>
            <CardContent>
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="grid grid-cols-2 mb-4">
                  <TabsTrigger value="b2c" disabled={!platform.b2cRegistrationEnabled}>Customer (B2C)</TabsTrigger>
                  <TabsTrigger value="b2b" disabled={!platform.b2bRegistrationEnabled}>Partner (B2B)</TabsTrigger>
                </TabsList>

                <TabsContent value="b2c">
                  <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
                    Customer account is for buying services (ITR, GST, Trademark, ROC, Company Registration, Accounting, DSC, CMA, DPR, Software, Training, Academy). No wallet, no commission.
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div><Label>Full Name*</Label><Input value={b2c.name} onChange={e=>setB2c({...b2c, name:e.target.value})}/></div>
                    <div><Label>Mobile*</Label><Input value={b2c.mobile} onChange={e=>setB2c({...b2c, mobile:e.target.value})}/></div>
                    <div><Label>Email*</Label><Input value={b2c.email} onChange={e=>setB2c({...b2c, email:e.target.value})}/></div>
                    <div><Label>Password*</Label><Input type="password" value={b2c.password} onChange={e=>setB2c({...b2c, password:e.target.value})}/></div>
                    <div><Label>City</Label><Input value={b2c.city} onChange={e=>setB2c({...b2c, city:e.target.value})}/></div>
                    <div><Label>State</Label><Input value={b2c.state} onChange={e=>setB2c({...b2c, state:e.target.value})}/></div>
                  </div>
                  <Button className="mt-4 w-full bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={submitB2c} disabled={loading}>{loading?'Creating...':'Create Customer Account'} <ArrowRight className="w-4 h-4 ml-1"/></Button>
                </TabsContent>

                <TabsContent value="b2b">
                  <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                    Partner accounts earn commissions on all services (Fintech, Loans, Insurance leads, Taxation). Wallet, dashboard, team building, KYC required.
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <Label>Partner Type*</Label>
                      <Select value={b2b.partnerType} onValueChange={v=>setB2b({...b2b, partnerType:v})}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="retailer">Retailer / Advisor</SelectItem>
                          <SelectItem value="distributor">Distributor</SelectItem>
                          <SelectItem value="whitelabel">Whitelabel</SelectItem>
                        </SelectContent>
                      </Select>
                      {partnerFee > 0 && <div className="text-xs text-orange-600 mt-1 font-bold">Registration Fee: ₹{partnerFee}</div>}
                    </div>
                    <div><Label>Referral Code (optional)</Label><Input value={b2b.referralCode} onChange={e=>setB2b({...b2b, referralCode:e.target.value})}/></div>
                    <div><Label>Full Name*</Label><Input value={b2b.name} onChange={e=>setB2b({...b2b, name:e.target.value})}/></div>
                    <div><Label>Mobile*</Label><Input value={b2b.mobile} onChange={e=>setB2b({...b2b, mobile:e.target.value})}/></div>
                    <div><Label>Email*</Label><Input value={b2b.email} onChange={e=>setB2b({...b2b, email:e.target.value})}/></div>
                    <div><Label>Password*</Label><Input type="password" value={b2b.password} onChange={e=>setB2b({...b2b, password:e.target.value})}/></div>
                    <div><Label>City</Label><Input value={b2b.city} onChange={e=>setB2b({...b2b, city:e.target.value})}/></div>
                    <div><Label>State</Label><Input value={b2b.state} onChange={e=>setB2b({...b2b, state:e.target.value})}/></div>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    KYC (PAN, Aadhaar, bank, live photo) will be required after signup to activate Fintech (AEPS, DMT, BBPS) services.
                  </div>
                  <Button className="mt-4 w-full bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold" onClick={submitB2b} disabled={loading}>{loading?'Registering...':'Register as Partner'} <ArrowRight className="w-4 h-4 ml-1"/></Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="bg-gradient-to-br from-blue-700 via-emerald-500 to-orange-500 text-white shadow-xl">
            <CardHeader><CardTitle>Why choose {tab==='b2b'?'Partner':'Customer'} account?</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {tab === 'b2b' ? [
                { icon: Wallet, t:'Own Wallet & Instant Payouts' },
                { icon: TrendingUp, t:'Commissions on all transactions' },
                { icon: Users, t:'Team building — create your own retailers' },
                { icon: ShieldCheck, t:'AEPS, DMT, BBPS, Banking, Loans, Insurance leads' }
              ].map((r,i)=>(
                <div key={i} className="flex items-start gap-2"><r.icon className="w-5 h-5 text-orange-200 shrink-0"/><span>{r.t}</span></div>
              )) : [
                'Direct service purchase (ITR, GST, ROC, Trademark)',
                'Software, Academy & Training access',
                'Track orders, download invoices',
                'No subscription — pay per service'
              ].map((t,i)=>(
                <div key={i} className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200 shrink-0"/><span>{t}</span></div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function Register(){ return <Suspense><RegisterInner/></Suspense> }
