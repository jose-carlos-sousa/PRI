import type { YugiohCardData } from "@/types/card"
import { YugiohCardDetail } from "@/components/yugioh-card-detail"

async function getCardData(id: string): Promise<YugiohCardData | null> {
  try {
    console.log("Fetching card data for ID:", id)
    
    // Use the search API that we know works
    const apiUrl = `http://localhost:3000/api/search?q=id:${id}`
    console.log("API URL:", apiUrl)
    
    const response = await fetch(apiUrl)
    
    console.log("Response status:", response.status)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error("API error:", response.status, response.statusText, errorText)
      return null
    }
    
    const data = await response.json()
    console.log("Search API response, found:", data.response?.docs?.length, "cards")
    
    if (!data.response?.docs || data.response.docs.length === 0) {
      console.log("No cards found in search results")
      return null
    }
    
    const card = data.response.docs[0]
    console.log("Card data received:", card.name)
    
    return card
  } catch (error) {
    console.error('Error fetching card data:', error)
    return null
  }
}

interface CardPageProps {
  params: Promise<{
    id: string
  }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

const toStringValue = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) {
    return value[0]
  }
  return value
}

const toNumberValue = (value: string | undefined): number | undefined => {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

export default async function CardPage({ params, searchParams }: CardPageProps) {
  const { id } = await params
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const queryParam = toStringValue(resolvedSearchParams?.q)
  const displayParam = toStringValue(resolvedSearchParams?.display)
  const positionParam = toNumberValue(toStringValue(resolvedSearchParams?.pos))
  const rowsParam = toNumberValue(toStringValue(resolvedSearchParams?.rows))
  const totalParam = toNumberValue(toStringValue(resolvedSearchParams?.total))
  const setIdParam = toStringValue(resolvedSearchParams?.setId)
  const setNameParam = toStringValue(resolvedSearchParams?.setName)
  const card = await getCardData(id)
  const navigationContext = queryParam
    ? {
        query: queryParam,
        displayQuery: displayParam,
        position: positionParam,
        rows: rowsParam,
        total: totalParam,
        setId: setIdParam,
        setName: setNameParam,
      }
    : undefined

  if (!card) {
    return (
      <div 
        className="fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url("https://img.yugioh-card.com/eu/wp-content/uploads/2022/09/WCS-hero-banner.webp")'
        }}
      >
        <div className="container mx-auto p-4 text-center bg-white/90 dark:bg-gray-900/80 backdrop-blur-sm min-h-screen flex items-center justify-center text-gray-900 dark:text-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Card not found</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2">The card with ID {id} does not exist.</p>
            <div className="mt-4 text-sm text-gray-500 dark:text-gray-400 space-y-2">
              <p>Debug info:</p>
              <p>Params ID: {id}</p>
              <p><a href={`/api/search?q=id:${id}&engine=lexical`} className="text-blue-500 dark:text-blue-300" target="_blank">
                Test Search API
              </a></p>
              <p><a href={`http://localhost:8983/solr/cards-lexical/select?q=id:${id}&wt=json`} className="text-blue-500 dark:text-blue-300" target="_blank">
                Test Solr Directly
              </a></p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Fixed background that covers everything */}
      <div 
        className="fixed inset-0 bg-cover bg-center -z-10"
        style={{
          backgroundImage: 'url("https://img.yugioh-card.com/eu/wp-content/uploads/2022/09/WCS-hero-banner.webp")'
        }}
      />
      
      {/* Content that scrolls over the fixed background */}
      <div className="relative py-8 text-gray-900 dark:text-gray-100">
        <YugiohCardDetail card={card} navigationContext={navigationContext} />
      </div>
    </>
  )
}