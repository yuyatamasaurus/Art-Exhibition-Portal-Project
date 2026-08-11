import type { Metadata } from "next"
import { Shippori_Mincho, Noto_Sans_JP, Zen_Kaku_Gothic_New } from "next/font/google"
import "./globals.css"
import Header from "@/components/ui/Header"
import { Toaster } from "react-hot-toast"

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
})

const shipporiMincho = Shippori_Mincho({
  variable: "--font-shippori",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
})

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  variable: "--font-zen-kaku",
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
})


export const metadata: Metadata = {
  title: {
    default: "アートめぐり | 美術展・特別展の記録と口コミ",
    template: "%s | アートめぐり",
  },
  description: "全国の美術展・特別展を探して、記録して、みんなの口コミを参考にしよう。",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" className={`${notoSansJP.variable} ${shipporiMincho.variable} ${zenKakuGothicNew.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-foreground font-sans">
        <Header />
        <Toaster position="bottom-center" toastOptions={{ duration: 2000 }} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-warm-border bg-cream-dark py-10 text-center">
          <p className="font-serif text-sm text-warm-muted tracking-wide">© 2026 アートめぐり</p>
        </footer>
      </body>
    </html>
  )
}
