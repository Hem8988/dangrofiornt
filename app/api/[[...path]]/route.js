import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import crypto from 'crypto'

let client
let db
let connectingPromise

async function connectToMongo() {
  if (db) return db
  if (!connectingPromise) {
    connectingPromise = (async () => {
      client = new MongoClient(process.env.MONGO_URL)
      await client.connect()
      db = client.db(process.env.DB_NAME)
      await ensureSeed(db)
      return db
    })()
  }
  return connectingPromise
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

  // Branding upgrade (idempotent) - blue/green/orange like the logo
  const brand = {
    appName: 'Dhangro',
    themeColor: '#1d4ed8',
    logo: 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png',
    tagline: 'Grow Together, Digitally',
    poweredBy: 'Lakshya Tax Consultancy Services India Private Limited',
    brandingVersion: 2
  }
  const appDoc = await db.collection('settings').findOne({ key: 'app' })
  if (!appDoc || appDoc.value?.brandingVersion !== 2) {
    await db.collection('settings').updateOne({ key: 'app' }, { $set: { key: 'app', value: { ...(appDoc?.value||{}), ...brand }, updatedAt: new Date() } }, { upsert: true })
  }
  // Menus upgrade
  const currentMenus = await db.collection('menus').find({}).toArray()
  const hasBecome = currentMenus.some(m => m.label === 'Become Partner')
  if (!hasBecome) {
    await db.collection('menus').deleteMany({})
    const items = [
      { label: 'Home', href: '/', order: 1 },
      { label: 'Services', href: '/#services', order: 2 },
      { label: 'Academy', href: '/#academy', order: 3 },
      { label: 'Software', href: '/#software', order: 4 },
      { label: 'Become Partner', href: '/#partner', order: 5 },
      { label: 'Contact', href: '/#contact', order: 6 }
    ]
    await db.collection('menus').insertMany(items.map(m => ({ id: uuidv4(), ...m, active: true, createdAt: new Date() })))
  }

  // Expand services (idempotent) - many sub-services per category, controlled by Super Admin later
  const svcFlag = await db.collection('settings').findOne({ key: 'servicesSeedVersion' })
  if (!svcFlag || svcFlag.value !== 2) {
    const catMap = {}
    for (const c of await db.collection('categories').find({}).toArray()) catMap[c.slug] = c.id
    const expand = [
      // Fintech
      { name:'AEPS (Aadhaar Enabled Payment)', slug:'aeps', cat:'fintech', icon:'🏧', price:0, desc:'Instant cash withdrawal using Aadhaar & fingerprint' },
      { name:'DMT (Domestic Money Transfer)', slug:'dmt', cat:'fintech', icon:'💸', price:0, desc:'Send money to any bank account across India' },
      { name:'BBPS Bill Payment', slug:'bbps', cat:'fintech', icon:'🧾', price:0, desc:'Electricity, water, gas, DTH, broadband bill payments' },
      { name:'Mobile / DTH Recharge', slug:'recharge', cat:'fintech', icon:'📱', price:0, desc:'Prepaid, postpaid, DTH recharge with best commission' },
      { name:'Mini ATM (M-ATM)', slug:'mini-atm', cat:'fintech', icon:'💳', price:0, desc:'Card swipe cash withdrawal & balance enquiry' },
      { name:'PAN Card Services (UTI/NSDL)', slug:'pan-card', cat:'fintech', icon:'🪪', price:107, desc:'New PAN, correction, reprint' },
      { name:'UPI QR / Payment Gateway', slug:'upi-qr', cat:'fintech', icon:'🔲', price:0, desc:'Accept payments via QR & payment link' },
      { name:'Micro ATM', slug:'micro-atm', cat:'fintech', icon:'🏦', price:0, desc:'Portable micro ATM for cash-out' },
      // Loans
      { name:'Personal Loan', slug:'personal-loan', cat:'loans', icon:'📄', price:0, desc:'Unsecured personal loan up to ₹25 Lakhs' },
      { name:'Business Loan', slug:'business-loan', cat:'loans', icon:'🏢', price:0, desc:'MSME & business loan up to ₹50 Lakhs' },
      { name:'Home Loan', slug:'home-loan', cat:'loans', icon:'🏠', price:0, desc:'Home loan & balance transfer' },
      { name:'Credit Card', slug:'credit-card', cat:'loans', icon:'💳', price:0, desc:'Instant credit card from top banks' },
      { name:'Gold Loan', slug:'gold-loan', cat:'loans', icon:'🥇', price:0, desc:'Fast gold loan disbursal' },
      { name:'Loan Against Property (LAP)', slug:'lap', cat:'loans', icon:'🏘️', price:0, desc:'Loan against residential / commercial property' },
      { name:'Car Loan', slug:'car-loan', cat:'loans', icon:'🚗', price:0, desc:'New & used car loan' },
      { name:'Two Wheeler Loan', slug:'two-wheeler-loan', cat:'loans', icon:'🏍️', price:0, desc:'Bike & scooter loan' },
      { name:'Education Loan', slug:'education-loan', cat:'loans', icon:'🎒', price:0, desc:'Higher education loan India / abroad' },
      // Insurance
      { name:'Health Insurance', slug:'health-insurance', cat:'insurance', icon:'❤️', price:0, desc:'Family floater & individual health plans' },
      { name:'Motor Insurance (Car)', slug:'car-insurance', cat:'insurance', icon:'🚙', price:0, desc:'Comprehensive & third-party car insurance' },
      { name:'Two-Wheeler Insurance', slug:'bike-insurance', cat:'insurance', icon:'🛵', price:0, desc:'Bike insurance renewal & new' },
      { name:'Life Insurance', slug:'life-insurance', cat:'insurance', icon:'🕊️', price:0, desc:'Traditional & ULIP plans' },
      { name:'Term Insurance', slug:'term-insurance', cat:'insurance', icon:'🛡️', price:0, desc:'Pure protection term plans' },
      { name:'Travel Insurance', slug:'travel-insurance', cat:'insurance', icon:'✈️', price:0, desc:'Domestic & international travel cover' },
      { name:'Shop / Commercial Insurance', slug:'shop-insurance', cat:'insurance', icon:'🏪', price:0, desc:'Shop, office & commercial policy' },
      { name:'Crop / Cattle Insurance', slug:'crop-insurance', cat:'insurance', icon:'🌾', price:0, desc:'Farmer crop & livestock insurance' },
      // Taxation
      { name:'ITR Filing (Salaried)', slug:'itr-salaried', cat:'taxation', icon:'🧾', price:499, desc:'Income tax return for salaried individuals' },
      { name:'ITR Filing (Business)', slug:'itr-business', cat:'taxation', icon:'📊', price:1499, desc:'ITR for business & professionals' },
      { name:'GST Registration', slug:'gst-registration', cat:'taxation', icon:'📋', price:999, desc:'New GST number in 3-7 days' },
      { name:'GST Return Filing', slug:'gst-return', cat:'taxation', icon:'📑', price:599, desc:'Monthly / quarterly GST returns' },
      { name:'TDS Return Filing', slug:'tds-return', cat:'taxation', icon:'📈', price:799, desc:'Quarterly TDS return filing' },
      { name:'Company Registration (Pvt Ltd)', slug:'company-registration', cat:'taxation', icon:'🏛️', price:6999, desc:'Private limited company incorporation' },
      { name:'MSME / Udyam Registration', slug:'msme', cat:'taxation', icon:'🏭', price:499, desc:'Udyam / MSME certificate' },
      { name:'Trademark Registration', slug:'trademark', cat:'taxation', icon:'®️', price:2999, desc:'Trademark filing & prosecution' },
      { name:'FSSAI License', slug:'fssai', cat:'taxation', icon:'🍽️', price:1499, desc:'Food license for restaurants & retailers' },
      { name:'Import Export Code (IEC)', slug:'iec', cat:'taxation', icon:'🚢', price:1499, desc:'IEC for imports & exports' },
      // Software
      { name:'GST Billing Software', slug:'billing-software', cat:'software', icon:'🧮', price:4999, desc:'Complete GST billing for retailers - yearly' },
      { name:'Retail POS System', slug:'retail-pos', cat:'software', icon:'🛒', price:5999, desc:'Point-of-sale for retail store' },
      { name:'Restaurant POS', slug:'restaurant-pos', cat:'software', icon:'🍔', price:6999, desc:'KOT, tables, online orders POS' },
      { name:'CRM Software', slug:'crm-software', cat:'software', icon:'📇', price:2999, desc:'Sales CRM with WhatsApp integration' },
      { name:'School / Institute ERP', slug:'school-erp', cat:'software', icon:'🏫', price:9999, desc:'School management ERP yearly' },
      // Academy
      { name:'Dhangro Advisor Certification', slug:'advisor-cert', cat:'academy', icon:'🎯', price:1999, desc:'Become certified Dhangro advisor' },
      { name:'IRDA Insurance Advisor Course', slug:'irda-course', cat:'academy', icon:'📘', price:1499, desc:'IRDA exam prep + IC38' },
      { name:'GST Practitioner Course', slug:'gst-course', cat:'academy', icon:'📗', price:2499, desc:'Become certified GST practitioner' },
      { name:'Digital Marketing Course', slug:'dm-course', cat:'academy', icon:'📢', price:3999, desc:'Facebook & Google ads for local business' },
      { name:'Income Tax Practitioner Course', slug:'itp-course', cat:'academy', icon:'📕', price:2999, desc:'Learn ITR filing professionally' }
    ]
    const existing = await db.collection('services').find({}).toArray()
    const existingSlugs = new Set(existing.map(s => s.slug))
    const toInsert = expand.filter(s => !existingSlugs.has(s.slug)).map(s => ({
      id: uuidv4(),
      name: s.name, slug: s.slug,
      categoryId: catMap[s.cat] || null,
      categorySlug: s.cat,
      icon: s.icon, banner: '', description: s.desc, price: s.price,
      commission: { type:'flat', value:0 },
      requiredDocuments: [], formFields: [],
      statusWorkflow: ['new','in_review','approved','rejected','completed'],
      apiMapping: '', externalUrl: '',
      active: true, showOnWebsite: true, showByRole:['all'],
      seoTitle: s.name + ' - Dhangro',
      seoDescription: s.desc,
      createdAt: new Date()
    }))
    if (toInsert.length) await db.collection('services').insertMany(toInsert)
    await db.collection('settings').updateOne({ key: 'servicesSeedVersion' }, { $set: { key:'servicesSeedVersion', value: 2, updatedAt: new Date() } }, { upsert: true })
  }

  // ===== B2B2C Business Model migration (idempotent v3) =====
  const b2bFlag = await db.collection('settings').findOne({ key: 'b2b2cVersion' })
  if (!b2bFlag || b2bFlag.value !== 3) {
    // Service type & visibility by category
    // fintech + AEPS/DMT/BBPS => b2b_only
    // insurance => insurance_lead (visible for B2C to submit ADVISOR REG lead; but no policy sale)
    // loans => lead (visible to all; B2B earns commission)
    // taxation/software/academy => b2c (both B2B partners and B2C customers can access)
    const ALL_ROLES = ['b2c','retailer','distributor','whitelabel','staff','super_admin']
    const B2B_ONLY  = ['retailer','distributor','whitelabel','staff','super_admin']
    const visibilityByCategory = {
      fintech:  { serviceType:'b2b_only',      visibleTo: B2B_ONLY,  requiresKyc:true,  requiresB2BPartner:true },
      loans:    { serviceType:'lead',          visibleTo: ALL_ROLES, requiresKyc:false, requiresB2BPartner:false },
      insurance:{ serviceType:'insurance_lead',visibleTo: ALL_ROLES, requiresKyc:false, requiresB2BPartner:false },
      taxation: { serviceType:'b2c',           visibleTo: ALL_ROLES, requiresKyc:false, requiresB2BPartner:false },
      software: { serviceType:'b2c',           visibleTo: ALL_ROLES, requiresKyc:false, requiresB2BPartner:false },
      academy:  { serviceType:'b2c',           visibleTo: ALL_ROLES, requiresKyc:false, requiresB2BPartner:false }
    }
    const all = await db.collection('services').find({}).toArray()
    for (const s of all) {
      if (s.serviceType && Array.isArray(s.visibleTo)) continue // already migrated
      const rules = visibilityByCategory[s.categorySlug] || { serviceType:'b2c', visibleTo: ALL_ROLES }
      await db.collection('services').updateOne({ id: s.id }, { $set: { ...rules, updatedAt: new Date() } })
    }

    // Platform settings (Super Admin toggles)
    const platform = {
      b2bRegistrationEnabled: true,
      b2cRegistrationEnabled: true,
      b2bRegistrationFee: { retailer: 499, distributor: 4999, whitelabel: 49999 },
      b2cRegistrationFee: 0,
      kycRequired: { retailer: true, distributor: true, whitelabel: true, advisor: true, customer: false },
      walletEnabledFor: ['retailer','distributor','whitelabel','staff','super_admin'],
      commissionEnabledFor: ['retailer','distributor','whitelabel'],
      paymentGateway: { provider:'', keyId:'', keySecret:'', enabled:false },
      publicSiteEnabled: true,
      allowB2BSelfSignup: true,
      allowB2CSelfSignup: true
    }
    await db.collection('settings').updateOne({ key:'platform' }, { $set:{ key:'platform', value: platform, updatedAt:new Date() } }, { upsert:true })

    // Insurance disclaimer text
    const insurance = {
      disclaimer: `Dhangro is only a technology platform for facilitating insurance advisor registration leads. Dhangro is not an insurance broker, insurance intermediary, insurance company, or policy issuer. Advisor ID creation, training, activation, commission payment, policy issuance, and all regulatory obligations are handled solely by the respective insurance company or authorized partner. Any commission payable to the advisor is paid directly by the insurance company according to its applicable rules, grid, and regulatory guidelines.`,
      requireConsent: true,
      partners: [
        { id: uuidv4(), name: 'LIC of India', code: 'LIC', active: true },
        { id: uuidv4(), name: 'HDFC Life', code: 'HDFC_LIFE', active: true },
        { id: uuidv4(), name: 'SBI Life', code: 'SBI_LIFE', active: true },
        { id: uuidv4(), name: 'ICICI Prudential', code: 'ICICI_PRU', active: true },
        { id: uuidv4(), name: 'Max Life', code: 'MAX_LIFE', active: true },
        { id: uuidv4(), name: 'Bajaj Allianz', code: 'BAJAJ_ALLIANZ', active: true },
        { id: uuidv4(), name: 'Star Health', code: 'STAR_HEALTH', active: true },
        { id: uuidv4(), name: 'Care Health', code: 'CARE_HEALTH', active: true }
      ],
      requiredDocuments: ['pan','aadhaar','high_school_marksheet','photo','live_selfie']
    }
    await db.collection('settings').updateOne({ key:'insurance' }, { $set:{ key:'insurance', value: insurance, updatedAt:new Date() } }, { upsert:true })

    await db.collection('settings').updateOne({ key:'b2b2cVersion' }, { $set:{ key:'b2b2cVersion', value: 3, updatedAt:new Date() } }, { upsert:true })
  }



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
      const role = q.role || 'b2c'
      const filter = { active: true, showOnWebsite: true }
      if (q.category) filter.categorySlug = q.category
      // For B2C (default public), only show services visible to b2c OR without visibleTo (legacy)
      if (role === 'b2c') {
        filter.$or = [{ visibleTo: 'b2c' }, { visibleTo: { $exists: false } }]
      } else if (role && role !== 'all') {
        filter.visibleTo = role
      }
      const list = await db.collection('services').find(filter).sort({ createdAt: 1 }).toArray()
      return j(clean(list))
    }
    if (route === '/public/services-all' && method === 'GET') {
      // For website: show all with a b2bOnly flag so we can badge them
      const list = await db.collection('services').find({ active:true, showOnWebsite:true }).sort({ createdAt: 1 }).toArray()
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

    // ===== B2B/B2C REGISTRATION =====
    if (route === '/public/register/b2c' && method === 'POST') {
      const body = await request.json()
      const plat = await db.collection('settings').findOne({ key: 'platform' })
      if (plat?.value?.b2cRegistrationEnabled === false) return j({ error: 'B2C registration disabled' }, 403)
      if (!body.email || !body.password) return j({ error: 'Email & password required' }, 400)
      const existing = await db.collection('users').findOne({ email: (body.email||'').toLowerCase() })
      if (existing) return j({ error: 'Email already registered' }, 409)
      const user = {
        id: uuidv4(),
        email: body.email.toLowerCase(),
        name: body.name || '',
        mobile: body.mobile || '',
        city: body.city || '',
        state: body.state || '',
        role: 'customer',
        userType: 'b2c',
        password: hashPassword(body.password),
        active: true,
        walletEnabled: false,
        kycStatus: 'not_required',
        createdAt: new Date()
      }
      await db.collection('users').insertOne(user)
      await audit(db, user, 'register_b2c')
      return j({ ok: true, user: cleanOne(user) })
    }
    if (route === '/public/register/b2b' && method === 'POST') {
      const body = await request.json()
      const plat = await db.collection('settings').findOne({ key: 'platform' })
      if (plat?.value?.b2bRegistrationEnabled === false) return j({ error: 'B2B registration disabled' }, 403)
      const roleMap = { retailer:'retailer', advisor:'retailer', distributor:'distributor', whitelabel:'whitelabel_admin' }
      const role = roleMap[body.partnerType] || 'retailer'
      if (!body.email || !body.password) return j({ error: 'Email & password required' }, 400)
      const existing = await db.collection('users').findOne({ email: (body.email||'').toLowerCase() })
      if (existing) return j({ error: 'Email already registered' }, 409)
      const kycRequired = plat?.value?.kycRequired?.[body.partnerType] ?? true
      const user = {
        id: uuidv4(),
        email: body.email.toLowerCase(),
        name: body.name || '',
        mobile: body.mobile || '',
        city: body.city || '',
        state: body.state || '',
        role,
        userType: 'b2b',
        partnerType: body.partnerType || 'retailer',
        password: hashPassword(body.password),
        active: true,
        walletEnabled: true,
        walletBalance: 0,
        kycStatus: kycRequired ? 'pending' : 'not_required',
        commissionEligible: true,
        referredBy: body.referralCode || null,
        registrationFee: plat?.value?.b2bRegistrationFee?.[body.partnerType] || 0,
        registrationFeeStatus: 'pending',
        fintechEnabled: false,
        createdAt: new Date()
      }
      await db.collection('users').insertOne(user)
      // also create a lead in CRM
      await db.collection('leads').insertOne({
        id: uuidv4(), name: user.name, mobile: user.mobile, email: user.email, city: user.city, state: user.state,
        serviceInterest: 'Become Partner - '+(body.partnerType||'retailer'), source: 'partner_signup',
        status: 'new', tags:['b2b_signup', body.partnerType||'retailer'], createdAt: new Date()
      })
      await audit(db, user, 'register_b2b', { partnerType: body.partnerType })
      return j({ ok: true, user: cleanOne(user), requiresKyc: kycRequired, registrationFee: user.registrationFee })
    }

    // ===== INSURANCE ADVISOR APPLICATION (lead only, no policy sale) =====
    if (route === '/public/insurance-application' && method === 'POST') {
      const body = await request.json()
      const ins = await db.collection('settings').findOne({ key: 'insurance' })
      if (ins?.value?.requireConsent && !body.consentAccepted) {
        return j({ error: 'You must accept the Insurance Disclaimer before submitting.' }, 400)
      }
      if (!body.name || !body.mobile) return j({ error: 'Name & mobile required' }, 400)
      const partners = ins?.value?.partners || []
      const partner = partners.find(p => p.id === body.partnerId) || null
      const application = {
        id: uuidv4(),
        name: body.name,
        mobile: body.mobile,
        email: body.email || '',
        pan: body.pan || '',
        aadhaar: body.aadhaar || '',
        highSchoolMarksheet: body.highSchoolMarksheet || '',
        photo: body.photo || '',
        liveSelfie: body.liveSelfie || '',
        address: body.address || '',
        state: body.state || '',
        city: body.city || '',
        pincode: body.pincode || '',
        partnerId: partner?.id || null,
        partnerName: partner?.name || '',
        partnerCode: partner?.code || '',
        consentAccepted: !!body.consentAccepted,
        consentText: ins?.value?.disclaimer || '',
        consentTimestamp: body.consentAccepted ? new Date() : null,
        status: 'submitted',
        source: body.source || 'website',
        createdAt: new Date()
      }
      await db.collection('insuranceApplications').insertOne(application)
      const savedApp = cleanOne(application)
      // Mirror as a lead
      await db.collection('leads').insertOne({
        id: uuidv4(), name: application.name, mobile: application.mobile, email: application.email, city: application.city, state: application.state,
        serviceInterest: 'Insurance Advisor Registration ('+(partner?.name||'Any')+')',
        source: 'insurance_application', status:'new',
        tags:['insurance_advisor', partner?.code || 'unassigned'],
        insuranceApplicationId: application.id,
        createdAt: new Date()
      })
      return j({ ok: true, application: savedApp, note: 'Your details have been received. The insurance partner will complete KYC, training, exam, activation & commission setup directly.' })
    }
    if (route === '/public/insurance-config' && method === 'GET') {
      const ins = await db.collection('settings').findOne({ key: 'insurance' })
      return j(ins?.value || {})
    }
    if (route === '/public/platform' && method === 'GET') {
      const plat = await db.collection('settings').findOne({ key: 'platform' })
      // Only expose safe/public fields
      const v = plat?.value || {}
      return j({ b2bRegistrationEnabled: v.b2bRegistrationEnabled !== false, b2cRegistrationEnabled: v.b2cRegistrationEnabled !== false, b2bRegistrationFee: v.b2bRegistrationFee || {}, allowB2BSelfSignup: v.allowB2BSelfSignup !== false, allowB2CSelfSignup: v.allowB2CSelfSignup !== false })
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
      '/facebook-logs': 'facebookLeadLogs',
      '/insurance-applications': 'insuranceApplications'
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
