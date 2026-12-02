"use client"

import type React from "react"

import { useEffect } from "react"

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let isScrolling = false
    let velocity = 0
    let lastScrollY = window.scrollY

    const handleScroll = () => {
      velocity = window.scrollY - lastScrollY
      lastScrollY = window.scrollY
      isScrolling = true
    }

    const applyMomentum = () => {
      if (Math.abs(velocity) > 0.5) {
        velocity *= 0.95
        window.scrollBy(0, velocity * 0.1)
        requestAnimationFrame(applyMomentum)
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  return children
}
