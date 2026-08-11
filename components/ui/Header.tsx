import Link from "next/link"
import ActiveNavLink from "./ActiveNavLink"
import MobileMenu from "./MobileMenu"
import { createClient } from "@/lib/supabase/server"

const navLinks = [
  { href: "/about", label: "アートめぐりとは？" },
  { href: "/exhibitions", label: "展覧会を探す" },
  { href: "/museums", label: "美術館一覧" },
  { href: "/museums/map", label: "マップ" },
]

export default async function Header() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <header className="border-b border-warm-border bg-cream sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-serif text-lg font-bold tracking-tight text-foreground hover:text-terracotta transition-colors">
          アートめぐり
        </Link>

        {/* デスクトップナビ（md以上） */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(({ href, label }) => (
            <ActiveNavLink key={href} href={href} className="text-sm transition-colors">
              {label}
            </ActiveNavLink>
          ))}
          {user ? (
            <Link
              href="/mypage"
              className="text-sm bg-terracotta text-white px-3 py-1.5 rounded-md hover:bg-terracotta-hover transition-colors"
            >
              マイページ
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm bg-terracotta text-white px-3 py-1.5 rounded-md hover:bg-terracotta-hover transition-colors"
            >
              ログイン
            </Link>
          )}
        </nav>

        {/* モバイルメニュー（md未満） */}
        <MobileMenu isLoggedIn={!!user} />
      </div>
    </header>
  )
}
