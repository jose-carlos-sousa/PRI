"use client"

import { useState, useEffect } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { CardSearch } from "@/components/card-search"
import { YugiohCardResult } from "@/components/yugioh-card-result"
import type { YugiohCardData } from "@/types/card"

export default function Home() {
  const [searchResults, setSearchResults] = useState<YugiohCardData[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [totalResults, setTotalResults] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // Get state from URL params
  const initialQuery = searchParams.get('q') || ''
  const initialPage = parseInt(searchParams.get('page') || '1')
  const [currentPage, setCurrentPage] = useState(initialPage)
  const [lastSearchQuery, setLastSearchQuery] = useState(initialQuery)

  // Perform initial search if URL has query params
  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery, initialPage, false)
    }
  }, [])

  const updateURL = (query: string, page: number) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (page > 1) params.set('page', page.toString())
    
    // Update URL without refreshing the page
    router.replace(`/?${params.toString()}`, { scroll: false })
  }

  const performSearch = async (query: string, page: number = 1, updateUrl: boolean = true) => {
    if (updateUrl) {
      updateURL(query, page)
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
      }
    } catch (error) {
      console.error("Search error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResultsChange = (results: YugiohCardData[], total: number, query: string) => {
    setSearchResults(results)
    setTotalResults(total)
    setHasSearched(true)
    setLastSearchQuery(query)
    setCurrentPage(1) // Reset to page 1 for new searches
    updateURL(query, 1)
  }

  const handlePageChange = async (page: number) => {
    setCurrentPage(page)
    
    if (lastSearchQuery) {
      await performSearch(lastSearchQuery, page)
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
      
      <div className="relative min-h-screen py-8">
        <main className="container mx-auto p-4 max-w-7xl">
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 sm:p-8 mb-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Yu-Gi-Oh! Card Search
              </h1>
              <p className="text-gray-600">
                Search for Yu-Gi-Oh! cards using Solr
              </p>
            </div>

            <CardSearch 
              onResultsChange={handleResultsChange}
              onLoadingChange={setIsLoading}
              currentPage={currentPage}
              onPageChange={handlePageChange}
              initialQuery={initialQuery}
            />
            
            {isLoading && (
              <div className="mt-6 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <p className="mt-2 text-gray-600">Searching...</p>
              </div>
            )}
          </div>
          
          {searchResults.length > 0 && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 sm:p-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">
                  Found {totalResults.toLocaleString()} cards
                </h2>
                <span className="text-gray-600">
                  Page {currentPage} of {Math.ceil(totalResults / 10)}
                </span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {searchResults.map((card) => (
                  <YugiohCardResult key={card.id} card={card} />
                ))}
              </div>

              {totalResults > 10 && (
                <div className="mt-8 flex justify-center">
                  <Pagination 
                    currentPage={currentPage}
                    totalPages={Math.ceil(totalResults / 10)}
                    onPageChange={handlePageChange}
                  />
                </div>
              )}
            </div>
          )}

          {hasSearched && searchResults.length === 0 && !isLoading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 text-center">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No cards found</h3>
              <p className="text-gray-600">Try adjusting your search terms</p>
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
    <nav className="flex items-center space-x-2">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
      >
        Previous
      </button>

      {startPage > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          >
            1
          </button>
          {startPage > 2 && <span className="px-2 text-gray-500">...</span>}
        </>
      )}

      {pages.map(page => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={`px-3 py-2 rounded-lg border ${
            currentPage === page
              ? 'border-blue-500 bg-blue-500 text-white'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {page}
        </button>
      ))}

      {endPage < totalPages && (
        <>
          {endPage < totalPages - 1 && <span className="px-2 text-gray-500">...</span>}
          <button
            onClick={() => onPageChange(totalPages)}
            className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
      >
        Next
      </button>
    </nav>
  )
}