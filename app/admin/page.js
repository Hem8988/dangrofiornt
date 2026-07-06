'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { LogOut, Plus, Pencil, Trash2, Save, Copy, RefreshCw, Sparkles, Download, KeyRound, Zap, ExternalLink, MessageCircle, Send, Bell, Home, ChevronRight, LayoutDashboard, Users2, FileText, Wallet, Landmark, GraduationCap, Package, Settings2, ShieldCheck, ScrollText, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { api, getToken, getUser, clearToken } from '@/lib/api'
import Link from 'next/link'


// ===== Tab groups for LEFT sidebar navigation =====
const TAB_GROUPS = [
  { label: 'Overview', icon: LayoutDashboard, items: [
    { v:'dashboard', l:'Dashboard' },
    { v:'advreports', l:'Advanced Reports' },
    { v:'reports', l:'CSV Exports' },
    { v:'audit', l:'Audit Logs' },
    { v:'fb-logs', l:'FB Webhook Logs' }
  ]},
  { label: 'Fintech & Loans', icon: Wallet, items: [
    { v:'eko', l:'Fintech API' },
    { v:'gromo', l:'Loans API' },
    { v:'loan-offer', l:'Loan Offer Link' },
    { v:'loan-products', l:'Loan Products' },
    { v:'loan-leads', l:'Loan CRM' }
  ]},
  { label: 'Products & Content', icon: Package, items: [
    { v:'services', l:'Services' },
    { v:'categories', l:'Categories' },
    { v:'software', l:'Software Uploads' },
    { v:'academy', l:'Academy Content' },
    { v:'menus', l:'Menus' },
    { v:'pages', l:'Pages' }
  ]},
  { label: 'CRM & Marketing', icon: Users2, items: [
    { v:'leads', l:'Leads (CRM)' },
    { v:'insurance-apps', l:'Insurance Apps' },
    { v:'webinars', l:'Webinars' },
    { v:'webinar-regs', l:'Webinar Registrations' },
    { v:'webinar-reminders', l:'Reminders' },
    { v:'templates', l:'Templates' },
    { v:'testimonials', l:'Testimonials' }
  ]},
  { label: 'Accounting', icon: Landmark, items: [
    { v:'accounting', l:'Accounting Ledger' },
    { v:'tally', l:'Tally XML' },
    { v:'invoices', l:'Invoices' },
    { v:'agreements', l:'Agreements' }
  ]},
  { label: 'Partners & Comms', icon: ScrollText, items: [
    { v:'partner-plans', l:'Partner Plans' },
    { v:'partner-regs', l:'Partner Registrations' },
    { v:'dsc', l:'DSC Partner' },
    { v:'whatsapp', l:'WhatsApp' }
  ]},
  { label: 'System', icon: Settings2, items: [
    { v:'platform', l:'Platform B2B/B2C' },
    { v:'contact', l:'Contact & Map' },
    { v:'upcoming-webinar', l:'Upcoming Webinar' },
    { v:'users', l:'Users' },
    { v:'roles', l:'Roles' },
    { v:'settings', l:'Settings' }
  ]}
]

const TAB_LABELS = Object.fromEntries(TAB_GROUPS.flatMap(g => g.items.map(i => [i.v, i.l])))
const ALL_TAB_VALUES = TAB_GROUPS.flatMap(g => g.items.map(i => i.v))

