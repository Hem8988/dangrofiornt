'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'

const api = async (path) => {
  const res = await fetch(`/api${path}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('Not found')
  return res.json()
}

export default function PolicyPage({ params }) {
  const { slug } = React.use(params)
  const [page, setPage] = useState(null)
  const [otherPages, setOtherPages] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api(`/public/pages/${slug}`).then(setPage).catch(() => setPage(null)).finally(() => setLoading(false))
    api('/public/pages').then((list) => setOtherPages(list.filter(p => p.isPolicy))).catch(() => {})
  }, [slug])

  if (loading) return <div className="min-h-screen grid place-items-center text-slate-500">Loading...</div>
  if (!page) return (
    <div className="min-h-screen grid place-items-center text-center px-4">
      <div>
        <div className="text-6xl">🔍</div>
        <div className="mt-4 text-2xl font-bold">Page not found</div>
        <Link href="/"><Button className="mt-4">Go Home</Button></Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <img src="https://customer-assets.emergentagent.com/job_lead-webinar-hub/artifacts/2e4buw3x_dhangro-logo-new%20-%20Copy.png" alt="Dhangro" className="h-9 w-auto" />
            <span className="font-black text-slate-900 hidden sm:inline">Dhangro</span>
          </Link>
          <Link href="/">
            <Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4 mr-1" />Back to Home</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-r from-blue-700 via-emerald-600 to-orange-500 text-white py-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur grid place-items-center text-3xl border border-white/30">{page.icon || '📄'}</div>
            <div>
              <div className="text-xs uppercase tracking-wider text-white/80 flex items-center gap-1"><FileText className="w-3 h-3" /> Legal & Compliance</div>
              <h1 className="text-3xl md:text-4xl font-black mt-1">{page.title}</h1>
            </div>
          </div>
        </div>
      </section>

      {/* Content + Sidebar */}
      <section className="py-10">
        <div className="container mx-auto px-4 grid lg:grid-cols-4 gap-6">
          <aside className="lg:col-span-1 order-2 lg:order-1">
            <div className="bg-white rounded-2xl border-2 border-slate-100 p-4 sticky top-20">
              <div className="text-xs font-bold uppercase text-slate-500 mb-2">Legal Pages</div>
              <div className="space-y-1">
                {otherPages.map(p => (
                  <Link key={p.slug} href={`/policy/${p.slug}`}>
                    <div className={`px-3 py-2 rounded-md text-sm transition ${p.slug === slug ? 'bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-semibold' : 'text-slate-700 hover:bg-slate-100'}`}>
                      <span className="mr-1">{p.icon}</span>{p.title}
                    </div>
                  </Link>
                ))}
              </div>
              <div className="mt-6 pt-4 border-t text-xs text-slate-500">
                <div className="font-semibold text-slate-700 mb-1">Need help?</div>
                <a href="mailto:support@dhangro.com" className="text-blue-600 hover:underline">support@dhangro.com</a>
              </div>
            </div>
          </aside>

          <article className="lg:col-span-3 order-1 lg:order-2">
            <div className="bg-white rounded-2xl border-2 border-slate-100 p-6 md:p-10 shadow-sm">
              <style>{`
                .policy-content h2 { font-size: 1.5rem; font-weight: 900; color: #0f172a; margin-top: 0; margin-bottom: 1rem; }
                .policy-content h3 { font-size: 1.125rem; font-weight: 800; color: #1d4ed8; margin-top: 1.5rem; margin-bottom: 0.5rem; }
                .policy-content p { margin: 0.75rem 0; line-height: 1.7; color: #334155; }
                .policy-content ul, .policy-content ol { margin: 0.75rem 0 0.75rem 1.5rem; }
                .policy-content ul { list-style: disc; }
                .policy-content ol { list-style: decimal; }
                .policy-content li { margin: 0.35rem 0; line-height: 1.6; color: #334155; }
                .policy-content b, .policy-content strong { color: #0f172a; font-weight: 700; }
                .policy-content a { color: #2563eb; text-decoration: underline; }
              `}</style>
              <div className="policy-content" dangerouslySetInnerHTML={{ __html: page.content }} />
              <div className="mt-8 pt-6 border-t text-xs text-slate-500">
                By using Dhangro platform you acknowledge that you have read and understood this {page.title}.
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-8">
        <div className="container mx-auto px-4 text-center text-sm">
          © {new Date().getFullYear()} Dhangro — Powered by Lakshya Tax Consultancy Services India Pvt Ltd. All rights reserved.
          <div className="mt-2 flex justify-center gap-4 text-xs">
            {otherPages.map(p => (
              <Link key={p.slug} href={`/policy/${p.slug}`} className="hover:text-white">{p.title}</Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
