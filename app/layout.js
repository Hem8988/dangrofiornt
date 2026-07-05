import './globals.css'
import { Providers } from './providers'

export const metadata = {
  title: 'Dhangro - Fintech, Loans, Insurance, Taxation & Software',
  description: 'Dhangro is a multi-service platform for Fintech, Loans, Insurance, Taxation, Software and Advisor Academy.',
  manifest: '/manifest.json',
  themeColor: '#8b5cf6',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Dhangro' }
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#8b5cf6" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <script dangerouslySetInnerHTML={{__html:"if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})})}"}} />
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
