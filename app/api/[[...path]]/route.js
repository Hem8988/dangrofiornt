import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import crypto from 'crypto'

let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
    await ensureSeed(db)
  }
  return db
}

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex')
  const h = crypto.scryptSync(password, s, 64).toString('hex')
  return `${s}:${h}`
}
function verifyPassword(password, stored) {
  if (!stored) return false
  const [s, h] = stored.split(':')
  const hh = crypto.scryptSync(password, s, 64).toString('hex')
  return hh === h
}

async function ensureSeed(db) {
  const users = db.collection('users')
  const existing = await users.findOne({ email: 'admin@dhangro.com' })
  if (!existing) {
    await users.insertOne({
      id: uuidv4(),
      email: 'admin@dhangro.com',
      name: 'Super Admin',
      role: 'super_admin',
      password: hashPassword('Admin@12345'),
      active: true,
      createdAt: new Date()
    })
  }
  // seed roles
  const rolesCol = db.collection('roles')
  const roleCount = await rolesCol.countDocuments()
  if (roleCount === 0) {
    const roles = ['super_admin','staff','whitelabel_admin','distributor','retailer','customer']
    await rolesCol.insertMany(roles.map(r => ({ id: uuidv4(), name: r, permissions: { services:['view','add','edit','delete'], leads:['view','add','edit','delete'], webinars:['view','add','edit','delete'] }, createdAt: new Date() })))
  }
  // seed default categories
  const catCol = db.collection('categories')
  if (await catCol.countDocuments() === 0) {
    const cats = [
      { name: 'Fintech', slug: 'fintech', icon: '💳', color: '#8b5cf6' },
      { name: 'Loans', slug: 'loans', icon: '💰', color: '#f59e0b' },
      { name: 'Insurance', slug: 'insurance', icon: '🛡️', color: '#10b981' },
      { name: 'Taxation', slug: 'taxation', icon: '📊', color: '#3b82f6' },
      { name: 'Software', slug: 'software', icon: '💻', color: '#ef4444' },
      { name: 'Academy', slug: 'academy', icon: '🎓', color: '#ec4899' }
    ]
    await catCol.insertMany(cats.map(c => ({ id: uuidv4(), ...c, active: true, showOnWebsite: true, createdAt: new Date() })))
  }
  // seed default services
  const svcCol = db.collection('services')
  if (await svcCol.countDocuments() === 0) {
    const cats = await catCol.find({}).toArray()
    const byName = Object.fromEntries(cats.map(c => [c.slug, c]))
    const seed = [
      { name: 'Aadhaar Enabled Payment (AEPS)', slug: 'aeps', cat: 'fintech', icon: '🏧', price: 0, desc: 'Instant cash withdrawal using Aadhaar' },
      { name: 'Money Transfer (DMT)', slug: 'dmt', cat: 'fintech', icon: '💸', price: 0, desc: 'Domestic money transfer service' },
      { name: 'Personal Loan', slug: 'personal-loan', cat: 'loans', icon: '📄', price: 0, desc: 'Quick personal loan up to 25 Lakhs' },
      { name: 'Business Loan', slug: 'business-loan', cat: 'loans', icon: '🏢', price: 0, desc: 'Business loan for MSMEs' },
      { name: 'Health Insurance', slug: 'health-insurance', cat: 'insurance', icon: '❤️', price: 0, desc: 'Family health insurance' },
      { name: 'Motor Insurance', slug: 'motor-insurance', cat: 'insurance', icon: '🚗', price: 0, desc: 'Car & bike insurance' },
      { name: 'ITR Filing', slug: 'itr-filing', cat: 'taxation', icon: '🧾', price: 499, desc: 'Income tax return filing' },
      { name: 'GST Registration', slug: 'gst-registration', cat: 'taxation', icon: '📋', price: 999, desc: 'GST registration & filing' },
      { name: 'Billing Software', slug: 'billing-software', cat: 'software', icon: '🧮', price: 4999, desc: 'GST billing software yearly' },
      { name: 'Advisor Certification', slug: 'advisor-cert', cat: 'academy', icon: '🎯', price: 1999, desc: 'Become certified Dhangro advisor' }
    ]
    await svcCol.insertMany(seed.map(s => ({
      id: uuidv4(),
      name: s.name,
      slug: s.slug,
      categoryId: byName[s.cat]?.id,
      categorySlug: s.cat,
      icon: s.icon,
      banner: '',
      description: s.desc,
      price: s.price,
      commission: { type: 'flat', value: 0 },
      requiredDocuments: [],
      formFields: [],
      statusWorkflow: ['new','in_review','approved','rejected','completed'],
      apiMapping: '',
      externalUrl: '',
      active: true,
      showOnWebsite: true,
      showByRole: ['all'],
      seoTitle: s.name + ' - Dhangro',
      seoDescription: s.desc,
      createdAt: new Date()
    })))
  }
  // seed menus
  const menuCol = db.collection('menus')
  if (await menuCol.countDocuments() === 0) {
    const items = [
      { label: 'Home', href: '/', order: 1 },
      { label: 'About', href: '/about', order: 2 },
      { label: 'Services', href: '/services', order: 3 },
      { label: 'Fintech', href: '/category/fintech', order: 4 },
      { label: 'Loans', href: '/category/loans', order: 5 },
      { label: 'Insurance', href: '/category/insurance', order: 6 },
      { label: 'Taxation', href: '/category/taxation', order: 7 },
      { label: 'Software', href: '/category/software', order: 8 },
      { label: 'Academy', href: '/category/academy', order: 9 },
      { label: 'Contact', href: '/contact', order: 10 }
    ]
    await menuCol.insertMany(items.map(m => ({ id: uuidv4(), ...m, active: true, createdAt: new Date() })))
  }
  // default reminders (per webinar creation)
  // default settings placeholder
  const setCol = db.collection('settings')
  if (await setCol.countDocuments() === 0) {
    await setCol.insertOne({ id: uuidv4(), key: 'app', value: { appName: 'Dhangro', themeColor: '#8b5cf6', logo: '', tagline: 'Fintech • Loans • Insurance • Taxation • Software' }, createdAt: new Date() })
    await setCol.insertOne({ id: uuidv4(), key: 'facebook', value: { appId: '', appSecret: '', pageId: '', formId: '', accessToken: '', verifyToken: 'dhangro_verify_' + uuidv4().slice(0,8), webhookSecret: '', defaultOwner: '', autoWebinarId: '', autoWebinarEnabled: true, defaultTemplate: '' }, createdAt: new Date() })
    await setCol.insertOne({ id: uuidv4(), key: 'whatsapp', value: { provider: '', apiKey: '', senderId: '' }, createdAt: new Date() })
    await setCol.insertOne({ id: uuidv4(), key: 'sms', value: { gateway: '', apiKey: '', senderId: '' }, createdAt: new Date() })
    await setCol.insertOne({ id: uuidv4(), key: 'smtp', value: { host: '', port: 587, username: '', password: '', from: 'info@dhangro.com' }, createdAt: new Date() })
  }
  // default templates
  const tplCol = db.collection('templates')
  if (await tplCol.countDocuments() === 0) {
    await tplCol.insertMany([
      { id: uuidv4(), name: 'Webinar Registration Confirmation', channel: 'whatsapp', body: 'Hello {name}, you are registered for Dhangro webinar: {webinar_title}. Time: {webinar_time}. Join: {webinar_link}', active: true, createdAt: new Date() },
      { id: uuidv4(), name: 'Webinar Reminder 30min', channel: 'whatsapp', body: 'Hi {name}, Dhangro webinar {webinar_title} starts in 30 minutes. Join: {webinar_link}', active: true, createdAt: new Date() },
      { id: uuidv4(), name: 'Lead Welcome', channel: 'sms', body: 'Hi {name}, thanks for your interest in {service}. Team Dhangro will connect soon. - 9917755860', active: true, createdAt: new Date() }
    ])
  }
  // audit log
  await db.collection('auditLogs').createIndex({ createdAt: -1 }).catch(()=>{})
  await db.collection('sessions').createIndex({ token: 1 }).catch(()=>{})
}

