"use client"

import { useState, useEffect, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { CardSearch } from "@/components/card-search"
import { YugiohCardResult } from "@/components/yugioh-card-result"
import type { YugiohCardData } from "@/types/card"

const ROWS_PER_PAGE = 10
type TypeFilterValue = "monster" | "spell" | "trap"
type TypeFilterOption = TypeFilterValue | "all"
type TypeFilterState = TypeFilterValue[]
const TYPE_FILTER_VALUES: Readonly<TypeFilterValue[]> = ["monster", "spell", "trap"] as const
type SearchEngine = 'lexical' | 'semantic' | 'hybrid'
type PerformSearchOptions = {
  updateUrl?: boolean
  displayQueryOverride?: string
  setIdOverride?: string | null
  setNameOverride?: string | null
}
type PerformSearchFn = (query: string, page?: number, options?: PerformSearchOptions) => Promise<void>

function normalizeTypeFilters(value: string | null): TypeFilterState {
  if (!value) {
    return []
  }

  const parts = value
    .split(',')
    .map((part) => part.trim())
    .filter((part): part is TypeFilterValue => TYPE_FILTER_VALUES.includes(part as TypeFilterValue))

  return Array.from(new Set(parts)).sort() as TypeFilterState
}

function normalizeFilterArray(filters: TypeFilterValue[]): TypeFilterState {
  return Array.from(new Set(filters)).sort() as TypeFilterState
}

function areTypeFiltersEqual(a: TypeFilterState, b: TypeFilterState) {
  if (a.length !== b.length) {
    return false
  }
  return a.every((value, index) => value === b[index])
}

function serializeTypeFilters(filters: TypeFilterState) {
  return filters.join(',')
}

function clauseForFilterValue(filter: TypeFilterValue) {
  if (filter === "monster") {
    return "(is_monster:true)"
  }
  if (filter === "spell") {
    return "(is_monster:false AND type:\"Spell Card\")"
  }
  return "(is_monster:false AND type:\"Trap Card\")"
}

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
  const initialEngineParam = searchParams.get('engine')
  const initialEngine: SearchEngine = initialEngineParam === 'semantic' ? 'semantic' : initialEngineParam === 'hybrid' ? 'hybrid' : 'lexical'
  const derivedTypeFilters = normalizeTypeFilters(searchParams.get('type'))
  const derivedTypeSignature = serializeTypeFilters(derivedTypeFilters)
  const [typeFilters, setTypeFilters] = useState<TypeFilterState>(derivedTypeFilters)
  const [searchEngine, setSearchEngine] = useState<SearchEngine>(initialEngine)
  const filtersEnabled = searchEngine !== 'hybrid'

  function buildProcessedKey(query: string, setId?: string | null, page: number = 1, filters: TypeFilterState = [], engine: SearchEngine = searchEngine) {
    return `${setId || ''}::${serializeTypeFilters(filters)}::${query || ''}::${page}::${engine}`
  }

  function sanitizeSetId(value: string) {
    return value.replace(/"/g, '')
  }

  function buildSetClause(setId?: string | null) {
    return setId ? `sets_id:"${sanitizeSetId(setId)}"` : ''
  }

  function buildTypeClause(filters: TypeFilterState) {
    if (!filters.length) {
      return ''
    }

    const clauses = filters.map(clauseForFilterValue)
    if (clauses.length === 1) {
      return clauses[0]
    }

    return clauses.map((clause) => `(${clause})`).join(' OR ')
  }

  function combineQuery(rawQuery: string, setId?: string | null, typeClause?: string) {
    const trimmed = rawQuery.trim()
    if (!filtersEnabled) {
      return trimmed
    }
    const setClause = buildSetClause(setId)
    const extraClauses = [setClause, typeClause].filter(Boolean) as string[]

    if (trimmed && extraClauses.length) {
      const joinedClauses = extraClauses.map(clause => `(${clause})`).join(' AND ')
      return `(${trimmed}) AND ${joinedClauses}`
    }

    if (trimmed) {
      return trimmed
    }

    if (!extraClauses.length) {
      return ''
    }

    if (extraClauses.length === 1) {
      return extraClauses[0]
    }

    return extraClauses.map(clause => `(${clause})`).join(' AND ')
  }

  const [currentPage, setCurrentPage] = useState(initialPage)
  const typeClause = filtersEnabled ? buildTypeClause(typeFilters) : ''
  const initialLastQuery = combineQuery(initialQuery, filtersEnabled ? initialSetId || null : null, filtersEnabled ? typeClause : '')
  const [lastSearchQuery, setLastSearchQuery] = useState(initialLastQuery)
  const [activeSetFilter, setActiveSetFilter] = useState<{ id: string; name: string | null } | null>(
    initialSetId ? { id: initialSetId, name: initialSetName || null } : null
  )
  const [displayQuery, setDisplayQuery] = useState(initialQuery)
  const processedParamsRef = useRef<string | null>(null)
  const typeFilterRef = useRef<TypeFilterState>(typeFilters)
  const displayQueryRef = useRef(displayQuery)
  const activeSetFilterRef = useRef<typeof activeSetFilter | null>(activeSetFilter)
  const performSearchRef = useRef<PerformSearchFn | null>(null)

  useEffect(() => {
    typeFilterRef.current = typeFilters
  }, [typeFilters])

  useEffect(() => {
    displayQueryRef.current = displayQuery
  }, [displayQuery])

  useEffect(() => {
    activeSetFilterRef.current = activeSetFilter
  }, [activeSetFilter])

  useEffect(() => {
    const hasQuery = Boolean(initialQuery)
    const hasSet = Boolean(initialSetId)

    if (!hasQuery && !hasSet) {
      processedParamsRef.current = null
      return
    }

    const key = buildProcessedKey(initialQuery, hasSet ? initialSetId : null, initialPage, typeFilters, searchEngine)
    if (processedParamsRef.current === key) {
      return
    }

    if (hasSet && filtersEnabled) {
      setActiveSetFilter({ id: initialSetId, name: initialSetName || null })
    } else {
      setActiveSetFilter(null)
    }

    const finalQuery = combineQuery(initialQuery, hasSet && filtersEnabled ? initialSetId : null, typeClause)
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

  useEffect(() => {
    if (areTypeFiltersEqual(derivedTypeFilters, typeFilterRef.current)) {
      return
    }

    setTypeFilters(derivedTypeFilters)
    const setFilter = activeSetFilterRef.current
    const nextTypeClause = filtersEnabled ? buildTypeClause(derivedTypeFilters) : ''
    const nextQuery = combineQuery(displayQueryRef.current, filtersEnabled ? setFilter?.id ?? null : null, nextTypeClause)

    if (nextQuery && performSearchRef.current) {
      setCurrentPage(1)
      setLastSearchQuery(nextQuery)
      void performSearchRef.current(nextQuery, 1, {
        updateUrl: false,
        displayQueryOverride: displayQueryRef.current,
        setIdOverride: setFilter?.id ?? null,
        setNameOverride: setFilter?.name ?? null
      })
    }
  }, [derivedTypeSignature])

  const updateURL = ({ query, page = 1, setId, setName, typeFiltersOverride, engine }: { query?: string; page?: number; setId?: string | null; setName?: string | null; typeFiltersOverride?: TypeFilterState; engine?: SearchEngine }) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (setId && filtersEnabled) {
      params.set('setId', setId)
      if (setName) {
        params.set('setName', setName)
      }
    }
    if (page > 1) params.set('page', page.toString())
    const targetFilters = typeFiltersOverride ?? typeFilters
    if (filtersEnabled && targetFilters.length) {
      params.set('type', serializeTypeFilters(targetFilters))
    }
    const targetEngine = engine ?? searchEngine
    params.set('engine', targetEngine)
    
    // Update URL without refreshing the page
    const queryString = params.toString()
    const nextUrl = queryString ? `/?${queryString}` : '/'
    router.replace(nextUrl, { scroll: false })
    const processedSetId = filtersEnabled ? (setId || null) : null
    const processedFilters = filtersEnabled ? targetFilters : []
    processedParamsRef.current = buildProcessedKey(query || '', processedSetId, page, processedFilters, targetEngine)
  }

  const performSearch = async (
    query: string,
    page: number = 1,
    options?: PerformSearchOptions
  ) => {
    const { updateUrl = true, displayQueryOverride, setIdOverride, setNameOverride } = options || {}

    const displayValue = displayQueryOverride ?? displayQuery
    const targetSetId = setIdOverride ?? activeSetFilter?.id ?? null
    const targetSetName = setNameOverride ?? activeSetFilter?.name ?? null
    const filteredSetId = filtersEnabled ? targetSetId : null
    const filteredSetName = filtersEnabled ? targetSetName : null

    if (updateUrl) {
      updateURL({ query: displayValue, page, setId: filteredSetId, setName: filteredSetName, typeFiltersOverride: typeFilters })
    }
    
    setIsLoading(true)
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&page=${page}&rows=10&engine=${searchEngine}`)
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

  performSearchRef.current = performSearch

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
        setId: filtersEnabled ? activeSetFilter?.id ?? null : null,
        setName: filtersEnabled ? activeSetFilter?.name ?? null : null,
        typeFiltersOverride: filtersEnabled ? typeFilters : [],
      engine: searchEngine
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

    const nextQuery = combineQuery(trimmedQuery, null, typeClause)

    if (nextQuery) {
      setLastSearchQuery(nextQuery)
      void performSearch(nextQuery, 1, {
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
      updateURL({ typeFiltersOverride: typeFilters, engine: searchEngine })
    }
  }

  const handleTypeFilterChange = (value: TypeFilterOption) => {
    if (!filtersEnabled) {
      return
    }

    let nextFilters: TypeFilterState

    if (value === "all") {
      if (typeFilters.length === 0) {
        return
      }
      nextFilters = []
    } else {
      const isSelected = typeFilters.includes(value)
      if (isSelected) {
        nextFilters = typeFilters.filter(filterValue => filterValue !== value)
      } else {
        nextFilters = normalizeFilterArray([...typeFilters, value])
      }
    }

    setTypeFilters(nextFilters)
    const nextTypeClause = buildTypeClause(nextFilters)
    const nextQuery = combineQuery(displayQuery, activeSetFilter?.id ?? null, nextTypeClause)

    if (nextQuery) {
      setCurrentPage(1)
      setLastSearchQuery(nextQuery)
      void performSearch(nextQuery, 1, {
        updateUrl: false,
        displayQueryOverride: displayQuery,
        setIdOverride: activeSetFilter?.id ?? null,
        setNameOverride: activeSetFilter?.name ?? null
      })
    } else {
      setSearchResults([])
      setTotalResults(0)
      setHasSearched(false)
      setLastSearchQuery('')
      setDisplayQuery('')
    }

    updateURL({
      query: displayQuery || undefined,
      page: 1,
      setId: activeSetFilter?.id ?? null,
      setName: activeSetFilter?.name ?? null,
      typeFiltersOverride: nextFilters,
      engine: searchEngine
    })
  }

  useEffect(() => {
    if (!lastSearchQuery) {
      return
    }

    const setFilter = activeSetFilterRef.current
    const nextQuery = combineQuery(displayQueryRef.current, filtersEnabled ? setFilter?.id ?? null : null, filtersEnabled ? buildTypeClause(typeFilterRef.current) : '')
    if (!filtersEnabled) {
      setActiveSetFilter(null)
    }
    setCurrentPage(1)
    updateURL({
      query: displayQueryRef.current || undefined,
      page: 1,
      setId: filtersEnabled ? setFilter?.id ?? null : null,
      setName: filtersEnabled ? setFilter?.name ?? null : null,
      typeFiltersOverride: filtersEnabled ? typeFilterRef.current : [],
      engine: searchEngine
    })

    setLastSearchQuery(nextQuery)

    void performSearch(nextQuery, 1, {
      updateUrl: false,
      displayQueryOverride: displayQueryRef.current,
      setIdOverride: filtersEnabled ? setFilter?.id ?? null : null,
      setNameOverride: filtersEnabled ? setFilter?.name ?? null : null
    })
  }, [searchEngine])

  const activeSetClause = activeSetFilter ? buildSetClause(activeSetFilter.id) : ''
  const combinedFilterClauseParts = [activeSetClause, typeClause].filter(Boolean) as string[]
  const combinedFilterClause = combinedFilterClauseParts.length > 1
    ? combinedFilterClauseParts.map(clause => `(${clause})`).join(' AND ')
    : combinedFilterClauseParts[0]
  const cardTypeOptions: { label: string; value: TypeFilterOption; description: string }[] = [
    { label: "All", value: "all", description: "Include every card" },
    { label: "Monsters", value: "monster", description: "Only Monster cards" },
    { label: "Spell", value: "spell", description: "Only Spell cards" },
    { label: "Trap", value: "trap", description: "Only Trap cards" }
  ]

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
              setFilterClause={filtersEnabled ? combinedFilterClause || undefined : undefined}
              searchEngine={searchEngine}
              onEngineChange={setSearchEngine}
            />

            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-gray-200 bg-white/70 p-3 text-sm text-gray-700 dark:border-gray-800 dark:bg-gray-900/70 dark:text-gray-200">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium">Card type filter</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {cardTypeOptions.map(option => {
                  const isActive = option.value === "all"
                    ? typeFilters.length === 0
                    : typeFilters.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleTypeFilterChange(option.value)}
                      className={`flex-1 min-w-[90px] rounded-full border px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-600 shadow'
                          : 'bg-white/80 text-gray-700 dark:bg-gray-800/70 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>
            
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