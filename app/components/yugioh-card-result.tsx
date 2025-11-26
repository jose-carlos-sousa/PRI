import type { YugiohCardData } from "@/types/card"
import Link from "next/link"

interface YugiohCardResultProps {
  card: YugiohCardData
}

export function YugiohCardResult({ card }: YugiohCardResultProps) {
  const imageUrl = card.image_url || card.card_images?.[0]?.image_url
  
  console.log("Card Result - ID:", card.id, "Name:", card.name)

  return (
    <Link 
      href={`/cards/${card.id}`} 
      className="block group"
      onClick={(e) => {
        console.log("Clicked card ID:", card.id, "URL:", `/cards/${card.id}`)
      }}
    >
      <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 p-4 h-[400px] flex flex-col">
        {/* Image */}
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={card.name}
            className="w-full h-64 object-contain rounded-md group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-64 bg-gray-200 rounded-md flex items-center justify-center">
            <span className="text-gray-500 text-sm">No Image</span>
          </div>
        )}

        {/* Name centered */}
        <div className="mt-3 text-center">
          <h3 className="font-semibold text-lg text-gray-900 line-clamp-2 group-hover:text-blue-600">
            {card.name}
          </h3>
        </div>

        {/* Type pinned at bottom, allow wrapping */}
        <div className="mt-auto text-center">
          <p className="text-sm text-gray-600 break-words">
            {card.type}
          </p>
        </div>
      </div>
    </Link>
  )
}