"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"
import type { YugiohCardData } from "@/types/card"

interface CardSearchProps {
  onResultsChange: (cards: YugiohCardData[], total: number, finalQuery: string, displayQuery: string) => void
  onLoadingChange: (loading: boolean) => void
  currentPage: number
  onPageChange: (page: number) => void
  initialQuery?: string
  setFilterClause?: string
  searchEngine: 'lexical' | 'semantic' | 'hybrid'
  onEngineChange: (engine: 'lexical' | 'semantic' | 'hybrid') => void
}

export function CardSearch({ 
  onResultsChange, 
  onLoadingChange, 
  currentPage,
  onPageChange,
  initialQuery = "",
  setFilterClause,
  searchEngine,
  onEngineChange
}: CardSearchProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [error, setError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState<number | null>(null)
  const suggestionsTimer = useRef<number | null>(null)
  const suggestionsReqId = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null)
  const [isClient, setIsClient] = useState(false)

  // Set initial query from URL
  useEffect(() => {
    setSearchQuery(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    // Clear suggestions if query no longer starts with '/'
    if (!searchQuery.startsWith('/')) {
      setSuggestions([])
      setShowSuggestions(false)
      setActiveSuggestion(null)
      if (suggestionsTimer.current) {
        window.clearTimeout(suggestionsTimer.current)
        suggestionsTimer.current = null
      }
    }
  }, [searchQuery])

  const buildEffectiveQuery = (baseQuery: string) => {
    if (setFilterClause) {
      if (baseQuery) {
        return `(${baseQuery}) AND ${setFilterClause}`
      }
      return setFilterClause
    }
    return baseQuery
  }

  const performSearch = async (query: string, page: number = 1) => {
    setError(null)
    onLoadingChange(true)
    setIsSearching(true)

    const trimmedQuery = query.trim()
    const effectiveQuery = buildEffectiveQuery(trimmedQuery)

    if (!effectiveQuery) {
      setError("Please enter a search query.")
      onLoadingChange(false)
      setIsSearching(false)
      return
    }

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(effectiveQuery)}&page=${page}&rows=10&engine=${searchEngine}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (!data.response?.docs || data.response.docs.length === 0) {
        const label = trimmedQuery || (setFilterClause ? "this set" : "your query")
        setError(`No cards found for "${label}"`)
        onResultsChange([], 0, effectiveQuery, trimmedQuery)
        return
      }

      const cards = data.response.docs
      const totalResults = data.response.numFound || 0
      onResultsChange(cards, totalResults, effectiveQuery, trimmedQuery)
      
    } catch (err) {
      console.error("Search error:", err)
      const errorMessage = err instanceof Error ? err.message : "Search failed"
      setError(`Error: ${errorMessage}`)
      onResultsChange([], 0, effectiveQuery, trimmedQuery)
    } finally {
      onLoadingChange(false)
      setIsSearching(false)
    }
  }

  // Fetch name_autocomplete suggestions when input starts with '/'
  const fetchNameSuggestions = async (term: string) => {
    const trimmed = term.trim()
    if (!trimmed) {
      setSuggestions([])
      setShowSuggestions(false)
      setActiveSuggestion(null)
      return
    }

    const suggestionsEngine = searchEngine === 'hybrid' ? 'lexical' : searchEngine
    const reqId = ++suggestionsReqId.current
    setSuggestionsLoading(true)
    try {
      // Query Solr via our API endpoint, using name_autocomplete field
      const response = await fetch(`/api/search?q=name_autocomplete:${encodeURIComponent(trimmed)}&defType=edismax&qf=name_autocomplete&rows=10&engine=${suggestionsEngine}`)
      if (!response.ok) {
        setSuggestions([])
        setShowSuggestions(false)
        return
      }
      const data = await response.json()
      if (reqId !== suggestionsReqId.current) return // stale

      const names: string[] = Array.isArray(data.response?.docs)
        ? data.response.docs.map((d: any) => d.name).filter(Boolean)
        : []

      setSuggestions(names)
      setShowSuggestions(names.length > 0)
      setActiveSuggestion(names.length > 0 ? 0 : null)
    } catch (err) {
      console.error('Autocomplete error', err)
      setSuggestions([])
      setShowSuggestions(false)
    } finally {
      setSuggestionsLoading(false)
    }
  }

  const scheduleSuggestions = (value: string) => {
    // debounce 250ms
    if (suggestionsTimer.current) {
      window.clearTimeout(suggestionsTimer.current)
      suggestionsTimer.current = null
    }
    suggestionsTimer.current = window.setTimeout(() => {
      const term = value.slice(1) // remove leading '/'
      void fetchNameSuggestions(term)
      suggestionsTimer.current = null
    }, 250)
  }

  const updateDropdownRect = () => {
    if (!inputRef.current) {
      setDropdownRect(null)
      return
    }
    const rect = inputRef.current.getBoundingClientRect()
    setDropdownRect({
      top: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width
    })
  }

  useEffect(() => {
    if (!showSuggestions) {
      setDropdownRect(null)
      return
    }
    updateDropdownRect()
    const handler = () => updateDropdownRect()
    window.addEventListener('resize', handler)
    window.addEventListener('scroll', handler, true)
    return () => {
      window.removeEventListener('resize', handler)
      window.removeEventListener('scroll', handler, true)
    }
  }, [showSuggestions])

  const handleSearch = () => {
    if (isSearching) {
      return
    }

    // If the user selected a suggestion (and left slash), strip leading slash if present
    const effective = searchQuery.startsWith('/') ? searchQuery.slice(1) : searchQuery
    performSearch(effective, 1)
  }

  const applySuggestion = (name: string) => {
    // Accept suggestion: place value into search and execute a normal search
    const quoted = `name:"${name}"`
    setSearchQuery(quoted)
    setSuggestions([])
    setShowSuggestions(false)
    setActiveSuggestion(null)
    void performSearch(quoted, 1)
  }

  const onInputChange = (value: string) => {
    setSearchQuery(value)
    setError(null)
    // If starts with trigger '/', schedule name suggestions
    if (value.startsWith('/')) {
      scheduleSuggestions(value)
    } else {
      if (suggestionsTimer.current) {
        window.clearTimeout(suggestionsTimer.current)
        suggestionsTimer.current = null
      }
      setSuggestions([])
      setShowSuggestions(false)
    }
  }

  return (
    <div className="relative z-20 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-3">
        <div className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-white/80 px-2 py-1 text-xs font-medium text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-800/70 dark:text-gray-200">
          <button
            type="button"
            onClick={() => onEngineChange('lexical')}
            className={`rounded-full px-3 py-1 transition-colors ${searchEngine === 'lexical' ? 'bg-blue-600 text-white shadow' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          >
            Lexical
          </button>
          <button
            type="button"
            onClick={() => onEngineChange('semantic')}
            className={`rounded-full px-3 py-1 transition-colors ${searchEngine === 'semantic' ? 'bg-blue-600 text-white shadow' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          >
            Semantic
          </button>
          <button
            type="button"
            onClick={() => onEngineChange('hybrid')}
            className={`rounded-full px-3 py-1 transition-colors ${searchEngine === 'hybrid' ? 'bg-blue-600 text-white shadow' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          >
            Hybrid
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            type="text"
            placeholder="Enter search query... (use / to trigger name suggestions)"
            value={searchQuery}
            onChange={(e) => onInputChange(e.target.value)}
            ref={inputRef}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter') {
                // When suggestions are visible and active, accept
                if (showSuggestions && activeSuggestion !== null && suggestions[activeSuggestion]) {
                  e.preventDefault()
                  applySuggestion(suggestions[activeSuggestion])
                  return
                }
                handleSearch()
              }

              if (showSuggestions && suggestions.length > 0) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setActiveSuggestion(prev => {
                    if (prev === null) return 0
                    return Math.min(suggestions.length - 1, prev + 1)
                  })
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActiveSuggestion(prev => {
                    if (prev === null) return suggestions.length - 1
                    return Math.max(0, prev - 1)
                  })
                } else if (e.key === 'Tab') {
                  // Accept current suggestion on Tab
                  if (activeSuggestion !== null && suggestions[activeSuggestion]) {
                    e.preventDefault()
                    applySuggestion(suggestions[activeSuggestion])
                  }
                }
              }
            }}
            className="flex-1"
          />

          {/* Suggestions dropdown */}
          {showSuggestions && isClient && dropdownRect &&
            createPortal(
              <ul
                role="listbox"
                aria-label="name suggestions"
                style={{
                  top: dropdownRect.top,
                  left: dropdownRect.left,
                  width: dropdownRect.width,
                  position: 'absolute'
                }}
                className="z-[9999] mt-1 max-h-60 overflow-auto rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/90 shadow-2xl text-sm"
              >
                {suggestionsLoading && (
                  <li className="px-3 py-2 text-gray-500 dark:text-gray-300">Loading…</li>
                )}
                {!suggestionsLoading && suggestions.length === 0 && (
                  <li className="px-3 py-2 text-gray-500 dark:text-gray-300">No suggestions</li>
                )}
                {!suggestionsLoading && suggestions.map((sugg, idx) => (
                  <li
                    key={`${sugg}-${idx}`}
                    role="option"
                    aria-selected={activeSuggestion === idx}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      applySuggestion(sugg)
                    }}
                    onMouseEnter={() => setActiveSuggestion(idx)}
                    className={`px-3 py-2 cursor-pointer ${activeSuggestion === idx ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}
                  >
                    {sugg}
                  </li>
                ))}
              </ul>,
              document.body
            )}
        </div>
        <Button onClick={handleSearch} size="icon" disabled={isSearching}>
          <Search className="h-4 w-4" />
        </Button>
      </div>
      {error && (
        <div className="text-destructive text-sm mt-2 p-2 bg-destructive/10 dark:bg-destructive/20 rounded">
          {error}
        </div>
      )}
    </div>
  )
}