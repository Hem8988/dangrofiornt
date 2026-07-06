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
  const [app, setApp] = useState({ appName: 'Dhangro', tagline: 'Grow Together, Digitally', logo: LOGO_FALLBACK, poweredBy: 'Lakshya Tax Consultancy Services India Private Limited' })
  const [openMenu, setOpenMenu] = useState(false)
  const [installEvt, setInstallEvt] = useState(null)
  const [leadOpen, setLeadOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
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
      api('/public/academy-items').catch(()=>[])
    ]).then(([m,c,s,w,a,lo,sw,ac]) => { setMenus(m); setCategories(c); setServices(s); setWebinars(w); if (a && a.appName) setApp({ ...app, ...a, logo: a.logo || LOGO_FALLBACK }); setLoanOffer(lo); setSoftwareItems(sw||[]); setAcademyItems(ac||[]) })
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

      {/* Become Partner */}
      <section id="partner" className="py-16">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-emerald-500 to-orange-500 p-8 md:p-14 text-white shadow-2xl">
            <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-white/10 blur-3xl"></div>
            <div className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-white/10 blur-3xl"></div>
            <div className="relative grid md:grid-cols-2 gap-8 items-center">
              <div>
                <Badge className="bg-white/20 text-white border-white/30"><Zap className="w-3 h-3 mr-1"/> Become Partner</Badge>
                <h2 className="mt-3 text-3xl md:text-4xl font-black">Start Earning with Dhangro Today</h2>
                <p className="mt-3 text-white/90">Join as a Retailer, Advisor or Distributor. Offer 50+ digital services in your area — earn attractive commissions on every transaction.</p>
                <ul className="mt-4 space-y-2 text-sm">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> Zero setup cost</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> Instant activation</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-orange-200"/> Free training via Dhangro Academy</li>
                </ul>
                <Button size="lg" onClick={()=>setJoinOpen(true)} className="mt-6 bg-white text-blue-700 hover:bg-orange-100 font-bold shadow-lg">Become Partner <ArrowRight className="w-4 h-4 ml-1"/></Button>
              </div>
              <div className="hidden md:block">
                <div className="grid grid-cols-2 gap-3">
                  {[{n:'Retailer',d:'Serve customers in your shop', c:'from-blue-400/30'},{n:'Advisor',d:'Sell insurance & loans', c:'from-emerald-400/30'},{n:'Distributor',d:'Build a retailer network', c:'from-orange-400/30'},{n:'Whitelabel',d:'Your own branded platform', c:'from-blue-500/30'}].map((r,i)=>(
                    <div key={i} className={`rounded-2xl p-4 bg-gradient-to-br ${r.c} to-white/5 border border-white/20 backdrop-blur`}>
                      <div className="font-bold">{r.n}</div>
                      <div className="text-xs text-white/80 mt-1">{r.d}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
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

      {/* Contact strip */}
      <section id="contact" className="py-14 bg-gradient-to-r from-blue-700 via-emerald-600 to-orange-500 text-white">
        <div className="container mx-auto px-4 grid md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3"><Phone className="w-6 h-6 shrink-0 text-orange-200"/><div><div className="font-bold">Call Us</div><div className="text-white/90">+91 99177 55860</div></div></div>
          <div className="flex items-start gap-3"><Mail className="w-6 h-6 shrink-0 text-orange-200"/><div><div className="font-bold">Email Us</div><div className="text-white/90">info@dhangro.com</div></div></div>
          <div className="flex items-start gap-3"><MapPin className="w-6 h-6 shrink-0 text-orange-200"/><div><div className="font-bold">Visit Us</div><div className="text-white/90">Bazpur, Udham Singh Nagar,<br/>Uttarakhand – 262401</div></div></div>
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
        <div className="container mx-auto px-4 mt-10 pt-6 border-t border-white/10 text-sm text-white/60 flex flex-wrap justify-between items-center gap-2">
          <div>© {new Date().getFullYear()} Dhangro. All rights reserved.</div>
          <div className="text-white/80">Powered by <span className="font-bold text-orange-300">{app.poweredBy || 'Lakshya Tax Consultancy Services India Private Limited'}</span></div>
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
