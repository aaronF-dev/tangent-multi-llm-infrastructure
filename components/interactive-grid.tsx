"use client"

import type React from "react"

import { useEffect, useRef } from "react"

interface InteractiveGridProps {
  children: React.ReactNode
}

export function InteractiveGrid({ children }: InteractiveGridProps) {
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!gridRef.current) return

      const rect = gridRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      gridRef.current.style.setProperty("--mouse-x", `${x}px`)
      gridRef.current.style.setProperty("--mouse-y", `${y}px`)
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  return (
    <div
      ref={gridRef}
      className="relative"
      style={
        {
          "--mouse-x": "0px",
          "--mouse-y": "0px",
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  )
}
