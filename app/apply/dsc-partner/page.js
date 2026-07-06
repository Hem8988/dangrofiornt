'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Upload, CheckCircle2, Shield } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

function toDataUrl(f) { return new Promise((res,rej)=>{ const r = new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f) }) }

export default function DSCPartner() {
  const [cfg, setCfg] = useState({ providerName:'PentaSign', declaration:'', workflowStatuses:[] })
  const [f, setF] = useState({ name:'', mobile:'', email:'', pan:'', aadhaar:'', businessName:'', address:'', state:'', city:'', pincode:'', gstin:'', experience:'', consentAccepted:false })
  const [docs, setDocs] = useState({ photo:'', panProof:'', aadhaarProof:'', bankProof:'', businessProof:'' })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)

  useEffect(()=>{ api('/public/dsc-config').then(setCfg).catch(()=>{}) }, [])

  const upload = async (key, file) => {
    if (!file) return
    if (file.size > 3*1024*1024) { toast.error('File < 3MB'); return }
    const data = await toDataUrl(file); setDocs(d => ({ ...d, [key]: data })); toast.success('Uploaded '+key)
  }

  const submit = async () => {
    if (!f.consentAccepted) return toast.error('Please accept the declaration')
    if (!f.name || !f.mobile || !f.pan) return toast.error('Name, mobile & PAN are required')
    if (!docs.photo || !docs.panProof || !docs.aadhaarProof) return toast.error('Photo, PAN & Aadhaar proofs required')
    setLoading(true)
    try { const r = await api('/public/dsc-application', { method:'POST', body: { ...f, ...docs } }); toast.success('Application submitted!'); setDone(r.application) } catch(e){ toast.error(e.message) } finally { setLoading(false) }
  }

  if (done) return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-blue-50 grid place-items-center p-4">
      <Card className="max-w-lg w-full shadow-xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 grid place-items-center mx-auto"><CheckCircle2 className="w-10 h-10 text-emerald-600"/></div>
          <CardTitle className="mt-3">DSC Partner Application Received</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-center">
          <p>Thank you {done.applicantName}!</p>
          <p className="text-muted-foreground">Your DSC Partner Associate lead has been forwarded to <b>{cfg.providerName}</b>. Their team will contact you for KYC, training and activation.</p>
          <div className="bg-slate-50 rounded p-3 text-xs text-left"><b>Reference ID:</b> {done.id}<br/><b>Aadhaar:</b> {done.aadhaarMasked}</div>
          <Link href="/"><Button className="bg-gradient-to-r from-blue-600 to-orange-500 text-white font-bold">Back to Home</Button></Link>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50">
      <header className="bg-white/95 backdrop-blur border-b sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/"><img src={LOGO} alt="Dhangro" className="h-10"/></Link>
          <Badge className="bg-blue-600 text-white">DSC Partner Associate</Badge>
        </div>
      </header>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-gradient-to-r from-blue-700 via-emerald-500 to-orange-500 text-white rounded-2xl p-8 shadow-xl mb-6">
          <Badge className="bg-white/20 text-white border-white/30"><Shield className="w-3 h-3 mr-1"/> Powered by {cfg.providerName}</Badge>
          <h1 className="mt-2 text-3xl md:text-4xl font-black">Become DSC Partner Associate</h1>
          <p className="mt-2 text-white/95">Start Digital Signature Certificate business with Dhangro partner network. Earn commission on every DSC issued.</p>
        </div>

        <Card className="border-2 border-orange-300 mb-4">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-yellow-50">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-orange-600 shrink-0 mt-1"/>
              <div>
                <CardTitle className="text-lg text-orange-900">DSC Partner Declaration</CardTitle>
                <p className="text-sm text-orange-900 mt-2 leading-relaxed">{cfg.declaration}</p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card className="shadow-xl">
          <CardHeader><CardTitle>Register for DSC Partner</CardTitle></CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-3">
              <div><Label>Applicant Name*</Label><Input value={f.name} onChange={e=>setF({...f, name:e.target.value})}/></div>
              <div><Label>Mobile*</Label><Input value={f.mobile} onChange={e=>setF({...f, mobile:e.target.value})}/></div>
              <div><Label>Email</Label><Input value={f.email} onChange={e=>setF({...f, email:e.target.value})}/></div>
              <div><Label>PAN*</Label><Input value={f.pan} onChange={e=>setF({...f, pan:e.target.value.toUpperCase()})}/></div>
              <div><Label>Aadhaar (kept masked in DB)</Label><Input value={f.aadhaar} onChange={e=>setF({...f, aadhaar:e.target.value})}/></div>
              <div><Label>Business Name</Label><Input value={f.businessName} onChange={e=>setF({...f, businessName:e.target.value})}/></div>
              <div className="md:col-span-2"><Label>Address</Label><Textarea value={f.address} onChange={e=>setF({...f, address:e.target.value})}/></div>
              <div><Label>State</Label><Input value={f.state} onChange={e=>setF({...f, state:e.target.value})}/></div>
              <div><Label>City</Label><Input value={f.city} onChange={e=>setF({...f, city:e.target.value})}/></div>
              <div><Label>Pincode</Label><Input value={f.pincode} onChange={e=>setF({...f, pincode:e.target.value})}/></div>
              <div><Label>GSTIN (optional)</Label><Input value={f.gstin} onChange={e=>setF({...f, gstin:e.target.value})}/></div>
              <div className="md:col-span-2"><Label>Experience (optional)</Label><Input placeholder="e.g. 2 years in taxation / banking" value={f.experience} onChange={e=>setF({...f, experience:e.target.value})}/></div>
            </div>

            <div className="mt-6">
              <div className="font-bold mb-2">Required Documents</div>
              <div className="grid md:grid-cols-3 gap-3">
                {[{k:'photo',l:'Photo*'},{k:'panProof',l:'PAN Card*'},{k:'aadhaarProof',l:'Aadhaar Card*'},{k:'bankProof',l:'Bank Proof / Cheque'},{k:'businessProof',l:'Business Proof (optional)'}].map(d => (
                  <label key={d.k} className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 ${docs[d.k]?'border-emerald-500 bg-emerald-50':''}`}>
                    <input type="file" accept="image/*,application/pdf" className="hidden" onChange={e=>upload(d.k, e.target.files[0])}/>
                    <Upload className="w-5 h-5 mx-auto mb-1 text-muted-foreground"/>
                    <div className="text-xs font-medium">{d.l}</div>
                    <div className="text-[10px] text-muted-foreground mt-1">{docs[d.k]?'Uploaded ✓':'Click to upload (max 3MB)'}</div>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 p-3 rounded-lg bg-orange-50 border border-orange-200">
              <label className="flex items-start gap-2 cursor-pointer">
                <Checkbox checked={f.consentAccepted} onCheckedChange={v=>setF({...f, consentAccepted:!!v})} className="mt-0.5"/>
                <span className="text-sm text-orange-900"><b>I have read and accepted</b> the DSC Partner Declaration above.</span>
              </label>
            </div>

            <Button className="mt-6 w-full bg-gradient-to-r from-blue-600 via-emerald-500 to-orange-500 text-white font-bold text-lg py-6" onClick={submit} disabled={loading || !f.consentAccepted}>{loading?'Submitting...':'Register for DSC Partner'}</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