function cors(res) {
  res.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  return res
}
const j = (data, status=200) => cors(NextResponse.json(data, { status }))
const clean = (arr) => arr.map(({_id, password, ...rest}) => rest)
const cleanOne = ({_id, password, ...rest}) => rest

export async function OPTIONS() { return cors(new NextResponse(null, { status: 200 })) }

async function getUser(request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.replace('Bearer ', '').trim()
  if (!token) return null
  const db = await connectToMongo()
  const sess = await db.collection('sessions').findOne({ token })
  if (!sess) return null
  if (sess.expiresAt && new Date(sess.expiresAt) < new Date()) return null
  const user = await db.collection('users').findOne({ id: sess.userId })
  return user ? cleanOne(user) : null
}

async function audit(db, user, action, meta={}) {
  await db.collection('auditLogs').insertOne({ id: uuidv4(), userId: user?.id || null, userEmail: user?.email || 'system', action, meta, createdAt: new Date() })
}

async function handleRoute(request, { params }) {
  const { path = [] } = await params
  const route = `/${path.join('/')}`
  const method = request.method
  try {
    const db = await connectToMongo()
    const url = new URL(request.url)
    const q = Object.fromEntries(url.searchParams.entries())

    if (route === '/' || route === '/root') return j({ message: 'Dhangro API', name: 'Dhangro', version: '1.0.0' })

    // ===== AUTH =====
    if (route === '/auth/login' && method === 'POST') {
      const body = await request.json()
      const user = await db.collection('users').findOne({ email: (body.email||'').toLowerCase() })
      if (!user || !verifyPassword(body.password, user.password)) return j({ error: 'Invalid credentials' }, 401)
      if (!user.active) return j({ error: 'Account disabled' }, 403)
      const token = crypto.randomBytes(48).toString('hex')
      const expiresAt = new Date(Date.now() + 7*24*60*60*1000)
      await db.collection('sessions').insertOne({ id: uuidv4(), token, userId: user.id, expiresAt, createdAt: new Date() })
      await audit(db, user, 'login')
      return j({ token, user: cleanOne(user) })
    }
    if (route === '/auth/logout' && method === 'POST') {
      const auth = request.headers.get('authorization') || ''
      const token = auth.replace('Bearer ', '').trim()
      if (token) await db.collection('sessions').deleteOne({ token })
      return j({ ok: true })
    }
    if (route === '/auth/me' && method === 'GET') {
      const u = await getUser(request); if (!u) return j({ error: 'Unauthorized' }, 401)
      return j(u)
    }

    // ===== PUBLIC =====
    if (route === '/public/services' && method === 'GET') {
      const filter = { active: true, showOnWebsite: true }
      if (q.category) filter.categorySlug = q.category
      const list = await db.collection('services').find(filter).sort({ createdAt: 1 }).toArray()
      return j(clean(list))
    }
    if (route === '/public/categories' && method === 'GET') {
      const list = await db.collection('categories').find({ active: true }).sort({ createdAt: 1 }).toArray()
      return j(clean(list))
    }
    if (route === '/public/menus' && method === 'GET') {
      const list = await db.collection('menus').find({ active: true }).sort({ order: 1 }).toArray()
      return j(clean(list))
    }
    if (route === '/public/app' && method === 'GET') {
      const s = await db.collection('settings').findOne({ key: 'app' })
      return j(s?.value || {})
    }
    if (route === '/public/webinars' && method === 'GET') {
      const list = await db.collection('webinars').find({ registrationOpen: true }).sort({ date: 1 }).toArray()
      return j(clean(list))
    }
    if (route === '/public/lead' && method === 'POST') {
      const body = await request.json()
      return await createLead(db, { ...body, source: body.source || 'website' })
    }
    if (route === '/public/webinar-register' && method === 'POST') {
      const body = await request.json()
      const webinar = await db.collection('webinars').findOne({ id: body.webinarId })
      if (!webinar) return j({ error: 'Webinar not found' }, 404)
      const reg = { id: uuidv4(), webinarId: webinar.id, name: body.name, email: body.email, mobile: body.mobile, status: 'confirmed', source: body.source||'website', createdAt: new Date() }
      await db.collection('webinarRegistrations').insertOne(reg)
      // create a lead too
      await createLead(db, { name: body.name, email: body.email, mobile: body.mobile, serviceInterest: webinar.title, source: 'webinar', autoWebinarId: webinar.id })
      return j({ ok: true, registration: reg, webinar: cleanOne(webinar) })
    }

    // ===== FACEBOOK WEBHOOK =====
    if (route === '/webhook/facebook' && method === 'GET') {
      // verification challenge
      const mode = q['hub.mode']
      const token = q['hub.verify_token']
      const challenge = q['hub.challenge']
      const s = await db.collection('settings').findOne({ key: 'facebook' })
      if (mode === 'subscribe' && token === s?.value?.verifyToken) {
        return new NextResponse(challenge, { status: 200 })
      }
      return j({ error: 'verify failed' }, 403)
    }
    if (route === '/webhook/facebook' && method === 'POST') {
      const body = await request.json()
      await db.collection('facebookLeadLogs').insertOne({ id: uuidv4(), payload: body, status: 'received', createdAt: new Date() })
      try {
        const entries = body.entry || []
        for (const e of entries) {
          for (const ch of (e.changes || [])) {
            const v = ch.value || {}
            const leadData = {
              name: v.field_data?.find(f=>f.name==='full_name')?.values?.[0] || 'FB Lead',
              email: v.field_data?.find(f=>f.name==='email')?.values?.[0] || '',
              mobile: v.field_data?.find(f=>f.name==='phone_number')?.values?.[0] || '',
              city: v.field_data?.find(f=>f.name==='city')?.values?.[0] || '',
              serviceInterest: v.field_data?.find(f=>f.name==='service')?.values?.[0] || '',
              source: 'facebook_ads',
              fbCampaign: v.campaign_name || v.ad_id || '',
              fbAdSet: v.adset_name || '',
              fbAd: v.ad_name || '',
              fbFormName: v.form_id || ''
            }
            await createLead(db, leadData, true)
          }
        }
      } catch (err) {
        await db.collection('facebookLeadLogs').insertOne({ id: uuidv4(), payload: body, status: 'failed', error: String(err), createdAt: new Date() })
      }
      return j({ ok: true })
    }

    // ===== PROTECTED =====
    const user = await getUser(request)
    if (!user) return j({ error: 'Unauthorized' }, 401)

    // generic collection handlers
    const collectionRoutes = {
      '/services': 'services',
      '/categories': 'categories',
      '/menus': 'menus',
      '/pages': 'pages',
      '/leads': 'leads',
      '/webinars': 'webinars',
      '/webinar-registrations': 'webinarRegistrations',
      '/webinar-reminders': 'webinarReminders',
      '/templates': 'templates',
      '/message-logs': 'messageLogs',
      '/users': 'users',
      '/roles': 'roles',
      '/audit-logs': 'auditLogs',
      '/activity-logs': 'activityLogs',
      '/files': 'files',
      '/facebook-logs': 'facebookLeadLogs'
    }
    // /:key list & create
    for (const [rt, col] of Object.entries(collectionRoutes)) {
      if (route === rt && method === 'GET') {
        const list = await db.collection(col).find({}).sort({ createdAt: -1 }).limit(1000).toArray()
        return j(clean(list))
      }
      if (route === rt && method === 'POST') {
        const body = await request.json()
        if (col === 'users' && body.password) body.password = hashPassword(body.password)
        if (col === 'leads') return await createLead(db, body)
        const doc = { id: uuidv4(), ...body, createdAt: new Date() }
        await db.collection(col).insertOne(doc)
        await audit(db, user, `create_${col}`, { id: doc.id })
        // auto-create default reminders when webinar created
        if (col === 'webinars') {
          const defaults = [
            { label: 'After Registration', offsetMinutes: 0, before: false, channel: 'whatsapp', active: true },
            { label: '30 min before', offsetMinutes: 30, before: true, channel: 'whatsapp', active: true },
            { label: '5 min before', offsetMinutes: 5, before: true, channel: 'sms', active: true },
            { label: 'At start', offsetMinutes: 0, before: true, channel: 'email', active: true }
          ]
          for (const r of defaults) {
            await db.collection('webinarReminders').insertOne({ id: uuidv4(), webinarId: doc.id, ...r, includeLink: true, includeName: true, templateBody: 'Hi {name}, webinar {webinar_title} - Time {webinar_time} - Link: {webinar_link}', createdAt: new Date() })
          }
        }
        return j(cleanOne(doc))
      }
      // /:col/:id
      if (route.startsWith(rt + '/') && (method === 'PUT' || method === 'PATCH' || method === 'DELETE' || method === 'GET')) {
        const id = route.slice(rt.length + 1)
        if (method === 'GET') {
          const doc = await db.collection(col).findOne({ id })
          if (!doc) return j({ error: 'Not found' }, 404)
          return j(cleanOne(doc))
        }
        if (method === 'DELETE') {
          await db.collection(col).deleteOne({ id })
          await audit(db, user, `delete_${col}`, { id })
          return j({ ok: true })
        }
        const body = await request.json()
        if (col === 'users' && body.password) body.password = hashPassword(body.password)
        const { id: _ignore, _id, createdAt, ...upd } = body
        await db.collection(col).updateOne({ id }, { $set: { ...upd, updatedAt: new Date() } })
        await audit(db, user, `update_${col}`, { id })
        const doc = await db.collection(col).findOne({ id })
        return j(cleanOne(doc))
      }
    }

    // ===== SETTINGS (by key) =====
    if (route === '/settings' && method === 'GET') {
      const all = await db.collection('settings').find({}).toArray()
      const out = {}
      for (const s of all) out[s.key] = s.value
      return j(out)
    }
    if (route.startsWith('/settings/') && method === 'GET') {
      const key = route.slice('/settings/'.length)
      const s = await db.collection('settings').findOne({ key })
      return j(s?.value || {})
    }
    if (route.startsWith('/settings/') && (method === 'PUT' || method === 'POST')) {
      const key = route.slice('/settings/'.length)
      const body = await request.json()
      await db.collection('settings').updateOne({ key }, { $set: { key, value: body, updatedAt: new Date() } }, { upsert: true })
      await audit(db, user, `update_settings_${key}`)
      return j({ ok: true, key, value: body })
    }

    // ===== STATS (admin dashboard) =====
    if (route === '/stats' && method === 'GET') {
      const [services, leads, webinars, regs, users, fbLogs] = await Promise.all([
        db.collection('services').countDocuments(),
        db.collection('leads').countDocuments(),
        db.collection('webinars').countDocuments(),
        db.collection('webinarRegistrations').countDocuments(),
        db.collection('users').countDocuments(),
        db.collection('facebookLeadLogs').countDocuments()
      ])
      const recentLeads = await db.collection('leads').find({}).sort({ createdAt: -1 }).limit(5).toArray()
      return j({ services, leads, webinars, registrations: regs, users, fbLogs, recentLeads: clean(recentLeads) })
    }

    return j({ error: `Route ${route} not found` }, 404)
  } catch (error) {
    console.error('API Error:', error)
    return j({ error: 'Internal server error', detail: String(error?.message||error) }, 500)
  }
}

