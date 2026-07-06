'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Menu, X, Download, Phone, Mail, MapPin, Sparkles, ArrowRight, ShieldCheck, Zap, Users, TrendingUp, Award, CheckCircle2, PlayCircle, FileDown, GraduationCap, Package } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'

const LOGO_FALLBACK = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

const Home = () => {
  const [menus, setMenus] = useState([])
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [webinars, setWebinars] = useState([])
  const [loanOffer, setLoanOffer] = useState(null)
  const [softwareItems, setSoftwareItems] = useState([])
  const [academyItems, setAcademyItems] = useState([])
  const [partnerPlans, setPartnerPlans] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [upcomingWebinar, setUpcomingWebinar] = useState(null)
  const [contactInfo, setContactInfo] = useState(null)
  const [app, setApp] = useState({ appName: 'Dhangro', tagline: 'Grow Together, Digitally', logo: LOGO_FALLBACK, poweredBy: 'Lakshya Tax Consultancy Services India Private Limited' })
  const [openMenu, setOpenMenu] = useState(false)
  const [installEvt, setInstallEvt] = useState(null)
  const [leadOpen, setLeadOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [partnerRegOpen, setPartnerRegOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [partnerReg, setPartnerReg] = useState({ name:'', mobile:'', email:'', city:'' })
  const [regSubmitted, setRegSubmitted] = useState(null)
  const [lead, setLead] = useState({ name:'', mobile:'', email:'', city:'', serviceInterest:'' })
  const [webinarSelected, setWebinarSelected] = useState(null)
  const [activePlay, setActivePlay] = useState(null)

  useEffect(() => {
    Promise.all([
      api('/public/menus').catch(()=>[]),
      api('/public/categories').catch(()=>[]),
      api('/public/services-all').catch(()=>[]),
      api('/public/webinars').catch(()=>[]),
      api('/public/app').catch(()=>({})),
      api('/public/loan-offer').catch(()=>null),
      api('/public/software-items').catch(()=>[]),
      api('/public/academy-items').catch(()=>[]),
      api('/public/partner-plans').catch(()=>[]),
      api('/public/testimonials').catch(()=>[]),
      api('/public/upcoming-webinar').catch(()=>null),
      api('/public/contact').catch(()=>({}))
    ]).then(([m,c,s,w,a,lo,sw,ac,pp,ts,uw,ct]) => { setMenus(m); setCategories(c); setServices(s); setWebinars(w); if (a && a.appName) setApp({ ...app, ...a, logo: a.logo || LOGO_FALLBACK }); setLoanOffer(lo); setSoftwareItems(sw||[]); setAcademyItems(ac||[]); setPartnerPlans(pp||[]); setTestimonials(ts||[]); setUpcomingWebinar(uw); setContactInfo(ct||{}) })
    const beforeInstall = (e) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', beforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', beforeInstall)
  }, [])

  const installApp = async () => {
    if (!installEvt) { toast.info('Install prompt not available. Use browser menu → Install App.'); return }
    installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null)
  }

  const submitLead = async () => {
    if (!lead.name || !lead.mobile) { toast.error('Name and mobile are required'); return }
    try {
      const payload = { ...lead }
      if (webinarSelected) payload.autoWebinarId = webinarSelected.id
      const res = await api('/public/lead', { method:'POST', body: payload })
      toast.success(res.webinar ? 'You are registered for the webinar. Check your WhatsApp!' : 'Thanks! Team Dhangro will connect with you soon.')
      setLeadOpen(false); setLead({ name:'', mobile:'', email:'', city:'', serviceInterest:'' }); setWebinarSelected(null)
    } catch(e){ toast.error(e.message) }
  }

  const submitJoin = async () => {
    if (!lead.name || !lead.mobile) { toast.error('Name and mobile are required'); return }
    try {
      await api('/public/lead', { method:'POST', body: { ...lead, serviceInterest: 'Become Partner - '+(lead.serviceInterest||'General'), source:'become_partner' } })
      toast.success('Welcome to Dhangro! Our onboarding team will call you.')
      setJoinOpen(false); setLead({ name:'', mobile:'', email:'', city:'', serviceInterest:'' })
    } catch(e){ toast.error(e.message) }
  }

  const openWebinarReg = (w) => { setWebinarSelected(w); setLead(l=>({ ...l, serviceInterest: w.title })); setLeadOpen(true) }

  const openPartnerReg = (plan) => { setSelectedPlan(plan); setPartnerReg({ name:'', mobile:'', email:'', city:'' }); setRegSubmitted(null); setPartnerRegOpen(true) }
  const submitPartnerReg = async () => {
    if (!partnerReg.name || !partnerReg.mobile) { toast.error('Name aur mobile zaruri hain'); return }
    try {
      const res = await api('/public/partner-register', { method:'POST', body: { ...partnerReg, tier: selectedPlan.tier, planId: selectedPlan.id, amount: selectedPlan.investment } })
      setRegSubmitted(res)
      toast.success('Registration submitted! Payment details neeche dekho.')
    } catch(e){ toast.error(e.message) }
  }

  const formatWebinarDate = (iso) => {
    if (!iso) return ''
    try { const d = new Date(iso); return d.toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) } catch { return iso }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b shadow-sm">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img src={app.logo || LOGO_FALLBACK} alt="Dhangro" className="h-10 md:h-12 w-auto"/>
          </Link>
          <nav className="hidden lg:flex items-center gap-1">
            {menus.map(m => (<Link key={m.id} href={m.href} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-blue-700 transition">{m.label}</Link>))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={installApp} className="hidden md:inline-flex border-blue-500 text-blue-700 hover:bg-blue-50"><Download className="w-4 h-4 mr-1"/>Install App</Button>
            <Link href="/login"><Button size="sm" variant="outline" className="border-blue-600 text-blue-700 hover:bg-blue-50 font-bold">Login</Button></Link>
            <Button size="sm" onClick={()=>setJoinOpen(true)} className="bg-gradient-to-r from-emerald-500 to-orange-500 hover:from-emerald-600 hover:to-orange-600 text-white font-bold shadow-md">Join Dhangro</Button>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={()=>setOpenMenu(!openMenu)}>{openMenu? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}</Button>
          </div>
        </div>
        {openMenu && (
          <div className="lg:hidden border-t px-4 py-2 grid gap-1">
            {menus.map(m => (<Link key={m.id} href={m.href} onClick={()=>setOpenMenu(false)} className="px-3 py-2 rounded hover:bg-blue-50 font-medium">{m.label}</Link>))}
            <Button variant="outline" size="sm" onClick={installApp} className="border-blue-500 text-blue-700"><Download className="w-4 h-4 mr-1"/>Install Dhangro App</Button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-700 via-emerald-500 to-orange-500"></div>
        <div className="absolute inset-0 opacity-25" style={{backgroundImage:'radial-gradient(circle at 20% 20%, #fff 1px, transparent 1px), radial-gradient(circle at 80% 60%, #fff 1px, transparent 1px)', backgroundSize:'40px 40px'}}></div>
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-400/30 blur-3xl"></div>
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-blue-500/40 blur-3xl"></div>
        <div className="relative container mx-auto px-4 py-16 md:py-24 text-white">
          <div className="max-w-3xl">
            <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30"><Sparkles className="w-3 h-3 mr-1"/> India’s next-gen fintech partner network</Badge>
            <h1 className="mt-4 text-4xl md:text-6xl font-black leading-tight">{app.tagline || 'Grow Together, Digitally'}</h1>
            <p className="mt-4 text-lg text-white/95 max-w-2xl">Fintech • Loans • Insurance • Taxation • Software • Academy — one platform, 1000+ partners, complete digital operations.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={()=>setJoinOpen(true)} className="bg-white text-blue-700 hover:bg-orange-100 font-bold shadow-lg">Join Dhangro <ArrowRight className="w-4 h-4 ml-1"/></Button>
              <Button size="lg" variant="outline" onClick={installApp} className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-blue-700 font-bold"><Download className="w-4 h-4 mr-1"/>Install Dhangro App</Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm">
              <div className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> 100% Digital Onboarding</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> Instant Payouts</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> Trusted by 1000+ Partners</div>
            </div>
          </div>
        </div>
      </section>

      {/* Loan Best Offer Banner removed from homepage per client request.
          Available only on /loans page — B2B partners earn commission on referrals via their own links. */}

      {/* Upcoming Webinar - Prominent (Register with Google Meet) */}
      {upcomingWebinar?.enabled && (
        <section className="relative bg-gradient-to-r from-orange-500 via-rose-500 to-pink-600 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-20" style={{backgroundImage:'radial-gradient(circle at 10% 20%, #fff 2px, transparent 2px), radial-gradient(circle at 90% 80%, #fff 1.5px, transparent 1.5px)', backgroundSize:'60px 60px'}}></div>
          <div className="container mx-auto px-4 py-8 relative">
            <div className="flex flex-col lg:flex-row items-center gap-6 justify-between">
              <div className="flex items-center gap-4 flex-1">
                <div className="hidden sm:grid place-items-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur border border-white/30">
                  <PlayCircle className="w-9 h-9"/>
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-white text-rose-600 font-bold animate-pulse">🔴 LIVE WEBINAR</Badge>
                    <Badge className="bg-black/30 text-white border-white/30">{upcomingWebinar.meetPlatform || 'Google Meet'}</Badge>
                    <Badge className="bg-black/30 text-white border-white/30">{upcomingWebinar.language}</Badge>
                  </div>
                  <div className="mt-1.5 text-xl md:text-2xl font-black">{upcomingWebinar.title}</div>
                  <div className="text-sm text-white/90 mt-0.5">{upcomingWebinar.subtitle}</div>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs md:text-sm">
                    <span className="inline-flex items-center gap-1">📅 <b>{formatWebinarDate(upcomingWebinar.dateTime)}</b></span>
                    <span className="inline-flex items-center gap-1">⏱ {upcomingWebinar.duration} min</span>
                    <span className="inline-flex items-center gap-1">🎤 {upcomingWebinar.speaker}</span>
                    <span className="inline-flex items-center gap-1">💺 {upcomingWebinar.seatsFilled}/{upcomingWebinar.seats} seats</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch gap-2 shrink-0">
                <Button size="lg" onClick={()=>setLeadOpen(true)} className="bg-white text-rose-600 hover:bg-orange-100 font-black shadow-xl text-base">
                  <PlayCircle className="w-5 h-5 mr-2"/>Register Free – Google Meet
                </Button>
                {upcomingWebinar.meetLink && (
                  <a href={upcomingWebinar.meetLink} target="_blank" rel="noreferrer">
                    <Button size="lg" variant="outline" className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-rose-600 font-bold w-full">Join Meet Now</Button>
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Stats strip */}
      <section className="bg-white border-b">
        <div className="container mx-auto px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[{icon:Users, num:'10K+', lbl:'Active Users', c:'text-blue-600'}, {icon:TrendingUp, num:services.length+'+', lbl:'Services', c:'text-emerald-600'}, {icon:Award, num:'50+', lbl:'Cities', c:'text-orange-600'}, {icon:ShieldCheck, num:'99.9%', lbl:'Uptime', c:'text-blue-600'}].map((s,i)=>(
            <div key={i} className="text-center">
              <s.icon className={`w-8 h-8 mx-auto ${s.c}`}/>
              <div className="text-3xl font-black mt-1">{s.num}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide">{s.lbl}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 container mx-auto px-4">
        <div className="text-center mb-10">
          <div className="inline-block"><span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">Categories</span></div>
          <h2 className="text-3xl md:text-4xl font-black mt-3">Everything you need to grow</h2>
          <p className="text-muted-foreground mt-2">Managed dynamically by Super Admin</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((c,i) => {
            const gradients = ['from-blue-500 to-blue-600', 'from-emerald-500 to-teal-600', 'from-orange-500 to-red-500', 'from-blue-600 to-emerald-500', 'from-emerald-500 to-orange-500', 'from-orange-500 to-blue-600']
            const grad = gradients[i % gradients.length]
            return (
              <Link key={c.id} href="#services" className="group">
                <div className={`rounded-2xl p-5 h-full text-center bg-gradient-to-br ${grad} text-white shadow-md hover:shadow-2xl transition-all hover:-translate-y-1`}>
                  <div className="text-4xl mb-2">{c.icon}</div>
                  <div className="font-bold">{c.name}</div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-16 bg-gradient-to-b from-blue-50 via-white to-orange-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <div className="inline-block"><span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider">Services</span></div>
            <h2 className="text-3xl md:text-4xl font-black mt-3">All Dhangro Services</h2>
            <p className="text-muted-foreground mt-2">{services.length} services live across {categories.length} categories — all dynamic from Super Admin</p>
          </div>
          <CategoryTabs categories={categories} services={services} onEnquire={(s)=>{ setLead(l=>({ ...l, serviceInterest: s.name })); setLeadOpen(true) }}/>
        </div>
      </section>

      {/* Software Downloads */}
      {softwareItems.length > 0 && (
        <section id="software" className="py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <div className="inline-block"><span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold uppercase tracking-wider">Software Suite</span></div>
              <h2 className="text-3xl md:text-4xl font-black mt-3">Dhangro Software — Tally, Taxation, Billing & More</h2>
              <p className="text-muted-foreground mt-2">Ready-to-use software for retailers, taxation practitioners & businesses. Download aur turant chalao.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {softwareItems.map(sw => (
                <Card key={sw.id} className="border-2 border-teal-100 hover:border-teal-400 hover:shadow-xl transition group">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-100 to-emerald-100 grid place-items-center text-3xl">{sw.iconUrl || '💻'}</div>
                      {sw.isFree ? <Badge className="bg-emerald-500 text-white">FREE</Badge> : <Badge className="bg-orange-500 text-white">₹{sw.price}</Badge>}
                    </div>
                    <CardTitle className="mt-3 text-lg">{sw.name}</CardTitle>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <Badge variant="secondary" className="text-[10px]">v{sw.version}</Badge>
                      <Badge variant="outline" className="text-[10px] capitalize">{sw.category}</Badge>
                      <Badge variant="outline" className="text-[10px]">{sw.platform}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">{sw.description}</p>
                    {sw.features && sw.features.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {sw.features.slice(0,3).map((f,i) => (
                          <li key={i} className="flex items-center gap-2 text-xs text-slate-600"><CheckCircle2 className="w-3.5 h-3.5 text-teal-500 shrink-0"/>{f}</li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div className="text-xs text-muted-foreground">{sw.size || '—'}</div>
                      {sw.downloadUrl ? (
                        <a href={sw.downloadUrl} target="_blank" rel="noreferrer" className="flex-1">
                          <Button size="sm" className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold"><FileDown className="w-4 h-4 mr-1"/>Download</Button>
                        </a>
                      ) : (
                        <Button size="sm" onClick={()=>{ setLead(l=>({ ...l, serviceInterest: sw.name })); setLeadOpen(true) }} className="flex-1 bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-bold">Enquire</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Become Partner - 3-tier Plans with Minimum Investment */}
      <section id="partner" className="py-20 bg-gradient-to-b from-slate-50 via-white to-blue-50/60">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <Badge className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white border-0"><Zap className="w-3 h-3 mr-1"/> Business Partnership</Badge>
            <h2 className="mt-3 text-3xl md:text-5xl font-black bg-gradient-to-r from-blue-700 via-emerald-600 to-orange-600 bg-clip-text text-transparent">Become a Dhangro Partner</h2>
            <p className="mt-3 text-slate-600 text-lg">Retailer, Distributor ya Whitelabel — apne budget & goal ke hisab se plan choose karein aur turant kamai shuru karein.</p>
            <div className="flex flex-wrap justify-center gap-3 mt-4 text-xs">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white shadow border"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500"/> RBI-guided Fintech</span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white shadow border"><Award className="w-3.5 h-3.5 text-orange-500"/> ISO 27001 Ready</span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white shadow border"><Users className="w-3.5 h-3.5 text-blue-600"/> 1000+ active partners</span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white shadow border"><TrendingUp className="w-3.5 h-3.5 text-pink-500"/> ₹50Cr+ txn/month</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {partnerPlans.map(plan => (
              <div key={plan.id} className={`relative rounded-3xl bg-white border-2 shadow-lg hover:shadow-2xl transition-all group ${plan.popular ? 'border-blue-500 md:-mt-4 md:mb-4 scale-100 md:scale-105' : 'border-slate-200'}`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 text-white text-xs font-black shadow-lg">⭐ MOST POPULAR</div>}
                <div className="p-6 md:p-7">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-2xl grid place-items-center text-3xl shadow-md" style={{background: `linear-gradient(135deg, ${plan.color}22, ${plan.color}44)`}}>{plan.icon}</div>
                    <div className="flex-1">
                      <div className="text-lg font-black text-slate-900">{plan.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{plan.tagline}</div>
                    </div>
                  </div>

                  <div className="mt-6 py-4 border-y border-slate-100">
                    <div className="text-xs uppercase tracking-wider font-bold text-slate-500">Minimum Investment</div>
                    <div className="flex items-end gap-1 mt-1">
                      <span className="text-4xl font-black" style={{color: plan.color}}>₹{plan.investment.toLocaleString('en-IN')}</span>
                      <span className="text-sm text-slate-500 pb-1">{plan.period}</span>
                    </div>
                    <div className="mt-2 space-y-0.5 text-[11px] text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5">
                      <div className="flex justify-between"><span>Base fee</span><span>₹{plan.investment.toLocaleString('en-IN')}</span></div>
                      <div className="flex justify-between"><span>GST @ 18%</span><span>₹{Math.round(plan.investment * 0.18).toLocaleString('en-IN')}</span></div>
                      <div className="flex justify-between font-black text-slate-900 border-t pt-0.5" style={{color: plan.color}}><span>Total payable</span><span>₹{Math.round(plan.investment * 1.18).toLocaleString('en-IN')}</span></div>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Inclusive of 18% GST • 7-day refund policy*</div>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs font-bold uppercase text-slate-600 mb-2">What you get</div>
                    <ul className="space-y-1.5">
                      {(plan.features||[]).map((f,i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{color: plan.color}}/>{f}</li>
                      ))}
                    </ul>
                  </div>

                  {plan.benefits && plan.benefits.length > 0 && (
                    <div className="mt-4 rounded-xl p-3 text-xs" style={{background: `${plan.color}0F`, border: `1px solid ${plan.color}33`}}>
                      <div className="font-bold mb-1" style={{color: plan.color}}>Extra Benefits</div>
                      <ul className="space-y-0.5">
                        {plan.benefits.map((b,i) => <li key={i} className="flex items-start gap-1.5"><span style={{color: plan.color}}>▸</span>{b}</li>)}
                      </ul>
                    </div>
                  )}

                  <Button onClick={()=>openPartnerReg(plan)} className="mt-6 w-full font-black text-base shadow-lg hover:shadow-xl transition-all text-white" style={{background: `linear-gradient(135deg, ${plan.color}, ${plan.color}dd)`}}>
                    Register – Pay ₹{Math.round(plan.investment * 1.18).toLocaleString('en-IN')} <ArrowRight className="w-4 h-4 ml-1"/>
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center text-sm text-slate-500">Confused which plan is best? <button onClick={()=>setJoinOpen(true)} className="text-blue-600 font-bold underline">Get a free consultation call →</button></div>
        </div>
      </section>

      {/* Academy - Training Videos, Courses, Webinars */}
      {(academyItems.length > 0 || webinars.length > 0) && (
        <section id="academy" className="py-16 bg-gradient-to-b from-orange-50 via-white to-emerald-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <div className="inline-block"><span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold uppercase tracking-wider">Dhangro Academy</span></div>
              <h2 className="text-3xl md:text-4xl font-black mt-3">Knowledge & Training Hub</h2>
              <p className="text-muted-foreground mt-2">Sikho, seedho paisa kamao — Videos, courses, PDFs aur live webinars ek jagah.</p>
            </div>

            {/* Academy items */}
            {academyItems.length > 0 && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                {academyItems.map(a => (
                  <Card key={a.id} className="border-2 border-pink-100 hover:border-orange-400 hover:shadow-xl transition overflow-hidden">
                    <div className="relative aspect-video bg-gradient-to-br from-pink-100 via-orange-100 to-yellow-100 grid place-items-center">
                      {a.thumbnailUrl ? (
                        <img src={a.thumbnailUrl} alt={a.title} className="w-full h-full object-cover"/>
                      ) : (
                        <div className="text-6xl">{a.contentType==='video'?'🎥':a.contentType==='pdf'?'📄':a.contentType==='course'?'🎓':'📚'}</div>
                      )}
                      {a.videoUrl && (
                        <button onClick={()=>setActivePlay(a)} className="absolute inset-0 bg-black/0 hover:bg-black/40 grid place-items-center group transition">
                          <PlayCircle className="w-16 h-16 text-white opacity-0 group-hover:opacity-100 transition drop-shadow-lg"/>
                        </button>
                      )}
                      <div className="absolute top-2 left-2 flex gap-1">
                        <Badge className="bg-white/95 text-slate-700 capitalize text-[10px]">{a.contentType}</Badge>
                        {a.duration && <Badge className="bg-black/50 text-white text-[10px]">{a.duration}</Badge>}
                      </div>
                      {a.isFree && <Badge className="absolute top-2 right-2 bg-emerald-500 text-white text-[10px]">FREE</Badge>}
                      {!a.isFree && <Badge className="absolute top-2 right-2 bg-orange-500 text-white text-[10px]">₹{a.price}</Badge>}
                    </div>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base line-clamp-2">{a.title}</CardTitle>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <Badge variant="outline" className="text-[10px]">{a.level}</Badge>
                        <Badge variant="outline" className="text-[10px] capitalize">{a.category}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                      <div className="text-[11px] text-muted-foreground mt-2">By <b>{a.instructor || 'Team Dhangro'}</b></div>
                      <div className="mt-3 flex gap-2">
                        {a.videoUrl && <Button size="sm" onClick={()=>setActivePlay(a)} className="flex-1 bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 text-white font-bold"><PlayCircle className="w-4 h-4 mr-1"/>Watch</Button>}
                        {a.resourceUrl && <a href={a.resourceUrl} target="_blank" rel="noreferrer" className="flex-1"><Button size="sm" variant="outline" className="w-full"><FileDown className="w-4 h-4 mr-1"/>Download</Button></a>}
                        {!a.videoUrl && !a.resourceUrl && <Button size="sm" onClick={()=>{ setLead(l=>({ ...l, serviceInterest: a.title })); setLeadOpen(true) }} className="flex-1 bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold">Enroll</Button>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Webinars */}
            {webinars.length > 0 && (
              <>
                <h3 className="text-2xl font-black text-center mb-6">🎯 Upcoming Free Webinars</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {webinars.map(w => (
                    <Card key={w.id} className="border-2 border-emerald-200 hover:border-orange-400 transition">
                      <CardHeader>
                        <Badge className="w-fit bg-emerald-100 text-emerald-700">{w.platform || 'Zoom'}</Badge>
                        <CardTitle className="mt-2">{w.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{w.description}</p>
                        <div className="mt-3 text-sm"><b>{w.date}</b> • {w.time} • {w.duration || 60} min</div>
                        <Button className="mt-4 w-full bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white font-bold" onClick={()=>openWebinarReg(w)}>Register Free</Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Video Player Dialog */}
      <Dialog open={!!activePlay} onOpenChange={(v)=>!v&&setActivePlay(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{activePlay?.title}</DialogTitle></DialogHeader>
          {activePlay?.videoUrl && (
            <div className="aspect-video w-full">
              <iframe src={activePlay.videoUrl} title={activePlay.title} className="w-full h-full rounded-lg" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/>
            </div>
          )}
          <p className="text-sm text-muted-foreground mt-2">{activePlay?.description}</p>
        </DialogContent>
      </Dialog>

      {/* Testimonials / Reviews */}
      {testimonials.length > 0 && (
        <section id="reviews" className="py-16 bg-gradient-to-b from-white to-slate-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10 max-w-2xl mx-auto">
              <Badge className="bg-gradient-to-r from-orange-500 to-pink-500 text-white border-0">⭐ Reviews & Ratings</Badge>
              <h2 className="mt-3 text-3xl md:text-4xl font-black">Loved by Partners Across India</h2>
              <div className="mt-3 flex items-center justify-center gap-2">
                <div className="flex text-orange-400 text-2xl">★★★★★</div>
                <span className="text-slate-600"><b>4.9/5</b> from <b>1,240+</b> verified partners</span>
              </div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map(t => (
                <div key={t.id} className="rounded-2xl bg-white p-6 shadow-lg hover:shadow-xl border-2 border-slate-100 hover:border-blue-200 transition relative">
                  <div className="absolute -top-3 -left-3 w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 grid place-items-center text-white text-2xl font-black shadow-md">&ldquo;</div>
                  <div className="flex text-orange-400 text-lg mb-2">{'★'.repeat(t.rating || 5)}</div>
                  <p className="text-slate-700 text-sm italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="mt-4 pt-4 border-t flex items-center gap-3">
                    <img src={t.avatarUrl} alt={t.name} className="w-11 h-11 rounded-full border-2 border-white shadow"/>
                    <div>
                      <div className="font-bold text-slate-900">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.role} • {t.city}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Banner */}
      <section className="py-10 bg-slate-900 text-white overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div><div className="text-3xl md:text-4xl font-black bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">₹50Cr+</div><div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Monthly Transactions</div></div>
            <div><div className="text-3xl md:text-4xl font-black bg-gradient-to-r from-emerald-400 to-orange-400 bg-clip-text text-transparent">1000+</div><div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Active Partners</div></div>
            <div><div className="text-3xl md:text-4xl font-black bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">50+</div><div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Cities Covered</div></div>
            <div><div className="text-3xl md:text-4xl font-black bg-gradient-to-r from-pink-400 to-blue-400 bg-clip-text text-transparent">99.9%</div><div className="text-xs text-slate-400 uppercase tracking-wider mt-1">System Uptime</div></div>
          </div>
        </div>
      </section>

      {/* Contact Section with Google Map */}
      <section id="contact" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10 max-w-2xl mx-auto">
            <Badge className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white border-0">📍 Get in Touch</Badge>
            <h2 className="mt-3 text-3xl md:text-4xl font-black">Contact Dhangro</h2>
            <p className="mt-2 text-slate-600">Support, Business enquiry ya Partnership – hum sabhi channels par uplabdh hain.</p>
          </div>
          <div className="grid lg:grid-cols-5 gap-6">
            {/* Left: Contact cards */}
            <div className="lg:col-span-2 space-y-3">
              <div className="rounded-2xl border-2 border-blue-100 p-5 hover:border-blue-400 hover:shadow-lg transition">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-100 grid place-items-center"><Phone className="w-5 h-5 text-blue-600"/></div>
                  <div>
                    <div className="text-xs uppercase font-bold text-slate-500">Call Us</div>
                    <div className="font-black text-lg text-slate-900">{contactInfo?.phone || '+91 90000 00000'}</div>
                    {contactInfo?.altPhone && <div className="text-sm text-slate-600">{contactInfo.altPhone}</div>}
                    <div className="text-xs text-slate-500 mt-1">{contactInfo?.workingHours || 'Mon – Sat • 10 AM – 7 PM'}</div>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border-2 border-emerald-100 p-5 hover:border-emerald-400 hover:shadow-lg transition">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 grid place-items-center"><Mail className="w-5 h-5 text-emerald-600"/></div>
                  <div>
                    <div className="text-xs uppercase font-bold text-slate-500">Email</div>
                    <div className="font-black text-slate-900">{contactInfo?.email || 'support@dhangro.com'}</div>
                    {contactInfo?.supportEmail && <div className="text-sm text-slate-600">{contactInfo.supportEmail}</div>}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border-2 border-orange-100 p-5 hover:border-orange-400 hover:shadow-lg transition">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-orange-100 grid place-items-center"><MapPin className="w-5 h-5 text-orange-600"/></div>
                  <div>
                    <div className="text-xs uppercase font-bold text-slate-500">Visit Us</div>
                    <div className="font-black text-slate-900">{contactInfo?.companyName || 'Dhangro HQ'}</div>
                    <div className="text-sm text-slate-600 mt-0.5">{contactInfo?.addressLine1}{contactInfo?.addressLine1 ? ',' : ''} {contactInfo?.addressLine2}</div>
                    <div className="text-sm text-slate-600">{contactInfo?.city}, {contactInfo?.state} – {contactInfo?.pincode}</div>
                  </div>
                </div>
              </div>
              {contactInfo?.whatsapp && (
                <a href={`https://wa.me/${(contactInfo.whatsapp||'').replace(/[^0-9]/g,'')}`} target="_blank" rel="noreferrer">
                  <div className="rounded-2xl border-2 border-emerald-200 p-5 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-emerald-500 grid place-items-center text-white text-xl">💬</div>
                      <div>
                        <div className="text-xs uppercase font-bold text-emerald-700">WhatsApp Chat</div>
                        <div className="font-black text-emerald-800">{contactInfo.whatsapp}</div>
                      </div>
                    </div>
                  </div>
                </a>
              )}
            </div>
            {/* Right: Google Map */}
            <div className="lg:col-span-3">
              <div className="rounded-2xl overflow-hidden shadow-xl border-4 border-white ring-1 ring-slate-200 h-full min-h-[360px] bg-slate-100">
                <iframe
                  title="Dhangro Location"
                  src={`https://www.google.com/maps?q=${contactInfo?.mapLat || 26.8467},${contactInfo?.mapLng || 80.9462}&z=${contactInfo?.mapZoom || 14}&output=embed`}
                  className="w-full h-full min-h-[360px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-14">
        <div className="container mx-auto px-4 grid md:grid-cols-4 gap-8">
          <div>
            <img src={app.logo || LOGO_FALLBACK} alt="Dhangro" className="h-12 w-auto bg-white rounded-lg p-1 mb-3"/>
            <p className="text-sm text-white/70">{app.tagline || 'Grow Together, Digitally'} — India’s multi-service fintech, insurance, loans, taxation, software partner network.</p>
          </div>
          <div>
            <div className="font-bold mb-3">Contact</div>
            <div className="space-y-2 text-sm text-white/80">
              <div className="flex items-center gap-2"><Phone className="w-4 h-4"/> 9917755860</div>
              <div className="flex items-center gap-2"><Mail className="w-4 h-4"/> info@dhangro.com</div>
              <div className="flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5"/><span>Bazpur, Udham Singh Nagar, Uttarakhand – 262401</span></div>
            </div>
          </div>
          <div>
            <div className="font-bold mb-3">Quick Links</div>
            <ul className="space-y-2 text-sm text-white/80">
              {menus.slice(0,6).map(m => <li key={m.id}><Link href={m.href} className="hover:text-orange-300">{m.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <div className="font-bold mb-3">Panels</div>
            <ul className="space-y-2 text-sm text-white/80">
              <li><Link href="/admin" className="hover:text-orange-300">Super Admin</Link></li>
              <li><Link href="/whitelabel" className="hover:text-orange-300">Whitelabel Admin</Link></li>
              <li><Link href="/distributor" className="hover:text-orange-300">Distributor</Link></li>
              <li><Link href="/retailer" className="hover:text-orange-300">Retailer/Advisor</Link></li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-10 pt-6 border-t border-white/10 text-sm text-white/60 flex flex-col md:flex-row md:justify-between items-center gap-3">
          <div>© {new Date().getFullYear()} Dhangro. All rights reserved.</div>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            <Link href="/policy/disclaimer" className="hover:text-orange-300">Disclaimer</Link>
            <span className="opacity-30">|</span>
            <Link href="/policy/refund-policy" className="hover:text-orange-300">Refund Policy</Link>
            <span className="opacity-30">|</span>
            <Link href="/policy/privacy-policy" className="hover:text-orange-300">Privacy Policy</Link>
            <span className="opacity-30">|</span>
            <Link href="/policy/terms-conditions" className="hover:text-orange-300">Terms & Conditions</Link>
          </div>
          <div className="text-white/80 text-center md:text-right">Powered by <span className="font-bold text-orange-300">{app.poweredBy || 'Lakshya Tax Consultancy Services India Private Limited'}</span></div>
        </div>
      </footer>

      {/* Lead Dialog */}
      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{webinarSelected ? `Register: ${webinarSelected.title}` : 'Enquire with Dhangro'}</DialogTitle></DialogHeader>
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

      {/* Join Dhangro Dialog */}
      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Join Dhangro as a Partner</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div><Label>Full Name*</Label><Input value={lead.name} onChange={e=>setLead({...lead, name:e.target.value})}/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mobile*</Label><Input value={lead.mobile} onChange={e=>setLead({...lead, mobile:e.target.value})}/></div>
              <div><Label>Email</Label><Input value={lead.email} onChange={e=>setLead({...lead, email:e.target.value})}/></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>City</Label><Input value={lead.city} onChange={e=>setLead({...lead, city:e.target.value})}/></div>
              <div><Label>Partner Type</Label><Input placeholder="Retailer / Advisor / Distributor" value={lead.serviceInterest} onChange={e=>setLead({...lead, serviceInterest:e.target.value})}/></div>
            </div>
            <Button className="mt-2 bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold" onClick={submitJoin}>Join Now</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Partner Registration Dialog with Payment Details */}
      <Dialog open={partnerRegOpen} onOpenChange={setPartnerRegOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-2xl">{selectedPlan?.icon}</span>
              Register as {selectedPlan?.name}
            </DialogTitle>
          </DialogHeader>
          {!regSubmitted ? (
            <div className="grid gap-3 mt-2">
              <div className="rounded-xl p-3 border-2" style={{background: (selectedPlan?.color||'#3b82f6')+'11', borderColor: (selectedPlan?.color||'#3b82f6')+'55'}}>
                <div className="text-sm font-semibold mb-1">Payment Breakdown</div>
                <div className="text-xs space-y-1">
                  <div className="flex justify-between"><span>Base fee</span><b>₹{selectedPlan?.investment?.toLocaleString('en-IN')}</b></div>
                  <div className="flex justify-between"><span>GST @ 18%</span><b>₹{Math.round((selectedPlan?.investment||0) * 0.18).toLocaleString('en-IN')}</b></div>
                  <div className="flex justify-between text-base pt-1 border-t border-slate-300/50 mt-1" style={{color: selectedPlan?.color}}><b>Total Payable</b><b>₹{Math.round((selectedPlan?.investment||0) * 1.18).toLocaleString('en-IN')}</b></div>
                </div>
                <div className="text-[10px] text-slate-600 mt-1">{selectedPlan?.period} • Inclusive of 18% GST</div>
              </div>
              <div><Label>Full Name*</Label><Input value={partnerReg.name} onChange={e=>setPartnerReg({...partnerReg, name:e.target.value})} placeholder="Aapka pura naam"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Mobile*</Label><Input value={partnerReg.mobile} onChange={e=>setPartnerReg({...partnerReg, mobile:e.target.value})} placeholder="10-digit mobile"/></div>
                <div><Label>Email</Label><Input value={partnerReg.email} onChange={e=>setPartnerReg({...partnerReg, email:e.target.value})} placeholder="you@example.com"/></div>
              </div>
              <div><Label>City / State</Label><Input value={partnerReg.city} onChange={e=>setPartnerReg({...partnerReg, city:e.target.value})} placeholder="Lucknow, UP"/></div>
              <div className="text-xs text-slate-500 flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500"/> Aapki details 100% secure & encrypted hain</div>
              <Button className="mt-2 font-black text-base text-white shadow-lg" style={{background: `linear-gradient(135deg, ${selectedPlan?.color}, ${selectedPlan?.color}dd)`}} onClick={submitPartnerReg}>
                Register & Pay ₹{Math.round((selectedPlan?.investment||0) * 1.18).toLocaleString('en-IN')} <ArrowRight className="w-4 h-4 ml-1"/>
              </Button>
              <div className="text-[10px] text-center text-slate-500">By registering you agree to our <Link href="/policy/terms-conditions" className="underline text-blue-600">Terms</Link> & <Link href="/policy/refund-policy" className="underline text-blue-600">Refund Policy</Link></div>
            </div>
          ) : (
            <div className="mt-2 space-y-4">
              <div className="rounded-xl p-4 bg-emerald-50 border-2 border-emerald-200 text-center">
                <div className="text-4xl">✅</div>
                <div className="mt-2 font-black text-lg text-emerald-800">Registration Confirmed!</div>
                <div className="text-xs text-emerald-700 mt-1">Reg ID: <b>{regSubmitted.registrationId}</b></div>
              </div>
              <div className="rounded-xl p-4 border-2 border-orange-200 bg-orange-50">
                <div className="text-xs font-bold uppercase text-orange-700 mb-2">Payment Breakdown</div>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between"><span>Base fee</span><b>₹{regSubmitted.baseAmount?.toLocaleString('en-IN')}</b></div>
                  <div className="flex justify-between"><span>GST @ {regSubmitted.gstRate}%</span><b>₹{regSubmitted.gstAmount?.toLocaleString('en-IN')}</b></div>
                  <div className="flex justify-between text-lg pt-1 border-t border-orange-300 mt-1 text-orange-700"><b>Total Payable</b><b>₹{regSubmitted.totalAmount?.toLocaleString('en-IN')}</b></div>
                </div>
                <div className="text-sm text-slate-700 mt-3">{regSubmitted.paymentInstructions}</div>
                <div className="mt-3 text-xs text-slate-600">
                  Payment options: <b>UPI</b>, <b>Bank Transfer</b>, <b>Debit/Credit Card</b>. Our onboarding team will call within 15 minutes with a secure payment link on your WhatsApp.
                </div>
              </div>
              <Button className="w-full bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-bold" onClick={()=>setPartnerRegOpen(false)}>Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function App() { return <Home /> }
export default App

function CategoryTabs({ categories, services, onEnquire }) {
  const [active, setActive] = useState('all')
  useEffect(() => {
    if (active === 'all' && categories.length && !services.length) return
  }, [categories, services])

  const filtered = active === 'all' ? services : services.filter(s => s.categorySlug === active)

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        <button onClick={()=>setActive('all')} className={`px-4 py-2 rounded-full text-sm font-bold transition ${active==='all'?'bg-gradient-to-r from-blue-600 via-emerald-500 to-orange-500 text-white shadow-lg':'bg-white text-slate-700 border border-slate-200 hover:border-blue-500'}`}>
          All Services <span className="ml-1 opacity-75">({services.length})</span>
        </button>
        {categories.map(c => {
          const count = services.filter(s => s.categorySlug === c.slug).length
          const isActive = active === c.slug
          return (
            <button key={c.id} onClick={()=>setActive(c.slug)} className={`px-4 py-2 rounded-full text-sm font-bold transition ${isActive?'bg-gradient-to-r from-blue-600 to-orange-500 text-white shadow-lg':'bg-white text-slate-700 border border-slate-200 hover:border-blue-500'}`}>
              <span className="mr-1">{c.icon}</span> {c.name} <span className="ml-1 opacity-75">({count})</span>
            </button>
          )
        })}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(s => {
          const b2bOnly = s.serviceType === 'b2b_only'
          const insLead = s.serviceType === 'insurance_lead'
          return (
            <Card key={s.id} className={`hover:shadow-xl transition border-t-4 ${b2bOnly?'border-t-orange-500':'border-t-blue-500'} hover:border-t-emerald-500 relative`}>
              {b2bOnly && <Badge className="absolute top-2 right-2 bg-orange-500 text-white">Partner Only</Badge>}
              {insLead && <Badge className="absolute top-2 right-2 bg-emerald-600 text-white">Advisor Lead</Badge>}
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="text-3xl w-12 h-12 rounded-xl bg-gradient-to-br from-blue-100 to-orange-100 grid place-items-center">{s.icon}</div>
                  <div>
                    <CardTitle className="text-base">{s.name}</CardTitle>
                    <Badge variant="secondary" className="mt-1 text-[10px] uppercase">{s.categorySlug}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">{s.description}</p>
                <div className="flex items-center justify-between mt-4">
                  <div className="font-bold text-blue-700">{s.price > 0 ? `₹${s.price}` : (b2bOnly ? 'B2B Partner' : 'Enquire')}</div>
                  {b2bOnly ? (
                    <Link href="/register?type=partner"><Button size="sm" className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold">Become Partner</Button></Link>
                  ) : insLead ? (
                    <Link href="/apply/insurance-advisor"><Button size="sm" className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold">Apply Now</Button></Link>
                  ) : (
                    <Button size="sm" onClick={()=>onEnquire(s)} className="bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white font-bold">Enquire</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">No services in this category yet. Super Admin can add from /admin.</div>
        )}
      </div>
    </div>
  )
}
