'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, ShieldCheck, Upload, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

function FileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file)
  })
}

export default function InsuranceAdvisor() {
  const router = useRouter()
  const [cfg, setCfg] = useState({ disclaimer:'', partners:[], requireConsent:true, requiredDocuments:[] })
  const [form, setForm] = useState({ name:'', mobile:'', email:'', pan:'', aadhaar:'', address:'', state:'', city:'', pincode:'', partnerId:'', consentAccepted:false })
  const [docs, setDocs] = useState({ highSchoolMarksheet:'', photo:'', liveSelfie:'' })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)

  useEffect(()=>{ api('/public/insurance-config').then(c => setCfg({ disclaimer:c.disclaimer||'', partners:c.partners||[], requireConsent:c.requireConsent!==false, requiredDocuments:c.requiredDocuments||[] })).catch(()=>{}) }, [])

  const uploadDoc = async (key, file) => {
    if (!file) return
    if (file.size > 3*1024*1024) { toast.error('File must be < 3MB'); return }
    try { const data = await FileToDataURL(file); setDocs(d => ({ ...d, [key]: data })); toast.success('Uploaded ' + key) } catch(e){ toast.error('Upload failed') }
  }

  const submit = async () => {
    if (!form.consentAccepted) { toast.error('Please accept the Insurance Disclaimer'); return }
    if (!form.name || !form.mobile || !form.pan || !form.aadhaar) { toast.error('Name, mobile, PAN and Aadhaar are required'); return }
    if (!docs.photo || !docs.liveSelfie) { toast.error('Photo and Live Selfie are required'); return }
    setLoading(true)
    try {
      const res = await api('/public/insurance-application', { method:'POST', body: { ...form, ...docs } })
      toast.success('Application submitted!')
      setDone(res.application)
    } catch(e){ toast.error(e.message) } finally { setLoading(false) }
  }

  if (done) return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-blue-50 grid place-items-center p-4">
      <Card className="max-w-lg w-full shadow-xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 grid place-items-center mx-auto"><CheckCircle2 className="w-10 h-10 text-emerald-600"/></div>
          <CardTitle className="mt-3">Application Received</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-center">
          <p>Your Insurance Advisor Registration lead has been recorded.</p>
          <p className="text-muted-foreground">The insurance partner <b>{done.partnerName || '(any)'}</b> will contact you for KYC, training, exam and activation. Commission (if any) will be paid directly by the insurance company.</p>
          <div className="bg-slate-50 rounded p-3 text-xs text-left"><b>Reference ID:</b> {done.id}</div>
          <Link href="/"><Button className="bg-gradient-to-r from-blue-600 to-orange-500 text-white font-bold">Back to Home</Button></Link>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-orange-50">
      <header className="bg-white/95 backdrop-blur border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/"><img src={LOGO} alt="Dhangro" className="h-10"/></Link>
          <Badge className="bg-emerald-600 text-white">Insurance Advisor Lead</Badge>
        </div>
      </header>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="border-2 border-orange-300">
          <CardHeader className="bg-gradient-to-r from-orange-100 via-yellow-50 to-white">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-orange-600 shrink-0 mt-1"/>
              <div>
                <CardTitle className="text-lg text-orange-900">Important Insurance Disclaimer</CardTitle>
                <p className="text-sm text-orange-900 mt-2 leading-relaxed">{cfg.disclaimer}</p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card className="mt-6 shadow-xl">
          <CardHeader>
            <CardTitle>Insurance Advisor Registration — Lead Form</CardTitle>
            <p className="text-sm text-muted-foreground">Fill your details. Dhangro will forward this to the chosen insurance partner who will complete the process.</p>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-3">
              <div><Label>Full Name*</Label><Input value={form.name} onChange={e=>setForm({...form, name:e.target.value})}/></div>
              <div><Label>Mobile*</Label><Input value={form.mobile} onChange={e=>setForm({...form, mobile:e.target.value})}/></div>
              <div><Label>Email</Label><Input value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></div>
              <div><Label>PAN Number*</Label><Input value={form.pan} onChange={e=>setForm({...form, pan:e.target.value.toUpperCase()})}/></div>
              <div><Label>Aadhaar Number*</Label><Input value={form.aadhaar} onChange={e=>setForm({...form, aadhaar:e.target.value})}/></div>
              <div>
                <Label>Preferred Insurance Partner</Label>
                <Select value={form.partnerId} onValueChange={v=>setForm({...form, partnerId:v})}>
                  <SelectTrigger><SelectValue placeholder="Choose partner..."/></SelectTrigger>
                  <SelectContent>{cfg.partners.filter(p=>p.active!==false).map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2"><Label>Address</Label><Textarea value={form.address} onChange={e=>setForm({...form, address:e.target.value})}/></div>
              <div><Label>State</Label><Input value={form.state} onChange={e=>setForm({...form, state:e.target.value})}/></div>
              <div><Label>City</Label><Input value={form.city} onChange={e=>setForm({...form, city:e.target.value})}/></div>
              <div><Label>Pincode</Label><Input value={form.pincode} onChange={e=>setForm({...form, pincode:e.target.value})}/></div>
            </div>

            <div className="mt-6">
              <div className="font-bold mb-2">Required Documents</div>
              <div className="grid md:grid-cols-3 gap-3">
                {[{key:'highSchoolMarksheet', label:'10th / High School Marksheet'},{key:'photo', label:'Passport-size Photo*'},{key:'liveSelfie', label:'Live Selfie*'}].map(f => (
                  <label key={f.key} className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 ${docs[f.key]?'border-emerald-500 bg-emerald-50':''}`}>
                    <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e=>uploadDoc(f.key, e.target.files[0])}/>
                    <Upload className="w-5 h-5 mx-auto mb-1 text-muted-foreground"/>
                    <div className="text-xs font-medium">{f.label}</div>
                    <div className="text-[10px] text-muted-foreground mt-1">{docs[f.key] ? 'Uploaded ✓' : 'Click to upload (max 3MB)'}</div>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 p-3 rounded-lg bg-orange-50 border border-orange-200">
              <label className="flex items-start gap-2 cursor-pointer">
                <Checkbox checked={form.consentAccepted} onCheckedChange={v=>setForm({...form, consentAccepted:!!v})} className="mt-0.5"/>
                <span className="text-sm text-orange-900"><b>I have read and accepted</b> the Insurance Disclaimer above. I understand that Dhangro is only a technology platform for facilitating leads and is not an insurance broker or issuer.</span>
              </label>
            </div>

            <Button className="mt-6 w-full bg-gradient-to-r from-blue-600 via-emerald-500 to-orange-500 text-white font-bold text-lg py-6" onClick={submit} disabled={loading || !form.consentAccepted}>{loading?'Submitting...':'Submit Application'}</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
