"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

interface Props {
  href: string
  children: React.ReactNode
  className?: string
}

export default function ActiveNavLink({ href, children, className = "" }: Props) {
  const pathname = usePathname()
  const isActive = pathname.startsWith(href)

  return (
    <Link
      href={href}
      className={`${className} ${
        isActive
          ? "text-terracotta font-medium"
          : "text-warm-gray hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  )
}
