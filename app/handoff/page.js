'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Printer, Download } from 'lucide-react'

const LOGO = 'https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png'

export default function Handoff() {
  const base = typeof window !== 'undefined' ? window.location.origin : 'https://dhangro.com'

  useEffect(() => {
    document.title = 'Dhangro - Platform Handoff Document'
  }, [])

  const printPdf = () => window.print()

  const rows = [
    { k: 'Main Website', v: `${base}/`, note: 'Public homepage (colorful hero, dynamic services)' },
    { k: 'Super Admin Panel', v: `${base}/admin`, note: 'Full control - 20+ tabs' },
    { k: 'Login Page', v: `${base}/login`, note: 'Universal login for all roles' },
    { k: 'Customer Sign-up (B2C)', v: `${base}/register`, note: 'Customers can buy services' },
    { k: 'Partner Sign-up (B2B)', v: `${base}/register?type=partner`, note: 'Retailer / Distributor / Whitelabel' },
    { k: 'Loans Page', v: `${base}/loans`, note: 'Check Best Loan Offer button (GroMo/IndiaSales)' },
    { k: 'Insurance Advisor Application', v: `${base}/apply/insurance-advisor`, note: 'Lead form with disclaimer + consent' },
    { k: 'DSC Partner Application', v: `${base}/apply/dsc-partner`, note: 'PentaSign DSC partner leads' },
    { k: 'Whitelabel Panel', v: `${base}/whitelabel`, note: 'B2B partner dashboard' },
    { k: 'Distributor Panel', v: `${base}/distributor`, note: 'B2B partner dashboard' },
    { k: 'Retailer / Advisor Panel', v: `${base}/retailer`, note: 'B2B partner dashboard' },
    { k: 'Facebook Lead Webhook', v: `${base}/api/webhook/facebook`, note: 'Verify token: Super Admin → GroMo/IndiaSales' }
  ]

  const superAdminTabs = [
    'Dashboard', 'Platform B2B/B2C', 'Loan Offer Link', 'GroMo/IndiaSales', 'Eko Fintech',
    'DSC / PentaSign', 'WhatsApp', 'Loan Products', 'Loan CRM', 'Accounting', 'Tally XML',
    'Invoices', 'Agreements', 'Advanced Reports', 'CSV Exports', 'Services', 'Categories',
    'Menus', 'Pages', 'Leads (CRM)', 'Insurance Apps', 'Webinars', 'Reminders', 'Templates',
    'Users', 'Roles', 'Settings', 'Audit Logs', 'FB Webhook Logs'
  ]

  const publicApis = [
    'GET  /api/public/menus',
    'GET  /api/public/categories',
    'GET  /api/public/services',
    'GET  /api/public/services-all',
    'GET  /api/public/loan-offer',
    'GET  /api/public/loan-products',
    'GET  /api/public/webinars',
    'GET  /api/public/dsc-config',
    'GET  /api/public/insurance-config',
    'GET  /api/public/platform',
    'GET  /api/public/app',
    'POST /api/public/lead',
    'POST /api/public/register/b2c',
    'POST /api/public/register/b2b',
    'POST /api/public/insurance-application',
    'POST /api/public/dsc-application',
    'POST /api/public/webinar-register'
  ]

  const protectedApis = [
    'POST /api/auth/login    (returns Bearer token)',
    'GET  /api/auth/me       (current user)',
    'POST /api/auth/logout',
    'GET  /api/stats         (dashboard)',
    'GET/POST /api/services|categories|menus|pages|leads|webinars|webinar-reminders|templates|users|roles',
    'GET  /api/settings                   (masked secrets)',
    'PUT  /api/settings/<key>             (encrypted at rest)',
    'POST /api/gromo/loan-dedupe          (B2B only)',
    'POST /api/gromo/loan-lead-push       (B2B only)',
    'POST /api/gromo/transfer-token       (B2B only)',
    'POST /api/eko/generate-headers       (B2B only)',
    'POST /api/eko/customer-balance',
    'POST /api/eko/pan-verify',
    'POST /api/eko/aeps/balance-inquiry',
    'POST /api/eko/aeps/withdraw',
    'POST /api/eko/dmt/send-money',
    'POST /api/eko/bbps/pay',
    'POST /api/eko/ekyc/aadhaar-otp',
    'GET  /api/eko/wallets',
    'POST /api/whatsapp/send',
    'POST /api/ledger/post',
    'POST /api/invoices/create',
    'GET  /api/invoices/render/<id>       (HTML → save as PDF)',
    'POST /api/agreements/generate',
    'GET  /api/agreements/render/<id>     (HTML → save as PDF)',
    'GET  /api/tally/export?from=&to=     (Tally Prime XML)',
    'POST /api/reports/build              (custom reports)',
    'GET  /api/reports/export/<type>      (CSV)',
    'POST /api/backups/create             (full JSON dump)'
  ]

  return (
    <div className="min-h-screen bg-white text-slate-900" id="handoff">
      <style>{`
        @page { size: A4; margin: 15mm 12mm; }
        @media print {
          .no-print { display: none !important; }
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          #handoff { padding: 0 !important; }
          .page-break { page-break-before: always; }
        }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 11px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; }
        code { background:#f1f5f9; padding: 1px 5px; border-radius:4px; font-size: 11px; color:#0f172a; }
        h1 { font-size: 28px; color:#1d4ed8; margin: 0 0 4px }
        h2 { font-size: 18px; color:#0f172a; margin: 16px 0 6px; border-bottom: 2px solid #10b981; padding-bottom: 4px }
        h3 { font-size: 14px; color:#0f172a; margin: 12px 0 4px }
        .brand { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 4px solid #f97316; margin-bottom: 20px }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; color: white; background: linear-gradient(90deg,#1d4ed8,#10b981,#f97316); margin-left: 6px }
        .cred { background: linear-gradient(135deg,#dbeafe,#dcfce7,#fed7aa); padding: 12px; border-radius: 10px; margin: 8px 0; border: 2px solid #f97316 }
        .cred b { color: #7c2d12 }
        .warn { background: #fff7ed; border-left: 4px solid #f97316; padding: 8px 12px; margin: 8px 0; font-size: 11px; color: #7c2d12 }
        .footer { margin-top: 24px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 10px; color: #64748b; text-align: center }
      `}</style>

      <div className="no-print p-6 flex justify-between items-center bg-slate-100 border-b">
        <div className="text-sm">
          <b>Dhangro Handoff Document</b> — Preview below. Click <b>Print / Save as PDF</b> to download.
        </div>
        <Button onClick={printPdf} className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-bold">
          <Printer className="w-4 h-4 mr-2"/>Print / Save as PDF
        </Button>
      </div>

      <div style={{ padding: '28px 32px', maxWidth: 900, margin: '0 auto' }}>
        <div className="brand">
          <img src={LOGO} alt="Dhangro" style={{ height: 60 }}/>
          <div>
            <h1>Dhangro Platform<span className="badge">HANDOFF</span></h1>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Grow Together, Digitally • Fintech · Loans · Insurance · Taxation · Software · Academy
            </div>
            <div style={{ fontSize: 10, color: '#64748b' }}>
              Powered by Lakshya Tax Consultancy Services India Private Limited
            </div>
          </div>
        </div>

        <h2>Company Details</h2>
        <table>
          <tbody>
            <tr><th style={{width: '30%'}}>Business Name</th><td>Dhangro</td></tr>
            <tr><th>Registered Address</th><td>Bazpur, Udham Singh Nagar, Uttarakhand — 262401</td></tr>
            <tr><th>Email</th><td>info@dhangro.com</td></tr>
            <tr><th>Mobile</th><td>+91 99177 55860</td></tr>
            <tr><th>Powered By</th><td>Lakshya Tax Consultancy Services India Private Limited</td></tr>
            <tr><th>Deployment URL</th><td><code>{base}</code></td></tr>
            <tr><th>Generated On</th><td>{new Date().toLocaleString('en-IN')}</td></tr>
          </tbody>
        </table>

        <h2>🔑 Super Admin Login</h2>
        <div className="cred">
          <div><b>Login URL:</b> <code>{base}/login</code></div>
          <div><b>Email:</b> <code>admin@dhangro.com</code></div>
          <div><b>Password:</b> <code>Admin@12345</code></div>
          <div><b>Role:</b> Super Admin (full access)</div>
        </div>
        <div className="warn">
          ⚠ SECURITY: Change the default password immediately after first login from <b>Super Admin → Users</b>.
        </div>

        <h2>🌐 All Access URLs</h2>
        <table>
          <thead><tr><th style={{width: '30%'}}>Page</th><th>URL</th><th style={{width: '35%'}}>Purpose</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.k}><td><b>{r.k}</b></td><td><code>{r.v}</code></td><td>{r.note}</td></tr>
            ))}
          </tbody>
        </table>

        <h2>👥 User Roles</h2>
        <table>
          <thead><tr><th>Role</th><th>Type</th><th>Access</th></tr></thead>
          <tbody>
            <tr><td><b>Super Admin</b></td><td>Staff</td><td>Full platform, credential vault, all modules</td></tr>
            <tr><td><b>Staff</b></td><td>Staff</td><td>Assigned modules (configurable in Roles tab)</td></tr>
            <tr><td><b>Whitelabel Admin</b></td><td>B2B</td><td>Own tenant, sub-distributors, Eko/GroMo commissions</td></tr>
            <tr><td><b>Distributor</b></td><td>B2B</td><td>Own retailer network + commission slabs</td></tr>
            <tr><td><b>Retailer / Advisor</b></td><td>B2B</td><td>AEPS, DMT, BBPS, Loans, Insurance leads</td></tr>
            <tr><td><b>Customer</b></td><td>B2C</td><td>Taxation, Software, Academy — direct purchase only</td></tr>
          </tbody>
        </table>

        <h2>🛠️ Super Admin — All Tabs (29)</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'4px', fontSize: 11 }}>
          {superAdminTabs.map(t => <div key={t}>• {t}</div>)}
        </div>

        <div className="page-break"></div>

        <h2>🔐 Credential Vault (Where to add your API keys)</h2>
        <p style={{ fontSize: 12 }}>All credentials are <b>AES-256-CBC encrypted at rest</b> using <code>DHANGRO_MASTER_KEY</code>. UI shows only last-4-digit hint. Never exposed to browser.</p>
        <table>
          <thead><tr><th>Integration</th><th>Where to Enter</th><th>Test Mode</th></tr></thead>
          <tbody>
            <tr><td><b>GroMo / IndiaSales</b> (Loans)</td><td>Super Admin → GroMo/IndiaSales</td><td>Toggle Test/Mock Mode OFF after entering Org API Key + Auth Key</td></tr>
            <tr><td><b>Eko v3</b> (AEPS/DMT/BBPS)</td><td>Super Admin → Eko Fintech</td><td>Enter Developer Key + Initiator ID + Authenticator Key + turn Test Mode OFF</td></tr>
            <tr><td><b>PentaSign</b> (DSC)</td><td>Super Admin → DSC / PentaSign</td><td>API Mode: manual / api / future — Manual works out-of-box (email/webhook)</td></tr>
            <tr><td><b>WhatsApp</b> (WATI, Interakt, Gupshup, Meta Cloud, AiSensy)</td><td>Super Admin → WhatsApp</td><td>Manual mode (wa.me) works without any key. Add API Token for auto-send.</td></tr>
            <tr><td><b>Facebook Lead Ads</b></td><td>Super Admin → Settings → Facebook</td><td>Copy Webhook URL + Verify Token, register on Meta Developer Portal</td></tr>
            <tr><td><b>Razorpay</b> (B2C checkout)</td><td>Super Admin → Platform B2B/B2C → Payment Gateway</td><td>Select provider, add Key ID + Secret, enable</td></tr>
            <tr><td><b>SMTP</b> (Email)</td><td>Super Admin → Settings → SMTP</td><td>Host, port, user, password (masked)</td></tr>
            <tr><td><b>SMS</b> (Gateway)</td><td>Super Admin → Settings → SMS</td><td>Gateway, API Key, Sender ID</td></tr>
          </tbody>
        </table>

        <h2>💾 Public API Endpoints (no auth)</h2>
        <ul style={{ fontSize: 11, columns: 2, listStyle:'none', padding:0 }}>
          {publicApis.map(a => <li key={a}><code>{a}</code></li>)}
        </ul>

        <h2>🔐 Protected API Endpoints (Bearer token)</h2>
        <ul style={{ fontSize: 11, listStyle:'none', padding:0 }}>
          {protectedApis.map(a => <li key={a}><code>{a}</code></li>)}
        </ul>

        <div className="page-break"></div>

        <h2>💰 Loan Products (Editable Commission)</h2>
        <table>
          <thead><tr><th>Product</th><th>Code</th><th>Default Commission</th><th>Provider</th></tr></thead>
          <tbody>
            <tr><td>Personal Loan</td><td>PL</td><td>2.25%</td><td>GroMo</td></tr>
            <tr><td>Credit Card</td><td>CC</td><td>₹2,000 flat</td><td>GroMo</td></tr>
            <tr><td>Business Loan</td><td>BL</td><td>2.00%</td><td>GroMo</td></tr>
            <tr><td>Home Loan</td><td>HL</td><td>0.50%</td><td>GroMo</td></tr>
            <tr><td>Loan Against Property</td><td>LAP</td><td>1.00%</td><td>GroMo</td></tr>
            <tr><td>Vehicle Loan</td><td>VL</td><td>1.00%</td><td>GroMo</td></tr>
            <tr><td>Gold Loan</td><td>GL</td><td>0.75%</td><td>GroMo</td></tr>
            <tr><td>Demat Account</td><td>DEMAT</td><td>₹400 flat</td><td>GroMo</td></tr>
            <tr><td>Savings Account</td><td>SA</td><td>₹200 flat</td><td>GroMo</td></tr>
          </tbody>
        </table>

        <h2>🏛️ Ecosystem Snapshot (from seed)</h2>
        <table>
          <tbody>
            <tr><th>Categories</th><td>6 (Fintech, Loans, Insurance, Taxation, Software, Academy)</td></tr>
            <tr><th>Services (dynamic)</th><td>47+ (all editable, add/remove from Super Admin → Services)</td></tr>
            <tr><th>Loan Products</th><td>9 (Personal, Credit Card, Business, Home, LAP, Vehicle, Gold, Demat, Savings)</td></tr>
            <tr><th>Insurance Partners</th><td>LIC, HDFC Life, SBI Life, ICICI Pru, Max Life, Bajaj Allianz, Star Health, Care Health</td></tr>
            <tr><th>Agreement Templates</th><td>8 (Retailer, Distributor, Whitelabel, Insurance Declaration, KYC, T&C, Privacy, Refund)</td></tr>
            <tr><th>Message Templates</th><td>Webinar Confirm, Reminder 30-min, Lead Welcome (editable)</td></tr>
            <tr><th>Encryption</th><td>AES-256-CBC vault + scrypt password hashing</td></tr>
            <tr><th>PWA</th><td>manifest.json + service worker + offline page + Install Dhangro App button</td></tr>
          </tbody>
        </table>

        <h2>🚀 Production Deployment (Hostinger / VPS)</h2>
        <ol style={{ fontSize: 11 }}>
          <li>Point domain A record to VPS IP</li>
          <li>Install Node 20 LTS, MongoDB 7, Redis, Nginx, PM2 (see <code>/app/deployment.md</code>)</li>
          <li>Create <code>/opt/dhangro/.env</code> with unique <code>DHANGRO_MASTER_KEY=$(openssl rand -hex 32)</code></li>
          <li><code>yarn install && yarn build</code></li>
          <li><code>pm2 start yarn --name dhangro -- start && pm2 save</code></li>
          <li>Nginx reverse proxy + Certbot SSL (wildcard for whitelabel subdomains)</li>
          <li>Register Facebook, GroMo, Razorpay webhook URLs</li>
          <li>Change Super Admin password from default</li>
        </ol>
        <p style={{ fontSize: 11 }}>Docker alternative: <code>docker compose up -d</code> (Mongo + Redis + App + Nginx in one shot).</p>

        <div className="footer">
          Generated by Dhangro Platform on {new Date().toLocaleString('en-IN')} &nbsp;•&nbsp;
          Powered by <b>Lakshya Tax Consultancy Services India Private Limited</b>
        </div>
      </div>

      <div className="no-print p-6 text-center">
        <Button onClick={printPdf} size="lg" className="bg-gradient-to-r from-blue-600 via-emerald-500 to-orange-500 text-white font-bold">
          <Download className="w-4 h-4 mr-2"/>Save as PDF (Ctrl+P → Save as PDF)
        </Button>
      </div>
    </div>
  )
}
