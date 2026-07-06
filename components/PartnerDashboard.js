'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Wallet, TrendingUp, Users, LogOut, Send, Zap, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { api, getUser, getToken, clearToken } from '@/lib/api'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

export default function PartnerDashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [wallets, setWallets] = useState([])
  const [txns, setTxns] = useState([])
  const [loanLeads, setLoanLeads] = useState([])
  const [aeps, setAeps] = useState({ aadhaar:'', mobile:'', bankIin:'607153', amount:500 })
  const [wa, setWa] = useState({ mobile:'', message:'Hi from Dhangro!' })
  const [waLink, setWaLink] = useState('')

  useEffect(()=>{
    if (!getToken()) { router.push('/login'); return }
    setUser(getUser())
    api('/eko/wallets').then(setWallets).catch(()=>{})
    api('/eko-transactions').then(setTxns).catch(()=>{})
    api('/loan-leads').then(setLoanLeads).catch(()=>{})
  }, [])

  const runAeps = async (kind) => {
    try {
      const url = kind === 'balance' ? '/eko/aeps/balance-inquiry' : '/eko/aeps/withdraw'
      const r = await api(url, { method:'POST', body: aeps })
      toast.success(`AEPS ${kind}: ${r.transaction?.status}`)
      api('/eko/wallets').then(setWallets)
      api('/eko-transactions').then(setTxns)
    } catch(e){ toast.error(e.message) }
  }

  const sendWa = async (mode) => {
    try {
      const r = await api('/whatsapp/send', { method:'POST', body: { ...wa, mode, module: 'partner_dashboard' } })
      if (mode === 'manual' && r.link) { setWaLink(r.link); window.open(r.link, '_blank') }
      else toast.success('WhatsApp '+(r.ok?'sent':'failed'))
    } catch(e){ toast.error(e.message) }
  }

  const logout = () => { api('/auth/logout',{method:'POST'}).catch(()=>{}); clearToken(); router.push('/login') }

  if (!user) return null

  const totalCommission = wallets.reduce((a,w)=>a+(w.balance||0), 0)
  const successful = txns.filter(t=>t.status==='success').length

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2"><img src={LOGO} alt="Dhangro" className="h-10"/><Badge variant="outline" className="border-emerald-500 text-emerald-700 font-bold uppercase">{user.role?.replace('_',' ')}</Badge></Link>
          <div className="flex items-center gap-2"><span className="text-sm hidden md:inline">{user.name}</span><Button variant="outline" size="sm" onClick={logout}><LogOut className="w-4 h-4 mr-1"/>Logout</Button></div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {[
            { l:'Total Commission', v:`₹${totalCommission.toFixed(2)}`, c:'from-emerald-500 to-teal-500', i:Wallet },
            { l:'Transactions', v:txns.length, c:'from-blue-500 to-cyan-500', i:TrendingUp },
            { l:'Successful', v:successful, c:'from-orange-500 to-red-500', i:Zap },
            { l:'Loan Leads', v:loanLeads.length, c:'from-violet-500 to-pink-500', i:Users }
          ].map((s,i)=>(
            <Card key={i} className="overflow-hidden">
              <div className={`h-1 bg-gradient-to-r ${s.c}`}></div>
              <CardContent className="pt-4"><div className="flex items-center justify-between"><div><div className="text-xs text-muted-foreground uppercase">{s.l}</div><div className="text-2xl font-black">{s.v}</div></div><s.i className="w-8 h-8 text-slate-300"/></div></CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="aeps">
          <TabsList><TabsTrigger value="aeps">AEPS / DMT / BBPS</TabsTrigger><TabsTrigger value="wallets">My Wallets</TabsTrigger><TabsTrigger value="txns">Transactions</TabsTrigger><TabsTrigger value="loans">Loan Leads</TabsTrigger><TabsTrigger value="wa">WhatsApp Tools</TabsTrigger></TabsList>

          <TabsContent value="aeps" className="mt-4">
            <Card>
              <CardHeader><CardTitle>AEPS Cash Withdrawal / Balance Inquiry</CardTitle><p className="text-sm text-muted-foreground">Eko v3 Aadhaar-Enabled Payment. Aadhaar is masked and encrypted at rest. Commissions credit to your AEPS wallet.</p></CardHeader>
              <CardContent className="grid md:grid-cols-4 gap-3">
                <div><Label>Aadhaar</Label><Input placeholder="12 digits" value={aeps.aadhaar} onChange={e=>setAeps({...aeps, aadhaar:e.target.value})}/></div>
                <div><Label>Mobile</Label><Input value={aeps.mobile} onChange={e=>setAeps({...aeps, mobile:e.target.value})}/></div>
                <div><Label>Bank IIN</Label><Input value={aeps.bankIin} onChange={e=>setAeps({...aeps, bankIin:e.target.value})}/></div>
                <div><Label>Amount</Label><Input type="number" value={aeps.amount} onChange={e=>setAeps({...aeps, amount:Number(e.target.value)})}/></div>
                <div className="md:col-span-4 flex gap-2"><Button className="bg-blue-600 text-white" onClick={()=>runAeps('balance')}>Balance Inquiry</Button><Button className="bg-emerald-600 text-white" onClick={()=>runAeps('withdraw')}>Cash Withdrawal</Button></div>
                <div className="md:col-span-4 text-xs text-muted-foreground">Fingerprint biometric step is handled by Eko’s biometric SDK in production. Test/mock mode returns simulated success.</div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="wallets" className="mt-4">
            <Card><CardHeader><CardTitle>Separate Eko Wallets</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Wallet Type</TableHead><TableHead className="text-right">Balance</TableHead><TableHead>Updated</TableHead></TableRow></TableHeader><TableBody>
              {wallets.map(w => <TableRow key={w.id}><TableCell><Badge>{w.walletType}</Badge></TableCell><TableCell className="text-right font-mono text-emerald-700 font-bold">₹{Number(w.balance||0).toFixed(2)}</TableCell><TableCell className="text-xs">{w.updatedAt?new Date(w.updatedAt).toLocaleString('en-IN'):''}</TableCell></TableRow>)}
              {wallets.length===0 && <TableRow><TableCell colSpan={3} className="text-center py-6 text-muted-foreground">No wallets yet — run any AEPS/DMT/BBPS transaction to open one.</TableCell></TableRow>}
            </TableBody></Table></CardContent></Card>
          </TabsContent>

          <TabsContent value="txns" className="mt-4">
            <Card><CardHeader><CardTitle>My Fintech Transactions</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Service</TableHead><TableHead>Aadhaar/Mobile</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Commission</TableHead><TableHead>Status</TableHead><TableHead>Eko TxnID</TableHead></TableRow></TableHeader><TableBody>
              {txns.map(t => <TableRow key={t.id}><TableCell className="text-xs">{new Date(t.createdAt).toLocaleString('en-IN')}</TableCell><TableCell><Badge variant="secondary">{t.service}</Badge></TableCell><TableCell className="text-xs">{t.aadhaarMasked||t.mobile}</TableCell><TableCell className="text-right font-mono">₹{Number(t.amount||0).toFixed(2)}</TableCell><TableCell className="text-right font-mono text-emerald-700">₹{Number(t.commission||0).toFixed(2)}</TableCell><TableCell><Badge variant={t.status==='success'?'default':'destructive'}>{t.status}</Badge></TableCell><TableCell className="text-xs font-mono">{t.ekoTxnId}</TableCell></TableRow>)}
              {txns.length===0 && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No transactions yet</TableCell></TableRow>}
            </TableBody></Table></CardContent></Card>
          </TabsContent>

          <TabsContent value="loans" className="mt-4">
            <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Loan Leads (GroMo)</CardTitle><Link href="/loans" target="_blank"><Button variant="outline" size="sm">Open Loans Page</Button></Link></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Customer</TableHead><TableHead>Product</TableHead><TableHead>Status</TableHead><TableHead>Redirect</TableHead></TableRow></TableHeader><TableBody>
              {loanLeads.map(l => <TableRow key={l.id}><TableCell className="text-xs">{new Date(l.createdAt).toLocaleString('en-IN')}</TableCell><TableCell>{l.firstName} {l.lastName}<div className="text-[10px] text-muted-foreground">{l.phoneNumber}</div></TableCell><TableCell>{l.product}</TableCell><TableCell><Badge>{l.status}</Badge></TableCell><TableCell>{l.redirectUrl?<a href={l.redirectUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline text-xs">Open</a>:''}</TableCell></TableRow>)}
              {loanLeads.length===0 && <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No leads yet</TableCell></TableRow>}
            </TableBody></Table></CardContent></Card>
          </TabsContent>

          <TabsContent value="wa" className="mt-4">
            <Card><CardHeader><CardTitle>WhatsApp Tools</CardTitle><p className="text-sm text-muted-foreground">Send via Manual mode (click-to-chat) or API mode (if Super Admin has configured provider). Delivery status only in API mode.</p></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid md:grid-cols-2 gap-3"><div><Label>Customer Mobile</Label><Input value={wa.mobile} onChange={e=>setWa({...wa, mobile:e.target.value})}/></div><div><Label>Message</Label><Input value={wa.message} onChange={e=>setWa({...wa, message:e.target.value})}/></div></div>
                <div className="flex gap-2"><Button onClick={()=>sendWa('manual')} className="bg-emerald-600 text-white"><MessageCircle className="w-4 h-4 mr-1"/>Open WhatsApp (Manual)</Button><Button onClick={()=>sendWa('api')} className="bg-blue-600 text-white"><Send className="w-4 h-4 mr-1"/>Send via API</Button></div>
                {waLink && <div className="text-xs bg-slate-100 p-2 rounded"><b>Link:</b> <a href={waLink} target="_blank" rel="noreferrer" className="text-blue-600 underline break-all">{waLink}</a></div>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