async function createLead(db, body, isFb=false) {
  const lead = {
    id: uuidv4(),
    name: body.name || '',
    mobile: body.mobile || '',
    email: body.email || '',
    city: body.city || '',
    state: body.state || '',
    serviceInterest: body.serviceInterest || body.service || '',
    source: body.source || 'website',
    fbCampaign: body.fbCampaign || '',
    fbAdSet: body.fbAdSet || '',
    fbAd: body.fbAd || '',
    fbFormName: body.fbFormName || '',
    status: body.status || 'new',
    assignedTo: body.assignedTo || '',
    followupDate: body.followupDate || null,
    notes: body.notes || '',
    documents: body.documents || [],
    tags: body.tags || (isFb ? ['facebook_ads'] : []),
    leadScore: body.leadScore || 0,
    conversionStatus: body.conversionStatus || 'open',
    createdAt: new Date()
  }
  await db.collection('leads').insertOne(lead)

  // Auto-webinar registration logic
  const fbSettings = await db.collection('settings').findOne({ key: 'facebook' })
  const webinarId = body.autoWebinarId || (isFb && fbSettings?.value?.autoWebinarEnabled ? fbSettings?.value?.autoWebinarId : null)
  let registration = null, webinar = null
  if (webinarId) {
    webinar = await db.collection('webinars').findOne({ id: webinarId })
    if (webinar) {
      registration = { id: uuidv4(), webinarId, leadId: lead.id, name: lead.name, email: lead.email, mobile: lead.mobile, status: 'auto_confirmed', source: lead.source, createdAt: new Date() }
      await db.collection('webinarRegistrations').insertOne(registration)
      // log message
      const tpl = await db.collection('templates').findOne({ name: 'Webinar Registration Confirmation' })
      const body = (tpl?.body || 'Hello {name}, registered for {webinar_title} at {webinar_time}. Link: {webinar_link}')
        .replace('{name}', lead.name)
        .replace('{webinar_title}', webinar.title||'')
        .replace('{webinar_time}', `${webinar.date||''} ${webinar.time||''}`)
        .replace('{webinar_link}', webinar.joinLink||'')
      await db.collection('messageLogs').insertOne({ id: uuidv4(), leadId: lead.id, channel: tpl?.channel||'whatsapp', to: lead.mobile||lead.email, body, status: 'queued', createdAt: new Date() })
    }
  }
  return j({ ok: true, lead, registration, webinar: webinar ? cleanOne(webinar) : null })
}

export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute
