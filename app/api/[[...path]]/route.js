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

// ===== AES-256-CBC Encryption (backend only) =====
function getMasterKey() {
  const k = process.env.DHANGRO_MASTER_KEY || ''
  // ensure 64 hex chars = 32 bytes
  return Buffer.from((k + '0'.repeat(64)).slice(0, 64), 'hex')
}
function aesEncrypt(plaintext) {
  if (plaintext === undefined || plaintext === null || plaintext === '') return ''
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', getMasterKey(), iv)
  const enc = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()])
  return `enc:${iv.toString('base64')}:${enc.toString('base64')}`
}
function aesDecrypt(payload) {
  try {
    if (!payload || typeof payload !== 'string' || !payload.startsWith('enc:')) return payload
    const [, ivB64, ctB64] = payload.split(':')
    const iv = Buffer.from(ivB64, 'base64')
    const decipher = crypto.createDecipheriv('aes-256-cbc', getMasterKey(), iv)
    const dec = Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64')), decipher.final()])
    return dec.toString('utf8')
  } catch { return '' }
}
// GroMo per-field encryption with returned IV (spec requires IV in payload)
function aesEncryptWithIv(plaintext) {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', getMasterKey(), iv)
  const enc = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()])
  return { data: enc.toString('base64'), iv: iv.toString('base64') }
}
function maskSecret(val, keep = 4) {
  if (!val) return ''
  const v = String(val)
  if (v.startsWith('enc:')) return '••••••••••••' // encrypted at rest, never re-shown
  if (v.length <= keep) return '•'.repeat(v.length)
  return '•'.repeat(Math.max(4, v.length - keep)) + v.slice(-keep)
}

// ===== Aadhaar mask (server-side) =====
function maskAadhaar(a) {
  const digits = String(a||'').replace(/\D/g,'')
  if (digits.length < 4) return ''
  return 'XXXX-XXXX-' + digits.slice(-4)
}

