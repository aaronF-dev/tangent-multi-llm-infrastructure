"use client"

import { useEffect, useState } from "react"

export function CursorMask() {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isOverDark, setIsOverDark] = useState(false)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY })

      const element = document.elementFromPoint(e.clientX, e.clientY)
      const bgColor = window.getComputedStyle(element?.parentElement || document.body).backgroundColor
      const isDark = bgColor === "rgb(26, 26, 26)" || bgColor.includes("onyx")
      setIsOverDark(isDark)
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  return (
    <div
      className={`cursor-mask ${isOverDark ? "dark" : ""}`}
      style={{
        left: `${position.x - 30}px`,
        top: `${position.y - 30}px`,
      }}
    />
  )
}
