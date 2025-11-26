"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"
import type { YugiohCardData } from "@/types/card"

interface CardSearchProps {
  onResultsChange: (cards: YugiohCardData[], total: number, query: string) => void
  onLoadingChange: (loading: boolean) => void
  currentPage: number
  onPageChange: (page: number) => void
  initialQuery?: string
}

export function CardSearch({ 
  onResultsChange, 
  onLoadingChange, 
  currentPage,
  onPageChange,
  initialQuery = ""
}: CardSearchProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [error, setError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)

  // Set initial query from URL
  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery)
    }
  }, [initialQuery])

  const performSearch = async (query: string, page: number = 1) => {
    setError(null)
    onLoadingChange(true)
    setIsSearching(true)

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&page=${page}&rows=10`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (!data.response?.docs || data.response.docs.length === 0) {
        setError(`No cards found for "${query}"`)
        onResultsChange([], 0, query)
        return
      }

      const cards = data.response.docs
      const totalResults = data.response.numFound || 0
      onResultsChange(cards, totalResults, query)
      
    } catch (err) {
      console.error("Search error:", err)
      const errorMessage = err instanceof Error ? err.message : "Search failed"
      setError(`Error: ${errorMessage}`)
      onResultsChange([], 0, query)
    } finally {
      onLoadingChange(false)
      setIsSearching(false)
    }
  }

  const handleSearch = () => {
    const trimmedQuery = searchQuery.trim()
    if (!trimmedQuery || isSearching) {
      if (!trimmedQuery) setError("Please enter a search query.")
      return
    }

    performSearch(trimmedQuery, 1)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Enter search query..."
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