"use client"

import { useState, useEffect, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { CardSearch } from "@/components/card-search"
import { YugiohCardResult } from "@/components/yugioh-card-result"
import type { YugiohCardData } from "@/types/card"

const ROWS_PER_PAGE = 10

export default function Home() {
  const [searchResults, setSearchResults] = useState<YugiohCardData[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [totalResults, setTotalResults] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // Get state from URL params
  const initialQuery = searchParams.get('q') || ''
  const initialSetId = searchParams.get('setId') || ''
  const initialSetName = searchParams.get('setName') || ''
  const initialPage = parseInt(searchParams.get('page') || '1')

  function buildProcessedKey(query: string, setId?: string | null, page: number = 1) {
    return `${setId || ''}::${query || ''}::${page}`
  }

  function sanitizeSetId(value: string) {
    return value.replace(/"/g, '')
  }

  function buildSetClause(setId?: string | null) {
    return setId ? `sets_id:"${sanitizeSetId(setId)}"` : ''
  }

  function combineQuery(rawQuery: string, setId?: string | null) {
    const clause = buildSetClause(setId)
    const trimmed = rawQuery.trim()
    if (clause && trimmed) {
      return `(${trimmed}) AND ${clause}`
    }
    return trimmed || clause
  }

  const [currentPage, setCurrentPage] = useState(initialPage)
  const initialLastQuery = combineQuery(initialQuery, initialSetId || null)
  const [lastSearchQuery, setLastSearchQuery] = useState(initialLastQuery)
  const [activeSetFilter, setActiveSetFilter] = useState<{ id: string; name: string | null } | null>(
    initialSetId ? { id: initialSetId, name: initialSetName || null } : null
  )
  const [displayQuery, setDisplayQuery] = useState(initialQuery)
  const processedParamsRef = useRef<string | null>(null)

  useEffect(() => {
    const hasQuery = Boolean(initialQuery)
    const hasSet = Boolean(initialSetId)

    if (!hasQuery && !hasSet) {
      processedParamsRef.current = null
      return
    }

    const key = buildProcessedKey(initialQuery, hasSet ? initialSetId : null, initialPage)
    if (processedParamsRef.current === key) {
      return
    }

    if (hasSet) {
      setActiveSetFilter({ id: initialSetId, name: initialSetName || null })
    } else {
      setActiveSetFilter(null)
    }

    const finalQuery = combineQuery(initialQuery, hasSet ? initialSetId : null)
    if (!finalQuery) {
      processedParamsRef.current = key
      return
    }

    setDisplayQuery(initialQuery)
    setCurrentPage(initialPage)
    processedParamsRef.current = key

    void performSearch(finalQuery, initialPage, {
      updateUrl: false,
      displayQueryOverride: initialQuery,
      setIdOverride: hasSet ? initialSetId : null,
      setNameOverride: hasSet ? initialSetName || null : null
    })
  }, [initialQuery, initialSetId, initialSetName, initialPage])

  const updateURL = ({ query, page = 1, setId, setName }: { query?: string; page?: number; setId?: string | null; setName?: string | null }) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (setId) {
      params.set('setId', setId)
      if (setName) {
        params.set('setName', setName)
      }
    }
    if (page > 1) params.set('page', page.toString())
    
    // Update URL without refreshing the page
    const queryString = params.toString()
    const nextUrl = queryString ? `/?${queryString}` : '/'
    router.replace(nextUrl, { scroll: false })
    processedParamsRef.current = buildProcessedKey(query || '', setId || null, page)
  }

  const performSearch = async (
    query: string,
    page: number = 1,
    options?: {
      updateUrl?: boolean
      displayQueryOverride?: string
      setIdOverride?: string | null
      setNameOverride?: string | null
    }
  ) => {
    const { updateUrl = true, displayQueryOverride, setIdOverride, setNameOverride } = options || {}

    const displayValue = displayQueryOverride ?? displayQuery
    const targetSetId = setIdOverride ?? activeSetFilter?.id ?? null
    const targetSetName = setNameOverride ?? activeSetFilter?.name ?? null

    if (updateUrl) {
      updateURL({ query: displayValue, page, setId: targetSetId, setName: targetSetName })
    }
    
    setIsLoading(true)
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&page=${page}&rows=10`)
      const data = await response.json()
      
      if (data.response?.docs) {
        setSearchResults(data.response.docs)
        setTotalResults(data.response.numFound || 0)
        setLastSearchQuery(query)
        setHasSearched(true)
        setDisplayQuery(displayValue)
      }
    } catch (error) {
      console.error("Search error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResultsChange = (
    results: YugiohCardData[],
    total: number,
    finalQuery: string,
    displayValue: string
  ) => {
    setSearchResults(results)
    setTotalResults(total)
    setHasSearched(true)
    setLastSearchQuery(finalQuery)
    setCurrentPage(1) // Reset to page 1 for new searches
    setDisplayQuery(displayValue)
    updateURL({
      query: displayValue,
      page: 1,
      setId: activeSetFilter?.id ?? null,
      setName: activeSetFilter?.name ?? null
    })
  }

  const handlePageChange = async (page: number) => {
    setCurrentPage(page)
    
    if (lastSearchQuery) {
      await performSearch(lastSearchQuery, page)
    }
  }

  const clearSetFilter = () => {
    if (!activeSetFilter) {
      return
    }

    const trimmedQuery = displayQuery.trim()
    setActiveSetFilter(null)
    setCurrentPage(1)

    if (trimmedQuery) {
      setLastSearchQuery(trimmedQuery)
      void performSearch(trimmedQuery, 1, {
        displayQueryOverride: trimmedQuery,
        setIdOverride: null,
        setNameOverride: null
      })
    } else {
      setSearchResults([])
      setTotalResults(0)
      setHasSearched(false)
      setLastSearchQuery('')
      setDisplayQuery('')
      updateURL({})
    }
  }

  return (
    <>
      <div 
        className="fixed inset-0 bg-cover bg-center -z-10"
        style={{
          backgroundImage: 'url("https://img.yugioh-card.com/eu/wp-content/uploads/2022/09/WCS-hero-banner.webp")'
        }}
      />
      
      <div className="relative min-h-screen py-8 text-gray-900 dark:text-gray-100">
        <main className="container mx-auto p-4 max-w-7xl">
          <div className="bg-white/90 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 sm:p-8 mb-8 border border-white/40 dark:border-gray-800/80">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-2">
                Yu-Gi-Oh! Card Search
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Search for Yu-Gi-Oh! cards using Solr
              </p>
            </div>

            <CardSearch 
              onResultsChange={handleResultsChange}
              onLoadingChange={setIsLoading}
              currentPage={currentPage}
              onPageChange={handlePageChange}
              initialQuery={initialQuery}
              setFilterClause={activeSetFilter ? buildSetClause(activeSetFilter.id) : undefined}
            />
            
            {isLoading && (
              <div className="mt-6 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <p className="mt-2 text-gray-600 dark:text-gray-300">Searching...</p>
              </div>
            )}
          </div>
          
          {searchResults.length > 0 && (
            <div className="relative flex justify-center">
              {totalResults > ROWS_PER_PAGE && (
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="hidden lg:inline-flex items-center gap-2 rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[calc(100%+1.5rem)]"
                >
                  ← Previous
                </button>
              )}

              <div className="bg-white/90 dark:bg-gray-900/85 backdrop-blur-sm rounded-2xl shadow-xl p-6 sm:p-8 border border-white/40 dark:border-gray-800/80">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
                    Found {totalResults.toLocaleString()} cards
                  </h2>
                  {activeSetFilter && (
                    <div className="mt-1 text-sm text-gray-600 dark:text-gray-300 flex items-center gap-2">
                      <span>
                        Filtering by set {activeSetFilter.name || activeSetFilter.id}
                      </span>
                      <button
                        onClick={clearSetFilter}
                        className="text-blue-600 hover:underline dark:text-blue-300"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
                  <span className="text-gray-600 dark:text-gray-300">
                    Page {currentPage} of {Math.ceil(totalResults / ROWS_PER_PAGE)}
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {searchResults.map((card, index) => (
                    <YugiohCardResult
                      key={card.id}
                      card={card}
                      searchContext={lastSearchQuery ? {
                        query: lastSearchQuery,
                        displayQuery,
                        position: (currentPage - 1) * ROWS_PER_PAGE + index,
                        rows: ROWS_PER_PAGE,
                        total: totalResults,
                        setId: activeSetFilter?.id,
                        setName: activeSetFilter?.name ?? undefined
                      } : undefined}
                    />
                  ))}
                </div>

                {totalResults > ROWS_PER_PAGE && (
                  <div className="mt-8 flex flex-col gap-4">
                    <div className="flex justify-center">
                      <Pagination 
                        currentPage={currentPage}
                        totalPages={Math.ceil(totalResults / ROWS_PER_PAGE)}
                        onPageChange={handlePageChange}
                      />
                    </div>
                    <div className="flex lg:hidden justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        ← Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === Math.ceil(totalResults / ROWS_PER_PAGE)}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {totalResults > ROWS_PER_PAGE && (
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === Math.ceil(totalResults / ROWS_PER_PAGE)}
                  className="hidden lg:inline-flex items-center gap-2 rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed absolute right-0 top-1/2 -translate-y-1/2 translate-x-[calc(100%+1.5rem)]"
                >
                  Next →
                </button>
              )}
            </div>
          )}

          {hasSearched && searchResults.length === 0 && !isLoading && (
            <div className="bg-white/90 dark:bg-gray-900/85 backdrop-blur-sm rounded-2xl shadow-xl p-8 text-center border border-white/40 dark:border-gray-800/80">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-2">No cards found</h3>
              <p className="text-gray-600 dark:text-gray-300">Try adjusting your search terms</p>
            </div>
          )}
        </main>
      </div>
    </>
  )
}

// ... keep the same Pagination component from before ...

function Pagination({ 
  currentPage, 
  totalPages, 
  onPageChange 
}: { 
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  const pages = []
  const maxVisiblePages = 5

  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1)
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  return (
    <nav className="flex items-center space-x-2 text-gray-700 dark:text-gray-200">
      {startPage > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            1
          </button>
          {startPage > 2 && <span className="px-2 text-gray-500 dark:text-gray-400">...</span>}
        </>
      )}

      {pages.map(page => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`px-3 py-2 rounded-lg border ${
            currentPage === page
              ? 'border-blue-500 bg-blue-500 text-white'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          {page}
        </button>
      ))}

      {endPage < totalPages && (
        <>
          {endPage < totalPages - 1 && <span className="px-2 text-gray-500 dark:text-gray-400">...</span>}
          <button
            onClick={() => onPageChange(totalPages)}
            className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            {totalPages}
          </button>
        </>
      )}
    </nav>
  )
}