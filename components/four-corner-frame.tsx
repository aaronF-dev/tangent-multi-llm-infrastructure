"use client"

import { useState } from "react"

export function FourCornerFrame() {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <div className="corner-frame">
      {/* Top Left - Logo */}
      <div className="corner-logo">
        <span className="font-black">◆</span>
        <span className="ml-2 text-xl">TANGENT</span>
      </div>

      {/* Top Right - Menu */}
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="corner-menu text-lg font-bold hover:text-safety-orange pointer-events-auto"
      >
        {showMenu ? "✕" : "☰"}
      </button>

      {/* Menu Dropdown */}
      {showMenu && (
        <nav className="fixed top-16 right-8 bg-gallery-white border-2 border-onyx rounded-lg p-6 space-y-4 z-40 pointer-events-auto">
          <a href="/dashboard" className="block font-bold hover:text-safety-orange">
            Dashboard
          </a>
          <a href="/docs" className="block font-bold hover:text-safety-orange">
            Documentation
          </a>
          <a href="#contact" className="block font-bold hover:text-safety-orange">
            Support
          </a>
        </nav>
      )}

      {/* Bottom Left - Contact */}
      <a href="mailto:support@tangent.dev" className="corner-contact hover:text-safety-orange pointer-events-auto">
        support@tangent.dev
      </a>

      {/* Bottom Right - Copyright */}
      <div className="corner-copyright pointer-events-auto">© 2025 Tangent API. All rights reserved.</div>
    </div>
  )
}
