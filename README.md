# Dhangro

Multi-tenant fintech / insurance / loan / taxation / software marketplace platform.

## Tech
- Next.js 15 (App Router) + React 18
- MongoDB (via Node driver)
- Tailwind CSS + shadcn/ui + lucide-react
- Session-based auth with scrypt password hashing
- PWA (manifest + service worker + offline fallback)

## Routes
- Main website: `/`
- Super Admin: `/admin`
- Whitelabel Admin: `/whitelabel`
- Distributor: `/distributor`
- Retailer/Advisor: `/retailer`
- Login: `/login`
- Facebook webhook: `/api/webhook/facebook`

## Demo Super Admin
- Email: `admin@dhangro.com`
- Password: `Admin@12345`

## Business
- Name: Dhangro
- Address: Bazpur, Udham Singh Nagar, Uttarakhand - 262401
- Email: info@dhangro.com
- Mobile: 9917755860

## Run
```
yarn install
yarn dev
```

Environment (`.env`):
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=dhangro
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

On first request the API seeds:
- Super Admin user
- 6 categories (Fintech, Loans, Insurance, Taxation, Software, Academy)
- 10 sample services
- 10 menu items
- Message templates
- API settings placeholders (Facebook, WhatsApp, SMS, SMTP, App/PWA)

## Key APIs
- `POST /api/auth/login` – login
- `GET  /api/public/services|categories|menus|webinars|app` – public site data
- `POST /api/public/lead` – capture lead (auto-webinar registration when configured)
- `POST /api/public/webinar-register` – register for a webinar
- `GET/POST/PUT/DELETE /api/services|categories|menus|leads|webinars|webinar-reminders|templates|users|roles|audit-logs|facebook-logs` – admin CRUD (auth required)
- `GET/PUT /api/settings/:key` – settings vault (app, facebook, whatsapp, sms, smtp)
- `GET/POST /api/webhook/facebook` – Facebook Lead Ads webhook (verify + ingest)

## Facebook Lead → Webinar Automation
1. Open **Super Admin → Settings**.
2. Copy the Webhook URL and Verify Token, register them in Meta App → Webhooks → Page → `leadgen`.
3. Fill App ID, Access Token, Page ID, Form ID.
4. Choose Auto Webinar and toggle Auto Webinar Enabled.
5. Any incoming Facebook lead is:
   - created in CRM (source=`facebook_ads`)
   - auto-tagged & assigned
   - auto-registered in the selected webinar
   - queued a confirmation message in Message Logs
   - logged in Facebook Webhook Logs