function AdminLeftSidebar({ tab, setTab }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {/* Mobile toggle */}
      <button onClick={()=>setOpen(!open)} className="lg:hidden fixed top-3 left-3 z-50 bg-white border rounded-md p-2 shadow">
        {open ? <ChevronRight className="w-4 h-4 rotate-180"/> : <ChevronRight className="w-4 h-4"/>}
      </button>
      <aside className={`${open ? 'fixed inset-y-0 left-0 z-40 translate-x-0' : 'fixed inset-y-0 left-0 z-40 -translate-x-full'} lg:translate-x-0 lg:static transition-transform w-64 shrink-0 bg-white border-r shadow-sm h-screen sticky top-0 overflow-y-auto`}>
        <div className="p-3 border-b flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <img src="https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png" alt="Dhangro" className="h-9 w-auto"/>
          </Link>
          <Badge variant="outline" className="border-blue-500 text-blue-700 font-bold text-[10px]">SUPER ADMIN</Badge>
        </div>
        <nav className="p-2 space-y-3 pb-8">
          {TAB_GROUPS.map(group => {
            const Icon = group.icon
            return (
              <div key={group.label}>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-500 px-2 py-1 tracking-wider">
                  <Icon className="w-3 h-3"/>{group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map(it => {
                    const active = tab === it.v
                    return (
                      <button
                        key={it.v}
                        onClick={()=>{ setTab(it.v); setOpen(false) }}
                        className={`w-full text-left px-3 py-1.5 rounded-md text-sm transition ${active ? 'bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-semibold shadow-sm' : 'text-slate-700 hover:bg-slate-100'}`}
                      >
                        {it.l}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>
      </aside>
      {open && <div onClick={()=>setOpen(false)} className="lg:hidden fixed inset-0 bg-black/40 z-30"/>}
    </>
  )
}

function AdminRightSidebar({ user, onLogout, onNavigate }) {
  return (
    <aside className="hidden md:flex w-20 shrink-0 bg-white border-l h-screen sticky top-0 flex-col items-center py-3 gap-1">
      <div className="w-full px-2">
        <NotifBell onNavigate={()=>onNavigate('leads')}/>
      </div>
      <div className="w-full border-t my-1"/>
      <div className="w-full px-2 space-y-1">
        <Link href="/" target="_blank"><RightBtn icon={Home} label="Home" onClick={()=>{}} color="text-emerald-600"/></Link>
        <Link href="/handoff" target="_blank"><RightBtn icon={FileText} label="Handoff" onClick={()=>{}} color="text-blue-600"/></Link>
        <RightBtn icon={RefreshCw} label="Refresh" onClick={()=>window.location.reload()} color="text-orange-600"/>
        <RightBtn icon={ShieldCheck} label="Audit" onClick={()=>onNavigate('audit')} color="text-violet-600"/>
        <RightBtn icon={GraduationCap} label="Academy" onClick={()=>onNavigate('academy')} color="text-pink-600"/>
        <RightBtn icon={Package} label="Software" onClick={()=>onNavigate('software')} color="text-teal-600"/>
        <div className="border-t my-1"/>
        <RightBtn icon={LogOut} label="Logout" onClick={onLogout} color="text-red-600"/>
      </div>
    </aside>
  )
}

function RightBtn({ icon:Icon, label, onClick, color='text-slate-700' }) {
  return (
    <button onClick={onClick} title={label} className="flex flex-col items-center gap-1 w-full py-2 rounded-md hover:bg-slate-100 group">
      <Icon className={`w-5 h-5 ${color} group-hover:scale-110 transition`}/>
      <span className="text-[10px] font-medium text-slate-600">{label}</span>
    </button>
  )
}

function NotifBell({ onNavigate }) {
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])

  const loadNotifs = async () => {
    try {
      const leads = await api('/leads').catch(()=>[])
      const newLeads = (leads||[]).filter(l => l.status === 'new').slice(0, 8)
      setItems(newLeads)
      setCount(newLeads.length)
    } catch {}
  }
  useEffect(() => {
    loadNotifs()
    const t = setInterval(loadNotifs, 30000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="relative">
      <button onClick={()=>setOpen(!open)} className="flex flex-col items-center gap-1 w-full py-2 rounded-md hover:bg-slate-100 relative">
        <Bell className={`w-5 h-5 ${count>0 ? 'text-orange-500 animate-pulse' : 'text-slate-500'}`}/>
        {count > 0 && <span className="absolute top-1 right-2 min-w-[16px] h-4 text-[9px] font-bold bg-red-500 text-white rounded-full flex items-center justify-center px-1">{count}</span>}
        <span className="text-[10px] font-medium text-slate-600">Alerts</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-72 bg-white border rounded-lg shadow-lg z-50">
          <div className="p-2 border-b flex items-center justify-between">
            <div className="font-bold text-sm">New Enquiries ({count})</div>
            <button onClick={()=>setOpen(false)} className="text-xs text-muted-foreground">Close</button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {items.length === 0 && <div className="p-4 text-xs text-muted-foreground text-center">Koi naya lead nahi</div>}
            {items.map(l => (
              <button key={l.id} onClick={()=>{ setOpen(false); onNavigate() }} className="w-full text-left p-2 hover:bg-slate-50 border-b">
                <div className="font-semibold text-sm">{l.name}</div>
                <div className="text-[10px] text-muted-foreground">{l.mobile} • {l.serviceInterest || 'General'} • {l.source}</div>
              </button>
            ))}
          </div>
          <button onClick={()=>{ setOpen(false); onNavigate() }} className="w-full py-2 text-xs font-semibold text-blue-600 hover:bg-slate-50 border-t">View all leads →</button>
        </div>
      )}
    </div>
  )
}


function Row({ label, children }) { return (<div className="grid grid-cols-3 gap-3 items-center"><Label className="col-span-1">{label}</Label><div className="col-span-2">{children}</div></div>) }

function CrudTable({ title, endpoint, columns, formFields, extraForm, badgeField, defaultValues }) {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultValues || {})

  const load = async () => { try { const r = await api(endpoint); setItems(r) } catch(e){ toast.error(e.message) } }
  useEffect(()=>{ load() }, [])

  const openNew = () => { setEditing(null); setForm(defaultValues || {}); setOpen(true) }
  const openEdit = (it) => { setEditing(it); setForm(it); setOpen(true) }
  const save = async () => {
    try {
      if (editing) await api(endpoint + '/' + editing.id, { method:'PUT', body: form })
      else await api(endpoint, { method:'POST', body: form })
      toast.success('Saved'); setOpen(false); load()
    } catch(e){ toast.error(e.message) }
  }
  const del = async (it) => { if(!confirm('Delete?'))return; try { await api(endpoint + '/' + it.id, { method:'DELETE' }); toast.success('Deleted'); load() } catch(e){ toast.error(e.message) } }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{title} <Badge variant="secondary" className="ml-2">{items.length}</Badge></CardTitle>
        <div className="flex gap-2"><Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-4 h-4"/></Button><Button size="sm" onClick={openNew}><Plus className="w-4 h-4 mr-1"/>Add</Button></div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>{columns.map(c=><TableHead key={c.key}>{c.label}</TableHead>)}<TableHead>Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {items.map(it => (
                <TableRow key={it.id}>
                  {columns.map(c => (
                    <TableCell key={c.key}>
                      {c.render ? c.render(it) : (badgeField===c.key ? <Badge variant={it[c.key]?'default':'secondary'}>{String(it[c.key]??'')}</Badge> : (typeof it[c.key] === 'object' ? JSON.stringify(it[c.key]) : String(it[c.key]??'')))}
                    </TableCell>
                  ))}
                  <TableCell><div className="flex gap-1"><Button size="icon" variant="ghost" onClick={()=>openEdit(it)}><Pencil className="w-4 h-4"/></Button><Button size="icon" variant="ghost" onClick={()=>del(it)}><Trash2 className="w-4 h-4 text-red-500"/></Button></div></TableCell>
                </TableRow>
              ))}
              {items.length===0 && <TableRow><TableCell colSpan={columns.length+1} className="text-center text-muted-foreground py-6">No records</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?'Edit':'New'} {title}</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            {formFields.map(f => (
              <div key={f.key} className={f.full?'':''}>
                <Label>{f.label}</Label>
                {f.type==='textarea'? <Textarea value={form[f.key]||''} onChange={e=>setForm({...form,[f.key]:e.target.value})}/> :
                 f.type==='switch'? <div><Switch checked={!!form[f.key]} onCheckedChange={v=>setForm({...form,[f.key]:v})}/></div> :
                 f.type==='select'? <Select value={form[f.key]||''} onValueChange={v=>setForm({...form,[f.key]:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{f.options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select> :
                 f.type==='number'? <Input type="number" value={form[f.key]??''} onChange={e=>setForm({...form,[f.key]:Number(e.target.value)})}/> :
                 f.type==='csv'? <Textarea rows={3} placeholder="Enter comma-separated values, one per line preferred" value={(Array.isArray(form[f.key]) ? form[f.key].join(', ') : (form[f.key]||''))} onChange={e=>setForm({...form,[f.key]: e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})}/> :
                 <Input placeholder={f.placeholder||''} value={form[f.key]||''} onChange={e=>setForm({...form,[f.key]:e.target.value})}/>}
              </div>
            ))}
            {extraForm && extraForm(form, setForm)}
            <Button onClick={save}><Save className="w-4 h-4 mr-1"/>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function Admin() {
  const router = useRouter()
  const [user, setUserState] = useState(null)
  const [stats, setStats] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [categories, setCategories] = useState([])
  const [webinars, setWebinars] = useState([])

  useEffect(() => {
    const t = getToken(); const u = getUser()
    if (!t || !u) { router.push('/login'); return }
    setUserState(u)
    api('/stats').then(setStats).catch(()=>{})
    api('/categories').then(setCategories).catch(()=>{})
    api('/webinars').then(setWebinars).catch(()=>{})
  }, [])

  const logout = () => { api('/auth/logout',{method:'POST'}).catch(()=>{}); clearToken(); router.push('/login') }

  if (!user) return null

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* LEFT SIDEBAR - grouped navigation */}
      <AdminLeftSidebar tab={tab} setTab={setTab}/>

      {/* CENTER MAIN CONTENT */}
      <main className="flex-1 min-w-0">
        <header className="bg-white border-b sticky top-0 z-30">
          <div className="px-4 md:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Button variant="outline" size="sm" onClick={()=>{ if (window.history.length > 1) window.history.back(); else window.location.href='/' }} className="shrink-0" title="Go back">
                <ChevronRight className="w-4 h-4 rotate-180 mr-1"/>Back
              </Button>
              <Link href="/" className="flex items-center gap-2 shrink-0 lg:hidden">
                <img src="https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png" alt="Dhangro" className="h-8 w-auto"/>
              </Link>
              <Badge variant="outline" className="border-blue-500 text-blue-700 font-bold hidden sm:inline-flex">SUPER ADMIN</Badge>
              <div className="text-sm font-semibold text-slate-700 truncate">{TAB_LABELS[tab] || 'Dashboard'}</div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/" target="_blank" className="hidden md:inline-flex"><Button variant="ghost" size="sm"><Home className="w-4 h-4 mr-1"/>Website</Button></Link>
              <div className="text-xs md:text-sm hidden md:block truncate max-w-[180px]">{user.name} <Badge variant="secondary" className="ml-1">{user.role}</Badge></div>
            </div>
          </div>
        </header>

        <div className="px-4 md:px-6 py-6">
          <Tabs value={tab} onValueChange={setTab}>
            {/* TabsList is intentionally hidden - navigation happens via sidebar */}
            <TabsList className="hidden">
              {ALL_TAB_VALUES.map(v => <TabsTrigger key={v} value={v}>{v}</TabsTrigger>)}
            </TabsList>

          <TabsContent value="dashboard" className="mt-0">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label:'Services', value: stats?.services, color:'from-violet-500 to-fuchsia-500', tab:'services' },
                { label:'Leads', value: stats?.leads, color:'from-blue-500 to-cyan-500', tab:'leads' },
                { label:'Webinars', value: stats?.webinars, color:'from-pink-500 to-rose-500', tab:'webinars' },
                { label:'Registrations', value: stats?.registrations, color:'from-emerald-500 to-teal-500', tab:'webinars' },
                { label:'Users', value: stats?.users, color:'from-amber-500 to-orange-500', tab:'users' },
                { label:'FB Logs', value: stats?.fbLogs, color:'from-indigo-500 to-blue-500', tab:'fb-logs' }
              ].map(s => (
                <Card key={s.label} className="overflow-hidden cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition" onClick={()=>setTab(s.tab)}>
                  <div className={`h-1 bg-gradient-to-r ${s.color}`}></div>
                  <CardContent className="pt-4">
                    <div className="text-xs text-muted-foreground uppercase">{s.label}</div>
                    <div className="text-3xl font-black text-blue-700 hover:underline">{s.value ?? '—'}</div>
                    <div className="text-[10px] text-muted-foreground mt-1">Click to open →</div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card className="mt-4">
              <CardHeader><CardTitle>Recent Leads</CardTitle></CardHeader>
              <CardContent>
                <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Mobile</TableHead><TableHead>Interest</TableHead><TableHead>Source</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(stats?.recentLeads||[]).map(l => <TableRow key={l.id}><TableCell>{l.name}</TableCell><TableCell>{l.mobile}</TableCell><TableCell>{l.serviceInterest}</TableCell><TableCell><Badge>{l.source}</Badge></TableCell><TableCell>{l.status}</TableCell></TableRow>)}
                  {(!stats?.recentLeads || stats.recentLeads.length===0) && <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">No leads yet</TableCell></TableRow>}
                </TableBody></Table>
              </CardContent>
            </Card>
            <Card className="mt-4">
              <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-violet-500"/>Quick Start</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-1">
                <div>1. Add or edit services under the <b>Services</b> tab – they appear instantly on the website.</div>
                <div>2. Configure the <b>Facebook</b> webhook under <b>Settings</b> and use the verify token to connect your Meta app.</div>
                <div>3. Create a <b>Webinar</b> and enable Auto-Registration in Facebook settings — any incoming Facebook lead will be auto-enrolled and confirmed.</div>
                <div>4. Configure <b>Reminders</b> (30 min / 5 min / on start) per webinar with WhatsApp / SMS / Email templates.</div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="platform" className="mt-4"><PlatformPanel/></TabsContent>
          <TabsContent value="loan-offer" className="mt-4"><LoanOfferPanel/></TabsContent>
          <TabsContent value="gromo" className="mt-4"><GromoPanel/></TabsContent>
          <TabsContent value="eko" className="mt-4"><EkoPanel/></TabsContent>
          <TabsContent value="dsc" className="mt-4"><DscPanel/></TabsContent>
          <TabsContent value="whatsapp" className="mt-4"><WhatsAppPanel/></TabsContent>
          <TabsContent value="loan-products" className="mt-4"><CrudTable title="Loan Products" endpoint="/loan-products" defaultValues={{active:true,commissionType:'percent',commissionValue:2.25,productType:'loan',b2bVisible:true,b2cVisible:false,roleSplit:{retailer:60,distributor:25,whitelabel:15},provider:'gromo'}}
            columns={[{key:'name',label:'Name'},{key:'code',label:'Code'},{key:'productType',label:'Type'},{key:'commissionValue',label:'Commission',render:it=><Badge variant="secondary">{it.commissionType==='percent'?`${it.commissionValue}%`:`₹${it.commissionValue}`}</Badge>},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'name',label:'Name'},{key:'code',label:'Code (e.g. PL, CC, HL)'},{key:'productType',label:'Product Type',type:'select',options:[{value:'loan',label:'Loan'},{value:'card',label:'Credit Card'},{value:'account',label:'Account (Demat/Savings)'}]},{key:'commissionType',label:'Commission Type',type:'select',options:[{value:'flat',label:'Flat (INR)'},{value:'percent',label:'Percent (%)'},{value:'slab',label:'Slab (configure JSON)'}]},{key:'commissionValue',label:'Commission Value',type:'number'},{key:'minAmount',label:'Min Amount',type:'number'},{key:'maxAmount',label:'Max Amount',type:'number'},{key:'provider',label:'Provider',type:'select',options:[{value:'gromo',label:'GroMo / IndiaSales'},{value:'other',label:'Other'}]},{key:'active',label:'Active',type:'switch'},{key:'b2bVisible',label:'Visible to B2B partners',type:'switch'},{key:'b2cVisible',label:'Visible to B2C',type:'switch'}]}
            extraForm={(f,setF)=>(<div className="border rounded p-3 bg-slate-50"><Label className="font-bold">Commission Role Split (%)</Label><div className="grid grid-cols-3 gap-2 mt-2"><div><Label className="text-xs">Retailer/Advisor</Label><Input type="number" value={f.roleSplit?.retailer ?? 0} onChange={e=>setF({...f, roleSplit:{...(f.roleSplit||{}), retailer:Number(e.target.value)}})}/></div><div><Label className="text-xs">Distributor</Label><Input type="number" value={f.roleSplit?.distributor ?? 0} onChange={e=>setF({...f, roleSplit:{...(f.roleSplit||{}), distributor:Number(e.target.value)}})}/></div><div><Label className="text-xs">Whitelabel</Label><Input type="number" value={f.roleSplit?.whitelabel ?? 0} onChange={e=>setF({...f, roleSplit:{...(f.roleSplit||{}), whitelabel:Number(e.target.value)}})}/></div></div><div className="text-[10px] text-muted-foreground mt-2">Total should sum to 100% of the commission for this product.</div></div>)}
          /></TabsContent>
          <TabsContent value="loan-leads" className="mt-4"><CrudTable title="Loan Leads (GroMo pipeline)" endpoint="/loan-leads" defaultValues={{status:'new'}}
            columns={[{key:'createdAt',label:'When',render:it=><span>{new Date(it.createdAt).toLocaleString()}</span>},{key:'firstName',label:'Name',render:it=><span>{it.firstName} {it.lastName}</span>},{key:'phoneNumber',label:'Mobile'},{key:'product',label:'Product'},{key:'status',label:'Status',render:it=><Badge variant={['redirect_generated','offer_available','approved','commission_paid'].includes(it.status)?'default':it.status==='rejected'?'destructive':'secondary'}>{it.status}</Badge>},{key:'gromoLeadId',label:'GroMo Lead'},{key:'redirectUrl',label:'Redirect',render:it=>it.redirectUrl?<a href={it.redirectUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline text-xs">Open</a>:''}]}
            formFields={[{key:'firstName',label:'First Name'},{key:'lastName',label:'Last Name'},{key:'phoneNumber',label:'Mobile'},{key:'emailId',label:'Email'},{key:'pan',label:'PAN'},{key:'product',label:'Product'},{key:'loanAmount',label:'Loan Amount',type:'number'},{key:'status',label:'Status',type:'select',options:['new','dedupe_pending','dedupe_accept','dedupe_reject','lead_push_pending','redirect_generated','journey_started','pending_on_customer','offer_available','approved','rejected','commission_pending','commission_paid','closed'].map(v=>({value:v,label:v}))},{key:'gromoLeadId',label:'GroMo Lead ID'},{key:'gromoCustomerId',label:'GroMo Customer ID'},{key:'redirectUrl',label:'Redirect URL'}]}/></TabsContent>
          <TabsContent value="reports" className="mt-4"><ReportsPanel/></TabsContent>
          <TabsContent value="accounting" className="mt-4"><AccountingPanel/></TabsContent>
          <TabsContent value="tally" className="mt-4"><TallyPanel/></TabsContent>
          <TabsContent value="invoices" className="mt-4"><InvoicesPanel/></TabsContent>
          <TabsContent value="agreements" className="mt-4"><AgreementsPanel/></TabsContent>
          <TabsContent value="advreports" className="mt-4"><AdvancedReportsPanel/></TabsContent>

          <TabsContent value="insurance-apps" className="mt-4"><CrudTable title="Insurance Advisor Applications" endpoint="/insurance-applications" defaultValues={{status:'submitted'}}
            columns={[{key:'createdAt',label:'When',render:it=><span>{new Date(it.createdAt).toLocaleString()}</span>},{key:'name',label:'Name'},{key:'mobile',label:'Mobile'},{key:'partnerName',label:'Partner'},{key:'status',label:'Status',render:it=><Badge>{it.status}</Badge>},{key:'consentAccepted',label:'Consent',render:it=><Badge variant={it.consentAccepted?'default':'destructive'}>{it.consentAccepted?'Yes':'No'}</Badge>}]}
            formFields={[{key:'name',label:'Name'},{key:'mobile',label:'Mobile'},{key:'email',label:'Email'},{key:'pan',label:'PAN'},{key:'aadhaar',label:'Aadhaar'},{key:'partnerName',label:'Partner Name'},{key:'partnerCode',label:'Partner Code'},{key:'city',label:'City'},{key:'state',label:'State'},{key:'pincode',label:'Pincode'},{key:'address',label:'Address',type:'textarea'},{key:'status',label:'Status',type:'select',options:[{value:'submitted',label:'Submitted'},{value:'forwarded',label:'Forwarded to Partner'},{value:'kyc_pending',label:'KYC Pending'},{value:'activated',label:'Activated'},{value:'rejected',label:'Rejected'}]}]}/></TabsContent>

          <TabsContent value="services" className="mt-4">
            <CrudTable
              title="Services"
              endpoint="/services"
              defaultValues={{ active: true, showOnWebsite: true, price: 0, serviceType:'b2c', visibleTo:['b2c','retailer','distributor','whitelabel','staff','super_admin'], commission: { type:'flat', value:0 }, statusWorkflow:['new','in_review','approved','rejected','completed'], showByRole:['all'] }}
              columns={[
                { key:'icon', label:'Icon' }, { key:'name', label:'Name' },
                { key:'categorySlug', label:'Category' }, { key:'price', label:'Price' },
                { key:'serviceType', label:'Type', render: (it)=> <Badge variant={it.serviceType==='b2b_only'?'destructive': it.serviceType==='insurance_lead'?'default':'secondary'} className="text-[10px]">{it.serviceType || 'b2c'}</Badge> },
                { key:'active', label:'Active', render: (it)=> <Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge> },
                { key:'showOnWebsite', label:'On Site', render: (it)=> <Badge variant={it.showOnWebsite?'default':'secondary'}>{it.showOnWebsite?'Yes':'No'}</Badge> }
              ]}
              formFields={[
                { key:'name', label:'Service Name' },
                { key:'slug', label:'Slug' },
                { key:'categorySlug', label:'Category', type:'select', options: categories.map(c=>({value:c.slug,label:c.name})) },
                { key:'serviceType', label:'Service Type', type:'select', options:[
                  { value:'b2c', label:'B2C - Direct Customer Purchase' },
                  { value:'b2b_only', label:'B2B Only - Partners with KYC (Fintech)' },
                  { value:'insurance_lead', label:'Insurance Advisor Lead Only' },
                  { value:'lead', label:'Lead Based (Loans etc.)' }
                ] },
                { key:'icon', label:'Icon (emoji or URL)' },
                { key:'banner', label:'Banner URL' },
                { key:'description', label:'Description', type:'textarea' },
                { key:'price', label:'Price (INR)', type:'number' },
                { key:'apiMapping', label:'API Mapping (placeholder)' },
                { key:'externalUrl', label:'External URL' },
                { key:'seoTitle', label:'SEO Title' },
                { key:'seoDescription', label:'SEO Description', type:'textarea' },
                { key:'active', label:'Active', type:'switch' },
                { key:'showOnWebsite', label:'Show on Website', type:'switch' },
                { key:'requiresKyc', label:'Requires KYC (for B2B)', type:'switch' },
                { key:'requiresB2BPartner', label:'B2B Partner account required', type:'switch' }
              ]}
              extraForm={(form, setForm) => (
                <div className="border rounded-lg p-3 bg-slate-50">
                  <Label className="font-bold">Visible To (role-based access)</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {['b2c','retailer','distributor','whitelabel','staff','super_admin'].map(r => (
                      <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input type="checkbox" checked={(form.visibleTo||[]).includes(r)} onChange={e=>{
                          const cur = new Set(form.visibleTo||[])
                          if (e.target.checked) cur.add(r); else cur.delete(r)
                          setForm({ ...form, visibleTo: Array.from(cur) })
                        }}/>
                        <span className="capitalize">{r.replace('_',' ')}</span>
                      </label>
                    ))}
                  </div>
                  <div className="text-xs text-muted-foreground mt-2">Uncheck <b>b2c</b> to hide from public visitors. Fintech services should typically be B2B Only.</div>
                </div>
              )}
            />
          </TabsContent>

          <TabsContent value="categories" className="mt-4"><CrudTable title="Categories" endpoint="/categories" defaultValues={{active:true, showOnWebsite:true}}
            columns={[{key:'icon',label:'Icon'},{key:'name',label:'Name'},{key:'slug',label:'Slug'},{key:'color',label:'Color'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'name',label:'Name'},{key:'slug',label:'Slug'},{key:'icon',label:'Icon (emoji)'},{key:'color',label:'Color hex'},{key:'active',label:'Active',type:'switch'},{key:'showOnWebsite',label:'Show on Website',type:'switch'}]}/></TabsContent>

          <TabsContent value="menus" className="mt-4"><CrudTable title="Menus" endpoint="/menus" defaultValues={{active:true, order:99}}
            columns={[{key:'order',label:'#'},{key:'label',label:'Label'},{key:'href',label:'Link'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'label',label:'Label'},{key:'href',label:'Href'},{key:'order',label:'Order',type:'number'},{key:'active',label:'Active',type:'switch'}]}/></TabsContent>

          <TabsContent value="pages" className="mt-4"><CrudTable title="Pages" endpoint="/pages" defaultValues={{active:true}}
            columns={[{key:'title',label:'Title'},{key:'slug',label:'Slug'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'title',label:'Title'},{key:'slug',label:'Slug'},{key:'content',label:'Content (HTML/MD)',type:'textarea'},{key:'seoTitle',label:'SEO Title'},{key:'seoDescription',label:'SEO Description',type:'textarea'},{key:'active',label:'Active',type:'switch'}]}/></TabsContent>

          <TabsContent value="leads" className="mt-4"><BulkWhatsappPanel title="Leads (CRM)" endpoint="/leads" module="leads" defaultReminderTemplate={`Hi {name}, thanks for connecting with Dhangro. Our expert will call you soon regarding {interest}. Meanwhile explore our portal: https://dhangro.com`}/></TabsContent>

          <TabsContent value="webinars" className="mt-4"><CrudTable title="Webinars" endpoint="/webinars" defaultValues={{registrationOpen:true,duration:60,platform:'Zoom',autoFbEnabled:true,autoWebsiteEnabled:true}}
            columns={[{key:'title',label:'Title'},{key:'date',label:'Date'},{key:'time',label:'Time'},{key:'platform',label:'Platform'},{key:'registrationOpen',label:'Open',render:it=><Badge variant={it.registrationOpen?'default':'secondary'}>{it.registrationOpen?'Yes':'No'}</Badge>}]}
            formFields={[{key:'title',label:'Title'},{key:'description',label:'Description',type:'textarea'},{key:'date',label:'Date (YYYY-MM-DD)'},{key:'time',label:'Time (HH:MM)'},{key:'duration',label:'Duration (min)',type:'number'},{key:'platform',label:'Platform',type:'select',options:[{value:'Zoom',label:'Zoom'},{value:'Google Meet',label:'Google Meet'},{value:'YouTube',label:'YouTube'},{value:'Custom',label:'Custom URL'}]},{key:'joinLink',label:'Join Link'},{key:'maxSeats',label:'Max Seats',type:'number'},{key:'targetCategory',label:'Target Category'},{key:'registrationOpen',label:'Registration Open',type:'switch'},{key:'autoFbEnabled',label:'Auto-Reg from FB',type:'switch'},{key:'autoWebsiteEnabled',label:'Auto-Reg from Website',type:'switch'}]}/></TabsContent>

          <TabsContent value="webinar-regs" className="mt-4"><BulkWhatsappPanel title="Webinar Registrations" endpoint="/webinar-registrations" module="webinar-reminder" defaultReminderTemplate={`Hi {name}, reminder for our upcoming Dhangro webinar. Join link will be shared shortly. Reply here for any query.`}/></TabsContent>

          <TabsContent value="webinar-reminders" className="mt-4"><CrudTable title="Webinar Reminders" endpoint="/webinar-reminders" defaultValues={{active:true,before:true,offsetMinutes:30,channel:'whatsapp',includeLink:true,includeName:true}}
            columns={[{key:'label',label:'Label'},{key:'webinarId',label:'Webinar'},{key:'offsetMinutes',label:'Offset (min)'},{key:'before',label:'Before?',render:it=><Badge>{it.before?'Before':'After'}</Badge>},{key:'channel',label:'Channel'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'label',label:'Label'},{key:'webinarId',label:'Webinar ID (from Webinars tab)'},{key:'offsetMinutes',label:'Offset minutes',type:'number'},{key:'before',label:'Before webinar? (else after registration)',type:'switch'},{key:'channel',label:'Channel',type:'select',options:[{value:'whatsapp',label:'WhatsApp'},{value:'sms',label:'SMS'},{value:'email',label:'Email'}]},{key:'templateBody',label:'Template body (use {name} {webinar_title} {webinar_time} {webinar_link})',type:'textarea'},{key:'includeLink',label:'Include Link',type:'switch'},{key:'includeName',label:'Include Name',type:'switch'},{key:'active',label:'Active',type:'switch'}]}/></TabsContent>

          <TabsContent value="templates" className="mt-4"><CrudTable title="Message Templates" endpoint="/templates" defaultValues={{active:true,channel:'whatsapp'}}
            columns={[{key:'name',label:'Name'},{key:'channel',label:'Channel'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'name',label:'Name'},{key:'channel',label:'Channel',type:'select',options:[{value:'whatsapp',label:'WhatsApp'},{value:'sms',label:'SMS'},{value:'email',label:'Email'}]},{key:'body',label:'Body',type:'textarea'},{key:'active',label:'Active',type:'switch'}]}/></TabsContent>

          <TabsContent value="users" className="mt-4"><CrudTable title="Users" endpoint="/users" defaultValues={{active:true,role:'staff'}}
            columns={[{key:'name',label:'Name'},{key:'email',label:'Email'},{key:'role',label:'Role'},{key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}]}
            formFields={[{key:'name',label:'Name'},{key:'email',label:'Email'},{key:'password',label:'Password (leave blank to keep)'},{key:'role',label:'Role',type:'select',options:[{value:'super_admin',label:'Super Admin'},{value:'staff',label:'Staff'},{value:'whitelabel_admin',label:'Whitelabel Admin'},{value:'distributor',label:'Distributor'},{value:'retailer',label:'Retailer/Advisor'},{value:'customer',label:'Customer/Lead'}]},{key:'active',label:'Active',type:'switch'}]}/></TabsContent>

          <TabsContent value="roles" className="mt-4"><CrudTable title="Roles & Permissions" endpoint="/roles" defaultValues={{permissions:{}}}
            columns={[{key:'name',label:'Role'},{key:'permissions',label:'Permissions',render:it=><code className="text-xs">{JSON.stringify(it.permissions).slice(0,80)}</code>}]}
            formFields={[{key:'name',label:'Role Name'},{key:'permissions',label:'Permissions JSON (e.g. {"services":["view","add"]})',type:'textarea'}]}
            extraForm={(f,setF)=>null}/></TabsContent>

          <TabsContent value="settings" className="mt-4"><SettingsPanel/></TabsContent>

          <TabsContent value="audit" className="mt-4"><CrudTable title="Audit Logs" endpoint="/audit-logs" defaultValues={{}}
            columns={[{key:'createdAt',label:'When',render:it=><span>{new Date(it.createdAt).toLocaleString()}</span>},{key:'userEmail',label:'User'},{key:'action',label:'Action'},{key:'meta',label:'Meta',render:it=><code className="text-xs">{JSON.stringify(it.meta).slice(0,60)}</code>}]}
            formFields={[]}/></TabsContent>

          <TabsContent value="fb-logs" className="mt-4"><CrudTable title="Facebook Webhook Logs" endpoint="/facebook-logs" defaultValues={{}}
            columns={[{key:'createdAt',label:'When',render:it=><span>{new Date(it.createdAt).toLocaleString()}</span>},{key:'status',label:'Status',render:it=><Badge variant={it.status==='received'?'default':'destructive'}>{it.status}</Badge>},{key:'payload',label:'Payload',render:it=><code className="text-xs">{JSON.stringify(it.payload).slice(0,120)}</code>}]}
            formFields={[]}/></TabsContent>

          <TabsContent value="software" className="mt-4"><SoftwareUploadPanel/></TabsContent>
          <TabsContent value="academy" className="mt-4"><AcademyUploadPanel/></TabsContent>

          <TabsContent value="partner-plans" className="mt-4"><CrudTable title="Partner Plans (Retailer / Distributor / Whitelabel)" endpoint="/partner-plans" defaultValues={{tier:'retailer',name:'',tagline:'',investment:999,currency:'INR',period:'One-time',color:'#10b981',icon:'🧑‍💼',order:99,active:true,popular:false,features:[],benefits:[]}}
            columns={[
              {key:'name',label:'Name',render:it=><b>{it.icon} {it.name}</b>},
              {key:'tier',label:'Tier',render:it=><Badge>{it.tier}</Badge>},
              {key:'investment',label:'Investment',render:it=><span className="font-bold" style={{color:it.color}}>₹{(it.investment||0).toLocaleString('en-IN')}</span>},
              {key:'popular',label:'Popular',render:it=>it.popular?<Badge className="bg-orange-500 text-white">⭐ Popular</Badge>:'—'},
              {key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}
            ]}
            formFields={[
              {key:'tier',label:'Tier',type:'select',options:[{value:'retailer',label:'Retailer / Advisor'},{value:'distributor',label:'Distributor'},{value:'whitelabel',label:'Whitelabel Partner'}]},
              {key:'name',label:'Plan Name'},
              {key:'tagline',label:'Tagline'},
              {key:'investment',label:'Investment (₹)',type:'number'},
              {key:'period',label:'Period',placeholder:'One-time / Monthly / Yearly'},
              {key:'color',label:'Color HEX',placeholder:'#3b82f6'},
              {key:'icon',label:'Icon (emoji)',placeholder:'🏢'},
              {key:'order',label:'Sort Order',type:'number'},
              {key:'active',label:'Active',type:'switch'},
              {key:'popular',label:'Mark as Popular',type:'switch'},
              {key:'features',label:'Features (comma-separated)',type:'csv'},
              {key:'benefits',label:'Extra Benefits (comma-separated)',type:'csv'}
            ]}/></TabsContent>

          <TabsContent value="partner-regs" className="mt-4"><CrudTable title="Partner Registrations (Payment Pending / Completed)" endpoint="/partner-registrations" defaultValues={{}}
            columns={[
              {key:'name',label:'Name',render:it=><b>{it.name}</b>},
              {key:'mobile',label:'Mobile'},
              {key:'planName',label:'Plan'},
              {key:'amount',label:'Amount',render:it=><span className="font-bold text-emerald-600">₹{(it.amount||0).toLocaleString('en-IN')}</span>},
              {key:'paymentStatus',label:'Payment',render:it=><Badge variant={it.paymentStatus==='paid'?'default':'secondary'}>{it.paymentStatus}</Badge>},
              {key:'city',label:'City'},
              {key:'createdAt',label:'When',render:it=><span>{it.createdAt ? new Date(it.createdAt).toLocaleString() : ''}</span>}
            ]}
            formFields={[
              {key:'name',label:'Name'},
              {key:'mobile',label:'Mobile'},
              {key:'email',label:'Email'},
              {key:'city',label:'City'},
              {key:'tier',label:'Tier'},
              {key:'planName',label:'Plan Name'},
              {key:'amount',label:'Amount',type:'number'},
              {key:'paymentStatus',label:'Payment Status',type:'select',options:[{value:'pending',label:'Pending'},{value:'paid',label:'Paid'},{value:'failed',label:'Failed'},{value:'refunded',label:'Refunded'}]},
              {key:'paymentRef',label:'Payment Reference'}
            ]}/></TabsContent>

          <TabsContent value="testimonials" className="mt-4"><CrudTable title="Website Testimonials / Reviews" endpoint="/testimonials" defaultValues={{active:true,rating:5,order:99,avatarUrl:''}}
            columns={[
              {key:'name',label:'Name',render:it=><div className="flex items-center gap-2"><img src={it.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(it.name||'D')}&background=1d4ed8&color=fff&size=48`} className="w-8 h-8 rounded-full"/><b>{it.name}</b></div>},
              {key:'role',label:'Role'},
              {key:'city',label:'City'},
              {key:'rating',label:'Rating',render:it=><span className="text-orange-500">{'★'.repeat(it.rating||5)}</span>},
              {key:'active',label:'Active',render:it=><Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge>}
            ]}
            formFields={[
              {key:'name',label:'Full Name'},
              {key:'role',label:'Role',placeholder:'Retailer / Distributor / Whitelabel Partner / CA'},
              {key:'city',label:'City, State'},
              {key:'quote',label:'Review / Quote',type:'textarea'},
              {key:'rating',label:'Rating (1-5)',type:'number'},
              {key:'avatarUrl',label:'Avatar URL',placeholder:'https://... or leave blank (auto-generated from name)'},
              {key:'order',label:'Sort Order',type:'number'},
              {key:'active',label:'Show on Website',type:'switch'}
            ]}/></TabsContent>

          <TabsContent value="contact" className="mt-4"><ContactMapPanel/></TabsContent>
          <TabsContent value="upcoming-webinar" className="mt-4"><UpcomingWebinarPanel/></TabsContent>

          </Tabs>
        </div>
      </main>

      {/* RIGHT UTILITY SIDEBAR */}
      <AdminRightSidebar user={user} onLogout={logout} onNavigate={setTab}/>
    </div>
  )
}

function SettingsPanel() {
  const [fb, setFb] = useState({ appId:'', appSecret:'', pageId:'', formId:'', accessToken:'', verifyToken:'', webhookSecret:'', defaultOwner:'', autoWebinarId:'', autoWebinarEnabled:true, defaultTemplate:'' })
  const [wa, setWa] = useState({ provider:'', apiKey:'', senderId:'' })
  const [sms, setSms] = useState({ gateway:'', apiKey:'', senderId:'' })
  const [smtp, setSmtp] = useState({ host:'', port:587, username:'', password:'', from:'' })
  const [app, setApp] = useState({ appName:'Dhangro', themeColor:'#8b5cf6', logo:'', tagline:'' })
  const [webinars, setWebinars] = useState([])

  useEffect(()=>{
    api('/settings').then(s => { if(s.facebook) setFb({...fb,...s.facebook}); if(s.whatsapp) setWa({...wa,...s.whatsapp}); if(s.sms) setSms({...sms,...s.sms}); if(s.smtp) setSmtp({...smtp,...s.smtp}); if(s.app) setApp({...app,...s.app}) }).catch(()=>{})
    api('/webinars').then(setWebinars).catch(()=>{})
  }, [])

  const save = async (key, value) => { try { await api('/settings/'+key, { method:'PUT', body: value }); toast.success(key+' saved') } catch(e){ toast.error(e.message) } }
  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhook/facebook` : ''

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader><CardTitle>App / PWA</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Row label="App Name"><Input value={app.appName} onChange={e=>setApp({...app, appName:e.target.value})}/></Row>
          <Row label="Theme Color"><Input value={app.themeColor} onChange={e=>setApp({...app, themeColor:e.target.value})}/></Row>
          <Row label="Logo URL"><Input value={app.logo} onChange={e=>setApp({...app, logo:e.target.value})}/></Row>
          <Row label="Tagline"><Input value={app.tagline} onChange={e=>setApp({...app, tagline:e.target.value})}/></Row>
          <Button onClick={()=>save('app', app)}><Save className="w-4 h-4 mr-1"/>Save</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Facebook Lead Ads</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded bg-violet-50 text-sm border border-violet-200">
            <div><b>Webhook URL:</b> <code>{webhookUrl}</code> <Button size="icon" variant="ghost" onClick={()=>{navigator.clipboard.writeText(webhookUrl);toast.success('Copied')}}><Copy className="w-4 h-4"/></Button></div>
            <div><b>Verify Token:</b> <code>{fb.verifyToken}</code> <Button size="icon" variant="ghost" onClick={()=>{navigator.clipboard.writeText(fb.verifyToken);toast.success('Copied')}}><Copy className="w-4 h-4"/></Button></div>
          </div>
          <Row label="App ID"><Input value={fb.appId} onChange={e=>setFb({...fb, appId:e.target.value})}/></Row>
          <Row label="App Secret"><Input value={fb.appSecret} onChange={e=>setFb({...fb, appSecret:e.target.value})}/></Row>
          <Row label="Page ID"><Input value={fb.pageId} onChange={e=>setFb({...fb, pageId:e.target.value})}/></Row>
          <Row label="Form ID"><Input value={fb.formId} onChange={e=>setFb({...fb, formId:e.target.value})}/></Row>
          <Row label="Access Token"><Input value={fb.accessToken} onChange={e=>setFb({...fb, accessToken:e.target.value})}/></Row>
          <Row label="Verify Token"><Input value={fb.verifyToken} onChange={e=>setFb({...fb, verifyToken:e.target.value})}/></Row>
          <Row label="Webhook Secret"><Input value={fb.webhookSecret} onChange={e=>setFb({...fb, webhookSecret:e.target.value})}/></Row>
          <Row label="Default Owner (user id)"><Input value={fb.defaultOwner} onChange={e=>setFb({...fb, defaultOwner:e.target.value})}/></Row>
          <Row label="Auto Webinar"><Select value={fb.autoWebinarId||''} onValueChange={v=>setFb({...fb, autoWebinarId:v})}><SelectTrigger><SelectValue placeholder="None"/></SelectTrigger><SelectContent>{webinars.map(w=><SelectItem key={w.id} value={w.id}>{w.title}</SelectItem>)}</SelectContent></Select></Row>
          <Row label="Auto Webinar Enabled"><Switch checked={!!fb.autoWebinarEnabled} onCheckedChange={v=>setFb({...fb, autoWebinarEnabled:v})}/></Row>
          <Row label="Default Template"><Input value={fb.defaultTemplate} onChange={e=>setFb({...fb, defaultTemplate:e.target.value})}/></Row>
          <Button onClick={()=>save('facebook', fb)}><Save className="w-4 h-4 mr-1"/>Save Facebook</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>WhatsApp API</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Row label="Provider"><Input value={wa.provider} onChange={e=>setWa({...wa, provider:e.target.value})}/></Row>
          <Row label="API Key"><Input value={wa.apiKey} onChange={e=>setWa({...wa, apiKey:e.target.value})}/></Row>
          <Row label="Sender ID"><Input value={wa.senderId} onChange={e=>setWa({...wa, senderId:e.target.value})}/></Row>
          <Button onClick={()=>save('whatsapp', wa)}><Save className="w-4 h-4 mr-1"/>Save WhatsApp</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>SMS Gateway</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Row label="Gateway"><Input value={sms.gateway} onChange={e=>setSms({...sms, gateway:e.target.value})}/></Row>
          <Row label="API Key"><Input value={sms.apiKey} onChange={e=>setSms({...sms, apiKey:e.target.value})}/></Row>
          <Row label="Sender ID"><Input value={sms.senderId} onChange={e=>setSms({...sms, senderId:e.target.value})}/></Row>
          <Button onClick={()=>save('sms', sms)}><Save className="w-4 h-4 mr-1"/>Save SMS</Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>SMTP / Email</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3">
          <Row label="Host"><Input value={smtp.host} onChange={e=>setSmtp({...smtp, host:e.target.value})}/></Row>
          <Row label="Port"><Input type="number" value={smtp.port} onChange={e=>setSmtp({...smtp, port:Number(e.target.value)})}/></Row>
          <Row label="Username"><Input value={smtp.username} onChange={e=>setSmtp({...smtp, username:e.target.value})}/></Row>
          <Row label="Password"><Input type="password" value={smtp.password} onChange={e=>setSmtp({...smtp, password:e.target.value})}/></Row>
          <Row label="From"><Input value={smtp.from} onChange={e=>setSmtp({...smtp, from:e.target.value})}/></Row>
          <div className="col-span-full"><Button onClick={()=>save('smtp', smtp)}><Save className="w-4 h-4 mr-1"/>Save SMTP</Button></div>
        </CardContent>
      </Card>
    </div>
  )
}

export default Admin



// ===== Bulk WhatsApp Reminder Panel (Leads + Webinar Registrations) =====
function BulkWhatsappPanel({ title, endpoint, module, defaultReminderTemplate }) {
  const [items, setItems] = useState([])
  const [selected, setSelected] = useState({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [templateOpen, setTemplateOpen] = useState(false)
  const [message, setMessage] = useState(defaultReminderTemplate || 'Hi {name}, this is a friendly reminder from Dhangro. Please reply for any query.')
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState(null)
  const [templates, setTemplates] = useState([])

  const load = async () => {
    try {
      const r = await api(endpoint)
      const sorted = (r||[]).sort((a,b) => new Date(b.createdAt||0) - new Date(a.createdAt||0))
      setItems(sorted); setSelected({})
    } catch(e){ toast.error(e.message) }
  }
  const loadTemplates = async () => { try { const t = await api('/templates'); setTemplates((t||[]).filter(x => x.channel === 'whatsapp' && x.active !== false)) } catch(e){} }
  useEffect(()=>{ load(); loadTemplates() }, [])

  const filtered = items.filter(it => {
    if (statusFilter !== 'all' && it.status !== statusFilter) return false
    if (!search) return true
    const s = search.toLowerCase()
    return (it.name||'').toLowerCase().includes(s) || (it.mobile||'').includes(s) || (it.email||'').toLowerCase().includes(s) || (it.city||'').toLowerCase().includes(s) || (it.serviceInterest||'').toLowerCase().includes(s)
  })

  const allSelected = filtered.length > 0 && filtered.every(it => selected[it.id])
  const someSelected = filtered.some(it => selected[it.id])
  const selectedCount = Object.values(selected).filter(Boolean).length
  const toggleAll = () => {
    if (allSelected) { setSelected({}); return }
    const nxt = {}
    filtered.forEach(it => { nxt[it.id] = true })
    setSelected(nxt)
  }
  const toggleOne = (id) => setSelected(s => ({ ...s, [id]: !s[id] }))

  const openBulk = () => {
    if (selectedCount === 0) { toast.error('Pehle kuch records select karein'); return }
    setTemplateOpen(true); setSendResult(null)
  }
  const openSingle = (it) => { setSelected({ [it.id]: true }); setTemplateOpen(true); setSendResult(null) }

  const sendNow = async () => {
    setSending(true)
    try {
      const targets = filtered.filter(it => selected[it.id] && it.mobile).map(it => ({
        name: it.name || 'Partner',
        mobile: it.mobile,
        refId: it.id,
        meta: { title: it.serviceInterest || '', date: it.followupDate || '' }
      }))
      if (targets.length === 0) { toast.error('No valid mobile numbers selected'); setSending(false); return }
      const r = await api('/whatsapp/bulk-send', { method:'POST', body: { targets, message, module } })
      setSendResult(r)
      toast.success(`Sent to ${r.summary?.success || 0}/${r.summary?.total || targets.length} recipients`)
    } catch(e){ toast.error(e.message) }
    finally { setSending(false) }
  }

  const openManualLink = (link) => window.open(link, '_blank')

  return (
    <Card>
      <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 flex flex-row items-center justify-between flex-wrap gap-2">
        <div>
          <CardTitle className="flex items-center gap-2"><MessageCircle className="w-5 h-5 text-emerald-600"/>{title} <Badge variant="secondary">{items.length}</Badge>{selectedCount>0 && <Badge className="bg-emerald-500 text-white">{selectedCount} selected</Badge>}</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">One-by-one ya <b>Select All</b> karke bulk WhatsApp reminder bhejein. Manual mode me wa.me link generate hoga; API mode me directly send hoga.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-4 h-4"/></Button>
          <Button size="sm" onClick={openBulk} disabled={selectedCount===0} className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold disabled:opacity-40">
            <Send className="w-4 h-4 mr-1"/>Send WhatsApp ({selectedCount})
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-wrap gap-2 mb-3 items-center">
          <Input placeholder="Search name, mobile, city..." value={search} onChange={e=>setSearch(e.target.value)} className="max-w-xs"/>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Status"/></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="qualified">Qualified</SelectItem>
              <SelectItem value="won">Won</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
              <SelectItem value="registered">Registered</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-xs text-muted-foreground ml-auto">Showing {filtered.length} of {items.length}</div>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-2 w-10 text-left"><input type="checkbox" checked={allSelected} ref={el => { if (el) el.indeterminate = !allSelected && someSelected }} onChange={toggleAll} className="w-4 h-4"/></th>
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Mobile</th>
                <th className="p-2 text-left hidden md:table-cell">Email / City</th>
                <th className="p-2 text-left hidden lg:table-cell">Interest / Source</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(it => (
                <tr key={it.id} className={`border-b hover:bg-emerald-50/50 ${selected[it.id] ? 'bg-emerald-50' : ''}`}>
                  <td className="p-2"><input type="checkbox" checked={!!selected[it.id]} onChange={()=>toggleOne(it.id)} className="w-4 h-4"/></td>
                  <td className="p-2 font-semibold">{it.name || '—'}</td>
                  <td className="p-2 font-mono text-xs">{it.mobile || '—'}</td>
                  <td className="p-2 text-xs text-muted-foreground hidden md:table-cell">
                    <div>{it.email}</div>
                    <div>{it.city}{it.state?', '+it.state:''}</div>
                  </td>
                  <td className="p-2 text-xs hidden lg:table-cell">
                    <div>{it.serviceInterest || it.webinarTitle || '—'}</div>
                    {it.source && <Badge variant="outline" className="text-[10px] mt-0.5">{it.source}</Badge>}
                  </td>
                  <td className="p-2"><Badge variant={it.status==='new'?'default':'secondary'} className="text-[10px]">{it.status || '—'}</Badge></td>
                  <td className="p-2">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" title="Send WhatsApp" onClick={()=>openSingle(it)} disabled={!it.mobile}><MessageCircle className="w-4 h-4 text-emerald-600"/></Button>
                      {it.mobile && <a href={`https://wa.me/${(it.mobile+'').replace(/[^0-9]/g,'')}`} target="_blank" rel="noreferrer"><Button size="icon" variant="ghost" title="Quick chat"><ExternalLink className="w-4 h-4 text-blue-600"/></Button></a>}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No records match your filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </CardContent>

      <Dialog open={templateOpen} onOpenChange={(v)=>{ setTemplateOpen(v); if (!v) setSendResult(null) }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>WhatsApp Reminder — {selectedCount} recipient{selectedCount>1?'s':''}</DialogTitle></DialogHeader>
          {!sendResult ? (
            <div className="space-y-3 mt-2">
              {templates.length > 0 && (
                <div>
                  <Label>Load from template</Label>
                  <Select onValueChange={(v)=>{ const t = templates.find(x => x.id === v); if (t) setMessage(t.body || '') }}>
                    <SelectTrigger><SelectValue placeholder="Select a saved template..."/></SelectTrigger>
                    <SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label>Message body</Label>
                <Textarea rows={6} value={message} onChange={e=>setMessage(e.target.value)}/>
                <div className="text-xs text-muted-foreground mt-1">Variables: <code>{'{name}'}</code>, <code>{'{mobile}'}</code>, <code>{'{title}'}</code>, <code>{'{date}'}</code></div>
              </div>
              <div className="rounded-lg p-3 bg-emerald-50 border border-emerald-200 text-xs">
                <div className="font-bold text-emerald-800 mb-1">Preview (first recipient)</div>
                {(() => {
                  const first = filtered.find(it => selected[it.id])
                  if (!first) return null
                  const preview = String(message).replace(/\{name\}/g, first.name || '').replace(/\{mobile\}/g, first.mobile || '').replace(/\{title\}/g, first.serviceInterest || '').replace(/\{date\}/g, first.followupDate || '')
                  return <div className="whitespace-pre-wrap text-slate-700">{preview}</div>
                })()}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={sendNow} disabled={sending} className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold">
                  <Send className="w-4 h-4 mr-1"/>{sending ? 'Sending...' : `Send to ${selectedCount} on WhatsApp`}
                </Button>
                <Button variant="outline" onClick={()=>setTemplateOpen(false)}>Cancel</Button>
              </div>
              <div className="text-[10px] text-muted-foreground">Mode is set by admin WhatsApp settings (Manual = generates wa.me links; API = auto-sends via provider). Configure under Partners &amp; Comms → WhatsApp.</div>
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              <div className="rounded-lg p-4 bg-emerald-50 border-2 border-emerald-200 text-center">
                <div className="text-3xl">✅</div>
                <div className="font-black text-lg text-emerald-800 mt-2">Send Complete!</div>
                <div className="text-sm mt-1">Total <b>{sendResult.summary?.total}</b> • Success <b className="text-emerald-700">{sendResult.summary?.success}</b> • Failed <b className="text-red-600">{sendResult.summary?.failed}</b></div>
                <div className="text-xs text-emerald-700 mt-1">Mode: {sendResult.summary?.mode}</div>
              </div>
              {sendResult.summary?.mode === 'manual' && (
                <div className="rounded-lg p-3 bg-orange-50 border border-orange-200 text-xs">
                  <b className="text-orange-700">Manual mode:</b> Click each link below to open WhatsApp in a new tab and hit &ldquo;Send&rdquo;. Recipient&apos;s message is pre-filled.
                </div>
              )}
              <div className="max-h-72 overflow-y-auto border rounded-lg">
                {(sendResult.results||[]).map((r,i) => (
                  <div key={i} className="p-2 border-b flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{r.name || '—'} • {r.mobile}</div>
                      <div className="text-[10px] text-muted-foreground">{r.ok ? '✅ ok' : `❌ ${r.error || r.status || 'failed'}`}</div>
                    </div>
                    {r.link && <Button size="sm" variant="outline" onClick={()=>openManualLink(r.link)}><ExternalLink className="w-3 h-3 mr-1"/>Open WA</Button>}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                {sendResult.summary?.mode === 'manual' && sendResult.results?.some(r => r.link) && (
                  <Button className="flex-1 bg-emerald-500 text-white" onClick={()=>{ sendResult.results.forEach((r,i)=>{ if (r.link) setTimeout(()=>window.open(r.link,'_blank'), i*250) }) }}>
                    <ExternalLink className="w-4 h-4 mr-1"/>Open All in Tabs
                  </Button>
                )}
                <Button variant="outline" className="flex-1" onClick={()=>{ setTemplateOpen(false); load() }}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}

// ===== Contact & Google Map Settings Panel =====
function ContactMapPanel() {
  const [form, setForm] = useState({ companyName:'', brand:'Dhangro', addressLine1:'', addressLine2:'', city:'', state:'', pincode:'', country:'India', phone:'', altPhone:'', email:'', supportEmail:'', whatsapp:'', mapLat:26.8467, mapLng:80.9462, mapZoom:14, workingHours:'', social:{ facebook:'', instagram:'', youtube:'', linkedin:'', twitter:'' } })
  const [loading, setLoading] = useState(false)

  const load = async () => { try { const r = await api('/settings/contact'); if (r?.value) setForm(f => ({ ...f, ...r.value, social: { ...f.social, ...(r.value.social||{}) } })) } catch(e){} }
  useEffect(()=>{ load() }, [])

  const save = async () => {
    setLoading(true)
    try { await api('/settings/contact', { method:'PUT', body: form }); toast.success('Contact settings saved') }
    catch(e){ toast.error(e.message) }
    finally { setLoading(false) }
  }

  const mapEmbedUrl = `https://www.google.com/maps?q=${form.mapLat},${form.mapLng}&z=${form.mapZoom||14}&output=embed`

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="bg-gradient-to-r from-blue-50 to-emerald-50">
          <CardTitle className="flex items-center gap-2"><MapPin className="w-5 h-5 text-blue-600"/>Contact & Google Map Settings</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Website ke Contact page pe dikhne wali company details, address, phone, email aur Google Map location (latitude/longitude).</p>
        </CardHeader>
        <CardContent className="space-y-3 pt-4 max-h-[70vh] overflow-y-auto">
          <div><Label>Company Legal Name</Label><Input value={form.companyName} onChange={e=>setForm({...form, companyName:e.target.value})}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Brand</Label><Input value={form.brand} onChange={e=>setForm({...form, brand:e.target.value})}/></div>
            <div><Label>Working Hours</Label><Input value={form.workingHours} onChange={e=>setForm({...form, workingHours:e.target.value})} placeholder="Mon-Sat • 10 AM - 7 PM"/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Address Line 1</Label><Input value={form.addressLine1} onChange={e=>setForm({...form, addressLine1:e.target.value})}/></div>
            <div><Label>Address Line 2</Label><Input value={form.addressLine2} onChange={e=>setForm({...form, addressLine2:e.target.value})}/></div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div><Label>City</Label><Input value={form.city} onChange={e=>setForm({...form, city:e.target.value})}/></div>
            <div><Label>State</Label><Input value={form.state} onChange={e=>setForm({...form, state:e.target.value})}/></div>
            <div><Label>Pincode</Label><Input value={form.pincode} onChange={e=>setForm({...form, pincode:e.target.value})}/></div>
            <div><Label>Country</Label><Input value={form.country} onChange={e=>setForm({...form, country:e.target.value})}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})}/></div>
            <div><Label>Alt Phone</Label><Input value={form.altPhone} onChange={e=>setForm({...form, altPhone:e.target.value})}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Email</Label><Input value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></div>
            <div><Label>Support Email</Label><Input value={form.supportEmail} onChange={e=>setForm({...form, supportEmail:e.target.value})}/></div>
          </div>
          <div><Label>WhatsApp Number</Label><Input value={form.whatsapp} onChange={e=>setForm({...form, whatsapp:e.target.value})} placeholder="+91 90000 00000"/></div>

          <div className="border-t pt-3">
            <div className="text-sm font-bold mb-2">📍 Google Map Location</div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Latitude</Label><Input type="number" step="any" value={form.mapLat} onChange={e=>setForm({...form, mapLat: Number(e.target.value)})}/></div>
              <div><Label>Longitude</Label><Input type="number" step="any" value={form.mapLng} onChange={e=>setForm({...form, mapLng: Number(e.target.value)})}/></div>
              <div><Label>Zoom (1-20)</Label><Input type="number" min="1" max="20" value={form.mapZoom} onChange={e=>setForm({...form, mapZoom: Number(e.target.value)})}/></div>
            </div>
            <div className="text-xs text-muted-foreground mt-1">Tip: Google Maps me apna office kholein → URL me @LAT,LNG,ZOOMz aata hai. Vahi lat/lng yahan paste karein.</div>
          </div>

          <div className="border-t pt-3">
            <div className="text-sm font-bold mb-2">🌐 Social Media (optional)</div>
            <div className="grid grid-cols-2 gap-2">
              {['facebook','instagram','youtube','linkedin','twitter'].map(k => (
                <div key={k}><Label className="capitalize">{k}</Label><Input value={form.social?.[k] || ''} onChange={e=>setForm({...form, social: { ...form.social, [k]: e.target.value } })} placeholder={`https://${k}.com/...`}/></div>
              ))}
            </div>
          </div>

          <Button onClick={save} disabled={loading} className="w-full mt-3 bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold"><Save className="w-4 h-4 mr-1"/>{loading?'Saving...':'Save Contact Settings'}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="bg-gradient-to-r from-orange-50 to-pink-50">
          <CardTitle className="flex items-center gap-2"><MapPin className="w-5 h-5 text-orange-600"/>Live Preview</CardTitle>
          <p className="text-xs text-muted-foreground">Yeh map website ke Contact section me dikhega.</p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="rounded-xl overflow-hidden shadow border">
            <iframe src={mapEmbedUrl} className="w-full h-[420px] border-0" loading="lazy"/>
          </div>
          <div className="mt-3 text-xs text-muted-foreground">
            <div><b>Coordinates:</b> {form.mapLat}, {form.mapLng} • Zoom: {form.mapZoom}</div>
            <div className="mt-1"><b>Address:</b> {form.addressLine1}, {form.city}, {form.state} – {form.pincode}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ===== Upcoming Webinar (Google Meet) Panel =====
function UpcomingWebinarPanel() {
  const [form, setForm] = useState({ enabled:true, title:'', subtitle:'', dateTime:new Date().toISOString().slice(0,16), duration:60, language:'Hindi + English', speaker:'Team Dhangro', meetLink:'', meetPlatform:'Google Meet', seats:100, seatsFilled:0, benefits:[] })
  const [loading, setLoading] = useState(false)

  const load = async () => { try { const r = await api('/settings/upcomingWebinar'); if (r?.value) { const v = r.value; setForm({ ...v, dateTime: v.dateTime ? new Date(v.dateTime).toISOString().slice(0,16) : new Date().toISOString().slice(0,16), benefits: v.benefits || [] }) } } catch(e){} }
  useEffect(()=>{ load() }, [])

  const save = async () => {
    setLoading(true)
    try {
      const payload = { ...form, dateTime: new Date(form.dateTime).toISOString() }
      await api('/settings/upcomingWebinar', { method:'PUT', body: payload })
      toast.success('Upcoming webinar saved. Homepage banner updated.')
    } catch(e){ toast.error(e.message) }
    finally { setLoading(false) }
  }

  const addBenefit = () => setForm({ ...form, benefits: [...(form.benefits||[]), 'New benefit'] })
  const updateBenefit = (i, v) => { const b = [...(form.benefits||[])]; b[i] = v; setForm({ ...form, benefits: b }) }
  const removeBenefit = (i) => setForm({ ...form, benefits: (form.benefits||[]).filter((_,idx) => idx !== i) })

  return (
    <Card>
      <CardHeader className="bg-gradient-to-r from-rose-50 to-orange-50 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">🔴 Upcoming Live Webinar</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Homepage ke top pe dikhne wala prominent webinar banner. Google Meet link daal ke seats fill hone tak visitors ko register karwao.</p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">Enabled</Label>
          <Switch checked={!!form.enabled} onCheckedChange={v=>setForm({...form, enabled:v})}/>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid md:grid-cols-2 gap-3">
          <div className="md:col-span-2"><Label>Webinar Title</Label><Input value={form.title} onChange={e=>setForm({...form, title:e.target.value})} placeholder="Dhangro Partnership – Live Business Opportunity"/></div>
          <div className="md:col-span-2"><Label>Subtitle / Description</Label><Input value={form.subtitle} onChange={e=>setForm({...form, subtitle:e.target.value})}/></div>
          <div><Label>Date & Time</Label><Input type="datetime-local" value={form.dateTime} onChange={e=>setForm({...form, dateTime:e.target.value})}/></div>
          <div><Label>Duration (minutes)</Label><Input type="number" value={form.duration} onChange={e=>setForm({...form, duration: Number(e.target.value)})}/></div>
          <div><Label>Language</Label><Input value={form.language} onChange={e=>setForm({...form, language:e.target.value})}/></div>
          <div><Label>Speaker / Host</Label><Input value={form.speaker} onChange={e=>setForm({...form, speaker:e.target.value})}/></div>
          <div><Label>Platform</Label><Select value={form.meetPlatform} onValueChange={v=>setForm({...form, meetPlatform:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Google Meet">Google Meet</SelectItem><SelectItem value="Zoom">Zoom</SelectItem><SelectItem value="MS Teams">MS Teams</SelectItem><SelectItem value="WebinarJam">WebinarJam</SelectItem><SelectItem value="Custom">Custom</SelectItem></SelectContent></Select></div>
          <div className="md:col-span-2"><Label>Meet / Join Link (share with registered attendees)</Label><Input value={form.meetLink} onChange={e=>setForm({...form, meetLink:e.target.value})} placeholder="https://meet.google.com/xyz-abcd-efg"/></div>
          <div><Label>Total Seats</Label><Input type="number" value={form.seats} onChange={e=>setForm({...form, seats: Number(e.target.value)})}/></div>
          <div><Label>Seats Filled (shown as badge)</Label><Input type="number" value={form.seatsFilled} onChange={e=>setForm({...form, seatsFilled: Number(e.target.value)})}/></div>
        </div>
        <div className="border-t pt-3">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-sm font-bold">Key Benefits</Label>
            <Button size="sm" variant="outline" onClick={addBenefit}><Plus className="w-4 h-4 mr-1"/>Add</Button>
          </div>
          <div className="space-y-2">
            {(form.benefits||[]).map((b,i) => (
              <div key={i} className="flex gap-2">
                <Input value={b} onChange={e=>updateBenefit(i, e.target.value)}/>
                <Button size="icon" variant="ghost" onClick={()=>removeBenefit(i)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
              </div>
            ))}
          </div>
        </div>
        <Button onClick={save} disabled={loading} className="w-full bg-gradient-to-r from-rose-500 to-orange-500 text-white font-bold"><Save className="w-4 h-4 mr-1"/>{loading?'Saving...':'Save Upcoming Webinar'}</Button>
      </CardContent>
    </Card>
  )
}

// ===== Software Uploads Panel =====
function SoftwareUploadPanel() {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const empty = { name:'', slug:'', description:'', category:'billing', version:'1.0.0', size:'', platform:'Windows / Web', iconUrl:'💻', coverUrl:'', downloadUrl:'', price:0, isFree:false, active:true, order:99, features:[] }
  const [form, setForm] = useState(empty)
  const [featureInput, setFeatureInput] = useState('')

  const load = async () => { try { const r = await api('/software-items'); setItems(r) } catch(e){ toast.error(e.message) } }
  useEffect(()=>{ load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setFeatureInput(''); setOpen(true) }
  const openEdit = (it) => { setEditing(it); setForm({ ...empty, ...it, features: it.features || [] }); setOpen(true) }
  const save = async () => {
    try {
      if (!form.name) return toast.error('Name required')
      const slug = form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
      const payload = { ...form, slug }
      if (editing) await api('/software-items/' + editing.id, { method:'PUT', body: payload })
      else await api('/software-items', { method:'POST', body: payload })
      toast.success('Software saved'); setOpen(false); load()
    } catch(e){ toast.error(e.message) }
  }
  const del = async (it) => { if (!confirm('Delete this software?')) return; try { await api('/software-items/' + it.id, { method:'DELETE' }); toast.success('Deleted'); load() } catch(e){ toast.error(e.message) } }

  const addFeature = () => { if (!featureInput.trim()) return; setForm({ ...form, features: [...(form.features||[]), featureInput.trim()] }); setFeatureInput('') }
  const removeFeature = (i) => setForm({ ...form, features: (form.features||[]).filter((_,idx) => idx !== i) })

  return (
    <Card>
      <CardHeader className="bg-gradient-to-r from-teal-50 to-emerald-50 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2"><Package className="w-5 h-5 text-teal-600"/>Software Uploads <Badge variant="secondary" className="ml-1">{items.length}</Badge></CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Upload aur manage karein custom software — Tally utility, Taxation Suite, Billing, POS, CRM etc. Yeh public website ke Software section me automatically dikhega.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-4 h-4"/></Button>
          <Button size="sm" onClick={openNew} className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white"><Plus className="w-4 h-4 mr-1"/>Upload Software</Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map(it => (
            <Card key={it.id} className={`border-2 ${it.active ? 'border-teal-200' : 'border-slate-200 opacity-60'}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="text-3xl">{it.iconUrl || '💻'}</div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={()=>openEdit(it)}><Pencil className="w-4 h-4"/></Button>
                    <Button size="icon" variant="ghost" onClick={()=>del(it)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                  </div>
                </div>
                <CardTitle className="text-base">{it.name}</CardTitle>
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge variant="secondary" className="text-[10px]">v{it.version}</Badge>
                  <Badge variant="outline" className="text-[10px]">{it.category}</Badge>
                  {it.isFree ? <Badge className="bg-emerald-500 text-[10px]">FREE</Badge> : <Badge variant="outline" className="text-[10px]">₹{it.price}</Badge>}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground line-clamp-2">{it.description}</p>
                <div className="text-[10px] text-muted-foreground mt-2">{it.platform} • {it.size}</div>
                {it.downloadUrl && <a href={it.downloadUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline mt-1 inline-flex items-center gap-1"><Download className="w-3 h-3"/>Preview download</a>}
              </CardContent>
            </Card>
          ))}
          {items.length === 0 && <div className="col-span-full text-center py-10 text-muted-foreground">Koi software upload nahi hai. "Upload Software" pe click karke shuru karein.</div>}
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Software' : 'Upload New Software'}</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div className="grid md:grid-cols-2 gap-3">
              <div><Label>Software Name*</Label><Input value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="e.g. Dhangro Billing Software"/></div>
              <div><Label>Slug (auto)</Label><Input value={form.slug} onChange={e=>setForm({...form, slug:e.target.value})} placeholder="billing-software"/></div>
              <div><Label>Category</Label><Select value={form.category} onValueChange={v=>setForm({...form, category:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="billing">Billing</SelectItem><SelectItem value="accounting">Accounting / Tally</SelectItem><SelectItem value="taxation">Taxation</SelectItem><SelectItem value="pos">POS / Retail</SelectItem><SelectItem value="crm">CRM</SelectItem><SelectItem value="erp">ERP</SelectItem><SelectItem value="utility">Utility</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
              <div><Label>Version</Label><Input value={form.version} onChange={e=>setForm({...form, version:e.target.value})}/></div>
              <div><Label>File Size</Label><Input value={form.size} onChange={e=>setForm({...form, size:e.target.value})} placeholder="42 MB"/></div>
              <div><Label>Platform</Label><Input value={form.platform} onChange={e=>setForm({...form, platform:e.target.value})} placeholder="Windows / Web / Android"/></div>
              <div><Label>Icon (emoji or URL)</Label><Input value={form.iconUrl} onChange={e=>setForm({...form, iconUrl:e.target.value})}/></div>
              <div><Label>Cover Image URL</Label><Input value={form.coverUrl} onChange={e=>setForm({...form, coverUrl:e.target.value})}/></div>
              <div className="md:col-span-2"><Label>Download URL (setup .exe / .apk / .zip link)</Label><Input value={form.downloadUrl} onChange={e=>setForm({...form, downloadUrl:e.target.value})} placeholder="https://.../download/setup.exe"/></div>
              <div><Label>Price (INR)</Label><Input type="number" value={form.price} onChange={e=>setForm({...form, price: Number(e.target.value)})}/></div>
              <div><Label>Sort Order</Label><Input type="number" value={form.order} onChange={e=>setForm({...form, order: Number(e.target.value)})}/></div>
              <div className="flex items-center justify-between p-2 border rounded"><Label>Free Software</Label><Switch checked={!!form.isFree} onCheckedChange={v=>setForm({...form, isFree:v})}/></div>
              <div className="flex items-center justify-between p-2 border rounded"><Label>Active / Show on Website</Label><Switch checked={!!form.active} onCheckedChange={v=>setForm({...form, active:v})}/></div>
            </div>
            <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={e=>setForm({...form, description:e.target.value})}/></div>
            <div>
              <Label>Features / Highlights</Label>
              <div className="flex gap-2 mt-1"><Input value={featureInput} onChange={e=>setFeatureInput(e.target.value)} placeholder="e.g. GST Invoicing" onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addFeature() } }}/><Button type="button" size="sm" onClick={addFeature}><Plus className="w-4 h-4"/></Button></div>
              <div className="flex flex-wrap gap-1 mt-2">
                {(form.features||[]).map((f,i) => (
                  <Badge key={i} variant="secondary" className="cursor-pointer" onClick={()=>removeFeature(i)}>{f} ×</Badge>
                ))}
              </div>
            </div>
            <Button onClick={save} className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white"><Save className="w-4 h-4 mr-1"/>Save Software</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

// ===== Academy Content Panel =====
function AcademyUploadPanel() {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const empty = { title:'', slug:'', description:'', contentType:'video', category:'onboarding', level:'Beginner', duration:'', videoUrl:'', thumbnailUrl:'', resourceUrl:'', instructor:'', price:0, isFree:true, active:true, order:99, tags:[] }
  const [form, setForm] = useState(empty)
  const [tagInput, setTagInput] = useState('')

  const load = async () => { try { const r = await api('/academy-items'); setItems(r) } catch(e){ toast.error(e.message) } }
  useEffect(()=>{ load() }, [])

  const openNew = () => { setEditing(null); setForm(empty); setTagInput(''); setOpen(true) }
  const openEdit = (it) => { setEditing(it); setForm({ ...empty, ...it, tags: it.tags || [] }); setOpen(true) }
  const save = async () => {
    try {
      if (!form.title) return toast.error('Title required')
      const slug = form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
      const payload = { ...form, slug }
      if (editing) await api('/academy-items/' + editing.id, { method:'PUT', body: payload })
      else await api('/academy-items', { method:'POST', body: payload })
      toast.success('Academy content saved'); setOpen(false); load()
    } catch(e){ toast.error(e.message) }
  }
  const del = async (it) => { if (!confirm('Delete this content?')) return; try { await api('/academy-items/' + it.id, { method:'DELETE' }); toast.success('Deleted'); load() } catch(e){ toast.error(e.message) } }

  const addTag = () => { if (!tagInput.trim()) return; setForm({ ...form, tags: [...(form.tags||[]), tagInput.trim()] }); setTagInput('') }
  const removeTag = (i) => setForm({ ...form, tags: (form.tags||[]).filter((_,idx) => idx !== i) })

  const ctIcon = (t) => t === 'video' ? '🎥' : t === 'pdf' ? '📄' : t === 'course' ? '🎓' : t === 'article' ? '📰' : '📚'

  return (
    <Card>
      <CardHeader className="bg-gradient-to-r from-pink-50 to-orange-50 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2"><GraduationCap className="w-5 h-5 text-pink-600"/>Academy Content <Badge variant="secondary" className="ml-1">{items.length}</Badge></CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Training videos, courses, PDF handbooks aur knowledge articles upload karein. Sab public Academy section me dikhega.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="w-4 h-4"/></Button>
          <Button size="sm" onClick={openNew} className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"><Plus className="w-4 h-4 mr-1"/>Add Content</Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map(it => (
            <Card key={it.id} className={`border-2 ${it.active ? 'border-pink-200' : 'border-slate-200 opacity-60'}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="text-3xl">{ctIcon(it.contentType)}</div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={()=>openEdit(it)}><Pencil className="w-4 h-4"/></Button>
                    <Button size="icon" variant="ghost" onClick={()=>del(it)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                  </div>
                </div>
                <CardTitle className="text-base">{it.title}</CardTitle>
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge variant="secondary" className="text-[10px] capitalize">{it.contentType}</Badge>
                  <Badge variant="outline" className="text-[10px]">{it.level}</Badge>
                  {it.duration && <Badge variant="outline" className="text-[10px]">{it.duration}</Badge>}
                  {it.isFree ? <Badge className="bg-emerald-500 text-[10px]">FREE</Badge> : <Badge className="bg-orange-500 text-[10px]">₹{it.price}</Badge>}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground line-clamp-2">{it.description}</p>
                <div className="text-[10px] text-muted-foreground mt-2">By {it.instructor || 'Team Dhangro'} • {it.category}</div>
                {it.videoUrl && <a href={it.videoUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline mt-1 inline-flex items-center gap-1"><ExternalLink className="w-3 h-3"/>Preview</a>}
              </CardContent>
            </Card>
          ))}
          {items.length === 0 && <div className="col-span-full text-center py-10 text-muted-foreground">Koi content nahi hai. "Add Content" pe click karke video/course/PDF add karein.</div>}
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Academy Content' : 'Add New Academy Content'}</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div className="grid md:grid-cols-2 gap-3">
              <div className="md:col-span-2"><Label>Title*</Label><Input value={form.title} onChange={e=>setForm({...form, title:e.target.value})} placeholder="e.g. How to Sell Personal Loans"/></div>
              <div><Label>Slug (auto)</Label><Input value={form.slug} onChange={e=>setForm({...form, slug:e.target.value})}/></div>
              <div><Label>Content Type</Label><Select value={form.contentType} onValueChange={v=>setForm({...form, contentType:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="video">Video / Training</SelectItem><SelectItem value="course">Multi-module Course</SelectItem><SelectItem value="pdf">PDF / Handbook</SelectItem><SelectItem value="article">Article / Knowledge Base</SelectItem><SelectItem value="webinar">Webinar Replay</SelectItem></SelectContent></Select></div>
              <div><Label>Category</Label><Select value={form.category} onValueChange={v=>setForm({...form, category:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="onboarding">Onboarding</SelectItem><SelectItem value="fintech">Fintech</SelectItem><SelectItem value="loans">Loans</SelectItem><SelectItem value="insurance">Insurance</SelectItem><SelectItem value="taxation">Taxation</SelectItem><SelectItem value="marketing">Marketing / Sales</SelectItem><SelectItem value="knowledge">Knowledge Base</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
              <div><Label>Level</Label><Select value={form.level} onValueChange={v=>setForm({...form, level:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Beginner">Beginner</SelectItem><SelectItem value="Intermediate">Intermediate</SelectItem><SelectItem value="Advanced">Advanced</SelectItem><SelectItem value="All">All Levels</SelectItem></SelectContent></Select></div>
              <div><Label>Duration</Label><Input value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})} placeholder="e.g. 18 min / 4 hrs"/></div>
              <div className="md:col-span-2"><Label>Video URL (YouTube embed / direct mp4)</Label><Input value={form.videoUrl} onChange={e=>setForm({...form, videoUrl:e.target.value})} placeholder="https://www.youtube.com/embed/XXXX"/></div>
              <div><Label>Thumbnail URL</Label><Input value={form.thumbnailUrl} onChange={e=>setForm({...form, thumbnailUrl:e.target.value})}/></div>
              <div><Label>Resource / PDF URL</Label><Input value={form.resourceUrl} onChange={e=>setForm({...form, resourceUrl:e.target.value})}/></div>
              <div><Label>Instructor / Author</Label><Input value={form.instructor} onChange={e=>setForm({...form, instructor:e.target.value})}/></div>
              <div><Label>Price (INR)</Label><Input type="number" value={form.price} onChange={e=>setForm({...form, price: Number(e.target.value)})}/></div>
              <div><Label>Sort Order</Label><Input type="number" value={form.order} onChange={e=>setForm({...form, order: Number(e.target.value)})}/></div>
              <div className="flex items-center justify-between p-2 border rounded"><Label>Free for all</Label><Switch checked={!!form.isFree} onCheckedChange={v=>setForm({...form, isFree:v})}/></div>
              <div className="flex items-center justify-between p-2 border rounded"><Label>Active / Show on Website</Label><Switch checked={!!form.active} onCheckedChange={v=>setForm({...form, active:v})}/></div>
            </div>
            <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={e=>setForm({...form, description:e.target.value})}/></div>
            <div>
              <Label>Tags</Label>
              <div className="flex gap-2 mt-1"><Input value={tagInput} onChange={e=>setTagInput(e.target.value)} placeholder="e.g. loans, sales" onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addTag() } }}/><Button type="button" size="sm" onClick={addTag}><Plus className="w-4 h-4"/></Button></div>
              <div className="flex flex-wrap gap-1 mt-2">
                {(form.tags||[]).map((t,i) => <Badge key={i} variant="secondary" className="cursor-pointer" onClick={()=>removeTag(i)}>{t} ×</Badge>)}
              </div>
            </div>
            <Button onClick={save} className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"><Save className="w-4 h-4 mr-1"/>Save Content</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}



function PlatformPanel() {
  const [plat, setPlat] = useState({ b2bRegistrationEnabled:true, b2cRegistrationEnabled:true, b2bRegistrationFee:{retailer:499,distributor:4999,whitelabel:49999}, b2cRegistrationFee:0, kycRequired:{retailer:true,distributor:true,whitelabel:true,advisor:true,customer:false}, walletEnabledFor:['retailer','distributor','whitelabel'], commissionEnabledFor:['retailer','distributor','whitelabel'], publicSiteEnabled:true, allowB2BSelfSignup:true, allowB2CSelfSignup:true, paymentGateway:{provider:'',keyId:'',keySecret:'',enabled:false} })
  const [ins, setIns] = useState({ disclaimer:'', requireConsent:true, partners:[], requiredDocuments:[] })
  const [newPartner, setNewPartner] = useState({ name:'', code:'', active:true })

  useEffect(()=>{
    api('/settings/platform').then(v => v && v.b2bRegistrationEnabled !== undefined && setPlat({ ...plat, ...v })).catch(()=>{})
    api('/settings/insurance').then(v => v && setIns({ ...ins, ...v })).catch(()=>{})
  }, [])

  const savePlat = async () => { try { await api('/settings/platform', { method:'PUT', body: plat }); toast.success('Platform saved') } catch(e){ toast.error(e.message) } }
  const saveIns = async () => { try { await api('/settings/insurance', { method:'PUT', body: ins }); toast.success('Insurance saved') } catch(e){ toast.error(e.message) } }

  const toggleArr = (arr, val) => arr.includes(val) ? arr.filter(x=>x!==val) : [...arr, val]

  const addPartner = () => {
    if (!newPartner.name) return
    setIns({ ...ins, partners: [...(ins.partners||[]), { id: crypto.randomUUID(), ...newPartner }] })
    setNewPartner({ name:'', code:'', active:true })
  }
  const removePartner = (id) => setIns({ ...ins, partners: (ins.partners||[]).filter(p => p.id !== id) })

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader><CardTitle>Registration Switches</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between"><Label>B2B Registration Enabled</Label><Switch checked={!!plat.b2bRegistrationEnabled} onCheckedChange={v=>setPlat({...plat, b2bRegistrationEnabled:v})}/></div>
          <div className="flex items-center justify-between"><Label>B2C Registration Enabled</Label><Switch checked={!!plat.b2cRegistrationEnabled} onCheckedChange={v=>setPlat({...plat, b2cRegistrationEnabled:v})}/></div>
          <div className="flex items-center justify-between"><Label>Allow B2B Self Signup</Label><Switch checked={!!plat.allowB2BSelfSignup} onCheckedChange={v=>setPlat({...plat, allowB2BSelfSignup:v})}/></div>
          <div className="flex items-center justify-between"><Label>Allow B2C Self Signup</Label><Switch checked={!!plat.allowB2CSelfSignup} onCheckedChange={v=>setPlat({...plat, allowB2CSelfSignup:v})}/></div>
          <div className="flex items-center justify-between"><Label>Public Website Enabled</Label><Switch checked={!!plat.publicSiteEnabled} onCheckedChange={v=>setPlat({...plat, publicSiteEnabled:v})}/></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Registration Fees (INR)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Row label="Retailer"><Input type="number" value={plat.b2bRegistrationFee?.retailer ?? 0} onChange={e=>setPlat({...plat, b2bRegistrationFee:{...plat.b2bRegistrationFee, retailer: Number(e.target.value)}})}/></Row>
          <Row label="Distributor"><Input type="number" value={plat.b2bRegistrationFee?.distributor ?? 0} onChange={e=>setPlat({...plat, b2bRegistrationFee:{...plat.b2bRegistrationFee, distributor: Number(e.target.value)}})}/></Row>
          <Row label="Whitelabel"><Input type="number" value={plat.b2bRegistrationFee?.whitelabel ?? 0} onChange={e=>setPlat({...plat, b2bRegistrationFee:{...plat.b2bRegistrationFee, whitelabel: Number(e.target.value)}})}/></Row>
          <Row label="B2C Customer"><Input type="number" value={plat.b2cRegistrationFee ?? 0} onChange={e=>setPlat({...plat, b2cRegistrationFee: Number(e.target.value)})}/></Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>KYC Required</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {['retailer','distributor','whitelabel','advisor','customer'].map(r => (
            <div key={r} className="flex items-center justify-between"><Label className="capitalize">{r}</Label><Switch checked={!!plat.kycRequired?.[r]} onCheckedChange={v=>setPlat({...plat, kycRequired:{...plat.kycRequired, [r]:v}})}/></div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Wallet & Commission Eligibility</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="font-bold">Wallet enabled for roles</Label>
            <div className="grid grid-cols-2 gap-1 mt-2">
              {['b2c','retailer','distributor','whitelabel','staff','super_admin'].map(r => (
                <label key={r} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(plat.walletEnabledFor||[]).includes(r)} onChange={()=>setPlat({...plat, walletEnabledFor: toggleArr(plat.walletEnabledFor||[], r)})}/><span className="capitalize">{r.replace('_',' ')}</span></label>
              ))}
            </div>
          </div>
          <div>
            <Label className="font-bold">Commission earn for roles</Label>
            <div className="grid grid-cols-2 gap-1 mt-2">
              {['retailer','distributor','whitelabel'].map(r => (
                <label key={r} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(plat.commissionEnabledFor||[]).includes(r)} onChange={()=>setPlat({...plat, commissionEnabledFor: toggleArr(plat.commissionEnabledFor||[], r)})}/><span className="capitalize">{r}</span></label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Payment Gateway (for B2C purchases)</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3">
          <Row label="Provider"><Select value={plat.paymentGateway?.provider||''} onValueChange={v=>setPlat({...plat, paymentGateway:{...plat.paymentGateway, provider:v}})}><SelectTrigger><SelectValue placeholder="Select..."/></SelectTrigger><SelectContent><SelectItem value="razorpay">Razorpay</SelectItem><SelectItem value="cashfree">Cashfree</SelectItem><SelectItem value="phonepe">PhonePe</SelectItem><SelectItem value="stripe">Stripe</SelectItem></SelectContent></Select></Row>
          <Row label="Enabled"><Switch checked={!!plat.paymentGateway?.enabled} onCheckedChange={v=>setPlat({...plat, paymentGateway:{...plat.paymentGateway, enabled:v}})}/></Row>
          <Row label="Key ID"><Input value={plat.paymentGateway?.keyId||''} onChange={e=>setPlat({...plat, paymentGateway:{...plat.paymentGateway, keyId:e.target.value}})}/></Row>
          <Row label="Key Secret"><Input type="password" value={plat.paymentGateway?.keySecret||''} onChange={e=>setPlat({...plat, paymentGateway:{...plat.paymentGateway, keySecret:e.target.value}})}/></Row>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">
        <Button size="lg" className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={savePlat}><Save className="w-4 h-4 mr-1"/>Save Platform Settings</Button>
      </div>

      <Card className="lg:col-span-2 border-2 border-orange-300">
        <CardHeader className="bg-orange-50"><CardTitle className="text-orange-900">Insurance Module Settings</CardTitle></CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div>
            <Label className="font-bold">Insurance Disclaimer (shown to every applicant)</Label>
            <Textarea rows={6} value={ins.disclaimer||''} onChange={e=>setIns({...ins, disclaimer:e.target.value})}/>
          </div>
          <div className="flex items-center justify-between"><Label>Require consent checkbox</Label><Switch checked={!!ins.requireConsent} onCheckedChange={v=>setIns({...ins, requireConsent:v})}/></div>
          <div>
            <Label className="font-bold">Insurance Partners</Label>
            <div className="mt-2 space-y-2">
              {(ins.partners||[]).map(p => (
                <div key={p.id} className="flex items-center gap-2 p-2 rounded bg-slate-50">
                  <Input value={p.name} onChange={e=>setIns({...ins, partners: ins.partners.map(x => x.id===p.id?{...x, name:e.target.value}:x)})} className="flex-1"/>
                  <Input value={p.code} onChange={e=>setIns({...ins, partners: ins.partners.map(x => x.id===p.id?{...x, code:e.target.value}:x)})} className="w-40"/>
                  <Switch checked={!!p.active} onCheckedChange={v=>setIns({...ins, partners: ins.partners.map(x => x.id===p.id?{...x, active:v}:x)})}/>
                  <Button size="icon" variant="ghost" onClick={()=>removePartner(p.id)}><Trash2 className="w-4 h-4 text-red-500"/></Button>
                </div>
              ))}
              <div className="flex items-center gap-2 p-2 rounded border-2 border-dashed">
                <Input placeholder="Partner name" value={newPartner.name} onChange={e=>setNewPartner({...newPartner, name:e.target.value})} className="flex-1"/>
                <Input placeholder="Code" value={newPartner.code} onChange={e=>setNewPartner({...newPartner, code:e.target.value})} className="w-40"/>
                <Button size="sm" onClick={addPartner}><Plus className="w-4 h-4 mr-1"/>Add</Button>
              </div>
            </div>
          </div>
          <Button size="lg" className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold" onClick={saveIns}><Save className="w-4 h-4 mr-1"/>Save Insurance Settings</Button>
        </CardContent>
      </Card>
    </div>
  )
}


function LoanOfferPanel() {
  const [o, setO] = useState({ enabled:true, title:'Check Best Loan Offer', buttonText:'Check Your Best Loan Offer', description:'', url:'', openInNewTab:true, showOnHomepage:true, showOnLoanPage:true, showToB2B:true, showToB2C:true, buttonColor:'gradient-emerald-orange', disclaimer:'' })
  useEffect(()=>{ api('/settings/loanOffer').then(v => v && v.title && setO({ ...o, ...v })).catch(()=>{}) }, [])
  const save = async () => { try { await api('/settings/loanOffer', { method:'PUT', body: o }); toast.success('Loan Offer saved') } catch(e){ toast.error(e.message) } }
  return (
    <Card>
      <CardHeader className="bg-gradient-to-r from-orange-50 to-yellow-50">
        <CardTitle className="flex items-center gap-2"><Zap className="w-5 h-5 text-orange-500"/>Personal Loan Offer Link (LOAN_BEST_OFFER_PERSONAL_LINK)</CardTitle>
        <p className="text-sm text-muted-foreground">This is the master link used by the "Check Best Loan Offer" button. Change anytime — reflects instantly across homepage & /loans page. Never hard-coded.</p>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid md:grid-cols-2 gap-3">
          <div><Label>Offer URL*</Label><Input value={o.url} placeholder="https://gromoref.com/your-personal-link" onChange={e=>setO({...o, url:e.target.value})}/></div>
          <div><Label>Button Title</Label><Input value={o.buttonText} onChange={e=>setO({...o, buttonText:e.target.value})}/></div>
          <div><Label>Section Title</Label><Input value={o.title} onChange={e=>setO({...o, title:e.target.value})}/></div>
          <div><Label>Button Color</Label><Select value={o.buttonColor} onValueChange={v=>setO({...o, buttonColor:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="gradient-emerald-orange">Green → Orange</SelectItem><SelectItem value="gradient-blue-orange">Blue → Orange</SelectItem><SelectItem value="solid-orange">Solid Orange</SelectItem><SelectItem value="solid-emerald">Solid Green</SelectItem></SelectContent></Select></div>
          <div className="md:col-span-2"><Label>Description</Label><Textarea value={o.description} onChange={e=>setO({...o, description:e.target.value})}/></div>
          <div className="md:col-span-2"><Label>Disclaimer</Label><Textarea value={o.disclaimer} onChange={e=>setO({...o, disclaimer:e.target.value})}/></div>
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          <div className="flex items-center justify-between p-3 rounded border"><Label>Enabled</Label><Switch checked={!!o.enabled} onCheckedChange={v=>setO({...o, enabled:v})}/></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Open in new tab</Label><Switch checked={!!o.openInNewTab} onCheckedChange={v=>setO({...o, openInNewTab:v})}/></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Show on Homepage</Label><Switch checked={!!o.showOnHomepage} onCheckedChange={v=>setO({...o, showOnHomepage:v})}/></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Show on /loans</Label><Switch checked={!!o.showOnLoanPage} onCheckedChange={v=>setO({...o, showOnLoanPage:v})}/></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Show to B2B</Label><Switch checked={!!o.showToB2B} onCheckedChange={v=>setO({...o, showToB2B:v})}/></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Show to B2C</Label><Switch checked={!!o.showToB2C} onCheckedChange={v=>setO({...o, showToB2C:v})}/></div>
        </div>
        <div className="flex gap-2 pt-2">
          <Button className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save Offer Link</Button>
          {o.url && <a href={o.url} target="_blank" rel="noreferrer"><Button variant="outline"><ExternalLink className="w-4 h-4 mr-1"/>Preview Link</Button></a>}
          <Link href="/loans" target="_blank"><Button variant="outline"><ExternalLink className="w-4 h-4 mr-1"/>Open /loans page</Button></Link>
        </div>
      </CardContent>
    </Card>
  )
}

function GromoPanel() {
  const [g, setG] = useState({ environment:'staging', organisationApiKey:'', encryptionKey:'', baseUrlProduction:'https://api.indiasales.club/api/v1', baseUrlStaging:'https://agency-api-stg.gromo.in/api/v1', transferTokenBaseProduction:'https://api.indiasales.club', transferTokenBaseStaging:'https://agency-api-stg.gromo.in', personalOfferLink:'', webhookSecret:'', defaultReportingTo:'', testMode:true })
  const [masked, setMasked] = useState({})
  const [test, setTest] = useState({ phone:'9876543219', pan:'ABCDE1234F' })
  const [testResult, setTestResult] = useState(null)

  useEffect(()=>{
    api('/settings/gromo').then(v => {
      if (!v) return
      const cp = { ...v }
      const m = {}
      for (const f of ['organisationApiKey','encryptionKey','webhookSecret']) {
        if (v[f] && typeof v[f] === 'object' && v[f].masked) { m[f] = v[f].hint; cp[f] = '' }
      }
      setMasked(m); setG(prev => ({ ...prev, ...cp }))
    }).catch(()=>{})
  }, [])

  const save = async () => { try { await api('/settings/gromo', { method:'PUT', body: g }); toast.success('GroMo credentials saved (secrets encrypted at rest)'); setG({ ...g, organisationApiKey:'', encryptionKey:'', webhookSecret:'' }) } catch(e){ toast.error(e.message) } }

  const runTest = async (kind) => {
    setTestResult(null)
    try {
      let res
      if (kind === 'dedupe') res = await api('/gromo/loan-dedupe', { method:'POST', body:{ phoneNumber: test.phone, pan: test.pan } })
      else if (kind === 'lead-push') res = await api('/gromo/loan-lead-push', { method:'POST', body:{ phoneNumber: test.phone, firstName:'Test', lastName:'User', pan: test.pan, dob:'01-01-1990', emailId:'test@x.com', product:'personal-loan', consentFlag:'Yes', loanAmount:300000 } })
      else if (kind === 'transfer-token') res = await api('/gromo/transfer-token', { method:'POST', body:{ phoneNumber: test.phone } })
      setTestResult(res)
      toast.success(kind + ' completed')
    } catch(e) { toast.error(e.message); setTestResult({ error: e.message }) }
  }

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="lg:col-span-2 border-2 border-emerald-300">
        <CardHeader className="bg-emerald-50">
          <CardTitle className="flex items-center gap-2"><KeyRound className="w-5 h-5 text-emerald-600"/>GroMo / IndiaSales Credential Vault (AES-256-CBC encrypted at rest)</CardTitle>
          <p className="text-sm text-muted-foreground">All secrets are encrypted with your DHANGRO_MASTER_KEY before storage. Never exposed to frontend. Leave blank to keep existing value.</p>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3 pt-4">
          <div><Label>Environment</Label><Select value={g.environment} onValueChange={v=>setG({...g, environment:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="staging">Staging</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Test/Mock Mode</Label><Switch checked={!!g.testMode} onCheckedChange={v=>setG({...g, testMode:v})}/></div>
          <div><Label>Organisation API Key {masked.organisationApiKey && <Badge variant="secondary" className="text-[10px]">{masked.organisationApiKey}</Badge>}</Label><Input type="password" placeholder={masked.organisationApiKey?'(leave blank to keep existing)':''} value={g.organisationApiKey} onChange={e=>setG({...g, organisationApiKey:e.target.value})}/></div>
          <div><Label>Encryption Key {masked.encryptionKey && <Badge variant="secondary" className="text-[10px]">{masked.encryptionKey}</Badge>}</Label><Input type="password" placeholder={masked.encryptionKey?'(leave blank to keep existing)':''} value={g.encryptionKey} onChange={e=>setG({...g, encryptionKey:e.target.value})}/></div>
          <div><Label>Webhook Secret {masked.webhookSecret && <Badge variant="secondary" className="text-[10px]">{masked.webhookSecret}</Badge>}</Label><Input type="password" placeholder={masked.webhookSecret?'(leave blank to keep existing)':''} value={g.webhookSecret} onChange={e=>setG({...g, webhookSecret:e.target.value})}/></div>
          <div><Label>Default Reporting-To (userId)</Label><Input value={g.defaultReportingTo} onChange={e=>setG({...g, defaultReportingTo:e.target.value})}/></div>
          <div className="md:col-span-2"><Label>Base URL (Production)</Label><Input value={g.baseUrlProduction} onChange={e=>setG({...g, baseUrlProduction:e.target.value})}/></div>
          <div className="md:col-span-2"><Label>Base URL (Staging)</Label><Input value={g.baseUrlStaging} onChange={e=>setG({...g, baseUrlStaging:e.target.value})}/></div>
          <div><Label>Transfer-Token Base (Production)</Label><Input value={g.transferTokenBaseProduction} onChange={e=>setG({...g, transferTokenBaseProduction:e.target.value})}/></div>
          <div><Label>Transfer-Token Base (Staging)</Label><Input value={g.transferTokenBaseStaging} onChange={e=>setG({...g, transferTokenBaseStaging:e.target.value})}/></div>
          <div className="md:col-span-2 flex justify-end"><Button className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save GroMo Settings</Button></div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Test API Adapters (Dedupe / Lead-Push / Transfer Token)</CardTitle><p className="text-sm text-muted-foreground">When credentials are empty or Test Mode is ON, mocked responses are returned. Turn Test Mode OFF and set the API Key to hit the real GroMo endpoint.</p></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            <div><Label>Phone (10 digits)</Label><Input value={test.phone} onChange={e=>setTest({...test, phone:e.target.value})}/></div>
            <div><Label>PAN</Label><Input value={test.pan} onChange={e=>setTest({...test, pan:e.target.value.toUpperCase()})}/></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={()=>runTest('dedupe')} className="bg-blue-600 text-white">Run Dedupe</Button>
            <Button onClick={()=>runTest('lead-push')} className="bg-emerald-600 text-white">Run Lead Push</Button>
            <Button onClick={()=>runTest('transfer-token')} variant="outline">Get Transfer Token</Button>
          </div>
          {testResult && <pre className="bg-slate-900 text-emerald-300 p-3 rounded text-xs overflow-auto max-h-96">{JSON.stringify(testResult, null, 2)}</pre>}
        </CardContent>
      </Card>
    </div>
  )
}

function ReportsPanel() {
  const kinds = [
    { key:'leads', label:'All Leads (CRM)' },
    { key:'loan-leads', label:'Loan Leads (GroMo pipeline)' },
    { key:'insurance-apps', label:'Insurance Advisor Applications' },
    { key:'users', label:'Users (B2B + B2C)' },
    { key:'webinar-registrations', label:'Webinar Registrations' },
    { key:'gromo-logs', label:'GroMo API Call Logs' }
  ]
  const download = (kind) => {
    const url = '/api/reports/export/' + kind
    const token = getToken()
    fetch(url, { headers: token?{ Authorization:'Bearer '+token }:{} })
      .then(r => r.blob())
      .then(b => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = kind+'.csv'; a.click()
      })
      .catch(e => toast.error(e.message))
  }
  return (
    <Card>
      <CardHeader><CardTitle>Reports & Hisab (CSV Export)</CardTitle><p className="text-sm text-muted-foreground">Download any report as CSV — open in Excel / Google Sheets.</p></CardHeader>
      <CardContent><div className="grid md:grid-cols-2 gap-3">
        {kinds.map(k => (
          <div key={k.key} className="flex items-center justify-between p-4 rounded-lg border hover:border-blue-500 transition">
            <div><div className="font-bold">{k.label}</div><div className="text-xs text-muted-foreground">/api/reports/export/{k.key}</div></div>
            <Button onClick={()=>download(k.key)} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white"><Download className="w-4 h-4 mr-1"/>CSV</Button>
          </div>
        ))}
      </div></CardContent>
    </Card>
  )
}

function AccountingPanel() {
  const [entries, setEntries] = useState([])
  const [entry, setEntry] = useState({ voucherType:'Journal', ledger:'', debit:0, credit:0, narration:'', referenceNo:'', paymentMode:'' })
  const load = () => api('/ledger').then(setEntries).catch(()=>{})
  useEffect(()=>{ load() }, [])
  const post = async () => {
    try { await api('/ledger/post', { method:'POST', body: { ...entry, debit:Number(entry.debit||0), credit:Number(entry.credit||0) } }); toast.success('Voucher posted'); setEntry({ voucherType:'Journal', ledger:'', debit:0, credit:0, narration:'', referenceNo:'', paymentMode:'' }); load() } catch(e){ toast.error(e.message) }
  }
  const totalDr = entries.reduce((a,e)=>a+(e.debit||0),0)
  const totalCr = entries.reduce((a,e)=>a+(e.credit||0),0)
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-1">
        <CardHeader><CardTitle>Post Manual Voucher</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div><Label>Voucher Type</Label><Select value={entry.voucherType} onValueChange={v=>setEntry({...entry, voucherType:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Sales','Receipt','Payment','Journal','Contra','Credit Note','Debit Note','Purchase'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Ledger</Label><Input value={entry.ledger} placeholder="Ledger name (e.g. Taxation Income)" onChange={e=>setEntry({...entry, ledger:e.target.value})}/></div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Debit</Label><Input type="number" value={entry.debit} onChange={e=>setEntry({...entry, debit:e.target.value})}/></div><div><Label>Credit</Label><Input type="number" value={entry.credit} onChange={e=>setEntry({...entry, credit:e.target.value})}/></div></div>
          <div><Label>Narration</Label><Textarea value={entry.narration} onChange={e=>setEntry({...entry, narration:e.target.value})}/></div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Ref No</Label><Input value={entry.referenceNo} onChange={e=>setEntry({...entry, referenceNo:e.target.value})}/></div><div><Label>Payment Mode</Label><Input value={entry.paymentMode} onChange={e=>setEntry({...entry, paymentMode:e.target.value})}/></div></div>
          <Button className="w-full bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={post}><Save className="w-4 h-4 mr-1"/>Post Voucher</Button>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Ledger ({entries.length} vouchers)</CardTitle><div className="text-sm"><Badge className="bg-emerald-100 text-emerald-700 mr-2">Cr ₹{totalCr.toFixed(2)}</Badge><Badge className="bg-red-100 text-red-700 mr-2">Dr ₹{totalDr.toFixed(2)}</Badge><Badge variant="outline">Balance ₹{(totalCr-totalDr).toFixed(2)}</Badge></div></CardHeader>
        <CardContent><div className="max-h-[600px] overflow-y-auto"><Table><TableHeader><TableRow><TableHead>V#</TableHead><TableHead>Type</TableHead><TableHead>Ledger</TableHead><TableHead className="text-right">Dr</TableHead><TableHead className="text-right">Cr</TableHead><TableHead>Ref</TableHead><TableHead>Narration</TableHead></TableRow></TableHeader><TableBody>
          {entries.map(e => (<TableRow key={e.id}><TableCell className="font-mono text-xs">{e.voucherNo}</TableCell><TableCell><Badge variant="secondary" className="text-[10px]">{e.voucherType}</Badge></TableCell><TableCell>{e.ledger}</TableCell><TableCell className="text-right font-mono">{e.debit>0?`₹${e.debit.toFixed(2)}`:''}</TableCell><TableCell className="text-right font-mono text-emerald-700">{e.credit>0?`₹${e.credit.toFixed(2)}`:''}</TableCell><TableCell className="text-xs">{e.referenceNo}</TableCell><TableCell className="text-xs max-w-xs truncate">{e.narration}</TableCell></TableRow>))}
          {entries.length===0 && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No vouchers yet. Post one on the left or create an invoice.</TableCell></TableRow>}
        </TableBody></Table></div></CardContent>
      </Card>
    </div>
  )
}

function TallyPanel() {
  const [t, setT] = useState({ companyName:'Dhangro', ledgers:{} })
  const [range, setRange] = useState({ from: new Date(Date.now()-30*86400000).toISOString().slice(0,10), to: new Date().toISOString().slice(0,10), voucherType:'' })
  useEffect(()=>{ api('/settings/tally').then(v => v && setT(v)).catch(()=>{}) }, [])
  const save = async () => { try { await api('/settings/tally', { method:'PUT', body: t }); toast.success('Ledger mapping saved') } catch(e){ toast.error(e.message) } }
  const download = () => {
    const token = getToken()
    const url = `/api/tally/export?from=${range.from}&to=${range.to}${range.voucherType?`&voucherType=${range.voucherType}`:''}&token=${encodeURIComponent(token||'')}`
    window.open(url, '_blank')
  }
  const ledgerKeys = Object.keys(t.ledgers || {})
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="lg:col-span-2 border-2 border-blue-300">
        <CardHeader className="bg-blue-50"><CardTitle>Tally Prime XML Export</CardTitle><p className="text-sm text-muted-foreground">Export vouchers as Tally-import-ready XML. Configure ledger names below \u2014 all editable.</p></CardHeader>
        <CardContent className="grid md:grid-cols-4 gap-3 pt-4">
          <div><Label>From</Label><Input type="date" value={range.from} onChange={e=>setRange({...range, from:e.target.value})}/></div>
          <div><Label>To</Label><Input type="date" value={range.to} onChange={e=>setRange({...range, to:e.target.value})}/></div>
          <div><Label>Voucher Type</Label><Select value={range.voucherType||'all'} onValueChange={v=>setRange({...range, voucherType: v==='all'?'':v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{['Sales','Receipt','Payment','Journal','Contra','Credit Note','Debit Note'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div className="flex items-end"><Button className="w-full bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={download}><Download className="w-4 h-4 mr-1"/>Download Tally XML</Button></div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Ledger Name Mapping</CardTitle><p className="text-sm text-muted-foreground">Match these to your actual Tally ledgers.</p></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3">
          <div><Label>Tally Company Name</Label><Input value={t.companyName||''} onChange={e=>setT({...t, companyName:e.target.value})}/></div>
          <div><Label>GSTIN</Label><Input value={t.gstin||''} onChange={e=>setT({...t, gstin:e.target.value})}/></div>
          {ledgerKeys.map(k => (
            <div key={k}><Label className="capitalize text-xs">{k.replace(/_/g,' ')}</Label><Input value={t.ledgers[k]||''} onChange={e=>setT({...t, ledgers:{...t.ledgers, [k]:e.target.value}})}/></div>
          ))}
          <div className="md:col-span-2"><Button className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save Ledger Mapping</Button></div>
        </CardContent>
      </Card>
    </div>
  )
}

function InvoicesPanel() {
  const [invoices, setInvoices] = useState([])
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ invoiceType:'taxation', paymentMethod:'cash', status:'paid', customer:{ name:'', mobile:'', email:'', address:'', city:'', state:'Uttarakhand', pincode:'', gstin:'' }, items:[{ description:'', hsn:'998231', qty:1, rate:0 }], notes:'', referenceNo:'' })
  const [cfg, setCfg] = useState({})
  const [cfgOpen, setCfgOpen] = useState(false)
  const load = () => api('/invoices').then(setInvoices).catch(()=>{})
  useEffect(()=>{ load(); api('/settings/invoice').then(v => v && setCfg(v)).catch(()=>{}) }, [])
  const save = async () => { try { const r = await api('/invoices/create', { method:'POST', body: f }); toast.success('Invoice created: '+r.invoice.invoiceNo); setOpen(false); load() } catch(e){ toast.error(e.message) } }
  const saveCfg = async () => { try { await api('/settings/invoice', { method:'PUT', body: cfg }); toast.success('Invoice config saved'); setCfgOpen(false) } catch(e){ toast.error(e.message) } }
  const openInvoice = (id) => { const token = getToken(); window.open(`/api/invoices/render/${id}?token=${encodeURIComponent(token||'')}`, '_blank') }
  const addItem = () => setF({ ...f, items:[...f.items, { description:'', hsn:'998231', qty:1, rate:0 }] })
  const updItem = (i, key, val) => { const items = [...f.items]; items[i][key] = key==='qty'||key==='rate'?Number(val):val; setF({ ...f, items }) }
  const total = f.items.reduce((a,it)=>a+(Number(it.qty||0)*Number(it.rate||0)), 0)
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Invoices <Badge variant="secondary">{invoices.length}</Badge></h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={()=>setCfgOpen(true)}><KeyRound className="w-4 h-4 mr-1"/>Invoice Settings</Button>
          <Button onClick={()=>setOpen(true)} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold"><Plus className="w-4 h-4 mr-1"/>Create Invoice</Button>
        </div>
      </div>
      <Card><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Invoice No</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader><TableBody>
        {invoices.map(inv => <TableRow key={inv.id}><TableCell className="font-mono text-xs">{inv.invoiceNo}</TableCell><TableCell>{new Date(inv.date).toLocaleDateString('en-IN')}</TableCell><TableCell>{inv.customer?.name}</TableCell><TableCell><Badge variant="secondary">{inv.invoiceType}</Badge></TableCell><TableCell className="text-right font-mono">₹{Number(inv.total).toFixed(2)}</TableCell><TableCell><Badge variant={inv.status==='paid'?'default':'destructive'}>{inv.status}</Badge></TableCell><TableCell><Button size="sm" variant="outline" onClick={()=>openInvoice(inv.id)}><ExternalLink className="w-4 h-4 mr-1"/>Print/PDF</Button></TableCell></TableRow>)}
        {invoices.length===0 && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No invoices yet. Create one.</TableCell></TableRow>}
      </TableBody></Table></CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div className="grid md:grid-cols-3 gap-2">
              <div><Label>Type</Label><Select value={f.invoiceType} onValueChange={v=>setF({...f, invoiceType:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['taxation','software','registration','subscription','wallet_recharge','commission','settlement'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Payment Method</Label><Select value={f.paymentMethod} onValueChange={v=>setF({...f, paymentMethod:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['cash','razorpay','upi','bank_transfer','wallet','cheque'].map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Status</Label><Select value={f.status} onValueChange={v=>setF({...f, status:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="paid">Paid</SelectItem><SelectItem value="unpaid">Unpaid</SelectItem><SelectItem value="partial">Partial</SelectItem></SelectContent></Select></div>
            </div>
            <div className="border rounded p-3 bg-slate-50"><Label className="font-bold">Customer Details</Label><div className="grid md:grid-cols-2 gap-2 mt-2">
              {['name','mobile','email','gstin','address','city','state','pincode'].map(k => <div key={k}><Label className="text-xs capitalize">{k}</Label><Input value={f.customer[k]||''} onChange={e=>setF({...f, customer:{...f.customer, [k]:e.target.value}})}/></div>)}
            </div></div>
            <div className="border rounded p-3"><div className="flex justify-between items-center"><Label className="font-bold">Line Items</Label><Button size="sm" variant="outline" onClick={addItem}><Plus className="w-4 h-4"/>Add</Button></div>
              <Table className="mt-2"><TableHeader><TableRow><TableHead>Description</TableHead><TableHead>HSN</TableHead><TableHead>Qty</TableHead><TableHead>Rate</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader><TableBody>
                {f.items.map((it,i)=>(<TableRow key={i}><TableCell><Input value={it.description} onChange={e=>updItem(i,'description',e.target.value)}/></TableCell><TableCell><Input className="w-24" value={it.hsn} onChange={e=>updItem(i,'hsn',e.target.value)}/></TableCell><TableCell><Input className="w-16" type="number" value={it.qty} onChange={e=>updItem(i,'qty',e.target.value)}/></TableCell><TableCell><Input className="w-24" type="number" value={it.rate} onChange={e=>updItem(i,'rate',e.target.value)}/></TableCell><TableCell className="text-right font-mono">₹{(Number(it.qty)*Number(it.rate)).toFixed(2)}</TableCell></TableRow>))}
              </TableBody></Table>
              <div className="text-right mt-2 font-bold">Subtotal: ₹{total.toFixed(2)} <span className="text-xs text-muted-foreground">(GST auto-calculated: {f.customer.state?.toLowerCase()===(cfg.state||'uttarakhand').toLowerCase()?'CGST+SGST':'IGST'})</span></div>
            </div>
            <div><Label>Notes</Label><Textarea value={f.notes} onChange={e=>setF({...f, notes:e.target.value})}/></div>
            <Button onClick={save} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold"><Save className="w-4 h-4 mr-1"/>Create Invoice</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={cfgOpen} onOpenChange={setCfgOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Invoice / Company Settings</DialogTitle></DialogHeader>
          <div className="grid md:grid-cols-2 gap-3 mt-2">
            {['companyName','brand','logo','address','email','mobile','gstin','pan','state','prefix','signatoryName','signatureImage','upiId'].map(k => <div key={k}><Label className="capitalize text-xs">{k}</Label><Input value={cfg[k]||''} onChange={e=>setCfg({...cfg, [k]:e.target.value})}/></div>)}
            <div><Label>CGST %</Label><Input type="number" value={cfg.cgstPct||0} onChange={e=>setCfg({...cfg, cgstPct:Number(e.target.value)})}/></div>
            <div><Label>SGST %</Label><Input type="number" value={cfg.sgstPct||0} onChange={e=>setCfg({...cfg, sgstPct:Number(e.target.value)})}/></div>
            <div><Label>IGST %</Label><Input type="number" value={cfg.igstPct||0} onChange={e=>setCfg({...cfg, igstPct:Number(e.target.value)})}/></div>
            <div className="flex items-center justify-between p-3 border rounded"><Label>Reset Yearly</Label><Switch checked={!!cfg.resetYearly} onCheckedChange={v=>setCfg({...cfg, resetYearly:v})}/></div>
            <div className="md:col-span-2"><Label>Terms</Label><Textarea rows={4} value={cfg.terms||''} onChange={e=>setCfg({...cfg, terms:e.target.value})}/></div>
            <div className="md:col-span-2"><Label>Footer Note</Label><Input value={cfg.footerNote||''} onChange={e=>setCfg({...cfg, footerNote:e.target.value})}/></div>
            <div className="md:col-span-2"><Button onClick={saveCfg} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold w-full"><Save className="w-4 h-4 mr-1"/>Save Invoice Settings</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AgreementsPanel() {
  const [tmpls, setTmpls] = useState([])
  const [agrs, setAgrs] = useState([])
  const [tmplOpen, setTmplOpen] = useState(false)
  const [genOpen, setGenOpen] = useState(false)
  const [editTmpl, setEditTmpl] = useState({ name:'', slug:'', body:'', active:true })
  const [gen, setGen] = useState({ templateId:'', name:'', mobile:'', email:'', pan:'', role:'', fee:'0', commission:'', domain:'' })
  const load = () => { api('/agreement-templates').then(setTmpls).catch(()=>{}); api('/agreements').then(setAgrs).catch(()=>{}) }
  useEffect(()=>{ load() }, [])
  const saveTmpl = async () => { try { if (editTmpl.id) await api('/agreement-templates/'+editTmpl.id, { method:'PUT', body: editTmpl }); else await api('/agreement-templates', { method:'POST', body: editTmpl }); toast.success('Template saved'); setTmplOpen(false); setEditTmpl({ name:'', slug:'', body:'', active:true }); load() } catch(e){ toast.error(e.message) } }
  const generate = async () => { try { const r = await api('/agreements/generate', { method:'POST', body: gen }); toast.success('Agreement generated: '+r.agreement.id); setGenOpen(false); load(); const token = getToken(); window.open(`/api/agreements/render/${r.agreement.id}?token=${encodeURIComponent(token||'')}`, '_blank') } catch(e){ toast.error(e.message) } }
  const openAgreement = (id) => { const token = getToken(); window.open(`/api/agreements/render/${id}?token=${encodeURIComponent(token||'')}`, '_blank') }
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Card><CardHeader className="flex flex-row justify-between items-center"><CardTitle>Templates <Badge variant="secondary">{tmpls.length}</Badge></CardTitle><Button size="sm" onClick={()=>{ setEditTmpl({ name:'', slug:'', body:'<h1>New Agreement</h1><p>Dear {{name}}, ...</p>', active:true }); setTmplOpen(true) }}><Plus className="w-4 h-4 mr-1"/>New</Button></CardHeader>
          <CardContent><Table><TableBody>
            {tmpls.map(t => <TableRow key={t.id}><TableCell>{t.name}<div className="text-[10px] text-muted-foreground font-mono">{t.slug}</div></TableCell><TableCell><Button size="sm" variant="outline" onClick={()=>{ setEditTmpl(t); setTmplOpen(true) }}><Pencil className="w-4 h-4"/></Button></TableCell></TableRow>)}
          </TableBody></Table></CardContent>
        </Card>
        <Card><CardHeader className="flex flex-row justify-between items-center"><CardTitle>Generated Agreements <Badge variant="secondary">{agrs.length}</Badge></CardTitle><Button size="sm" onClick={()=>{ setGen({ templateId: tmpls[0]?.id||'', name:'', mobile:'', email:'', pan:'', role:'Partner', fee:'0', commission:'', domain:'' }); setGenOpen(true) }} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white"><Plus className="w-4 h-4 mr-1"/>Generate</Button></CardHeader>
          <CardContent><Table><TableHeader><TableRow><TableHead>When</TableHead><TableHead>Template</TableHead><TableHead>Recipient</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader><TableBody>
            {agrs.map(a => <TableRow key={a.id}><TableCell className="text-xs">{new Date(a.createdAt).toLocaleString('en-IN')}</TableCell><TableCell className="text-xs">{a.templateName}</TableCell><TableCell>{a.recipientName}</TableCell><TableCell><Badge variant={a.accepted?'default':'secondary'}>{a.status}</Badge></TableCell><TableCell><Button size="sm" variant="outline" onClick={()=>openAgreement(a.id)}><ExternalLink className="w-4 h-4"/></Button></TableCell></TableRow>)}
            {agrs.length===0 && <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">No agreements yet</TableCell></TableRow>}
          </TableBody></Table></CardContent>
        </Card>
      </div>

      <Dialog open={tmplOpen} onOpenChange={setTmplOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editTmpl.id?'Edit':'New'} Agreement Template</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div className="grid grid-cols-2 gap-3"><div><Label>Name</Label><Input value={editTmpl.name} onChange={e=>setEditTmpl({...editTmpl, name:e.target.value})}/></div><div><Label>Slug</Label><Input value={editTmpl.slug} onChange={e=>setEditTmpl({...editTmpl, slug:e.target.value})}/></div></div>
            <div><Label>Body (HTML). Placeholders: {'{{name}} {{mobile}} {{email}} {{pan}} {{date}} {{fee}} {{commission}} {{brand_name}} {{company_name}} {{domain}} {{signature}}'}</Label><Textarea rows={16} value={editTmpl.body} onChange={e=>setEditTmpl({...editTmpl, body:e.target.value})} className="font-mono text-xs"/></div>
            <div className="flex items-center justify-between p-3 border rounded"><Label>Active</Label><Switch checked={!!editTmpl.active} onCheckedChange={v=>setEditTmpl({...editTmpl, active:v})}/></div>
            <Button onClick={saveTmpl} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold"><Save className="w-4 h-4 mr-1"/>Save Template</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Generate Agreement PDF</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div><Label>Template</Label><Select value={gen.templateId} onValueChange={v=>setGen({...gen, templateId:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{tmpls.map(t=><SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-2">{['name','mobile','email','pan','role','fee','commission','domain'].map(k => <div key={k}><Label className="capitalize text-xs">{k}</Label><Input value={gen[k]||''} onChange={e=>setGen({...gen, [k]:e.target.value})}/></div>)}</div>
            <Button onClick={generate} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold"><ExternalLink className="w-4 h-4 mr-1"/>Generate & Open PDF</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AdvancedReportsPanel() {
  const [q, setQ] = useState({ module:'leads', from: new Date(Date.now()-30*86400000).toISOString().slice(0,10), to: new Date().toISOString().slice(0,10), groupBy:'', sumField:'', limit:500 })
  const [result, setResult] = useState(null)
  const modules = [{v:'leads',l:'Leads (CRM)'},{v:'loan-leads',l:'Loan Leads'},{v:'insurance-apps',l:'Insurance Apps'},{v:'users',l:'Users'},{v:'webinar-registrations',l:'Webinar Regs'},{v:'gromo-logs',l:'GroMo Logs'},{v:'ledger',l:'Ledger'},{v:'invoices',l:'Invoices'},{v:'audit-logs',l:'Audit Logs'}]
  const run = async () => { try { const r = await api('/reports/build', { method:'POST', body: q }); setResult(r) } catch(e){ toast.error(e.message) } }
  return (
    <Card>
      <CardHeader><CardTitle>Advanced Custom Report</CardTitle><p className="text-sm text-muted-foreground">Filter by module, date range, group & sum \u2014 export as CSV or view live.</p></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid md:grid-cols-6 gap-3">
          <div><Label>Module</Label><Select value={q.module} onValueChange={v=>setQ({...q, module:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{modules.map(m=><SelectItem key={m.v} value={m.v}>{m.l}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>From</Label><Input type="date" value={q.from} onChange={e=>setQ({...q, from:e.target.value})}/></div>
          <div><Label>To</Label><Input type="date" value={q.to} onChange={e=>setQ({...q, to:e.target.value})}/></div>
          <div><Label>Group By</Label><Input placeholder="e.g. source, status, city" value={q.groupBy} onChange={e=>setQ({...q, groupBy:e.target.value})}/></div>
          <div><Label>Sum Field</Label><Input placeholder="e.g. total, credit" value={q.sumField} onChange={e=>setQ({...q, sumField:e.target.value})}/></div>
          <div className="flex items-end"><Button className="w-full bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={run}>Run Report</Button></div>
        </div>
        {result && (
          <div>
            <div className="text-sm text-muted-foreground mb-2">Rows: {result.count} \u2022 <a className="text-blue-600 underline" href={`/api/reports/export/${q.module==='loan-leads'?'loan-leads':q.module==='insurance-apps'?'insurance-apps':q.module==='webinar-registrations'?'webinar-registrations':q.module==='gromo-logs'?'gromo-logs':q.module}?token=${encodeURIComponent(getToken()||'')}`} target="_blank" rel="noreferrer">Download CSV</a></div>
            {result.groupData && result.groupData.length>0 && (
              <div className="border rounded p-3 bg-slate-50 mb-3">
                <div className="font-bold text-sm mb-2">Grouped by {q.groupBy}</div>
                <div className="space-y-1">{result.groupData.slice(0,15).map(g => (
                  <div key={g.key} className="flex items-center gap-2 text-sm"><div className="w-40 truncate">{g.key}</div><div className="flex-1 bg-white rounded h-4 overflow-hidden border"><div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500" style={{width: `${Math.min(100,(g.count/(result.groupData[0].count||1))*100)}%`}}></div></div><Badge variant="secondary">{g.count}</Badge>{q.sumField && <Badge variant="outline">₹{Number(g.sum||0).toFixed(0)}</Badge>}</div>
                ))}</div>
              </div>
            )}
            <div className="max-h-[500px] overflow-auto"><pre className="text-xs bg-slate-900 text-emerald-300 p-3 rounded">{JSON.stringify(result.rows.slice(0,10), null, 2)}</pre></div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}


function EkoPanel() {
  const [e, setE] = useState({ environment:'staging', productionBaseUrl:'https://api.eko.in:25002/ekoicici', stagingBaseUrl:'https://staging.eko.in/ekoicici', developerKey:'', authenticatorKey:'', initiatorId:'', callbackSecret:'', webhookUrl:'', testMode:true, aadhaarRetentionHours:24, services:{}, ipWhitelistStatus:'not_configured' })
  const [masked, setMasked] = useState({})
  const [test, setTest] = useState({ aadhaar:'123412341234', mobile:'9917755860', bankIin:'607153', amount:500, pan:'ABCDE1234F' })
  const [result, setResult] = useState(null)

  useEffect(()=>{ api('/settings/eko').then(v => {
    if (!v) return
    const m = {}; const cp = { ...v }
    for (const f of ['developerKey','authenticatorKey','initiatorId','callbackSecret']) if (v[f] && typeof v[f]==='object' && v[f].masked) { m[f]=v[f].hint; cp[f]='' }
    setMasked(m); setE(prev => ({ ...prev, ...cp, services: { ...(prev.services||{}), ...(v.services||{}) } }))
  }).catch(()=>{}) }, [])

  const save = async () => { try { await api('/settings/eko', { method:'PUT', body: e }); toast.success('Eko settings saved (secrets encrypted)'); setE(prev=>({...prev, developerKey:'', authenticatorKey:'', initiatorId:'', callbackSecret:''})) } catch(err){ toast.error(err.message) } }
  const run = async (kind) => {
    try {
      let r
      if (kind==='headers') r = await api('/eko/generate-headers', { method:'POST', body:{} })
      else if (kind==='balance') r = await api('/eko/customer-balance', { method:'POST', body:{ mobile: test.mobile } })
      else if (kind==='pan') r = await api('/eko/pan-verify', { method:'POST', body:{ pan: test.pan, name:'Test User' } })
      else if (kind==='aeps-bal') r = await api('/eko/aeps/balance-inquiry', { method:'POST', body: test })
      else if (kind==='aeps-wd') r = await api('/eko/aeps/withdraw', { method:'POST', body: test })
      else if (kind==='dmt') r = await api('/eko/dmt/send-money', { method:'POST', body:{ amount: test.amount, senderId:'SND01', recipientId:'RCP01' } })
      else if (kind==='bbps') r = await api('/eko/bbps/pay', { method:'POST', body:{ amount: test.amount, billerId:'ELEC01', customerNumber: test.mobile } })
      setResult(r); toast.success(kind+' completed')
    } catch(err){ toast.error(err.message); setResult({error:err.message}) }
  }

  const svcs = ['aeps','dmt','aadhaar_pay','micro_atm','bbps','recharge','pan_verify','account_verify','balance_inquiry','settlement']
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="lg:col-span-2 border-2 border-blue-300">
        <CardHeader className="bg-blue-50">
          <CardTitle className="flex items-center gap-2"><KeyRound className="w-5 h-5 text-blue-600"/>Eko v3 Credential Vault (AES-256-CBC encrypted at rest)</CardTitle>
          <p className="text-sm text-muted-foreground">Server-side headers auto-generate <b>secret-key</b> & <b>secret-key-timestamp</b> from authenticator key via HMAC-SHA256. Never exposed to browser.</p>
          <p className="text-xs text-orange-700 bg-orange-50 p-2 rounded">Note: Use Eko Developer Portal for endpoint-specific payloads and Aadhaar encryption rules.</p>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3 pt-4">
          <div><Label>Environment</Label><Select value={e.environment} onValueChange={v=>setE({...e, environment:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="staging">Staging</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select></div>
          <div className="flex items-center justify-between p-3 rounded border"><Label>Test/Mock Mode</Label><Switch checked={!!e.testMode} onCheckedChange={v=>setE({...e, testMode:v})}/></div>
          <div><Label>Developer Key {masked.developerKey && <Badge variant="secondary" className="text-[10px]">{masked.developerKey}</Badge>}</Label><Input type="password" placeholder={masked.developerKey?'(blank = keep existing)':''} value={e.developerKey} onChange={v=>setE({...e, developerKey:v.target.value})}/></div>
          <div><Label>Initiator ID {masked.initiatorId && <Badge variant="secondary" className="text-[10px]">{masked.initiatorId}</Badge>}</Label><Input type="password" placeholder={masked.initiatorId?'(blank = keep existing)':''} value={e.initiatorId} onChange={v=>setE({...e, initiatorId:v.target.value})}/></div>
          <div><Label>Authenticator Key {masked.authenticatorKey && <Badge variant="secondary" className="text-[10px]">{masked.authenticatorKey}</Badge>}</Label><Input type="password" placeholder={masked.authenticatorKey?'(blank = keep existing)':''} value={e.authenticatorKey} onChange={v=>setE({...e, authenticatorKey:v.target.value})}/></div>
          <div><Label>Callback Secret {masked.callbackSecret && <Badge variant="secondary" className="text-[10px]">{masked.callbackSecret}</Badge>}</Label><Input type="password" placeholder={masked.callbackSecret?'(blank = keep existing)':''} value={e.callbackSecret} onChange={v=>setE({...e, callbackSecret:v.target.value})}/></div>
          <div className="md:col-span-2"><Label>Production Base URL</Label><Input value={e.productionBaseUrl} onChange={v=>setE({...e, productionBaseUrl:v.target.value})}/></div>
          <div className="md:col-span-2"><Label>Staging Base URL</Label><Input value={e.stagingBaseUrl} onChange={v=>setE({...e, stagingBaseUrl:v.target.value})}/></div>
          <div><Label>Webhook URL (to register with Eko)</Label><Input value={e.webhookUrl} onChange={v=>setE({...e, webhookUrl:v.target.value})}/></div>
          <div><Label>Aadhaar Retention (hours)</Label><Input type="number" value={e.aadhaarRetentionHours} onChange={v=>setE({...e, aadhaarRetentionHours:Number(v.target.value)})}/></div>
          <div className="md:col-span-2 border rounded p-3 bg-slate-50"><Label className="font-bold">Service Toggles</Label><div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2">{svcs.map(s=><label key={s} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!e.services?.[s]} onChange={ev=>setE({...e, services:{...(e.services||{}), [s]: ev.target.checked}})}/><span className="capitalize">{s.replace('_',' ')}</span></label>)}</div></div>
          <div className="md:col-span-2 flex justify-end gap-2"><Button variant="outline" onClick={()=>run('headers')}>Generate Headers</Button><Button className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save Eko Settings</Button></div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Test Eko APIs (mocked when Test Mode ON)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid md:grid-cols-5 gap-3">
            <div><Label>Aadhaar</Label><Input value={test.aadhaar} onChange={v=>setTest({...test, aadhaar:v.target.value})}/></div>
            <div><Label>Mobile</Label><Input value={test.mobile} onChange={v=>setTest({...test, mobile:v.target.value})}/></div>
            <div><Label>Bank IIN</Label><Input value={test.bankIin} onChange={v=>setTest({...test, bankIin:v.target.value})}/></div>
            <div><Label>Amount</Label><Input type="number" value={test.amount} onChange={v=>setTest({...test, amount:Number(v.target.value)})}/></div>
            <div><Label>PAN</Label><Input value={test.pan} onChange={v=>setTest({...test, pan:v.target.value.toUpperCase()})}/></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="bg-blue-600 text-white" onClick={()=>run('balance')}>Customer Balance</Button>
            <Button className="bg-blue-600 text-white" onClick={()=>run('pan')}>PAN Verify</Button>
            <Button className="bg-emerald-600 text-white" onClick={()=>run('aeps-bal')}>AEPS Balance</Button>
            <Button className="bg-emerald-600 text-white" onClick={()=>run('aeps-wd')}>AEPS Withdraw</Button>
            <Button className="bg-orange-600 text-white" onClick={()=>run('dmt')}>DMT Send</Button>
            <Button className="bg-orange-600 text-white" onClick={()=>run('bbps')}>BBPS Pay</Button>
          </div>
          {result && <pre className="bg-slate-900 text-emerald-300 p-3 rounded text-xs overflow-auto max-h-96">{JSON.stringify(result, null, 2)}</pre>}
        </CardContent>
      </Card>
    </div>
  )
}

function DscPanel() {
  const [d, setD] = useState({ providerName:'PentaSign', panelUrl:'', apiMode:'manual', apiBaseUrl:'', apiKey:'', apiSecret:'', webhookSecret:'', leadTransferEmail:'', leadTransferWebhook:'', statusSyncEnabled:false, declaration:'', defaultCommission:{ type:'flat', value:500 }, workflowStatuses:[] })
  const [masked, setMasked] = useState({})
  const [apps, setApps] = useState([])
  useEffect(()=>{
    api('/settings/dsc').then(v => { if (!v) return; const m={}; const cp={...v}; for (const f of ['apiKey','apiSecret','webhookSecret']) if (v[f] && typeof v[f]==='object' && v[f].masked) { m[f]=v[f].hint; cp[f]='' } setMasked(m); setD(prev=>({...prev, ...cp})) }).catch(()=>{})
    api('/dsc-applications').then(setApps).catch(()=>{})
  }, [])
  const save = async () => { try { await api('/settings/dsc', { method:'PUT', body: d }); toast.success('DSC settings saved'); setD(prev=>({...prev, apiKey:'', apiSecret:'', webhookSecret:''})) } catch(e){ toast.error(e.message) } }
  const forward = async (id) => { try { await api('/dsc/forward', { method:'POST', body:{ applicationId: id } }); toast.success('Sent to '+d.providerName); api('/dsc-applications').then(setApps) } catch(e){ toast.error(e.message) } }

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="lg:col-span-2 border-2 border-blue-300">
        <CardHeader className="bg-blue-50"><CardTitle>DSC / PentaSign Partner Settings</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3 pt-4">
          <div><Label>Provider Name</Label><Input value={d.providerName} onChange={e=>setD({...d, providerName:e.target.value})}/></div>
          <div><Label>Panel URL</Label><Input value={d.panelUrl} onChange={e=>setD({...d, panelUrl:e.target.value})}/></div>
          <div><Label>API Mode</Label><Select value={d.apiMode} onValueChange={v=>setD({...d, apiMode:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="manual">Manual (email/panel)</SelectItem><SelectItem value="api">API integration</SelectItem><SelectItem value="future">Future / TBD</SelectItem></SelectContent></Select></div>
          <div><Label>API Base URL</Label><Input value={d.apiBaseUrl} onChange={e=>setD({...d, apiBaseUrl:e.target.value})}/></div>
          <div><Label>API Key {masked.apiKey && <Badge variant="secondary" className="text-[10px]">{masked.apiKey}</Badge>}</Label><Input type="password" placeholder={masked.apiKey?'(blank keeps existing)':''} value={d.apiKey} onChange={e=>setD({...d, apiKey:e.target.value})}/></div>
          <div><Label>API Secret {masked.apiSecret && <Badge variant="secondary" className="text-[10px]">{masked.apiSecret}</Badge>}</Label><Input type="password" placeholder={masked.apiSecret?'(blank keeps existing)':''} value={d.apiSecret} onChange={e=>setD({...d, apiSecret:e.target.value})}/></div>
          <div><Label>Lead Transfer Email</Label><Input value={d.leadTransferEmail} onChange={e=>setD({...d, leadTransferEmail:e.target.value})}/></div>
          <div><Label>Lead Transfer Webhook</Label><Input value={d.leadTransferWebhook} onChange={e=>setD({...d, leadTransferWebhook:e.target.value})}/></div>
          <div className="flex items-center justify-between p-3 border rounded"><Label>Status Sync Enabled</Label><Switch checked={!!d.statusSyncEnabled} onCheckedChange={v=>setD({...d, statusSyncEnabled:v})}/></div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Commission Type</Label><Select value={d.defaultCommission?.type||'flat'} onValueChange={v=>setD({...d, defaultCommission:{...(d.defaultCommission||{}), type:v}})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="flat">Flat</SelectItem><SelectItem value="percent">Percent</SelectItem><SelectItem value="slab">Slab</SelectItem></SelectContent></Select></div><div><Label>Value</Label><Input type="number" value={d.defaultCommission?.value||0} onChange={e=>setD({...d, defaultCommission:{...(d.defaultCommission||{}), value:Number(e.target.value)}})}/></div></div>
          <div className="md:col-span-2"><Label>Declaration (public-facing)</Label><Textarea rows={4} value={d.declaration} onChange={e=>setD({...d, declaration:e.target.value})}/></div>
          <div className="md:col-span-2 flex justify-end"><Button className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save DSC Settings</Button></div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between"><CardTitle>DSC Partner Applications <Badge variant="secondary">{apps.length}</Badge></CardTitle><Link href="/apply/dsc-partner" target="_blank"><Button variant="outline" size="sm"><ExternalLink className="w-4 h-4 mr-1"/>Open Public Form</Button></Link></CardHeader>
        <CardContent><Table><TableHeader><TableRow><TableHead>When</TableHead><TableHead>Applicant</TableHead><TableHead>Mobile</TableHead><TableHead>PAN</TableHead><TableHead>Aadhaar</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>
          {apps.map(a => <TableRow key={a.id}><TableCell className="text-xs">{new Date(a.createdAt).toLocaleString('en-IN')}</TableCell><TableCell>{a.applicantName}<div className="text-[10px] text-muted-foreground">{a.city}, {a.state}</div></TableCell><TableCell>{a.mobile}</TableCell><TableCell className="font-mono text-xs">{a.pan}</TableCell><TableCell className="font-mono text-xs">{a.aadhaarMasked}</TableCell><TableCell><Badge variant={a.status==='activated'?'default':a.status==='rejected'?'destructive':'secondary'}>{a.status}</Badge></TableCell><TableCell>{a.status==='new' && <Button size="sm" onClick={()=>forward(a.id)} className="bg-blue-600 text-white">Forward</Button>}</TableCell></TableRow>)}
          {apps.length===0 && <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No applications yet</TableCell></TableRow>}
        </TableBody></Table></CardContent>
      </Card>
    </div>
  )
}

function WhatsAppPanel() {
  const [w, setW] = useState({ mode:'manual', provider:'', apiUrl:'', apiToken:'', senderNumber:'', templateId:'', webhookSecret:'', moduleDefaults:{}, autoSendInvoice:false, autoSendReceipt:false, autoSendReminders:false, manualNotice:'' })
  const [masked, setMasked] = useState({})
  const [logs, setLogs] = useState([])
  const [test, setTest] = useState({ mobile:'9917755860', message:'Hello from Dhangro!', mode:'manual' })
  useEffect(()=>{ api('/settings/whatsapp').then(v => { if (!v) return; const m={}; const cp={...v}; for (const f of ['apiToken','apiKey','webhookSecret']) if (v[f] && typeof v[f]==='object' && v[f].masked) { m[f]=v[f].hint; cp[f]='' } setMasked(m); setW(prev=>({...prev, ...cp})) }).catch(()=>{}); api('/wa-logs').then(setLogs).catch(()=>{}) }, [])
  const save = async () => { try { await api('/settings/whatsapp', { method:'PUT', body: w }); toast.success('WhatsApp settings saved'); setW(prev=>({...prev, apiToken:'', webhookSecret:''})) } catch(e){ toast.error(e.message) } }
  const send = async () => { try { const r = await api('/whatsapp/send', { method:'POST', body: test }); if (r.link) window.open(r.link, '_blank'); toast.success(r.mode==='manual'?'Link opened in new tab':'Sent via API'); api('/wa-logs').then(setLogs) } catch(e){ toast.error(e.message) } }
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="lg:col-span-2 border-2 border-emerald-300">
        <CardHeader className="bg-emerald-50"><CardTitle className="flex items-center gap-2"><MessageCircle className="w-5 h-5 text-emerald-600"/>WhatsApp Dual-Mode Configuration</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-3 pt-4">
          <div><Label>Mode</Label><Select value={w.mode} onValueChange={v=>setW({...w, mode:v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="manual">Manual (Click-to-Chat)</SelectItem><SelectItem value="api">API (auto-send)</SelectItem><SelectItem value="both">Both</SelectItem></SelectContent></Select></div>
          <div><Label>Provider</Label><Select value={w.provider||''} onValueChange={v=>setW({...w, provider:v})}><SelectTrigger><SelectValue placeholder="Select..."/></SelectTrigger><SelectContent><SelectItem value="wati">WATI</SelectItem><SelectItem value="interakt">Interakt</SelectItem><SelectItem value="gupshup">Gupshup</SelectItem><SelectItem value="meta_cloud">Meta Cloud API</SelectItem><SelectItem value="aisensy">AiSensy</SelectItem></SelectContent></Select></div>
          <div className="md:col-span-2"><Label>API URL</Label><Input value={w.apiUrl} onChange={e=>setW({...w, apiUrl:e.target.value})}/></div>
          <div><Label>API Token {masked.apiToken && <Badge variant="secondary" className="text-[10px]">{masked.apiToken}</Badge>}</Label><Input type="password" placeholder={masked.apiToken?'(blank keeps existing)':''} value={w.apiToken} onChange={e=>setW({...w, apiToken:e.target.value})}/></div>
          <div><Label>Sender Number</Label><Input value={w.senderNumber} onChange={e=>setW({...w, senderNumber:e.target.value})}/></div>
          <div><Label>Template ID</Label><Input value={w.templateId} onChange={e=>setW({...w, templateId:e.target.value})}/></div>
          <div><Label>Webhook Secret {masked.webhookSecret && <Badge variant="secondary" className="text-[10px]">{masked.webhookSecret}</Badge>}</Label><Input type="password" placeholder={masked.webhookSecret?'(blank keeps existing)':''} value={w.webhookSecret} onChange={e=>setW({...w, webhookSecret:e.target.value})}/></div>
          <div className="flex items-center justify-between p-3 border rounded"><Label>Auto-send Invoices (API)</Label><Switch checked={!!w.autoSendInvoice} onCheckedChange={v=>setW({...w, autoSendInvoice:v})}/></div>
          <div className="flex items-center justify-between p-3 border rounded"><Label>Auto-send Receipts (API)</Label><Switch checked={!!w.autoSendReceipt} onCheckedChange={v=>setW({...w, autoSendReceipt:v})}/></div>
          <div className="flex items-center justify-between p-3 border rounded"><Label>Auto-send Webinar Reminders</Label><Switch checked={!!w.autoSendReminders} onCheckedChange={v=>setW({...w, autoSendReminders:v})}/></div>
          <div className="md:col-span-2"><Label>Manual-mode Notice</Label><Input value={w.manualNotice||''} onChange={e=>setW({...w, manualNotice:e.target.value})}/></div>
          <div className="md:col-span-2 flex justify-end"><Button className="bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-bold" onClick={save}><Save className="w-4 h-4 mr-1"/>Save WhatsApp Settings</Button></div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2"><CardHeader><CardTitle>Test WhatsApp Send</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid md:grid-cols-3 gap-3">
            <div><Label>Mobile</Label><Input value={test.mobile} onChange={e=>setTest({...test, mobile:e.target.value})}/></div>
            <div className="md:col-span-2"><Label>Message</Label><Input value={test.message} onChange={e=>setTest({...test, message:e.target.value})}/></div>
          </div>
          <div className="flex gap-2">
            <Button onClick={()=>{setTest({...test, mode:'manual'}); setTimeout(send, 100)}} className="bg-emerald-600 text-white"><MessageCircle className="w-4 h-4 mr-1"/>Open Manual (wa.me)</Button>
            <Button onClick={()=>{setTest({...test, mode:'api'}); setTimeout(send, 100)}} className="bg-blue-600 text-white"><Send className="w-4 h-4 mr-1"/>Send via API</Button>
          </div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2"><CardHeader><CardTitle>WhatsApp Logs <Badge variant="secondary">{logs.length}</Badge></CardTitle></CardHeader>
        <CardContent><Table><TableHeader><TableRow><TableHead>When</TableHead><TableHead>Mode</TableHead><TableHead>Mobile</TableHead><TableHead>Module</TableHead><TableHead>Message</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>
          {logs.map(l => <TableRow key={l.id}><TableCell className="text-xs">{new Date(l.createdAt).toLocaleString('en-IN')}</TableCell><TableCell><Badge variant={l.mode==='api'?'default':'secondary'}>{l.mode}</Badge></TableCell><TableCell>{l.mobile}</TableCell><TableCell className="text-xs">{l.module}</TableCell><TableCell className="text-xs max-w-xs truncate">{l.message}</TableCell><TableCell><Badge variant={l.status==='sent'||l.status==='link_generated'?'default':'destructive'}>{l.status}</Badge></TableCell></TableRow>)}
          {logs.length===0 && <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No WhatsApp logs yet</TableCell></TableRow>}
        </TableBody></Table></CardContent>
      </Card>
    </div>
  )
}

