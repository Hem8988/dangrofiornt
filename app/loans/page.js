'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sparkles, ArrowRight, CheckCircle2, TrendingUp, Zap, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

export default function LoansPage() {
  const [offer, setOffer] = useState(null)
  const [services, setServices] = useState([])
  const [leadOpen, setLeadOpen] = useState(false)
  const [lead, setLead] = useState({ name:'', mobile:'', email:'', city:'', serviceInterest:'' })

  useEffect(() => {
    api('/public/loan-offer').then(setOffer).catch(()=>{})
    api('/public/services?category=loans').then(setServices).catch(()=>{})
  }, [])

  const submitLead = async () => {
    if (!lead.name || !lead.mobile) { toast.error('Name and mobile required'); return }
    try { await api('/public/lead', { method:'POST', body: { ...lead, source:'loan_page' } }); toast.success('Thanks! Our loan expert will call you back.'); setLeadOpen(false); setLead({ name:'', mobile:'', email:'', city:'', serviceInterest:'' }) } catch(e){ toast.error(e.message) }
  }

  const openOffer = () => {
    if (!offer?.url) { toast.error('Loan offer link not configured'); return }
    if (offer.openInNewTab) window.open(offer.url, '_blank', 'noopener,noreferrer')
    else window.location.href = offer.url
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-blue-50">
      <header className="bg-white/95 backdrop-blur border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/"><img src={LOGO} alt="Dhangro" className="h-10"/></Link>
          <div className="flex gap-2"><Link href="/login"><Button variant="outline" size="sm">Login</Button></Link><Link href="/register?type=partner"><Button size="sm" className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold">Join Dhangro</Button></Link></div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-blue-600 to-orange-500"></div>
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-400/40 blur-3xl"></div>
        <div className="relative container mx-auto px-4 py-14 md:py-20 text-white">
          <Badge className="bg-white/20 text-white border-white/30"><Sparkles className="w-3 h-3 mr-1"/> 25+ Banks & NBFCs</Badge>
          <h1 className="mt-3 text-4xl md:text-6xl font-black leading-tight">Loans made <span className="underline decoration-yellow-300">instant, digital</span> & paperless</h1>
          <p className="mt-3 text-lg text-white/95 max-w-2xl">Personal, Business, Home, Car, Gold, Education & more — apply once, get eligible offers from top lenders.</p>
        </div>
      </section>

      {/* BEST OFFER CARD - configurable via Super Admin */}
      {offer?.enabled && offer?.showOnLoanPage !== false && (
        <section className="container mx-auto px-4 -mt-10 relative z-10">
          <Card className="border-4 border-orange-400 shadow-2xl bg-gradient-to-br from-yellow-50 via-orange-50 to-white">
            <CardContent className="p-6 md:p-10">
              <div className="grid md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2">
                  <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white"><Zap className="w-3 h-3 mr-1"/> BEST OFFER LIVE</Badge>
                  <h2 className="mt-2 text-2xl md:text-4xl font-black text-slate-900">{offer.title || 'Check Best Loan Offer'}</h2>
                  <p className="mt-2 text-slate-700">{offer.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-3 max-w-md">
                    <div className="text-center"><div className="text-xl font-black text-emerald-600">60 sec</div><div className="text-[10px] uppercase text-muted-foreground">Apply</div></div>
                    <div className="text-center"><div className="text-xl font-black text-blue-600">25+</div><div className="text-[10px] uppercase text-muted-foreground">Lenders</div></div>
                    <div className="text-center"><div className="text-xl font-black text-orange-600">100%</div><div className="text-[10px] uppercase text-muted-foreground">Digital</div></div>
                  </div>
                </div>
                <div className="text-center">
                  <Button size="lg" onClick={openOffer} className="w-full bg-gradient-to-r from-emerald-500 via-orange-500 to-red-500 hover:brightness-110 text-white font-bold text-sm md:text-base py-4 shadow-lg">
                    {offer.buttonText || 'Check Your Best Loan Offer'} <ArrowRight className="w-4 h-4 ml-1"/>
                  </Button>
                  <div className="text-[10px] text-muted-foreground mt-2">Powered by our lending partner network</div>
                </div>
              </div>
              {offer.disclaimer && <div className="mt-6 pt-4 border-t text-xs text-muted-foreground">{offer.disclaimer}</div>}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Trust strip */}
      <section className="container mx-auto px-4 py-10">
        <div className="grid md:grid-cols-4 gap-4">
          {[{icon:CheckCircle2,t:'Zero paperwork',c:'text-emerald-600'},{icon:TrendingUp,t:'Best rates from 10.5% p.a.',c:'text-blue-600'},{icon:Zap,t:'Instant e-KYC',c:'text-orange-600'},{icon:ShieldCheck,t:'Secured & compliant',c:'text-emerald-600'}].map((f,i)=>(
            <div key={i} className="flex items-center gap-3 p-4 rounded-xl bg-white border">
              <f.icon className={`w-8 h-8 ${f.c}`}/><span className="font-semibold">{f.t}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Loan products */}
      <section className="container mx-auto px-4 py-6">
        <div className="text-center mb-8"><Badge className="bg-blue-50 text-blue-700 border border-blue-200">All Loans</Badge><h2 className="mt-2 text-3xl md:text-4xl font-black">Choose your loan type</h2></div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {services.map(s => (
            <Card key={s.id} className="hover:shadow-xl transition border-t-4 border-t-orange-500">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="text-3xl w-12 h-12 rounded-xl bg-gradient-to-br from-orange-100 to-emerald-100 grid place-items-center">{s.icon}</div>
                  <CardTitle className="text-base">{s.name}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">{s.description}</p>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" onClick={openOffer} className="flex-1 bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold">Apply Now</Button>
                  <Button size="sm" variant="outline" onClick={()=>{ setLead(l=>({ ...l, serviceInterest: s.name })); setLeadOpen(true) }}>Enquire</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="bg-slate-900 text-white py-10 mt-10">
        <div className="container mx-auto px-4 text-center text-sm text-white/70">
          © {new Date().getFullYear()} Dhangro — Grow Together, Digitally. Powered by <span className="text-orange-300 font-bold">Lakshya Tax Consultancy Services India Private Limited</span>.
        </div>
      </footer>

      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Get a callback</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div><Label>Name*</Label><Input value={lead.name} onChange={e=>setLead({...lead, name:e.target.value})}/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mobile*</Label><Input value={lead.mobile} onChange={e=>setLead({...lead, mobile:e.target.value})}/></div>
              <div><Label>Email</Label><Input value={lead.email} onChange={e=>setLead({...lead, email:e.target.value})}/></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>City</Label><Input value={lead.city} onChange={e=>setLead({...lead, city:e.target.value})}/></div>
              <div><Label>Interested In</Label><Input value={lead.serviceInterest} onChange={e=>setLead({...lead, serviceInterest:e.target.value})}/></div>
            </div>
            <Button className="mt-2 bg-gradient-to-r from-blue-600 to-orange-500 text-white font-bold" onClick={submitLead}>Submit</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
