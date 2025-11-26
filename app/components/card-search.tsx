"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"
import type { YugiohCardData } from "@/types/card"

interface CardSearchProps {
  onCardSelect: (card: YugiohCardData) => void
  onLoadingChange: (loading: boolean) => void
}

export function CardSearch({ onCardSelect, onLoadingChange }: CardSearchProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)

  const handleSearch = async () => {
    const trimmedQuery = searchQuery.trim()

    if (!trimmedQuery || isSearching) {
      if (!trimmedQuery) setError("Please enter a card name.")
      return
    }

    setError(null)
    onLoadingChange(true)
    setIsSearching(true)

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Request failed with status ${response.status}`)
      }

      const data = await response.json()

      if (!data.response?.docs || data.response.docs.length === 0) {
        setError(`No cards found for "${trimmedQuery}".`)
        return
      }

      onCardSelect(data.response.docs[0])
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred."
      setError(message)
    } finally {
      onLoadingChange(false)
      setIsSearching(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Enter card name (e.g., Dark Magician)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1"
        />
        <Button onClick={handleSearch} size="icon" disabled={isSearching}>
          <Search className="h-4 w-4" />
        </Button>
      </div>

      {error && (
        <div className="text-destructive text-sm mt-2 p-2 bg-destructive/10 rounded">
          {error}
        </div>
      )}
    </div>
  )
}
