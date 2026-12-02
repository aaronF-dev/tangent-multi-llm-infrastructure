"use client"

import Link from "next/link"

export function DashboardNav() {
  return (
    <nav className="fixed top-8 right-8 z-40 space-y-4 text-right">
      <Link href="/dashboard" className="block font-bold hover:text-safety-orange">
        Keys
      </Link>
      <Link href="/playground" className="block font-bold hover:text-safety-orange">
        Playground
      </Link>
      <Link href="/history" className="block font-bold hover:text-safety-orange">
        History
      </Link>
    </nav>
  )
}
