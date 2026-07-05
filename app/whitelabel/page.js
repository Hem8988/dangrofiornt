'use client'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function Panel({ title, subtitle, color }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className={`h-40 bg-gradient-to-br ${color}`}></div>
      <div className="container mx-auto px-4 -mt-16">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div><CardTitle className="text-2xl">{title}</CardTitle><p className="text-sm text-muted-foreground mt-1">{subtitle}</p></div>
            <div className="flex gap-2"><Link href="/"><Button variant="outline">Home</Button></Link><Link href="/login"><Button>Sign in</Button></Link></div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">This panel is scaffolded and will be enabled in the next step. Use the <b>Super Admin</b> to control roles, permissions and access.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function Whitelabel(){return <Panel title="Whitelabel Admin" subtitle="Manage your whitelabel network, sub-distributors and branded services." color="from-indigo-500 to-blue-500"/>}