// ===== Eko v3 helpers =====
function generateEkoSecretKey(authenticatorKey) {
  const ts = String(Date.now())
  try {
    // Standard Eko signing: HMAC-SHA256(authKey, timestamp) base64 encoded
    const keyBuf = /^[A-Za-z0-9+/=]+$/.test(authenticatorKey) && authenticatorKey.length > 20 ? Buffer.from(authenticatorKey, 'base64') : Buffer.from(authenticatorKey, 'utf8')
    const hmac = crypto.createHmac('sha256', keyBuf)
    hmac.update(ts)
    return { secretKey: hmac.digest('base64'), secretKeyTimestamp: ts }
  } catch {
    return { secretKey: '', secretKeyTimestamp: ts, error: 'invalid_auth_key' }
  }
}
function buildEkoHeaders({ developerKey, secretKey, secretKeyTimestamp }) {
  return {
    'developer_key': developerKey || '',
    'secret-key': secretKey || '',
    'secret-key-timestamp': secretKeyTimestamp || String(Date.now()),
    'Content-Type': 'application/x-www-form-urlencoded'
  }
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

  // ===== Seed Software Items (v2 - Dhangro's own products only) =====
  const swCol = db.collection('softwareItems')
  const swSeedVer = await setCol.findOne({ key: '__softwareSeedVer' })
  if (!swSeedVer || swSeedVer.value !== 'v2') {
    // Drop old seeded rows (only ones matching old default slugs). Keep any user-uploaded ones.
    const oldSlugs = ['billing-software','tally-utility','taxation-suite','retail-pos','crm-software']
    await swCol.deleteMany({ slug: { $in: oldSlugs } })
    const now = new Date()
    await swCol.insertMany([
      { id: uuidv4(), name: 'Ledgra – Billing Software', slug: 'ledgra-billing', description: 'GST-ready billing & inventory software by Dhangro. Fast invoicing, e-Invoice, e-Way Bill, multi-user cloud access.', category: 'billing', version: '3.0.0', size: '48 MB', platform: 'Windows / Web / Android', iconUrl: '💼', coverUrl: '', downloadUrl: '', price: 4999, isFree: false, active: true, order: 1, features: ['GST + Non-GST Invoicing','e-Invoice + e-Way Bill','Inventory & Stock','Barcode / QR Support','Multi-user Cloud','WhatsApp Bill Share'], createdAt: now },
      { id: uuidv4(), name: 'Project Report / DPR Software', slug: 'dpr-software', description: 'Auto-generate Detailed Project Reports (DPR) for MSME/PMEGP/Mudra/Stand-up India loans. Bank-ready format.', category: 'reporting', version: '2.2.0', size: '32 MB', platform: 'Windows / Web', iconUrl: '📈', coverUrl: '', downloadUrl: '', price: 3999, isFree: false, active: true, order: 2, features: ['MSME / PMEGP / Mudra','Bank-ready Format','Auto Financial Projections','5-Year P&L / BS / Cash Flow','Editable Word/PDF Output'], createdAt: now },
      { id: uuidv4(), name: 'Balance Sheet Software', slug: 'balance-sheet-software', description: 'Prepare balance sheet, profit & loss and computation of income easily. Schedule III compliant.', category: 'accounting', version: '2.5.0', size: '38 MB', platform: 'Windows / Web', iconUrl: '📒', coverUrl: '', downloadUrl: '', price: 3499, isFree: false, active: true, order: 3, features: ['Schedule III Compliant','P&L + BS + Notes','Multi-year Comparison','Auto Ratios','Excel / PDF Export'], createdAt: now },
      { id: uuidv4(), name: 'CMA Software', slug: 'cma-software', description: 'CMA data preparation for banks – working capital assessment, fund flow, MPBF calculation.', category: 'reporting', version: '2.1.0', size: '28 MB', platform: 'Windows / Web', iconUrl: '📊', coverUrl: '', downloadUrl: '', price: 4499, isFree: false, active: true, order: 4, features: ['Working Capital Assessment','MPBF Calculation','Fund Flow / Cash Flow','5-Year Projections','Bank Format Ready'], createdAt: now }
    ])
    await setCol.updateOne({ key: '__softwareSeedVer' }, { $set: { key: '__softwareSeedVer', value: 'v2', updatedAt: new Date() } }, { upsert: true })
  }

  // ===== Seed Academy Items (v2 - only portal training videos) =====
  const acCol = db.collection('academyItems')
  const acSeedVer = await setCol.findOne({ key: '__academySeedVer' })
  if (!acSeedVer || acSeedVer.value !== 'v2') {
    const oldSlugs = ['advisor-onboarding','sell-personal-loans','gst-filing-course','insurance-blueprint','product-handbook','digital-marketing']
    await acCol.deleteMany({ slug: { $in: oldSlugs } })
    const now = new Date()
    await acCol.insertMany([
      { id: uuidv4(), title: 'Portal Walkthrough – Super Admin Panel', slug: 'portal-walkthrough-admin', description: 'Complete tour of the Dhangro Super Admin panel – dashboard, services, categories, menus, roles, settings.', contentType: 'video', category: 'portal', level: 'Beginner', duration: '15 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 1, tags: ['portal','admin','walkthrough'], createdAt: now },
      { id: uuidv4(), title: 'How to Create a Whitelabel Partner', slug: 'create-whitelabel', description: 'Step-by-step: Add a whitelabel partner, upload their logo, set custom domain, allocate services, and go live.', contentType: 'video', category: 'whitelabel', level: 'Beginner', duration: '12 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 2, tags: ['whitelabel','onboarding'], createdAt: now },
      { id: uuidv4(), title: 'How to Onboard a Distributor', slug: 'onboard-distributor', description: 'Create distributor, assign region, set commission slabs, link retailers and manage wallet.', contentType: 'video', category: 'distributor', level: 'Beginner', duration: '10 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 3, tags: ['distributor','onboarding'], createdAt: now },
      { id: uuidv4(), title: 'How to Onboard a Retailer / Advisor', slug: 'onboard-retailer', description: 'Retailer/Advisor registration, KYC, service activation, first transaction and commission flow.', contentType: 'video', category: 'retailer', level: 'Beginner', duration: '9 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 4, tags: ['retailer','advisor'], createdAt: now },
      { id: uuidv4(), title: 'Managing Services & Categories', slug: 'manage-services', description: 'Add / edit / hide services, set B2B vs B2C visibility, pricing and commission on the portal.', contentType: 'video', category: 'portal', level: 'Beginner', duration: '11 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 5, tags: ['services','portal'], createdAt: now },
      { id: uuidv4(), title: 'Leads, Webinar & Facebook Integration', slug: 'leads-webinar-fb', description: 'How Facebook lead webhook, auto webinar registration and follow-up templates work.', contentType: 'video', category: 'portal', level: 'Intermediate', duration: '14 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 6, tags: ['leads','webinar','facebook'], createdAt: now },
      { id: uuidv4(), title: 'Accounting, Invoices & Tally XML Export', slug: 'accounting-tally', description: 'Ledgers, wallet flow, generate invoices/agreements and export Tally XML from the portal.', contentType: 'video', category: 'portal', level: 'Intermediate', duration: '13 min', videoUrl: '', thumbnailUrl: '', resourceUrl: '', instructor: 'Team Dhangro', price: 0, isFree: true, active: true, order: 7, tags: ['accounting','tally','invoices'], createdAt: now }
    ])
    await setCol.updateOne({ key: '__academySeedVer' }, { $set: { key: '__academySeedVer', value: 'v2', updatedAt: new Date() } }, { upsert: true })
  }

  // ===== Seed Partner Plans (Whitelabel / Distributor / Retailer) =====
  const ppCol = db.collection('partnerPlans')
  if (await ppCol.countDocuments() === 0) {
    const now = new Date()
    await ppCol.insertMany([
      { id: uuidv4(), tier: 'retailer', name: 'Retailer / Advisor', tagline: 'Start earning from day one', investment: 999, currency: 'INR', period: 'One-time', color: '#10b981', icon: '🧑‍💼', order: 1, active: true, popular: false, features: ['Personal Dhangro Retailer Panel','Own wallet with instant commissions','All services (Fintech, Loans, Insurance, Taxation)','Leads dashboard + CRM','WhatsApp / SMS bulk share','Training videos + 24×7 support','Digital ID card & certificate'], benefits: ['0% joining fee for first 1000 partners*','Instant credit on every transaction','Zero infrastructure required','Work from anywhere'], createdAt: now },
      { id: uuidv4(), tier: 'distributor', name: 'Distributor / Master Advisor', tagline: 'Build a team, multiply income', investment: 4999, currency: 'INR', period: 'One-time', color: '#3b82f6', icon: '👥', order: 2, active: true, popular: true, features: ['Everything in Retailer','Onboard unlimited retailers under you','Multi-level commission override','Territory / pincode allocation','Distributor CRM + team analytics','Monthly performance bonuses','Priority phone + WhatsApp support'], benefits: ['Passive income from retailer network','Exclusive regional rights','Marketing collaterals included','Dedicated relationship manager'], createdAt: now },
      { id: uuidv4(), tier: 'whitelabel', name: 'Whitelabel Partner', tagline: 'Your own brand, our engine', investment: 24999, currency: 'INR', period: 'One-time', color: '#8b5cf6', icon: '🏢', order: 3, active: true, popular: false, features: ['Everything in Distributor','Own domain + logo + brand colours','Full custom mobile PWA','White-labeled invoices, receipts, mobile app','Bulk onboard distributors & retailers','Own pricing, own commissions','Dedicated tech + relationship team'], benefits: ['Complete SaaS platform ownership','No Dhangro branding anywhere','White-label API access','Business-in-a-box – ready in 48 hours'], createdAt: now }
    ])
  }

  // ===== Seed Testimonials =====
  const tCol = db.collection('testimonials')
  if (await tCol.countDocuments() === 0) {
    const now = new Date()
    await tCol.insertMany([
      { id: uuidv4(), name: 'Rajesh Kumar', role: 'Retailer', city: 'Lucknow, UP', rating: 5, quote: 'Dhangro portal joined karne ke baad meri monthly income 25,000 se badh kar 68,000 ho gayi. Sab kuch ek jagah – loans, insurance, billing software, sab.', avatarUrl: 'https://ui-avatars.com/api/?name=Rajesh+Kumar&background=1d4ed8&color=fff&size=128', order: 1, active: true, createdAt: now },
      { id: uuidv4(), name: 'CA Priya Sharma', role: 'Distributor', city: 'Jaipur, RJ', rating: 5, quote: 'Ledgra billing aur CMA software ne mere clients ka time bacha diya. Dhangro CRM se leads follow-up bilkul automatic hai. Highly recommended.', avatarUrl: 'https://ui-avatars.com/api/?name=Priya+Sharma&background=10b981&color=fff&size=128', order: 2, active: true, createdAt: now },
      { id: uuidv4(), name: 'Sanjay Verma', role: 'Whitelabel Partner', city: 'Bhopal, MP', rating: 5, quote: 'Apna brand launch karne ka sapna Dhangro whitelabel ne 3 din me sach kar diya. Custom domain, logo, mobile app – sab ready. Team support outstanding hai.', avatarUrl: 'https://ui-avatars.com/api/?name=Sanjay+Verma&background=f97316&color=fff&size=128', order: 3, active: true, createdAt: now },
      { id: uuidv4(), name: 'Anita Patil', role: 'Retailer / Advisor', city: 'Nashik, MH', rating: 5, quote: 'Retail POS aur DPR software ne mere kirana ke saath consultancy business shuru karwa diya. Aaj main personal loans bhi karta hoon. Thanks Dhangro!', avatarUrl: 'https://ui-avatars.com/api/?name=Anita+Patil&background=ec4899&color=fff&size=128', order: 4, active: true, createdAt: now },
      { id: uuidv4(), name: 'Vikram Singh', role: 'Distributor', city: 'Kanpur, UP', rating: 5, quote: 'Team ke saath 42 retailers onboard kiye. Har mahine ka override commission auto-credit ho jata hai. Portal reports se sab kuch transparent hai.', avatarUrl: 'https://ui-avatars.com/api/?name=Vikram+Singh&background=6366f1&color=fff&size=128', order: 5, active: true, createdAt: now },
      { id: uuidv4(), name: 'CA Mohammed Idris', role: 'Chartered Accountant', city: 'Hyderabad, TS', rating: 5, quote: 'Balance sheet + CMA software combo bank-ready DPR banata hai 15 minute me. Mera loan processing time 70% kam ho gaya. Ledgra billing bhi excellent hai.', avatarUrl: 'https://ui-avatars.com/api/?name=Mohammed+Idris&background=059669&color=fff&size=128', order: 6, active: true, createdAt: now }
    ])
  }

  // ===== Seed Policy Pages (Disclaimer, Refund, Privacy, Terms) =====
  const pgCol = db.collection('pages')
  const policySlugs = ['disclaimer','refund-policy','privacy-policy','terms-conditions']
  for (const slug of policySlugs) {
    if (!(await pgCol.findOne({ slug }))) {
      const meta = {
        'disclaimer': { title:'Disclaimer', icon:'⚠️', content:`<h2>Disclaimer</h2>
<p>The information contained on Dhangro (operated by <b>Lakshya Tax Consultancy Services India Private Limited</b>) is for general information purposes only. While we endeavour to keep the information up to date and correct, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability or availability of the website or the information, products, services or related graphics contained on the website for any purpose.</p>
<h3>Financial Services</h3>
<ul>
<li>All loan, insurance, taxation and fintech services facilitated on this platform are subject to approval from respective partner institutions (banks, NBFCs, insurance companies) and Government regulations.</li>
<li>Dhangro acts as a technology aggregator / referral platform and does not itself lend money, underwrite insurance or provide legal / tax advice.</li>
<li>Interest rates, processing fees, commission slabs and terms are indicative and can change at the discretion of the underlying partner without prior notice.</li>
</ul>
<h3>Software Products</h3>
<p>All software products (Ledgra, Balance Sheet, CMA, DPR etc.) are proprietary tools developed by Dhangro. Output generated by these tools should be independently verified by a qualified professional before submission to banks or statutory authorities.</p>
<h3>Partnership</h3>
<p>Whitelabel / Distributor / Retailer income figures shown on the website are illustrative examples based on top-performing partners. Actual earnings depend on individual effort, market conditions and compliance with our operating guidelines. No guaranteed income is promised.</p>
<h3>External Links</h3>
<p>Through this website you may be able to link to other websites which are not under our control. We have no control over the nature, content and availability of those sites.</p>
<p><b>Last updated:</b> ${new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })}</p>` },
        'refund-policy': { title:'Refund Policy', icon:'💰', content:`<h2>Refund & Cancellation Policy</h2>
<p>Dhangro is committed to providing a fair experience to all its Retailer, Distributor and Whitelabel partners. This policy explains when and how refunds are processed.</p>
<h3>1. Partner Registration Fee</h3>
<ul>
<li><b>7-Day Money-Back Guarantee</b> – If you have not used any transactional service (fintech / loan / insurance lead push) and have not onboarded any sub-partner, you may request a full refund within 7 days of registration.</li>
<li>Refund is processed within <b>7-10 working days</b> to the original payment source (UPI / Bank / Card).</li>
<li><b>Non-refundable</b> after 7 days OR once you have initiated any transaction OR onboarded any downline partner.</li>
<li>GST (18%) paid on the registration fee is <b>non-refundable</b> as it is directly deposited with the Government.</li>
</ul>
<h3>2. Software Purchases (Ledgra, DPR, CMA, Balance Sheet)</h3>
<ul>
<li>Being downloadable digital products, software licences are <b>non-refundable</b> once activated / downloaded.</li>
<li>In case of major technical defect that our team cannot resolve within 15 days of purchase, a full refund will be initiated.</li>
</ul>
<h3>3. Wallet Recharge</h3>
<ul>
<li>Wallet top-ups are refundable only if the amount has not been used for any transaction.</li>
<li>Wallet refund is processed in <b>10-15 working days</b> after deducting applicable payment-gateway charges.</li>
</ul>
<h3>4. How to Request a Refund</h3>
<ol>
<li>Email us at <b>support@dhangro.com</b> with your Registration ID / Order ID and reason.</li>
<li>Our team will respond within 48 working hours.</li>
<li>Approved refunds are credited to the original payment method.</li>
</ol>
<p><b>Last updated:</b> ${new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })}</p>` },
        'privacy-policy': { title:'Privacy Policy', icon:'🔒', content:`<h2>Privacy Policy</h2>
<p>Dhangro (operated by Lakshya Tax Consultancy Services India Private Limited) values the trust of its users and is committed to protecting personal information collected through this platform.</p>
<h3>1. Information We Collect</h3>
<ul>
<li><b>Identity & Contact:</b> Name, mobile, email, address, PAN, Aadhaar (for KYC), date of birth.</li>
<li><b>Financial:</b> Bank details, UPI ID, GSTIN, credit history (only when required for a loan or fintech service).</li>
<li><b>Usage:</b> IP address, device information, pages visited, clickstream, cookies.</li>
</ul>
<h3>2. How We Use Your Data</h3>
<ul>
<li>To provide the requested service (loan matching, insurance lead, fintech transaction, taxation filing).</li>
<li>To verify your identity as per KYC / AML norms of RBI, IRDAI and Government of India.</li>
<li>To send transactional and marketing communication (WhatsApp / SMS / Email). You may opt-out anytime by writing to support@dhangro.com.</li>
<li>For internal analytics, fraud detection and platform improvement.</li>
</ul>
<h3>3. Data Sharing</h3>
<p>We share your data only with:</p>
<ul>
<li><b>Regulated partners</b> (banks, NBFCs, insurance companies, fintech aggregators) to fulfill the service you requested.</li>
<li><b>Government / regulators</b> when legally required.</li>
<li><b>Technology sub-processors</b> (cloud hosting, WhatsApp API, payment gateway) under strict confidentiality agreements.</li>
</ul>
<p>We <b>do not sell</b> your personal data.</p>
<h3>4. Data Security</h3>
<p>All sensitive data (Aadhaar, credentials, API keys) is encrypted at rest using AES-256 and in transit via TLS 1.2+. Access is restricted on a need-to-know basis with audit logs.</p>
<h3>5. Your Rights</h3>
<ul>
<li>Right to access, correct or delete your personal data.</li>
<li>Right to withdraw consent (may affect service availability).</li>
<li>Right to data portability.</li>
<li>Right to complain to the Data Protection Officer at <b>dpo@dhangro.com</b>.</li>
</ul>
<h3>6. Cookies</h3>
<p>We use cookies to remember your session and preferences. You can disable cookies in your browser, though some features may not work correctly.</p>
<h3>7. Retention</h3>
<p>We retain your data as long as your account is active and as required under applicable laws (typically 7 years for financial records).</p>
<p><b>Last updated:</b> ${new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })}</p>` },
        'terms-conditions': { title:'Terms & Conditions', icon:'📄', content:`<h2>Terms & Conditions</h2>
<p>By using Dhangro platform you agree to these Terms. Please read them carefully.</p>
<h3>1. Eligibility</h3>
<p>You must be 18+ years old and a resident of India to use this platform.</p>
<h3>2. Account & KYC</h3>
<p>You are responsible for keeping your login credentials safe. KYC documents must be genuine and valid; false submission may lead to permanent suspension.</p>
<h3>3. Commissions & Payouts</h3>
<p>Commission rates are shown on your partner dashboard and are subject to change. Payouts are processed after TDS deduction as per Income Tax Act.</p>
<h3>4. Prohibited Use</h3>
<ul>
<li>No fraudulent / dummy leads.</li>
<li>No unauthorised sharing of platform screens / API endpoints.</li>
<li>No use of platform for money laundering / illegal activities.</li>
</ul>
<h3>5. Termination</h3>
<p>Dhangro reserves the right to suspend or terminate any account violating these terms. Refund policy will apply as per the Refund Policy page.</p>
<h3>6. Governing Law</h3>
<p>These terms are governed by laws of India. Courts of Lucknow, Uttar Pradesh shall have exclusive jurisdiction.</p>
<p><b>Last updated:</b> ${new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })}</p>` }
      }
      const m = meta[slug]
      await pgCol.insertOne({ id: uuidv4(), slug, title: m.title, icon: m.icon, content: m.content, isPolicy: true, active: true, order: policySlugs.indexOf(slug)+1, createdAt: new Date() })
    }
  }

  // ===== Seed Contact Settings =====
  if (!(await setCol.findOne({ key: 'contact' }))) {
    await setCol.insertOne({ id: uuidv4(), key: 'contact', value: {
      companyName: 'Lakshya Tax Consultancy Services India Private Limited',
      brand: 'Dhangro',
      addressLine1: 'Corporate Office',
      addressLine2: 'Lucknow, Uttar Pradesh, India',
      city: 'Lucknow', state: 'Uttar Pradesh', pincode: '226001', country: 'India',
      phone: '+91 90000 00000', altPhone: '', email: 'support@dhangro.com', supportEmail: 'help@dhangro.com',
      whatsapp: '+91 90000 00000',
      mapLat: 26.8467, mapLng: 80.9462, mapZoom: 14,
      workingHours: 'Mon – Sat • 10 AM – 7 PM',
      social: { facebook:'', instagram:'', youtube:'', linkedin:'', twitter:'' }
    }, createdAt: new Date() })
  }

  // ===== Seed Upcoming Webinar Google Meet Setting =====
  if (!(await setCol.findOne({ key: 'upcomingWebinar' }))) {
    const meetIn3Days = new Date(); meetIn3Days.setDate(meetIn3Days.getDate() + 3)
    await setCol.insertOne({ id: uuidv4(), key: 'upcomingWebinar', value: {
      enabled: true,
      title: 'Dhangro Partnership – Live Business Opportunity',
      subtitle: 'Zero to ₹1 Lakh/month: Retailer, Distributor & Whitelabel model explained',
      dateTime: meetIn3Days.toISOString(),
      duration: 60,
      language: 'Hindi + English',
      speaker: 'Team Dhangro',
      meetLink: '',
      meetPlatform: 'Google Meet',
      seats: 100,
      seatsFilled: 62,
      benefits: ['Live Q&A with founders','Exclusive early-bird partner offer','Free access to portal demo','Certificate of participation']
    }, createdAt: new Date() })
  }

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

  // ===== Step 3: GroMo/IndiaSales + Loan Offer + Loan Products (idempotent v4) =====
  const s3 = await db.collection('settings').findOne({ key: 'step3Version' })
  if (!s3 || s3.value !== 1) {
    // GroMo credential vault (all sensitive fields encrypted at rest)
    const gromo = {
      environment: 'staging', // 'production' | 'staging'
      organisationApiKey: '', // aesEncrypt on save
      encryptionKey: '',       // aesEncrypt on save (this is GroMo's key, not ours)
      baseUrlProduction: 'https://api.indiasales.club/api/v1',
      baseUrlStaging: 'https://agency-api-stg.gromo.in/api/v1',
      transferTokenBaseProduction: 'https://api.indiasales.club',
      transferTokenBaseStaging: 'https://agency-api-stg.gromo.in',
      personalOfferLink: '',
      webhookSecret: '',
      defaultReportingTo: '',
      testMode: true
    }
    await db.collection('settings').updateOne({ key:'gromo' }, { $set:{ key:'gromo', value: gromo, updatedAt:new Date() } }, { upsert:true })

    // Loan offer public config
    const loanOffer = {
      enabled: true,
      title: 'Check Best Loan Offer',
      buttonText: 'Check Your Best Loan Offer',
      description: 'Fill your details in 60 seconds & get eligible personal loan offers from 25+ banks & NBFCs.',
      url: 'https://gromoref.com/dhangro', // Super Admin will replace
      openInNewTab: true,
      showOnHomepage: true,
      showOnLoanPage: true,
      showToB2B: true,
      showToB2C: true,
      buttonColor: 'gradient-emerald-orange',
      disclaimer: 'Loan approval, sanction, disbursal & terms are decided by the respective lender. Dhangro is a technology partner facilitating lead capture and offer discovery.'
    }
    await db.collection('settings').updateOne({ key:'loanOffer' }, { $set:{ key:'loanOffer', value: loanOffer, updatedAt:new Date() } }, { upsert:true })

    // Loan products with commission structure
    if (await db.collection('loanProducts').countDocuments() === 0) {
      const products = [
        { name:'Personal Loan', code:'PL', productType:'loan', commissionType:'percent', commissionValue:2.25, minAmount:10000, maxAmount:2500000, active:true },
        { name:'Credit Card', code:'CC', productType:'card', commissionType:'flat', commissionValue:2000, active:true },
        { name:'Business Loan', code:'BL', productType:'loan', commissionType:'percent', commissionValue:2.0, minAmount:50000, maxAmount:5000000, active:true },
        { name:'Home Loan', code:'HL', productType:'loan', commissionType:'percent', commissionValue:0.5, minAmount:500000, maxAmount:100000000, active:true },
        { name:'Loan Against Property', code:'LAP', productType:'loan', commissionType:'percent', commissionValue:1.0, active:true },
        { name:'Vehicle Loan', code:'VL', productType:'loan', commissionType:'percent', commissionValue:1.0, active:true },
        { name:'Gold Loan', code:'GL', productType:'loan', commissionType:'percent', commissionValue:0.75, active:true },
        { name:'Demat Account', code:'DEMAT', productType:'account', commissionType:'flat', commissionValue:400, active:true },
        { name:'Savings Account', code:'SA', productType:'account', commissionType:'flat', commissionValue:200, active:true }
      ]
      await db.collection('loanProducts').insertMany(products.map(p => ({
        id: uuidv4(), ...p,
        commissionSlabs: [], // for slab-based products
        roleSplit: { retailer: 60, distributor: 25, whitelabel: 15 }, // percent split of commission
        b2cVisible: false,
        b2bVisible: true,
        provider: 'gromo',
        createdAt: new Date()
      })))
    }
    await db.collection('loanProducts').createIndex({ code: 1 }).catch(()=>{})
    await db.collection('loanLeads').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('gromoLogs').createIndex({ createdAt: -1 }).catch(()=>{})

    await db.collection('settings').updateOne({ key:'step3Version' }, { $set:{ key:'step3Version', value: 1, updatedAt:new Date() } }, { upsert:true })
  }

  // ===== Step 4: Accounting ledger + Tally mapping + Invoice + Agreements (v1) =====
  const s4 = await db.collection('settings').findOne({ key: 'step4Version' })
  if (!s4 || s4.value !== 1) {
    // Tally ledger mapping - all editable by Super Admin
    const tally = {
      companyName: 'Dhangro',
      gstin: '',
      pan: '',
      state: 'Uttarakhand',
      exportFormat: 'tally-prime',
      ledgers: {
        service_income: 'Service Income',
        taxation_income: 'Taxation Income',
        software_income: 'Software Sales',
        registration_fee: 'Registration Fee Income',
        subscription_income: 'Subscription Income',
        commission_expense: 'Commission Expense',
        commission_payable: 'Commission Payable',
        wallet_liability: 'Wallet Liability',
        razorpay_bank: 'Razorpay Bank Account',
        cash: 'Cash-in-Hand',
        upi: 'UPI Suspense',
        gst_output_cgst: 'Output CGST',
        gst_output_sgst: 'Output SGST',
        gst_output_igst: 'Output IGST',
        tds_receivable: 'TDS Receivable',
        round_off: 'Round Off',
        refund: 'Refunds & Reversals',
        aeps_wallet: 'AEPS Wallet',
        dmt_wallet: 'DMT Wallet',
        insurance_lead: 'Insurance Lead Income',
        loan_lead_commission: 'Loan Lead Commission'
      }
    }
    await db.collection('settings').updateOne({ key:'tally' }, { $set:{ key:'tally', value: tally, updatedAt:new Date() } }, { upsert:true })

    // Invoice / Company defaults
    const invoiceCfg = {
      companyName: 'Dhangro',
      brand: 'Dhangro',
      logo: 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png',
      address: 'Bazpur, Udham Singh Nagar, Uttarakhand - 262401',
      email: 'info@dhangro.com',
      mobile: '9917755860',
      gstin: '',
      pan: '',
      state: 'Uttarakhand',
      prefix: 'DHNGRO/',
      startFrom: 1,
      resetYearly: true,
      terms: '1. Payment due within 7 days.\n2. All disputes subject to Bazpur jurisdiction.\n3. Service once delivered is non-refundable except as per refund policy.',
      footerNote: 'Powered by Dhangro Platform \u2022 Lakshya Tax Consultancy Services India Private Limited',
      signatoryName: 'Authorized Signatory',
      signatureImage: '',
      showQr: true,
      upiId: '',
      cgstPct: 9, sgstPct: 9, igstPct: 18
    }
    await db.collection('settings').updateOne({ key:'invoice' }, { $set:{ key:'invoice', value: invoiceCfg, updatedAt:new Date() } }, { upsert:true })

    // Seed agreement templates
    if (await db.collection('agreementTemplates').countDocuments() === 0) {
      const tmpls = [
        { name:'Retailer / Advisor Agreement', slug:'retailer_agreement', body:'<h1 style="text-align:center">Retailer / Advisor Agreement</h1><p>This Agreement is entered into on <b>{{date}}</b> between <b>{{brand_name}}</b> (Dhangro), a service of {{company_name}}, and <b>{{name}}</b> (Mobile: {{mobile}}, Email: {{email}}, PAN: {{pan}}), hereafter referred to as the "Advisor".</p><h3>1. Scope</h3><p>The Advisor is authorised to promote and facilitate the services of Dhangro strictly within legal and regulatory boundaries applicable to each service category.</p><h3>2. Commission</h3><p>Commission of <b>{{commission}}</b> will be paid as per the applicable grid, subject to lender / partner confirmation and successful disbursal.</p><h3>3. Fee</h3><p>A one-time registration fee of <b>\u20b9{{fee}}</b> is applicable.</p><h3>4. Compliance</h3><p>The Advisor shall follow all applicable KYC, AML and data-privacy norms and shall not represent Dhangro as an insurance broker or lender.</p><h3>5. Termination</h3><p>Either party may terminate this agreement with 30 days written notice. Any pending commissions will be settled as per platform rules.</p><br/><table style="width:100%"><tr><td>_____________________<br/>{{signature}} (Advisor)</td><td style="text-align:right">_____________________<br/>Authorised Signatory (Dhangro)</td></tr></table>' },
        { name:'Distributor Agreement', slug:'distributor_agreement', body:'<h1 style="text-align:center">Distributor Agreement</h1><p>Between <b>{{company_name}}</b> and <b>{{name}}</b> (Distributor) on <b>{{date}}</b>. Distributor shall onboard retailers and receive commission of <b>{{commission}}</b> subject to the platform commission grid.</p><p>Domain: {{domain}} \u2022 Brand: {{brand_name}} \u2022 GSTIN: {{gst}}</p><p><i>Signed: {{signature}}</i></p>' },
        { name:'Whitelabel Agreement', slug:'whitelabel_agreement', body:'<h1 style="text-align:center">Whitelabel Agreement</h1><p>Between <b>{{company_name}}</b> (Licensor) and <b>{{name}}</b> (Licensee) on <b>{{date}}</b>. Licensee will operate the platform on <b>{{domain}}</b> under brand <b>{{brand_name}}</b>. One-time fee: \u20b9{{fee}}.</p>' },
        { name:'Insurance Advisor Declaration', slug:'insurance_declaration', body:'<h2>Insurance Declaration</h2><p>{{name}} (PAN: {{pan}}, Mobile: {{mobile}}) hereby declares that Dhangro is only a technology platform for facilitating insurance advisor registration leads. Dhangro is not an insurance broker, intermediary, or issuer. All commission, activation and regulatory obligations are with the respective insurance company.</p><p>Date: {{date}} \u2022 Signed: {{signature}}</p>' },
        { name:'KYC Consent', slug:'kyc_consent', body:'<h2>KYC Consent</h2><p>I, {{name}} ({{mobile}}), give my consent to Dhangro to collect, store and use my KYC documents (PAN, Aadhaar, photograph, live selfie) solely for onboarding & compliance purposes. Date: {{date}}.</p>' },
        { name:'Terms & Conditions', slug:'terms', body:'<h1>Terms & Conditions</h1><p>These terms govern the use of {{brand_name}} platform operated by {{company_name}}. By using this platform, users agree to comply with all applicable laws and platform rules.</p>' },
        { name:'Privacy Policy', slug:'privacy', body:'<h1>Privacy Policy</h1><p>{{company_name}} respects your privacy. Personal information collected is used only for providing services and improving user experience. We do not sell your data.</p>' },
        { name:'Refund Policy', slug:'refund', body:'<h1>Refund Policy</h1><p>Refunds for taxation & software services are considered case-by-case. Services once initiated / files submitted to authorities are non-refundable. Please contact {{email}} for refund requests.</p>' }
      ]
      await db.collection('agreementTemplates').insertMany(tmpls.map(t => ({ id: uuidv4(), ...t, active: true, createdAt: new Date() })))
    }

    // Ledger indexes
    await db.collection('ledger').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('ledger').createIndex({ userId: 1, createdAt: -1 }).catch(()=>{})
    await db.collection('ledger').createIndex({ voucherType: 1, createdAt: -1 }).catch(()=>{})
    await db.collection('invoices').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('invoices').createIndex({ invoiceNo: 1 }, { unique: true }).catch(()=>{})
    await db.collection('agreements').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('notifications').createIndex({ createdAt: -1, userId: 1 }).catch(()=>{})
    await db.collection('tasks').createIndex({ createdAt: -1, assignedTo: 1, status: 1 }).catch(()=>{})

    await db.collection('settings').updateOne({ key:'step4Version' }, { $set:{ key:'step4Version', value: 1, updatedAt:new Date() } }, { upsert:true })
  }

  // ===== Step 5: Eko v3 + DSC + WhatsApp (v1, idempotent) =====
  const s5 = await db.collection('settings').findOne({ key: 'step5Version' })
  if (!s5 || s5.value !== 1) {
    // Eko credential vault + service toggles
    const eko = {
      environment: 'staging',
      productionBaseUrl: 'https://api.eko.in:25002/ekoicici',
      stagingBaseUrl: 'https://staging.eko.in/ekoicici',
      developerKey: '',
      initiatorId: '',
      authenticatorKey: '',
      secretKeyMode: 'auto',
      callbackSecret: '',
      webhookUrl: '',
      ipWhitelistStatus: 'not_configured',
      portStatus: 'not_verified',
      services: {
        aeps: false,
        dmt: false,
        aadhaar_pay: false,
        micro_atm: false,
        bbps: false,
        recharge: false,
        pan_verify: false,
        account_verify: false,
        balance_inquiry: false,
        settlement: false
      },
      dailyAuthRequired: true,
      lastAuthAt: null,
      aadhaarRetentionHours: 24,
      testMode: true
    }
    await db.collection('settings').updateOne({ key:'eko' }, { $set:{ key:'eko', value: eko, updatedAt:new Date() } }, { upsert:true })

    // DSC / PentaSign settings
    const dsc = {
      providerName: 'PentaSign',
      panelUrl: '',
      apiMode: 'manual',
      apiBaseUrl: '',
      apiKey: '',
      apiSecret: '',
      webhookSecret: '',
      leadTransferEmail: 'info@dhangro.com',
      leadTransferWebhook: '',
      statusSyncEnabled: false,
      declaration: 'Dhangro collects DSC Partner Associate registration leads and forwards them for activation through the authorized DSC service/provider panel. DSC issuance, KYC verification, certificate approval, pricing, commission, regulatory compliance and partner activation are handled by the respective DSC provider/authorized system. Dhangro is not the certifying authority.',
      defaultCommission: { type:'flat', value: 500, roleSplit: { retailer: 60, distributor: 25, whitelabel: 15 } },
      workflowStatuses: ['new','documents_pending','documents_submitted','under_review','sent_to_pentasign','id_creation_pending','id_created','training_pending','activated','rejected','closed']
    }
    await db.collection('settings').updateOne({ key:'dsc' }, { $set:{ key:'dsc', value: dsc, updatedAt:new Date() } }, { upsert:true })

    // WhatsApp dual-mode settings
    const wa = {
      mode: 'manual', // 'api' | 'manual' | 'both'
      provider: '',
      apiUrl: '',
      apiToken: '',
      senderNumber: '',
      templateId: '',
      webhookSecret: '',
      defaultMessageType: 'text',
      moduleDefaults: { invoice:'manual', receipt:'manual', webinar_reminder:'manual', lead_followup:'manual', commission_alert:'manual', payment_reminder:'manual' },
      autoSendInvoice: false,
      autoSendReceipt: false,
      autoSendReminders: false,
      manualNotice: 'Manual WhatsApp mode opens WhatsApp with pre-filled message. Delivery confirmation is not available without API.'
    }
    await db.collection('settings').updateOne({ key:'whatsapp' }, { $set:{ key:'whatsapp', value: wa, updatedAt:new Date() } }, { upsert:true })

    // Eko wallets & DSC collections
    await db.collection('ekoWallets').createIndex({ userId: 1, walletType: 1 }, { unique: true }).catch(()=>{})
    await db.collection('ekoTransactions').createIndex({ userId: 1, createdAt: -1 }).catch(()=>{})
    await db.collection('ekoApiLogs').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('dscApplications').createIndex({ createdAt: -1 }).catch(()=>{})
    await db.collection('waLogs').createIndex({ createdAt: -1 }).catch(()=>{})

    // Add DSC as a service if missing
    const dscSvc = await db.collection('services').findOne({ slug: 'dsc-partner-associate' })
    if (!dscSvc) {
      const cat = await db.collection('categories').findOne({ slug: 'academy' })
      await db.collection('services').insertOne({
        id: uuidv4(),
        name: 'DSC Partner Associate',
        slug: 'dsc-partner-associate',
        categoryId: cat?.id || null,
        categorySlug: cat?.slug || 'academy',
        icon: '🔏',
        banner: '',
        description: 'Become a Digital Signature Certificate partner via PentaSign network. Earn commission on every DSC issued.',
        price: 0,
        commission: { type:'flat', value: 500 },
        serviceType: 'lead',
        visibleTo: ['b2c','retailer','distributor','whitelabel','staff','super_admin'],
        requiresKyc: true,
        externalUrl: '/apply/dsc-partner',
        active: true,
        showOnWebsite: true,
        createdAt: new Date()
      })
    }

    await db.collection('settings').updateOne({ key:'step5Version' }, { $set:{ key:'step5Version', value: 1, updatedAt:new Date() } }, { upsert:true })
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
  let token = auth.replace('Bearer ', '').trim()
  if (!token) {
    // Fallback: token from ?token= query (used by render/print endpoints opened via window.open)
    try {
      const u = new URL(request.url)
      token = u.searchParams.get('token') || ''
    } catch {}
  }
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
    if (route === '/public/loan-offer' && method === 'GET') {
      const s = await db.collection('settings').findOne({ key: 'loanOffer' })
      const v = s?.value || {}
      // Do not expose disclaimer editing but do include for display
      return j({ enabled: v.enabled !== false, title: v.title, buttonText: v.buttonText, description: v.description, url: v.url, openInNewTab: v.openInNewTab !== false, showOnHomepage: !!v.showOnHomepage, showOnLoanPage: v.showOnLoanPage !== false, showToB2B: v.showToB2B !== false, showToB2C: v.showToB2C !== false, buttonColor: v.buttonColor || 'gradient-emerald-orange', disclaimer: v.disclaimer || '' })
    }
    if (route === '/public/loan-products' && method === 'GET') {
      const list = await db.collection('loanProducts').find({ active: true }).sort({ createdAt: 1 }).toArray()
      return j(list.map(p => ({ id:p.id, name:p.name, code:p.code, productType:p.productType, minAmount:p.minAmount||0, maxAmount:p.maxAmount||0, b2cVisible:!!p.b2cVisible, b2bVisible: p.b2bVisible !== false })))
    }
    if (route === '/public/software-items' && method === 'GET') {
      const list = await db.collection('softwareItems').find({ active: { $ne: false } }).sort({ order: 1, createdAt: -1 }).toArray()
      return j(list.map(s => ({ id:s.id, name:s.name, slug:s.slug, description:s.description, category:s.category, version:s.version, size:s.size, platform:s.platform, iconUrl:s.iconUrl, coverUrl:s.coverUrl, downloadUrl:s.downloadUrl, price:s.price||0, isFree: !!s.isFree, features:s.features||[], order:s.order||0 })))
    }
    if (route === '/public/academy-items' && method === 'GET') {
      const list = await db.collection('academyItems').find({ active: { $ne: false } }).sort({ order: 1, createdAt: -1 }).toArray()
      return j(list.map(a => ({ id:a.id, title:a.title, slug:a.slug, description:a.description, contentType:a.contentType, category:a.category, level:a.level, duration:a.duration, videoUrl:a.videoUrl, thumbnailUrl:a.thumbnailUrl, resourceUrl:a.resourceUrl, instructor:a.instructor, price:a.price||0, isFree: a.isFree !== false, tags:a.tags||[], order:a.order||0 })))
    }

    if (route === '/public/partner-plans' && method === 'GET') {
      const list = await db.collection('partnerPlans').find({ active: { $ne: false } }).sort({ order: 1, createdAt: 1 }).toArray()
      return j(list.map(p => ({ id:p.id, tier:p.tier, name:p.name, tagline:p.tagline, investment:p.investment, currency:p.currency||'INR', period:p.period, color:p.color, icon:p.icon, order:p.order||0, popular:!!p.popular, features:p.features||[], benefits:p.benefits||[] })))
    }
    if (route === '/public/testimonials' && method === 'GET') {
      const list = await db.collection('testimonials').find({ active: { $ne: false } }).sort({ order: 1, createdAt: 1 }).toArray()
      return j(list.map(t => ({ id:t.id, name:t.name, role:t.role, city:t.city, rating:t.rating||5, quote:t.quote, avatarUrl:t.avatarUrl, order:t.order||0 })))
    }
    if (route === '/public/contact' && method === 'GET') {
      const s = await db.collection('settings').findOne({ key: 'contact' })
      return j(s?.value || {})
    }
    if (route === '/public/upcoming-webinar' && method === 'GET') {
      const s = await db.collection('settings').findOne({ key: 'upcomingWebinar' })
      return j(s?.value || null)
    }
    // Public page fetch by slug: /public/pages/:slug
    if (route.startsWith('/public/pages/') && method === 'GET') {
      const slug = route.replace('/public/pages/', '')
      const p = await db.collection('pages').findOne({ slug, active: { $ne: false } })
      if (!p) return j({ error: 'Page not found' }, 404)
      return j({ id:p.id, slug:p.slug, title:p.title, icon:p.icon||'', content:p.content||'', isPolicy: !!p.isPolicy, updatedAt: p.updatedAt || p.createdAt })
    }
    if (route === '/public/pages' && method === 'GET') {
      const list = await db.collection('pages').find({ active: { $ne: false } }).sort({ order: 1, createdAt: 1 }).toArray()
      return j(list.map(p => ({ id:p.id, slug:p.slug, title:p.title, icon:p.icon||'', isPolicy: !!p.isPolicy })))
    }
    if (route === '/public/partner-register' && method === 'POST') {
      const body = await request.json().catch(()=>({}))
      const { name, mobile, email, city, tier, planId } = body
      if (!name || !mobile || !tier) return j({ error: 'name, mobile, tier required' }, 400)
      const plan = planId ? await db.collection('partnerPlans').findOne({ id: planId }) : await db.collection('partnerPlans').findOne({ tier })
      const baseAmount = Number(body.amount || plan?.investment || 0)
      const gstRate = 18
      const gstAmount = Math.round(baseAmount * gstRate / 100)
      const totalAmount = baseAmount + gstAmount
      const reg = {
        id: uuidv4(), name, mobile, email: email||'', city: city||'', tier, planId: plan?.id || null,
        planName: plan?.name || tier, baseAmount, gstRate, gstAmount, totalAmount, amount: totalAmount,
        paymentStatus: 'pending', paymentRef: '', createdAt: new Date(), source: 'website'
      }
      await db.collection('partnerRegistrations').insertOne(reg)
      // also push to leads for CRM
      await db.collection('leads').insertOne({ id: uuidv4(), name, mobile, email: email||'', city: city||'', serviceInterest: `Partner: ${plan?.name || tier}`, source: 'partner-registration', status: 'new', notes: `Base ₹${baseAmount} + GST 18% ₹${gstAmount} = Total ₹${totalAmount}`, createdAt: new Date() })
      return j({ ok: true, registrationId: reg.id, baseAmount, gstRate, gstAmount, totalAmount, amount: totalAmount, planName: reg.planName, paymentInstructions: 'Team will contact you shortly with a secure payment link on your WhatsApp.' })
    }
    if (route === '/public/dsc-config' && method === 'GET') {
      const s = await db.collection('settings').findOne({ key:'dsc' })
      const v = s?.value || {}
      return j({ providerName: v.providerName, declaration: v.declaration, workflowStatuses: v.workflowStatuses||[] })
    }
    if (route === '/public/dsc-application' && method === 'POST') {
      const body = await request.json()
      const cfg = (await db.collection('settings').findOne({ key:'dsc' }))?.value || {}
      if (!body.consentAccepted) return j({ error:'Consent required' }, 400)
      if (!body.name || !body.mobile || !body.pan) return j({ error:'Name, mobile & PAN required' }, 400)
      const app = {
        id: uuidv4(),
        applicantName: body.name, mobile: body.mobile, email: body.email||'',
        pan: String(body.pan).toUpperCase(), aadhaarMasked: maskAadhaar(body.aadhaar),
        aadhaarEnc: body.aadhaar ? aesEncrypt(body.aadhaar) : '',
        businessName: body.businessName||'', address: body.address||'', state: body.state||'', city: body.city||'', pincode: body.pincode||'', gstin: body.gstin||'',
        photo: body.photo||'', panProof: body.panProof||'', aadhaarProof: body.aadhaarProof||'', bankProof: body.bankProof||'', businessProof: body.businessProof||'',
        experience: body.experience||'',
        consentAccepted: true, consentTimestamp: new Date(), consentText: cfg.declaration||'',
        status: 'new', workflowStage: 'new', partnerCode: 'PENTASIGN',
        source: body.source||'website',
        createdAt: new Date()
      }
      await db.collection('dscApplications').insertOne(app)
      await db.collection('leads').insertOne({ id: uuidv4(), name: app.applicantName, mobile: app.mobile, email: app.email, city: app.city, state: app.state, serviceInterest: 'DSC Partner Associate - '+cfg.providerName, source:'dsc_application', status:'new', tags:['dsc_partner','pentasign'], dscApplicationId: app.id, createdAt: new Date() })
      return j({ ok:true, application: cleanOne(app), note: 'Your application has been received. Our team will contact you shortly.' })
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
      '/insurance-applications': 'insuranceApplications',
      '/loan-products': 'loanProducts',
      '/loan-leads': 'loanLeads',
      '/gromo-logs': 'gromoLogs',
      '/ledger': 'ledger',
      '/invoices': 'invoices',
      '/agreement-templates': 'agreementTemplates',
      '/agreements': 'agreements',
      '/notifications': 'notifications',
      '/tasks': 'tasks',
      '/backups': 'backups',
      '/eko-wallets': 'ekoWallets',
      '/eko-transactions': 'ekoTransactions',
      '/eko-logs': 'ekoApiLogs',
      '/dsc-applications': 'dscApplications',
      '/wa-logs': 'waLogs',
      '/software-items': 'softwareItems',
      '/academy-items': 'academyItems',
      '/partner-plans': 'partnerPlans',
      '/testimonials': 'testimonials',
      '/partner-registrations': 'partnerRegistrations'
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
    const SECRET_FIELDS = { gromo: ['organisationApiKey','encryptionKey','webhookSecret'], facebook:['appSecret','accessToken','webhookSecret'], whatsapp:['apiToken','apiKey','webhookSecret'], sms:['apiKey'], smtp:['password'], platform:['paymentGateway.keySecret'], eko:['developerKey','authenticatorKey','callbackSecret','initiatorId'], dsc:['apiKey','apiSecret','webhookSecret'] }
    const maskSettingsValue = (key, value) => {
      if (!value) return value
      const out = JSON.parse(JSON.stringify(value))
      const fields = SECRET_FIELDS[key] || []
      for (const f of fields) {
        const parts = f.split('.')
        let cur = out
        for (let i = 0; i < parts.length - 1; i++) { if (!cur[parts[i]]) break; cur = cur[parts[i]] }
        const last = parts[parts.length-1]
        if (cur && cur[last]) {
          const val = cur[last]
          if (typeof val === 'string' && val.startsWith('enc:')) cur[last] = { masked: true, hint: '••••••••••••' }
          else if (typeof val === 'string' && val.length > 4) cur[last] = { masked: true, hint: '••••••••' + val.slice(-4) }
        }
      }
      return out
    }
    if (route === '/settings' && method === 'GET') {
      const all = await db.collection('settings').find({}).toArray()
      const out = {}
      for (const s of all) out[s.key] = maskSettingsValue(s.key, s.value)
      return j(out)
    }
    if (route.startsWith('/settings/') && method === 'GET') {
      const key = route.slice('/settings/'.length)
      const s = await db.collection('settings').findOne({ key })
      return j(maskSettingsValue(key, s?.value || {}))
    }
    if (route.startsWith('/settings/') && (method === 'PUT' || method === 'POST')) {
      const key = route.slice('/settings/'.length)
      const body = await request.json()
      // Encrypt secret fields at rest; keep existing value if new value is empty or a masked hint
      const existing = (await db.collection('settings').findOne({ key }))?.value || {}
      const fields = SECRET_FIELDS[key] || []
      for (const f of fields) {
        const parts = f.split('.')
        let curNew = body, curOld = existing
        for (let i = 0; i < parts.length - 1; i++) { if (!curNew[parts[i]]) curNew[parts[i]] = {}; curNew = curNew[parts[i]]; curOld = curOld?.[parts[i]] || {} }
        const last = parts[parts.length-1]
        const nv = curNew[last]
        if (nv === undefined || nv === null || nv === '') { curNew[last] = curOld?.[last] || '' }
        else if (typeof nv === 'object' && nv?.masked) { curNew[last] = curOld?.[last] || '' } // untouched
        else if (typeof nv === 'string' && !nv.startsWith('enc:')) { curNew[last] = aesEncrypt(nv) }
      }
      await db.collection('settings').updateOne({ key }, { $set: { key, value: body, updatedAt: new Date() } }, { upsert: true })
      await audit(db, user, `update_settings_${key}`)
      return j({ ok: true, key })
    }

    // ===== STATS (admin dashboard) =====
    if (route === '/stats' && method === 'GET') {
      const [services, leads, webinars, regs, users, fbLogs, loanLeads, loanProducts, insApps] = await Promise.all([
        db.collection('services').countDocuments(),
        db.collection('leads').countDocuments(),
        db.collection('webinars').countDocuments(),
        db.collection('webinarRegistrations').countDocuments(),
        db.collection('users').countDocuments(),
        db.collection('facebookLeadLogs').countDocuments(),
        db.collection('loanLeads').countDocuments(),
        db.collection('loanProducts').countDocuments(),
        db.collection('insuranceApplications').countDocuments()
      ])
      const recentLeads = await db.collection('leads').find({}).sort({ createdAt: -1 }).limit(5).toArray()
      return j({ services, leads, webinars, registrations: regs, users, fbLogs, loanLeads, loanProducts, insApps, recentLeads: clean(recentLeads) })
    }

    // ===== GroMo / IndiaSales Adapter =====
    if (route.startsWith('/gromo/')) {
      // Only super_admin, staff or B2B users can trigger loan APIs
      const allowedRoles = ['super_admin','staff','whitelabel_admin','distributor','retailer']
      if (!allowedRoles.includes(user.role)) return j({ error: 'Only B2B partners or Admin can access loan APIs' }, 403)
      const settings = (await db.collection('settings').findOne({ key: 'gromo' }))?.value || {}
      const base = (settings.environment === 'production') ? (settings.baseUrlProduction || 'https://api.indiasales.club/api/v1') : (settings.baseUrlStaging || 'https://agency-api-stg.gromo.in/api/v1')
      const authBase = (settings.environment === 'production') ? (settings.transferTokenBaseProduction || 'https://api.indiasales.club') : (settings.transferTokenBaseStaging || 'https://agency-api-stg.gromo.in')
      const apiKey = aesDecrypt(settings.organisationApiKey || '')
      const hasCreds = !!apiKey
      const testMode = !hasCreds || settings.testMode

      async function gromoCall(url, payload) {
        const started = Date.now()
        try {
          if (testMode) {
            // MOCKED response - useful before real credentials are added
            return { mocked: true, url, payload, latency_ms: Date.now()-started }
          }
          const res = await fetch(url, { method:'POST', headers:{ 'x-api-key': apiKey, 'Content-Type':'application/json' }, body: JSON.stringify(payload) })
          const text = await res.text()
          let data
          try { data = JSON.parse(text) } catch { data = { raw: text } }
          return { status: res.status, ok: res.ok, data, latency_ms: Date.now()-started }
        } catch (err) {
          return { ok:false, error: String(err?.message||err), latency_ms: Date.now()-started }
        }
      }

      async function logGromo(action, request_body, response_body, meta={}) {
        await db.collection('gromoLogs').insertOne({ id: uuidv4(), userId: user.id, userEmail: user.email, action, environment: settings.environment, request: request_body, response: response_body, ...meta, createdAt: new Date() })
      }

      // A. Generate Transfer Token
      if (route === '/gromo/transfer-token' && method === 'POST') {
        const body = await request.json()
        const enc = aesEncryptWithIv(String(body.phoneNumber || ''))
        const payload = { phoneNumber: enc.data, iv: enc.iv }
        const url = `${authBase}/api/v1/agency/auth/transfer-token`
        const resp = await gromoCall(url, payload)
        await logGromo('transfer-token', { phoneNumber: '***' }, resp)
        return j(resp)
      }

      // B. Create User
      if (route === '/gromo/create-user' && method === 'POST') {
        const body = await request.json()
        const encPhone = aesEncryptWithIv(String(body.phoneNumber||''))
        const reportTo = body.reportingTo || settings.defaultReportingTo || ''
        const encReport = reportTo ? aesEncryptWithIv(String(reportTo)) : null
        const payload = { phoneNumber: encPhone.data, iv: encPhone.iv, firstName: body.firstName, lastName: body.lastName, emailId: body.emailId, ...(encReport ? { reportingTo: encReport.data, reportingIv: encReport.iv } : {}) }
        const url = `${base}/agency/user/create/enterprise`
        const resp = await gromoCall(url, payload)
        await logGromo('create-user', { ...payload, phoneNumber:'***' }, resp)
        return j(resp)
      }

      // C. Create User + Generate Transfer Token
      if (route === '/gromo/create-and-login' && method === 'POST') {
        const body = await request.json()
        const encPhone = aesEncryptWithIv(String(body.phoneNumber||''))
        const payload = { phoneNumber: encPhone.data, iv: encPhone.iv, firstName: body.firstName, lastName: body.lastName, emailId: body.emailId }
        const url = `${base}/agency/user/createAndLogin`
        const resp = await gromoCall(url, payload)
        await logGromo('create-and-login', { ...payload, phoneNumber:'***' }, resp)
        return j(resp)
      }

      // D. Loan Dedupe
      if (route === '/gromo/loan-dedupe' && method === 'POST') {
        const body = await request.json()
        const phone = String(body.phoneNumber||'').replace(/\D/g,'').slice(-10)
        if (phone.length !== 10) return j({ error: 'Phone must be 10 digits' }, 400)
        if (body.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(String(body.pan).toUpperCase())) return j({ error: 'Invalid PAN format' }, 400)
        const url = `${base}/enterprise/loan/dedupe`
        const payload = { phoneNumber: phone, ...(body.pan ? { pan: String(body.pan).toUpperCase() } : {}) }
        let resp = await gromoCall(url, payload)
        if (resp.mocked) {
          // Deterministic mock: last digit 0/1 => REJECT, 2 => same-enterprise duplicate, else ACCEPT
          const last = phone.slice(-1)
          const mockData = last === '0' || last === '1'
            ? { success: true, data: { decision:'REJECT', reason:'Duplicate with another partner' } }
            : last === '2'
              ? { success: true, data: { decision:'ACCEPT', duplicate:'same_enterprise', resumeAllowed:true } }
              : { success: true, data: { decision:'ACCEPT', duplicate:'none' } }
          resp = { ...resp, ok:true, status:200, data: mockData }
        }
        await logGromo('loan-dedupe', payload, resp)
        return j(resp)
      }

      // E. Loan Lead Push
      if (route === '/gromo/loan-lead-push' && method === 'POST') {
        const body = await request.json()
        const required = ['phoneNumber','firstName','lastName','pan','dob','emailId','product']
        for (const f of required) if (!body[f]) return j({ error: `${f} is required` }, 400)
        if (!body.consentFlag || String(body.consentFlag).toLowerCase() !== 'yes') return j({ error: 'consentFlag must be Yes' }, 400)
        const consentTs = body.consentTimestamp ? new Date(body.consentTimestamp) : new Date()
        if (Date.now() - consentTs.getTime() > 24*60*60*1000) return j({ error: 'consentTimestamp must be within last 24 hours' }, 400)
        // dob format: DD-MM-YYYY
        if (!/^\d{2}-\d{2}-\d{4}$/.test(String(body.dob))) return j({ error: 'dob must be DD-MM-YYYY' }, 400)

        const url = `${base}/enterprise/loan/lead-push`
        const payload = { ...body, consentTimestamp: consentTs.toISOString() }
        let resp = await gromoCall(url, payload)
        if (resp.mocked) {
          resp = { ...resp, ok:true, status:200, data: { success: true, data: { success:true, leadId: 'MOCK-'+uuidv4().slice(0,8), customerId:'CUST-'+uuidv4().slice(0,6), redirectUrl: `https://gromoref.com/apply/${uuidv4().slice(0,10)}?utm=dhangro`, message:'Mocked lead accepted', missingFields:[] } } }
        }
        const inner = resp?.data?.data || resp?.data || {}
        const success = !!(resp.ok && (resp.data?.success !== false) && (inner.success !== false))
        // Create/Update loanLead record
        const lead = {
          id: uuidv4(),
          userId: user.id,
          ownerRole: user.role,
          firstName: body.firstName, lastName: body.lastName,
          phoneNumber: body.phoneNumber, emailId: body.emailId, pan: String(body.pan).toUpperCase(),
          product: body.product, loanAmount: body.loanAmount || 0,
          status: success ? 'redirect_generated' : 'rejected',
          gromoLeadId: inner.leadId || '',
          gromoCustomerId: inner.customerId || '',
          redirectUrl: inner.redirectUrl || '',
          missingFields: inner.missingFields || [],
          consentTimestamp: consentTs,
          request: payload,
          response: resp,
          createdAt: new Date()
        }
        await db.collection('loanLeads').insertOne(lead)
        await logGromo('loan-lead-push', { ...payload, pan: maskSecret(payload.pan, 4) }, resp, { loanLeadId: lead.id, success })
        return j({ ok: success, loanLead: cleanOne(lead), gromo: resp })
      }

      return j({ error: `GroMo route ${route} not found` }, 404)
    }

    // ===== EKO v3 Fintech Adapter (B2B only) =====
    if (route.startsWith('/eko/')) {
      const allowedRoles = ['super_admin','staff','whitelabel_admin','distributor','retailer']
      if (!allowedRoles.includes(user.role)) return j({ error: 'Eko fintech is B2B partner only' }, 403)
      const cfg = (await db.collection('settings').findOne({ key:'eko' }))?.value || {}
      const base = cfg.environment === 'production' ? (cfg.productionBaseUrl || 'https://api.eko.in:25002/ekoicici') : (cfg.stagingBaseUrl || 'https://staging.eko.in/ekoicici')
      const authKey = aesDecrypt(cfg.authenticatorKey || '')
      const devKey = aesDecrypt(cfg.developerKey || '')
      const initiator = aesDecrypt(cfg.initiatorId || '') || cfg.initiatorId
      const hasCreds = !!(devKey && authKey && initiator)
      const testMode = !hasCreds || cfg.testMode

      async function ekoCall(endpoint, formData, methodOverride) {
        const started = Date.now()
        const url = `${base}${endpoint.startsWith('/')?endpoint:'/'+endpoint}`
        try {
          if (testMode) return { mocked:true, url, formData, latency_ms: Date.now()-started }
          const { secretKey, secretKeyTimestamp } = generateEkoSecretKey(authKey)
          const headers = buildEkoHeaders({ developerKey: devKey, secretKey, secretKeyTimestamp })
          const body = new URLSearchParams({ initiator_id: initiator, ...formData }).toString()
          const res = await fetch(url, { method: methodOverride || 'PUT', headers, body })
          const text = await res.text()
          let data; try { data = JSON.parse(text) } catch { data = { raw: text } }
          return { status: res.status, ok: res.ok, data, latency_ms: Date.now()-started }
        } catch (err) {
          return { ok:false, error: String(err?.message||err), latency_ms: Date.now()-started }
        }
      }
      async function logEko(action, req_body, res_body, meta={}) {
        await db.collection('ekoApiLogs').insertOne({ id: uuidv4(), userId: user.id, action, environment: cfg.environment, request: req_body, response: res_body, ...meta, createdAt: new Date() })
      }
      function postWallet(userId, walletType, delta, narration, meta={}) {
        return db.collection('ekoWallets').findOneAndUpdate(
          { userId, walletType },
          { $inc: { balance: delta }, $set: { updatedAt: new Date() }, $setOnInsert: { id: uuidv4(), createdAt: new Date() } },
          { upsert: true, returnDocument:'after' }
        ).then(async w => {
          const bal = (w.value?.balance ?? w.balance ?? 0)
          await db.collection('ledger').insertOne({ id: uuidv4(), voucherType:'Eko '+walletType, voucherNo: 'EKO-'+uuidv4().slice(0,8), voucherDate:new Date(), userId, role: user.role, walletType, ledger: 'Eko '+walletType, debit: delta<0?-delta:0, credit: delta>0?delta:0, narration, ...meta, createdBy: user.email, createdAt:new Date() })
          return bal
        })
      }

      if (route === '/eko/generate-headers' && method === 'POST') {
        // Debug helper: return current signed headers (masked)
        const { secretKey, secretKeyTimestamp, error } = generateEkoSecretKey(authKey)
        return j({ ok: !error, secretKey: maskSecret(secretKey), secretKeyTimestamp, developerKey: maskSecret(devKey), initiatorId: maskSecret(initiator), baseUrl: base, hasCreds })
      }

      // Get balance for a merchant/mobile
      if (route === '/eko/customer-balance' && method === 'POST') {
        const body = await request.json()
        const endpoint = `/v1/customers/mobile_number:${body.mobile}/balance`
        const resp = await ekoCall(endpoint, {}, 'GET')
        if (resp.mocked) resp.data = { status: 0, response_status_id: 0, message: 'Success', data: { balance: 10000, mobile_number: body.mobile } }
        await logEko('customer-balance', { mobile: maskSecret(body.mobile) }, resp)
        return j(resp)
      }

      // PAN verification
      if (route === '/eko/pan-verify' && method === 'POST') {
        const body = await request.json()
        const resp = await ekoCall('/v1/tools/pan/verify', { pan_number: (body.pan||'').toUpperCase(), name: body.name||'' }, 'POST')
        if (resp.mocked) resp.data = { status: 0, message: 'Verified', data: { pan: body.pan, name_matched: true } }
        await logEko('pan-verify', { pan: maskSecret(body.pan, 4) }, resp)
        return j(resp)
      }

      // AEPS 2FA / balance inquiry (illustrative)
      if (route === '/eko/aeps/balance-inquiry' && method === 'POST') {
        const body = await request.json()
        const endpoint = '/v1/agent/aeps/balance-inquiry'
        const form = { user_code: body.userCode||'', customer_aadhaar_number: body.aadhaar||'', customer_id: body.customerId||'', bank_iin: body.bankIin||'', service_provider: body.serviceProvider||'AGS', mobile_number: body.mobile||'', reference_number: uuidv4() }
        const resp = await ekoCall(endpoint, form, 'PUT')
        if (resp.mocked) resp.data = { status: 0, message: 'Success', data: { balance: 4500, bank_rrn: 'RRN'+Date.now(), transaction_id: uuidv4().slice(0,12) } }
        const success = (resp.ok || resp.mocked) && resp.data?.status === 0
        const txn = { id: uuidv4(), userId: user.id, service:'AEPS_BAL', mobile: body.mobile, aadhaarMasked: maskAadhaar(body.aadhaar), amount: 0, status: success?'success':'failed', ekoTxnId: resp.data?.data?.transaction_id||'', provider:'eko', request: form, response: resp, createdAt: new Date() }
        await db.collection('ekoTransactions').insertOne(txn)
        await logEko('aeps-balance', { mobile: body.mobile, aadhaar: maskAadhaar(body.aadhaar) }, resp)
        return j({ ok: success, transaction: cleanOne(txn) })
      }

      // AEPS Cash Withdrawal
      if (route === '/eko/aeps/withdraw' && method === 'POST') {
        const body = await request.json()
        const amount = Number(body.amount||0)
        if (amount <= 0 || amount > 10000) return j({ error: 'Invalid amount (10-10000)' }, 400)
        const endpoint = '/v1/agent/aeps/withdraw'
        const form = { user_code: body.userCode||'', customer_aadhaar_number: body.aadhaar||'', customer_id: body.customerId||'', bank_iin: body.bankIin||'', service_provider: body.serviceProvider||'AGS', mobile_number: body.mobile||'', amount, reference_number: uuidv4() }
        const resp = await ekoCall(endpoint, form, 'PUT')
        if (resp.mocked) resp.data = { status: 0, message: 'Success', data: { balance: 4500-amount, bank_rrn: 'RRN'+Date.now(), transaction_id: uuidv4().slice(0,12) } }
        const success = (resp.ok || resp.mocked) && resp.data?.status === 0
        const commission = Number((amount * 0.4 / 100).toFixed(2)) // sample 0.4%
        if (success) await postWallet(user.id, 'aeps_commission', commission, `AEPS cash withdrawal ₹${amount}`, { transactionId: resp.data?.data?.transaction_id||'' })
        const txn = { id: uuidv4(), userId: user.id, service:'AEPS_WITHDRAW', mobile: body.mobile, aadhaarMasked: maskAadhaar(body.aadhaar), amount, commission, status: success?'success':'failed', ekoTxnId: resp.data?.data?.transaction_id||'', bankRrn: resp.data?.data?.bank_rrn||'', provider:'eko', createdAt: new Date() }
        await db.collection('ekoTransactions').insertOne(txn)
        await logEko('aeps-withdraw', { mobile: body.mobile, aadhaar: maskAadhaar(body.aadhaar), amount }, resp, { txnId: txn.id })
        return j({ ok: success, transaction: cleanOne(txn) })
      }

      // DMT — send money
      if (route === '/eko/dmt/send-money' && method === 'POST') {
        const body = await request.json()
        const amount = Number(body.amount||0)
        if (amount <= 0) return j({ error: 'Amount required' }, 400)
        const endpoint = '/v2/fundtransfer'
        const form = { sender_id: body.senderId||'', recipient_id: body.recipientId||'', amount, service_provider: body.serviceProvider||'imps' }
        const resp = await ekoCall(endpoint, form, 'PUT')
        if (resp.mocked) resp.data = { status: 0, message: 'Transaction Successful', data: { tid: uuidv4().slice(0,12), amount, service_charge: 5, gst: 0.9 } }
        const success = (resp.ok || resp.mocked) && resp.data?.status === 0
        const commission = Number((amount * 0.15 / 100).toFixed(2))
        if (success) await postWallet(user.id, 'dmt_commission', commission, `DMT ₹${amount}`, { transactionId: resp.data?.data?.tid||'' })
        const txn = { id: uuidv4(), userId: user.id, service:'DMT_SEND', amount, commission, status: success?'success':'failed', ekoTxnId: resp.data?.data?.tid||'', provider:'eko', createdAt: new Date() }
        await db.collection('ekoTransactions').insertOne(txn)
        await logEko('dmt-send', form, resp, { txnId: txn.id })
        return j({ ok: success, transaction: cleanOne(txn) })
      }

      // BBPS
      if (route === '/eko/bbps/pay' && method === 'POST') {
        const body = await request.json()
        const amount = Number(body.amount||0)
        const endpoint = '/v1/bbps/pay'
        const form = { biller_id: body.billerId||'', customer_number: body.customerNumber||'', amount }
        const resp = await ekoCall(endpoint, form, 'PUT')
        if (resp.mocked) resp.data = { status: 0, message: 'BBPS Success', data: { txn_id: uuidv4().slice(0,12), amount } }
        const success = (resp.ok || resp.mocked) && resp.data?.status === 0
        const commission = Number((amount * 0.2 / 100).toFixed(2))
        if (success) await postWallet(user.id, 'bbps_commission', commission, `BBPS ₹${amount}`)
        const txn = { id: uuidv4(), userId: user.id, service:'BBPS', amount, commission, status: success?'success':'failed', ekoTxnId: resp.data?.data?.txn_id||'', provider:'eko', createdAt: new Date() }
        await db.collection('ekoTransactions').insertOne(txn)
        await logEko('bbps-pay', form, resp, { txnId: txn.id })
        return j({ ok: success, transaction: cleanOne(txn) })
      }

      // Aadhaar OTP send (eKYC)
      if (route === '/eko/ekyc/aadhaar-otp' && method === 'POST') {
        const body = await request.json()
        if (!body.aadhaar || !body.consentAccepted) return j({ error: 'Aadhaar + consent required' }, 400)
        // Store encrypted Aadhaar with retention
        const retentionHours = cfg.aadhaarRetentionHours || 24
        await db.collection('ekoKycRequests').insertOne({ id: uuidv4(), userId: user.id, aadhaarMasked: maskAadhaar(body.aadhaar), aadhaarEnc: aesEncrypt(body.aadhaar), consentAccepted:true, consentTimestamp: new Date(), expiresAt: new Date(Date.now()+retentionHours*60*60*1000), status:'otp_sent', createdAt: new Date() })
        const resp = await ekoCall('/v1/agent/kyc/aadhaar/otp', { aadhaar_number: body.aadhaar, purpose: 'eKYC' }, 'PUT')
        if (resp.mocked) resp.data = { status: 0, message: 'OTP sent to Aadhaar-linked mobile', data: { txn_id: uuidv4().slice(0,12) } }
        await logEko('aadhaar-otp', { aadhaar: maskAadhaar(body.aadhaar) }, resp)
        return j({ ok: resp.ok, ekoTxnId: resp.data?.data?.txn_id, aadhaarMasked: maskAadhaar(body.aadhaar) })
      }

      // Transaction inquiry
      if (route === '/eko/transaction-inquiry' && method === 'POST') {
        const body = await request.json()
        const resp = await ekoCall(`/v1/transactions/inquiry/${body.txnId}`, {}, 'GET')
        if (resp.mocked) resp.data = { status: 0, data: { status:'success', tid: body.txnId } }
        await logEko('txn-inquiry', body, resp)
        return j(resp)
      }

      // My wallets
      if (route === '/eko/wallets' && method === 'GET') {
        const wallets = await db.collection('ekoWallets').find({ userId: user.id }).toArray()
        return j(clean(wallets))
      }

      return j({ error: `Eko route ${route} not found` }, 404)
    }

    // ===== DSC PARTNER ADAPTER =====
    if (route === '/public/dsc-application' && method === 'POST') {
      // route reaches here as protected because it's not before-auth. Move handling to public block above.
    }
    if (route === '/dsc/forward' && method === 'POST') {
      // Manually forward DSC application to PentaSign panel/webhook
      const body = await request.json()
      const cfg = (await db.collection('settings').findOne({ key:'dsc' }))?.value || {}
      const app = await db.collection('dscApplications').findOne({ id: body.applicationId })
      if (!app) return j({ error:'Not found' }, 404)
      if (cfg.leadTransferWebhook) {
        try { await fetch(cfg.leadTransferWebhook, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(app) }) } catch {}
      }
      await db.collection('dscApplications').updateOne({ id: app.id }, { $set:{ status:'sent_to_pentasign', forwardedAt: new Date() } })
      return j({ ok: true })
    }

    // ===== WHATSAPP BULK REMINDER (Leads + Webinar Registrations) =====
    if (route === '/whatsapp/bulk-send' && method === 'POST') {
      const body = await request.json()
      const { targets = [], message = '', module = 'bulk', templateName = '' } = body
      // targets: [{ name, mobile, refId, meta }, ...]
      const cfg = (await db.collection('settings').findOne({ key:'whatsapp' }))?.value || {}
      const modeReq = body.mode || cfg.mode || 'manual'
      const results = []
      for (const t of targets) {
        const mobile = String(t.mobile||'').replace(/\D/g,'')
        if (!mobile) { results.push({ ok:false, mobile:t.mobile, error:'invalid_mobile' }); continue }
        // Merge template variables like {name}
        const msg = String(message||'').replace(/\{name\}/g, t.name || '').replace(/\{mobile\}/g, mobile).replace(/\{title\}/g, t.meta?.title || '').replace(/\{date\}/g, t.meta?.date || '')
        const log = { id: uuidv4(), userId: user.id, mobile, name: t.name||'', message: msg, mode: modeReq, module, refId: t.refId||'', templateName, status:'pending', createdAt: new Date() }
        if (modeReq === 'manual') {
          const link = `https://wa.me/${mobile.startsWith('91')?mobile:('91'+mobile)}?text=${encodeURIComponent(msg)}`
          log.status = 'link_generated'; log.link = link
          await db.collection('waLogs').insertOne(log)
          results.push({ ok:true, mode:'manual', mobile, name: t.name||'', link })
        } else if (modeReq === 'api') {
          const token = aesDecrypt(cfg.apiToken||'')
          if (!cfg.apiUrl || !token) { log.status='failed'; log.error='api_not_configured'; await db.collection('waLogs').insertOne(log); results.push({ ok:false, mobile, name:t.name||'', error:'api_not_configured' }); continue }
          try {
            const res = await fetch(cfg.apiUrl, { method:'POST', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'}, body: JSON.stringify({ to: mobile, message: msg, sender: cfg.senderNumber||'', template_id: cfg.templateId||'' }) })
            const data = await res.text().then(t => { try { return JSON.parse(t) } catch { return { raw:t } } })
            log.status = res.ok?'sent':'failed'; log.providerResponse = data
          } catch(e) { log.status='failed'; log.error = String(e?.message||e) }
          await db.collection('waLogs').insertOne(log)
          results.push({ ok: log.status==='sent', mobile, name: t.name||'', status: log.status })
        }
      }
      const summary = { total: targets.length, success: results.filter(r=>r.ok).length, failed: results.filter(r=>!r.ok).length, mode: modeReq }
      return j({ ok: true, summary, results })
    }

    // ===== WHATSAPP DUAL-MODE =====
    if (route === '/whatsapp/send' && method === 'POST') {
      const body = await request.json()
      const cfg = (await db.collection('settings').findOne({ key:'whatsapp' }))?.value || {}
      const modeReq = body.mode || cfg.mode || 'manual'
      const mobile = String(body.mobile||'').replace(/\D/g,'')
      const msg = body.message||''
      const log = { id: uuidv4(), userId: user.id, mobile, message: msg, mode: modeReq, module: body.module||'', refId: body.refId||'', status:'pending', createdAt: new Date() }
      if (modeReq === 'manual') {
        const link = `https://wa.me/${mobile.startsWith('91')?mobile:('91'+mobile)}?text=${encodeURIComponent(msg)}`
        log.status = 'link_generated'; log.link = link
        await db.collection('waLogs').insertOne(log)
        return j({ ok:true, mode:'manual', link, log: cleanOne(log) })
      } else if (modeReq === 'api') {
        const token = aesDecrypt(cfg.apiToken||'')
        if (!cfg.apiUrl || !token) { log.status='failed'; log.error='api_not_configured'; await db.collection('waLogs').insertOne(log); return j({ ok:false, error:'WhatsApp API not configured' }, 400) }
        try {
          const res = await fetch(cfg.apiUrl, { method:'POST', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'}, body: JSON.stringify({ to: mobile, message: msg, sender: cfg.senderNumber||'', template_id: cfg.templateId||'' }) })
          const data = await res.text().then(t => { try { return JSON.parse(t) } catch { return { raw:t } } })
          log.status = res.ok?'sent':'failed'; log.providerResponse = data
        } catch(e) { log.status='failed'; log.error = String(e?.message||e) }
        await db.collection('waLogs').insertOne(log)
        return j({ ok: log.status==='sent', log: cleanOne(log) })
      }
      return j({ error:'Invalid mode' }, 400)
    }

    // ===== ACCOUNTING LEDGER =====
    if (route === '/ledger/post' && method === 'POST') {
      const body = await request.json()
      // required: voucherType, ledger, amount, mode (dr|cr)
      const last = await db.collection('ledger').find({}).sort({ createdAt:-1 }).limit(1).toArray()
      const seq = (last[0]?.seq || 0) + 1
      const entry = {
        id: uuidv4(),
        voucherNo: body.voucherNo || (String(seq).padStart(6,'0')),
        seq,
        voucherType: body.voucherType || 'journal',
        voucherDate: body.voucherDate ? new Date(body.voucherDate) : new Date(),
        userId: body.userId || null,
        role: body.role || null,
        parentUserId: body.parentUserId || null,
        whitelabelId: body.whitelabelId || null,
        distributorId: body.distributorId || null,
        retailerId: body.retailerId || null,
        serviceId: body.serviceId || null,
        walletType: body.walletType || 'main',
        ledger: body.ledger || 'suspense',
        debit: Number(body.debit || 0),
        credit: Number(body.credit || 0),
        narration: body.narration || '',
        paymentMode: body.paymentMode || '',
        referenceNo: body.referenceNo || '',
        transactionId: body.transactionId || '',
        providerRef: body.providerRef || '',
        createdBy: user.email,
        approvedBy: body.approvedBy || null,
        createdAt: new Date()
      }
      await db.collection('ledger').insertOne(entry)
      return j({ ok:true, entry: cleanOne(entry) })
    }
    if (route === '/ledger/balance' && method === 'GET') {
      const filter = {}
      if (q.userId) filter.userId = q.userId
      if (q.ledger) filter.ledger = q.ledger
      const rows = await db.collection('ledger').find(filter).toArray()
      const debit = rows.reduce((a,r)=>a+(r.debit||0),0)
      const credit = rows.reduce((a,r)=>a+(r.credit||0),0)
      return j({ debit, credit, balance: credit - debit, count: rows.length })
    }

    // ===== TALLY XML EXPORT =====
    if (route === '/tally/export' && method === 'GET') {
      const from = q.from ? new Date(q.from) : new Date(Date.now() - 30*24*60*60*1000)
      const to = q.to ? new Date(q.to) : new Date()
      const type = q.voucherType || ''
      const filter = { createdAt: { $gte: from, $lte: to } }
      if (type) filter.voucherType = type
      const rows = await db.collection('ledger').find(filter).sort({ voucherDate: 1 }).toArray()
      const tally = (await db.collection('settings').findOne({ key:'tally' }))?.value || {}
      const invCfg = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const escape = (s) => String(s||'').replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))
      const ddMmYyyy = (d) => { const dt = new Date(d); return `${String(dt.getDate()).padStart(2,'0')}${String(dt.getMonth()+1).padStart(2,'0')}${dt.getFullYear()}` }
      const voucherXml = rows.map(r => {
        const isCr = r.credit > 0
        const amt = isCr ? r.credit : r.debit
        const oppLedger = tally.ledgers?.cash || 'Cash-in-Hand'
        return `\n<VOUCHER VCHTYPE="${escape(r.voucherType||'Journal')}" ACTION="Create" REMOTEID="${escape(r.id)}">\n  <DATE>${ddMmYyyy(r.voucherDate)}</DATE>\n  <VOUCHERNUMBER>${escape(r.voucherNo)}</VOUCHERNUMBER>\n  <NARRATION>${escape(r.narration)}</NARRATION>\n  <VOUCHERTYPENAME>${escape(r.voucherType||'Journal')}</VOUCHERTYPENAME>\n  <REFERENCE>${escape(r.referenceNo||r.transactionId||'')}</REFERENCE>\n  <ALLLEDGERENTRIES.LIST>\n    <LEDGERNAME>${escape(r.ledger)}</LEDGERNAME>\n    <ISDEEMEDPOSITIVE>${isCr?'No':'Yes'}</ISDEEMEDPOSITIVE>\n    <AMOUNT>${isCr?'-':''}${amt}</AMOUNT>\n  </ALLLEDGERENTRIES.LIST>\n  <ALLLEDGERENTRIES.LIST>\n    <LEDGERNAME>${escape(oppLedger)}</LEDGERNAME>\n    <ISDEEMEDPOSITIVE>${isCr?'Yes':'No'}</ISDEEMEDPOSITIVE>\n    <AMOUNT>${isCr?'':'-'}${amt}</AMOUNT>\n  </ALLLEDGERENTRIES.LIST>\n</VOUCHER>`
      }).join('')
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ENVELOPE>\n  <HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>\n  <BODY>\n    <IMPORTDATA>\n      <REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${escape(tally.companyName||invCfg.companyName||'Dhangro')}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC>\n      <REQUESTDATA>${voucherXml}\n      </REQUESTDATA>\n    </IMPORTDATA>\n  </BODY>\n</ENVELOPE>`
      return new NextResponse(xml, { status: 200, headers: { 'Content-Type':'application/xml', 'Content-Disposition': `attachment; filename="tally_export_${from.toISOString().slice(0,10)}_${to.toISOString().slice(0,10)}.xml"` } })
    }

    // ===== INVOICE / RECEIPT PDF (server-rendered HTML for print/save-as-PDF) =====
    async function nextInvoiceNo(db) {
      const cfg = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const yr = new Date().getFullYear()
      const key = cfg.resetYearly ? `${yr}` : 'ALL'
      const counter = await db.collection('invoiceCounters').findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' })
      const seq = counter.value?.seq || counter.seq || 1
      return `${cfg.prefix||'DHNGRO/'}${yr}-${yr+1}/${String(seq).padStart(5,'0')}`
    }
    if (route === '/invoices/create' && method === 'POST') {
      const body = await request.json()
      const cfg = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const items = (body.items||[]).map(it => ({
        description: it.description||'', hsn: it.hsn||'998311', qty: Number(it.qty||1), rate: Number(it.rate||0), amount: Number(it.qty||1)*Number(it.rate||0)
      }))
      const subtotal = items.reduce((a,i)=>a+i.amount, 0)
      const isIntraState = (body.customer?.state||'').toLowerCase() === (cfg.state||'Uttarakhand').toLowerCase()
      const cgst = isIntraState ? subtotal * (cfg.cgstPct||9) / 100 : 0
      const sgst = isIntraState ? subtotal * (cfg.sgstPct||9) / 100 : 0
      const igst = !isIntraState ? subtotal * (cfg.igstPct||18) / 100 : 0
      const roundOff = Math.round((subtotal+cgst+sgst+igst) - Math.floor(subtotal+cgst+sgst+igst))
      const total = Math.floor(subtotal+cgst+sgst+igst) + (roundOff>0.5?1:0)
      const invoiceNo = await nextInvoiceNo(db)
      const doc = {
        id: uuidv4(),
        invoiceNo,
        invoiceType: body.invoiceType||'taxation',
        date: new Date(),
        customer: body.customer || {},
        items,
        subtotal, cgst, sgst, igst, roundOff, total,
        currency: 'INR',
        status: body.status || 'unpaid',
        paymentMethod: body.paymentMethod || '',
        referenceNo: body.referenceNo || '',
        notes: body.notes || '',
        createdBy: user.email,
        createdAt: new Date()
      }
      await db.collection('invoices').insertOne(doc)
      // Auto-post ledger: Sales Cr, Debtor/Cash Dr
      const tally = (await db.collection('settings').findOne({ key:'tally' }))?.value || {}
      const incomeLedger = body.invoiceType==='software' ? tally.ledgers?.software_income : body.invoiceType==='registration' ? tally.ledgers?.registration_fee : tally.ledgers?.taxation_income
      const bankLedger = body.paymentMethod==='razorpay' ? tally.ledgers?.razorpay_bank : tally.ledgers?.cash
      await db.collection('ledger').insertOne({ id: uuidv4(), voucherNo: invoiceNo, voucherType:'Sales', voucherDate: new Date(), ledger: incomeLedger||'Service Income', credit: subtotal, debit:0, narration: `Invoice ${invoiceNo}`, referenceNo: invoiceNo, createdBy: user.email, createdAt: new Date() })
      if (cgst) await db.collection('ledger').insertOne({ id: uuidv4(), voucherNo: invoiceNo, voucherType:'Sales', voucherDate:new Date(), ledger: tally.ledgers?.gst_output_cgst||'Output CGST', credit: cgst, debit:0, narration:'CGST', referenceNo: invoiceNo, createdBy: user.email, createdAt:new Date() })
      if (sgst) await db.collection('ledger').insertOne({ id: uuidv4(), voucherNo: invoiceNo, voucherType:'Sales', voucherDate:new Date(), ledger: tally.ledgers?.gst_output_sgst||'Output SGST', credit: sgst, debit:0, narration:'SGST', referenceNo: invoiceNo, createdBy: user.email, createdAt:new Date() })
      if (igst) await db.collection('ledger').insertOne({ id: uuidv4(), voucherNo: invoiceNo, voucherType:'Sales', voucherDate:new Date(), ledger: tally.ledgers?.gst_output_igst||'Output IGST', credit: igst, debit:0, narration:'IGST', referenceNo: invoiceNo, createdBy: user.email, createdAt:new Date() })
      await db.collection('ledger').insertOne({ id: uuidv4(), voucherNo: invoiceNo, voucherType:'Sales', voucherDate:new Date(), ledger: bankLedger||'Cash-in-Hand', debit: total, credit:0, narration:`Received for ${invoiceNo}`, referenceNo: invoiceNo, createdBy: user.email, createdAt:new Date() })
      return j({ ok:true, invoice: cleanOne(doc) })
    }
    if (route.startsWith('/invoices/render/') && method === 'GET') {
      const id = route.slice('/invoices/render/'.length)
      const inv = await db.collection('invoices').findOne({ id })
      if (!inv) return j({ error:'Not found' }, 404)
      const cfg = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const rupee = (n) => `\u20b9${Number(n||0).toFixed(2)}`
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${inv.invoiceNo}</title><style>*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;margin:0;padding:32px;color:#0f172a}.brand{display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;border-bottom:3px solid #1d4ed8}.brand img{height:56px}.title{font-size:32px;font-weight:900;color:#1d4ed8}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0}.card{border:1px solid #e2e8f0;border-radius:10px;padding:12px}.card h4{margin:0 0 6px;color:#64748b;text-transform:uppercase;font-size:11px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #e2e8f0;padding:8px;font-size:13px}th{background:#f1f5f9;text-align:left}.tot{background:#fef3c7;font-weight:900}.footer{margin-top:32px;font-size:11px;color:#64748b;text-align:center;border-top:1px dashed #cbd5e1;padding-top:12px}.badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700}.paid{background:#d1fae5;color:#065f46}.unpaid{background:#fee2e2;color:#991b1b}@media print{body{padding:16px}}</style></head><body><div class="brand"><div style="display:flex;align-items:center;gap:12px"><img src="${cfg.logo||''}"/><div><div class="title">${cfg.brand||'Dhangro'}</div><div style="font-size:11px;color:#64748b">${cfg.address||''}</div><div style="font-size:11px;color:#64748b">${cfg.email||''} \u2022 ${cfg.mobile||''}${cfg.gstin?` \u2022 GSTIN: ${cfg.gstin}`:''}</div></div></div><div style="text-align:right"><div style="font-size:22px;font-weight:900">TAX INVOICE</div><div style="font-size:12px">${inv.invoiceNo}</div><div style="font-size:11px;color:#64748b">Date: ${new Date(inv.date).toLocaleDateString('en-IN')}</div><span class="badge ${inv.status==='paid'?'paid':'unpaid'}">${(inv.status||'unpaid').toUpperCase()}</span></div></div><div class="grid"><div class="card"><h4>Bill To</h4><div style="font-weight:700">${inv.customer.name||''}</div><div style="font-size:12px">${inv.customer.address||''}</div><div style="font-size:12px">${inv.customer.city||''} ${inv.customer.state||''} ${inv.customer.pincode||''}</div>${inv.customer.gstin?`<div style="font-size:12px">GSTIN: ${inv.customer.gstin}</div>`:''}<div style="font-size:12px">${inv.customer.mobile||''} \u2022 ${inv.customer.email||''}</div></div><div class="card"><h4>Payment</h4><div style="font-size:12px">Method: ${inv.paymentMethod||'-'}</div><div style="font-size:12px">Reference: ${inv.referenceNo||'-'}</div><div style="font-size:12px">Type: ${inv.invoiceType||''}</div></div></div><table><thead><tr><th>#</th><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th style="text-align:right">Amount</th></tr></thead><tbody>${inv.items.map((it,i)=>`<tr><td>${i+1}</td><td>${it.description}</td><td>${it.hsn}</td><td>${it.qty}</td><td>${rupee(it.rate)}</td><td style="text-align:right">${rupee(it.amount)}</td></tr>`).join('')}<tr><td colspan="5" style="text-align:right">Subtotal</td><td style="text-align:right">${rupee(inv.subtotal)}</td></tr>${inv.cgst?`<tr><td colspan="5" style="text-align:right">CGST @ ${cfg.cgstPct||9}%</td><td style="text-align:right">${rupee(inv.cgst)}</td></tr>`:''}${inv.sgst?`<tr><td colspan="5" style="text-align:right">SGST @ ${cfg.sgstPct||9}%</td><td style="text-align:right">${rupee(inv.sgst)}</td></tr>`:''}${inv.igst?`<tr><td colspan="5" style="text-align:right">IGST @ ${cfg.igstPct||18}%</td><td style="text-align:right">${rupee(inv.igst)}</td></tr>`:''}<tr><td colspan="5" style="text-align:right">Round Off</td><td style="text-align:right">${rupee(inv.roundOff)}</td></tr><tr class="tot"><td colspan="5" style="text-align:right">TOTAL</td><td style="text-align:right">${rupee(inv.total)}</td></tr></tbody></table><div style="margin-top:16px;font-size:11px;white-space:pre-line;color:#475569"><b>Terms & Conditions</b>\n${cfg.terms||''}</div>${inv.notes?`<div style="margin-top:8px;font-size:11px;color:#475569"><b>Notes:</b> ${inv.notes}</div>`:''}<div style="margin-top:40px;display:flex;justify-content:flex-end"><div style="text-align:center"><div style="border-top:1px solid #94a3b8;padding-top:6px;min-width:220px">${cfg.signatoryName||'Authorised Signatory'}</div></div></div><div class="footer">${cfg.footerNote||''}</div><script>window.onload=()=>{setTimeout(()=>window.print(),500)}</script></body></html>`
      return new NextResponse(html, { status: 200, headers: { 'Content-Type':'text/html; charset=utf-8' } })
    }

    // ===== AGREEMENTS =====
    if (route === '/agreements/generate' && method === 'POST') {
      const body = await request.json()
      const tpl = await db.collection('agreementTemplates').findOne({ id: body.templateId })
      if (!tpl) return j({ error: 'Template not found' }, 404)
      const inv = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const vars = {
        name: body.name||'', mobile: body.mobile||'', email: body.email||'', address: body.address||'',
        role: body.role||'Partner', date: new Date().toLocaleDateString('en-IN'), fee: body.fee||'0',
        commission: body.commission||'As per grid', brand_name: inv.brand||'Dhangro',
        domain: body.domain||'', company_name: 'Lakshya Tax Consultancy Services India Private Limited',
        pan: body.pan||'', gst: body.gst||inv.gstin||'', signature: body.signature||body.name||''
      }
      let rendered = tpl.body
      for (const [k,v] of Object.entries(vars)) rendered = rendered.replaceAll(`{{${k}}}`, String(v))
      const agr = {
        id: uuidv4(), templateId: tpl.id, templateSlug: tpl.slug, templateName: tpl.name,
        recipientName: body.name||'', recipientMobile: body.mobile||'', recipientEmail: body.email||'',
        variables: vars, renderedHtml: rendered,
        status: body.accepted ? 'accepted' : 'draft', accepted: !!body.accepted,
        acceptedAt: body.accepted ? new Date() : null, acceptedIp: body.acceptedIp || '',
        createdBy: user.email, createdAt: new Date()
      }
      await db.collection('agreements').insertOne(agr)
      return j({ ok:true, agreement: cleanOne(agr) })
    }
    if (route.startsWith('/agreements/render/') && method === 'GET') {
      const id = route.slice('/agreements/render/'.length)
      const agr = await db.collection('agreements').findOne({ id })
      if (!agr) return j({ error:'Not found' }, 404)
      const inv = (await db.collection('settings').findOne({ key:'invoice' }))?.value || {}
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${agr.templateName}</title><style>body{font-family:Inter,Arial,sans-serif;max-width:800px;margin:0 auto;padding:40px;color:#0f172a;line-height:1.6}.brand{display:flex;align-items:center;gap:12px;padding-bottom:16px;border-bottom:3px solid #1d4ed8;margin-bottom:24px}.brand img{height:52px}h1{color:#1d4ed8}.stamp{margin-top:32px;padding:12px;background:#f1f5f9;border-radius:10px;font-size:12px;color:#475569}@media print{body{padding:20px}}</style></head><body><div class="brand"><img src="${inv.logo||''}"/><div><div style="font-size:22px;font-weight:900;color:#1d4ed8">${inv.brand||'Dhangro'}</div><div style="font-size:11px;color:#64748b">${inv.address||''} \u2022 ${inv.email||''}</div></div></div>${agr.renderedHtml}<div class="stamp">Agreement ID: ${agr.id}<br/>Generated: ${new Date(agr.createdAt).toLocaleString('en-IN')}<br/>${agr.accepted?`Accepted: ${new Date(agr.acceptedAt).toLocaleString('en-IN')} \u2022 IP: ${agr.acceptedIp||'unknown'}`:'Status: Draft'}</div><script>window.onload=()=>{setTimeout(()=>window.print(),500)}</script></body></html>`
      return new NextResponse(html, { status: 200, headers: { 'Content-Type':'text/html; charset=utf-8' } })
    }
    if (route.startsWith('/agreements/accept/') && method === 'POST') {
      const id = route.slice('/agreements/accept/'.length)
      const ip = request.headers.get('x-forwarded-for') || 'unknown'
      await db.collection('agreements').updateOne({ id }, { $set:{ status:'accepted', accepted:true, acceptedAt:new Date(), acceptedIp: ip, updatedAt:new Date() } })
      return j({ ok:true })
    }

    // ===== ADVANCED CUSTOM REPORT =====
    if (route === '/reports/build' && method === 'POST') {
      const body = await request.json()
      const map = { leads:'leads', 'loan-leads':'loanLeads', 'insurance-apps':'insuranceApplications', users:'users', 'webinar-registrations':'webinarRegistrations', 'gromo-logs':'gromoLogs', ledger:'ledger', invoices:'invoices', 'audit-logs':'auditLogs' }
      const col = map[body.module]
      if (!col) return j({ error:'Unknown module' }, 400)
      const filter = {}
      if (body.from) filter.createdAt = { ...(filter.createdAt||{}), $gte: new Date(body.from) }
      if (body.to)   filter.createdAt = { ...(filter.createdAt||{}), $lte: new Date(body.to) }
      if (body.filters) for (const [k,v] of Object.entries(body.filters)) if (v!==undefined && v!=='') filter[k] = v
      const sortDir = body.sortDir === 'asc' ? 1 : -1
      const sortField = body.sortBy || 'createdAt'
      const rows = await db.collection(col).find(filter).sort({ [sortField]: sortDir }).limit(body.limit || 2000).toArray()
      let groupData = null
      if (body.groupBy) {
        const g = {}
        for (const r of rows) {
          const key = r[body.groupBy] || 'unspecified'
          if (!g[key]) g[key] = { key, count:0, sum:0 }
          g[key].count++
          if (body.sumField) g[key].sum += Number(r[body.sumField] || 0)
        }
        groupData = Object.values(g).sort((a,b)=>b.count-a.count)
      }
      return j({ ok:true, count: rows.length, rows: clean(rows), groupData, filter })
    }

    // ===== BACKUP (JSON dump of key collections) =====
    if (route === '/backups/create' && method === 'POST') {
      const cols = ['users','services','categories','menus','pages','leads','webinars','webinarRegistrations','webinarReminders','templates','messageLogs','auditLogs','activityLogs','files','facebookLeadLogs','insuranceApplications','loanProducts','loanLeads','gromoLogs','ledger','invoices','agreementTemplates','agreements','notifications','tasks','settings','roles']
      const dump = {}
      for (const c of cols) dump[c] = await db.collection(c).find({}).limit(10000).toArray()
      const size = Buffer.byteLength(JSON.stringify(dump))
      const rec = { id: uuidv4(), name: 'backup-'+new Date().toISOString(), size, createdAt: new Date(), collections: cols.length }
      await db.collection('backups').insertOne(rec)
      return new NextResponse(JSON.stringify(dump), { status: 200, headers: { 'Content-Type':'application/json', 'Content-Disposition': `attachment; filename="dhangro_backup_${new Date().toISOString().slice(0,10)}.json"` } })
    }

    // ===== REPORTS / CSV EXPORT =====
    if (route.startsWith('/reports/export/') && method === 'GET') {
      const type = route.slice('/reports/export/'.length)
      const map = { 'leads':'leads','loan-leads':'loanLeads','insurance-apps':'insuranceApplications','users':'users','webinar-registrations':'webinarRegistrations','gromo-logs':'gromoLogs' }
      const col = map[type]
      if (!col) return j({ error: 'Unknown report type' }, 400)
      const rows = await db.collection(col).find({}).sort({ createdAt: -1 }).limit(5000).toArray()
      if (rows.length === 0) return new NextResponse('', { status: 200, headers: { 'Content-Type':'text/csv', 'Content-Disposition': `attachment; filename="${type}.csv"` } })
      const flatten = (o, prefix='') => Object.entries(o).reduce((acc,[k,v]) => {
        if (k === '_id' || k === 'password') return acc
        const key = prefix ? `${prefix}.${k}` : k
        if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) Object.assign(acc, flatten(v, key))
        else acc[key] = v instanceof Date ? v.toISOString() : Array.isArray(v) ? JSON.stringify(v) : (v==null?'':String(v).replace(/\n/g,' '))
        return acc
      }, {})
      const flat = rows.map(r => flatten(r))
      const keys = Array.from(new Set(flat.flatMap(f => Object.keys(f))))
      const csv = [keys.join(','), ...flat.map(r => keys.map(k => {
        const val = r[k] ?? ''
        return `"${String(val).replace(/"/g,'""')}"`
      }).join(','))].join('\n')
      return new NextResponse(csv, { status: 200, headers: { 'Content-Type':'text/csv', 'Content-Disposition': `attachment; filename="${type}.csv"` } })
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
