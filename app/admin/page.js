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
import { LogOut, Plus, Pencil, Trash2, Save, Copy, RefreshCw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { api, getToken, getUser, clearToken } from '@/lib/api'
import Link from 'next/link'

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
                 <Input value={form[f.key]||''} onChange={e=>setForm({...form,[f.key]:e.target.value})}/>}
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
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 grid place-items-center text-white font-black">D</div>
              <div><div className="font-black leading-none">Dhangro</div><div className="text-[10px] text-muted-foreground">SUPER ADMIN</div></div>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm hidden sm:block">{user.name} <Badge variant="secondary">{user.role}</Badge></div>
            <Button variant="outline" size="sm" onClick={logout}><LogOut className="w-4 h-4 mr-1"/>Logout</Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <div className="overflow-x-auto">
            <TabsList className="w-max">
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="services">Services</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="menus">Menus</TabsTrigger>
              <TabsTrigger value="pages">Pages</TabsTrigger>
              <TabsTrigger value="leads">Leads (CRM)</TabsTrigger>
              <TabsTrigger value="webinars">Webinars</TabsTrigger>
              <TabsTrigger value="webinar-reminders">Reminders</TabsTrigger>
              <TabsTrigger value="templates">Templates</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="roles">Roles</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
              <TabsTrigger value="audit">Audit Logs</TabsTrigger>
              <TabsTrigger value="fb-logs">FB Webhook Logs</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="dashboard" className="mt-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label:'Services', value: stats?.services, color:'from-violet-500 to-fuchsia-500' },
                { label:'Leads', value: stats?.leads, color:'from-blue-500 to-cyan-500' },
                { label:'Webinars', value: stats?.webinars, color:'from-pink-500 to-rose-500' },
                { label:'Registrations', value: stats?.registrations, color:'from-emerald-500 to-teal-500' },
                { label:'Users', value: stats?.users, color:'from-amber-500 to-orange-500' },
                { label:'FB Logs', value: stats?.fbLogs, color:'from-indigo-500 to-blue-500' }
              ].map(s => (
                <Card key={s.label} className="overflow-hidden">
                  <div className={`h-1 bg-gradient-to-r ${s.color}`}></div>
                  <CardContent className="pt-4">
                    <div className="text-xs text-muted-foreground uppercase">{s.label}</div>
                    <div className="text-3xl font-black">{s.value ?? '—'}</div>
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

          <TabsContent value="services" className="mt-4">
            <CrudTable
              title="Services"
              endpoint="/services"
              defaultValues={{ active: true, showOnWebsite: true, price: 0, commission: { type:'flat', value:0 }, statusWorkflow:['new','in_review','approved','rejected','completed'], showByRole:['all'] }}
              columns={[
                { key:'icon', label:'Icon' }, { key:'name', label:'Name' },
                { key:'categorySlug', label:'Category' }, { key:'price', label:'Price' },
                { key:'active', label:'Active', render: (it)=> <Badge variant={it.active?'default':'secondary'}>{it.active?'Yes':'No'}</Badge> },
                { key:'showOnWebsite', label:'On Site', render: (it)=> <Badge variant={it.showOnWebsite?'default':'secondary'}>{it.showOnWebsite?'Yes':'No'}</Badge> }
              ]}
              formFields={[
                { key:'name', label:'Service Name' },
                { key:'slug', label:'Slug' },
                { key:'categorySlug', label:'Category', type:'select', options: categories.map(c=>({value:c.slug,label:c.name})) },
                { key:'icon', label:'Icon (emoji or URL)' },
                { key:'banner', label:'Banner URL' },
                { key:'description', label:'Description', type:'textarea' },
                { key:'price', label:'Price (INR)', type:'number' },
                { key:'apiMapping', label:'API Mapping (placeholder)' },
                { key:'externalUrl', label:'External URL' },
                { key:'seoTitle', label:'SEO Title' },
                { key:'seoDescription', label:'SEO Description', type:'textarea' },
                { key:'active', label:'Active', type:'switch' },
                { key:'showOnWebsite', label:'Show on Website', type:'switch' }
              ]}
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

          <TabsContent value="leads" className="mt-4"><CrudTable title="Leads (CRM)" endpoint="/leads" defaultValues={{status:'new',source:'manual'}}
            columns={[{key:'name',label:'Name'},{key:'mobile',label:'Mobile'},{key:'serviceInterest',label:'Interest'},{key:'source',label:'Source',render:it=><Badge>{it.source}</Badge>},{key:'status',label:'Status'},{key:'city',label:'City'}]}
            formFields={[{key:'name',label:'Name'},{key:'mobile',label:'Mobile'},{key:'email',label:'Email'},{key:'city',label:'City'},{key:'state',label:'State'},{key:'serviceInterest',label:'Interest'},{key:'source',label:'Source'},{key:'status',label:'Status',type:'select',options:[{value:'new',label:'New'},{value:'contacted',label:'Contacted'},{value:'qualified',label:'Qualified'},{value:'won',label:'Won'},{value:'lost',label:'Lost'}]},{key:'assignedTo',label:'Assigned To'},{key:'followupDate',label:'Follow-up Date'},{key:'notes',label:'Notes',type:'textarea'},{key:'leadScore',label:'Lead Score',type:'number'}]}/></TabsContent>

          <TabsContent value="webinars" className="mt-4"><CrudTable title="Webinars" endpoint="/webinars" defaultValues={{registrationOpen:true,duration:60,platform:'Zoom',autoFbEnabled:true,autoWebsiteEnabled:true}}
            columns={[{key:'title',label:'Title'},{key:'date',label:'Date'},{key:'time',label:'Time'},{key:'platform',label:'Platform'},{key:'registrationOpen',label:'Open',render:it=><Badge variant={it.registrationOpen?'default':'secondary'}>{it.registrationOpen?'Yes':'No'}</Badge>}]}
            formFields={[{key:'title',label:'Title'},{key:'description',label:'Description',type:'textarea'},{key:'date',label:'Date (YYYY-MM-DD)'},{key:'time',label:'Time (HH:MM)'},{key:'duration',label:'Duration (min)',type:'number'},{key:'platform',label:'Platform',type:'select',options:[{value:'Zoom',label:'Zoom'},{value:'Google Meet',label:'Google Meet'},{value:'YouTube',label:'YouTube'},{value:'Custom',label:'Custom URL'}]},{key:'joinLink',label:'Join Link'},{key:'maxSeats',label:'Max Seats',type:'number'},{key:'targetCategory',label:'Target Category'},{key:'registrationOpen',label:'Registration Open',type:'switch'},{key:'autoFbEnabled',label:'Auto-Reg from FB',type:'switch'},{key:'autoWebsiteEnabled',label:'Auto-Reg from Website',type:'switch'}]}/></TabsContent>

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

        </Tabs>
      </div>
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
