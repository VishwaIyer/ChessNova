import './globals.css'

export const metadata = {
  title: 'Chess Academy',
  description: 'Master chess with AI-powered training',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#0d1117]">
        {children}
      </body>
    </html>
  )
}
