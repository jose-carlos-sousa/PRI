"use client"

import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const THEME_STORAGE_KEY = "pri-theme"

interface ThemeToggleProps {
  className?: string
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    try {
      const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
      const shouldUseDark = storedTheme ? storedTheme === "dark" : prefersDark
      root.classList.toggle("dark", shouldUseDark)
      setIsDark(shouldUseDark)
    } catch (error) {
      console.warn("Unable to read stored theme preference", error)
    }
  }, [])

  const toggleTheme = () => {
    setIsDark((previous) => {
      const next = !previous
      const root = document.documentElement
      root.classList.toggle("dark", next)
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light")
      } catch (error) {
        console.warn("Unable to persist theme preference", error)
      }
      return next
    })
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      onClick={toggleTheme}
      className={cn(
        "rounded-full border border-gray-300/80 bg-white/80 text-gray-800 shadow-sm backdrop-blur transition-colors",
        "dark:bg-gray-800/70 dark:text-gray-100 dark:border-gray-700/70",
        className
      )}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  )
}
