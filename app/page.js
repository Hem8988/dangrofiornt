'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Menu, X, Download, Phone, Mail, MapPin, Sparkles, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'

const Home = () => {
  const [menus, setMenus] = useState([])
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [webinars, setWebinars] = useState([])
  const [app, setApp] = useState({ appName: 'Dhangro', themeColor: '#8b5cf6', tagline: '' })
  const [openMenu, setOpenMenu] = useState(false)
  const [installEvt, setInstallEvt] = useState(null)
  const [leadOpen, setLeadOpen] = useState(false)
  const [lead, setLead] = useState({ name: '', mobile: '', email: '', city: '', serviceInterest: '' })
  const [webinarSelected, setWebinarSelected] = useState(null)

  useEffect(() => {
    Promise.all([
      api('/public/menus').catch(()=>[]),
      api('/public/categories').catch(()=>[]),
      api('/public/services').catch(()=>[]),
      api('/public/webinars').catch(()=>[]),
      api('/public/app').catch(()=>({}))
    ]).then(([m,c,s,w,a]) => { setMenus(m); setCategories(c); setServices(s); setWebinars(w); setApp(a && a.appName ? a : { appName: 'Dhangro', themeColor: '#8b5cf6', tagline: 'Fintech • Loans • Insurance • Taxation • Software' }) })
    const beforeInstall = (e) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', beforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', beforeInstall)
  }, [])

  const installApp = async () => {
    if (!installEvt) { toast.info('Install prompt not available. Use browser menu → Install App.'); return }
    installEvt.prompt()
    await installEvt.userChoice
    setInstallEvt(null)
  }

  const submitLead = async () => {
    if (!lead.name || !lead.mobile) { toast.error('Name and mobile are required'); return }
    try {
      const payload = { ...lead }
      if (webinarSelected) payload.autoWebinarId = webinarSelected.id
      const res = await api('/public/lead', { method: 'POST', body: payload })
      toast.success('Thanks! ' + (res.webinar ? 'You are registered for the webinar.' : 'We will connect with you soon.'))
      setLeadOpen(false); setLead({ name:'', mobile:'', email:'', city:'', serviceInterest: '' }); setWebinarSelected(null)
    } catch(e){ toast.error(e.message) }
  }

  const openWebinarReg = (w) => { setWebinarSelected(w); setLead(l => ({ ...l, serviceInterest: w.title })); setLeadOpen(true) }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 grid place-items-center text-white font-black">D</div>
            <div>
              <div className="font-black text-lg leading-none">{app.appName || 'Dhangro'}</div>
              <div className="text-[10px] text-muted-foreground">MULTI-SERVICE PLATFORM</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {menus.map(m => (<Link key={m.id} href={m.href} className="px-3 py-2 text-sm font-medium hover:text-violet-600">{m.label}</Link>))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={installApp} className="hidden sm:inline-flex"><Download className="w-4 h-4 mr-1"/>Install App</Button>
            <Link href="/login"><Button size="sm">Login</Button></Link>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={()=>setOpenMenu(!openMenu)}>{openMenu? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}</Button>
          </div>
        </div>
        {openMenu && (
          <div className="md:hidden border-t px-4 py-2 grid gap-1">
            {menus.map(m => (<Link key={m.id} href={m.href} onClick={()=>setOpenMenu(false)} className="px-3 py-2 rounded hover:bg-muted">{m.label}</Link>))}
            <Button variant="outline" size="sm" onClick={installApp}><Download className="w-4 h-4 mr-1"/>Install Dhangro App</Button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-pink-500"></div>
        <div className="absolute inset-0 opacity-30" style={{backgroundImage:'radial-gradient(circle at 20% 20%, #fff 1px, transparent 1px), radial-gradient(circle at 80% 60%, #fff 1px, transparent 1px)', backgroundSize:'40px 40px'}}></div>
        <div className="relative container mx-auto px-4 py-16 md:py-24 text-white">
          <div className="max-w-3xl">
            <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30"><Sparkles className="w-3 h-3 mr-1"/> India’s next-gen fintech marketplace</Badge>
            <h1 className="mt-4 text-4xl md:text-6xl font-black leading-tight">One platform for <span className="underline decoration-yellow-300">Fintech, Loans, Insurance, Taxation & Software</span></h1>
            <p className="mt-4 text-lg text-white/90 max-w-2xl">{app.tagline || 'Fintech • Loans • Insurance • Taxation • Software • Advisor Academy — all controlled dynamically from your Super Admin.'}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={()=>setLeadOpen(true)} className="bg-white text-violet-700 hover:bg-yellow-300 hover:text-black">Get Started <ArrowRight className="w-4 h-4 ml-1"/></Button>
              <Button size="lg" variant="outline" onClick={installApp} className="bg-transparent border-white text-white hover:bg-white hover:text-violet-700"><Download className="w-4 h-4 mr-1"/>Install Dhangro App</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-black">Explore Categories</h2>
          <p className="text-muted-foreground mt-2">Everything managed dynamically by Super Admin</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map(c => (
            <Link key={c.id} href={`/#services`} className="group">
              <div className="rounded-2xl p-5 h-full text-center border hover:shadow-xl transition-all hover:-translate-y-1" style={{background: `linear-gradient(135deg, ${c.color||'#8b5cf6'}22, ${c.color||'#8b5cf6'}05)`}}>
                <div className="text-4xl mb-2">{c.icon}</div>
                <div className="font-bold">{c.name}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-16 bg-gradient-to-b from-violet-50 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-black">All Services</h2>
            <p className="text-muted-foreground mt-2">{services.length} services live — all dynamic from Super Admin</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {services.map(s => (
              <Card key={s.id} className="hover:shadow-lg transition">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{s.icon}</div>
                    <div>
                      <CardTitle className="text-base">{s.name}</CardTitle>
                      <Badge variant="secondary" className="mt-1 text-[10px] uppercase">{s.categorySlug}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2">{s.description}</p>
                  <div className="flex items-center justify-between mt-4">
                    <div className="font-bold">{s.price > 0 ? `₹${s.price}` : 'Enquire'}</div>
                    <Button size="sm" onClick={()=>{ setLead(l=>({ ...l, serviceInterest: s.name })); setLeadOpen(true) }}>Enquire</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Webinars */}
      {webinars.length > 0 && (
        <section className="py-16 container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-black">Upcoming Webinars</h2>
            <p className="text-muted-foreground mt-2">Register free — auto-reminders on WhatsApp / SMS / Email</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {webinars.map(w => (
              <Card key={w.id} className="border-2 border-violet-200">
                <CardHeader>
                  <Badge className="w-fit bg-violet-100 text-violet-700">{w.platform || 'Zoom'}</Badge>
                  <CardTitle className="mt-2">{w.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{w.description}</p>
                  <div className="mt-3 text-sm"><b>{w.date}</b> • {w.time} • {w.duration || 60} min</div>
                  <Button className="mt-4 w-full" onClick={()=>openWebinarReg(w)}>Register Free</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Contact / Footer */}
      <footer className="bg-slate-900 text-white py-14">
        <div className="container mx-auto px-4 grid md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 grid place-items-center text-white font-black">D</div>
              <div className="font-black text-xl">{app.appName || 'Dhangro'}</div>
            </div>
            <p className="text-sm text-white/70">Multi-service fintech, insurance, loans, taxation, software marketplace.</p>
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
              {menus.slice(0,6).map(m => <li key={m.id}><Link href={m.href} className="hover:text-white">{m.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <div className="font-bold mb-3">Panels</div>
            <ul className="space-y-2 text-sm text-white/80">
              <li><Link href="/admin" className="hover:text-white">Super Admin</Link></li>
              <li><Link href="/whitelabel" className="hover:text-white">Whitelabel Admin</Link></li>
              <li><Link href="/distributor" className="hover:text-white">Distributor</Link></li>
              <li><Link href="/retailer" className="hover:text-white">Retailer/Advisor</Link></li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-10 pt-6 border-t border-white/10 text-sm text-white/60 flex flex-wrap justify-between">
          <div>© {new Date().getFullYear()} Dhangro. All rights reserved.</div>
          <div>Powered by Dhangro Platform</div>
        </div>
      </footer>

      {/* Lead Dialog */}
      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{webinarSelected ? `Register: ${webinarSelected.title}` : 'Get Started with Dhangro'}</DialogTitle></DialogHeader>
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
            <Button className="mt-2" onClick={submitLead}>Submit</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function App() { return <Home /> }
export default App
