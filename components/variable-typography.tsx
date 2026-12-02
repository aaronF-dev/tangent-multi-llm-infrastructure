"use client"

import { useEffect, useState } from "react"

export function VariableTypography() {
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const scale = Math.min(1 + scrollY * 0.0005, 1.2)
  const weight = Math.min(900 - scrollY * 0.1, 900)

  return (
    <style>{`
      h1 {
        transform: scaleX(${scale});
        font-weight: ${weight};
        transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }
    `}</style>
  )
}
