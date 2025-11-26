import type { YugiohCardData } from "@/types/card"

interface YugiohCardProps {
  card: YugiohCardData
}

export function YugiohCard({ card }: YugiohCardProps) {
  // Use image_url directly since it's available in your data
  const imageUrl = card.image_url || card.card_images?.[0]?.image_url

  return (
    <div className="flex flex-col items-center mt-6">
      {/* Card Image */}
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={card.name}
          className="w-64 h-96 object-contain rounded-lg shadow-2xl bg-gray-100" // Changed to object-contain and added background
          onError={(e) => {
            // Fallback if image fails to load
            e.currentTarget.src = "/placeholder.svg"
          }}
        />
      ) : (
        <div className="w-64 h-96 bg-gray-200 rounded-lg flex items-center justify-center">
          <span className="text-gray-500">No Image Available</span>
        </div>
      )}

      {/* Card Details */}
      <div className="mt-4 max-w-md text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{card.name}</h2>
        
        {/* Ban status */}
        {(card.ban_tcg || card.ban_ocg) && (
          <div className="mb-3 flex justify-center gap-2">
            {card.ban_tcg && (
              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                card.ban_tcg === "Banned" ? "bg-red-500 text-white" :
                card.ban_tcg === "Limited" ? "bg-yellow-500 text-black" :
                "bg-green-500 text-white"
              }`}>
                TCG: {card.ban_tcg}
              </span>
            )}
            {card.ban_ocg && (
              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                card.ban_ocg === "Banned" ? "bg-red-500 text-white" :
                card.ban_ocg === "Limited" ? "bg-yellow-500 text-black" :
                "bg-green-500 text-white"
              }`}>
                OCG: {card.ban_ocg}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 text-sm text-gray-700 mb-3">
          <div className="text-left space-y-1">
            <p><strong>Type:</strong> {card.type}</p>
            {card.race && <p><strong>Race:</strong> {card.race}</p>}
            {card.attribute && <p><strong>Attribute:</strong> {card.attribute}</p>}
            {card.archetype && <p><strong>Archetype:</strong> {card.archetype}</p>}
          </div>
          
          <div className="text-right space-y-1">
            {card.level && <p><strong>Level:</strong> {card.level}</p>}
            {card.linkval && <p><strong>Link:</strong> {card.linkval}</p>}
            {card.atk !== undefined && <p><strong>ATK:</strong> {card.atk}</p>}
            {card.def !== undefined && <p><strong>DEF:</strong> {card.def}</p>}
          </div>
        </div>

        {/* Link Markers */}
        {/* {card.linkmarkers && card.linkmarkers.length > 0 && (
          <div className="mb-3">
            <p className="text-sm font-semibold">Link Markers: {card.linkmarkers.join(", ")}</p>
          </div>
        )} */}

        {/* Description - Commented out */}
        {/* {card.desc && (
          <div className="mt-3 p-3 bg-gray-100 rounded text-sm text-left">
            <p className="whitespace-pre-line">{card.desc}</p>
          </div>
        )} */}

        {/* Card ID */}
        <div className="mt-2 text-xs text-gray-500">
          ID: {card.id}
        </div>
      </div>
    </div>
  )
}