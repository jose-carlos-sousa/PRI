import type { YugiohCardData } from "@/types/card"
import Link from "next/link"

interface SearchContext {
  query: string
  displayQuery?: string
  position?: number
  rows?: number
  total?: number
  setId?: string
  setName?: string | null
}

interface YugiohCardResultProps {
  card: YugiohCardData
  searchContext?: SearchContext
}

export function YugiohCardResult({ card, searchContext }: YugiohCardResultProps) {
  const imageUrl = card.image_url_small
  
  console.log("Card Result - ID:", card.id, "Name:", card.name)

  const buildHref = () => {
    if (!searchContext || !searchContext.query) {
      return `/cards/${card.id}`
    }

    const queryParams = new URLSearchParams()
    queryParams.set("q", searchContext.query)
    if (searchContext.displayQuery) {
      queryParams.set("display", searchContext.displayQuery)
    }
    if (typeof searchContext.position === "number") {
      queryParams.set("pos", String(searchContext.position))
    }
    if (typeof searchContext.rows === "number") {
      queryParams.set("rows", String(searchContext.rows))
    }
    if (typeof searchContext.total === "number") {
      queryParams.set("total", String(searchContext.total))
    }
    if (searchContext.setId) {
      queryParams.set("setId", searchContext.setId)
      if (searchContext.setName) {
        queryParams.set("setName", searchContext.setName)
      }
    }

    return {
      pathname: `/cards/${card.id}`,
      query: Object.fromEntries(queryParams.entries())
    }
  }

  return (
    <Link 
      href={buildHref()} 
      className="block group"
      onClick={(e) => {
        console.log("Clicked card ID:", card.id, "URL:", `/cards/${card.id}`)
      }}
    >
      <div className="bg-white dark:bg-gray-900/80 rounded-lg border border-transparent dark:border-gray-800/80 shadow-md hover:shadow-lg transition-shadow duration-200 p-4 h-[400px] flex flex-col">
        {/* Image */}
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={card.name}
            className="w-full h-64 object-contain rounded-md group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-64 bg-gray-200 dark:bg-gray-800/70 rounded-md flex items-center justify-center">
            <span className="text-gray-500 dark:text-gray-400 text-sm">No Image</span>
          </div>
        )}

        {/* Name centered */}
        <div className="mt-3 text-center">
          <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-300">
            {card.name}
          </h3>
        </div>

        {/* Type pinned at bottom, allow wrapping */}
        <div className="mt-auto text-center">
          <p className="text-sm text-gray-600 dark:text-gray-300 break-words">
            {card.type}
          </p>
        </div>
      </div>
    </Link>
  )
}