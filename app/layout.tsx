import type { Metadata } from "next"
import { Geist } from "next/font/google"
import "./globals.css"
import Header from "@/components/ui/Header"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    default: "アートめぐり | 美術展・特別展の記録と口コミ",
    template: "%s | アートめぐり",
  },
  description: "全国の美術展・特別展を探して、記録して、口コミを共有するポータルサイト。",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-gray-200 py-8 text-center text-sm text-gray-500">
          <p>© 2025 アートめぐり</p>
        </footer>
      </body>
    </html>
  )
}
