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
}

export default async function CardPage({ params }: CardPageProps) {
  const { id } = await params
  const card = await getCardData(id)

  if (!card) {
    return (
      <div 
        className="fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url("https://img.yugioh-card.com/eu/wp-content/uploads/2022/09/WCS-hero-banner.webp")'
        }}
      >
        <div className="container mx-auto p-4 text-center bg-white/90 backdrop-blur-sm min-h-screen flex items-center justify-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Card not found</h1>
            <p className="text-gray-600 mt-2">The card with ID {id} does not exist.</p>
            <div className="mt-4 text-sm text-gray-500 space-y-2">
              <p>Debug info:</p>
              <p>Params ID: {id}</p>
              <p><a href={`/api/search?q=id:${id}`} className="text-blue-500" target="_blank">
                Test Search API
              </a></p>
              <p><a href={`http://localhost:8983/solr/cards/select?q=id:${id}&wt=json`} className="text-blue-500" target="_blank">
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
      <div className="relative py-8">
        <YugiohCardDetail card={card} />
      </div>
    </>
  )
}