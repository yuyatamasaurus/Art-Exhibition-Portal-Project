"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

const navLinks = [
  { href: "/about", label: "アートめぐりとは？" },
  { href: "/exhibitions", label: "展覧会を探す" },
  { href: "/museums", label: "美術館一覧" },
  { href: "/museums/map", label: "マップ" },
]

interface Props {
  isLoggedIn: boolean
}

export default function MobileMenu({ isLoggedIn }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  // ページ遷移時にドロワーを閉じる
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // ドロワーが開いているときはbodyスクロールを止める
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [open])

  return (
    <>
      {/* ハンバーガーボタン（md以上では非表示） */}
      <button
        className="md:hidden p-2 -mr-2 text-foreground hover:text-terracotta transition-colors"
        onClick={() => setOpen(true)}
        aria-label="メニューを開く"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
        </svg>
      </button>

      {/* オーバーレイ + ドロワー */}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-row-reverse md:hidden">
          {/* スライドインドロワー（右から） */}
          <div className="w-48 bg-cream h-full shadow-2xl flex flex-col">
            {/* ドロワーヘッダー */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-warm-border">
              <span className="font-serif text-base font-bold tracking-tight text-foreground">
                アートめぐり
              </span>
              <button
                onClick={() => setOpen(false)}
                aria-label="メニューを閉じる"
                className="p-1 text-warm-gray hover:text-foreground transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* ナビリンク */}
            <nav className="flex flex-col px-4 py-6 gap-1 flex-1">
              {navLinks.map(({ href, label }) => {
                const isActive = pathname.startsWith(href)
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-terracotta/10 text-terracotta"
                        : "text-warm-gray hover:bg-cream-dark hover:text-foreground"
                    }`}
                  >
                    {label}
                  </Link>
                )
              })}
            </nav>

            {/* 認証ボタン */}
            <div className="px-4 pb-8 border-t border-warm-border pt-4 space-y-2">
              {isLoggedIn ? (
                <Link
                  href="/mypage"
                  className="block w-full text-center bg-terracotta text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-terracotta-hover transition-colors"
                >
                  マイページ
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="block w-full text-center bg-terracotta text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-terracotta-hover transition-colors"
                >
                  ログイン
                </Link>
              )}
            </div>
          </div>

          {/* オーバーレイ（クリックで閉じる） */}
          <div
            className="flex-1 bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        </div>
      )}
    </>
  )
}
