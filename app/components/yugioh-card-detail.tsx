"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import type { YugiohCardData } from "@/types/card"

interface YugiohCardDetailProps {
  card: YugiohCardData
  navigationContext?: {
    query: string
    displayQuery?: string
    position?: number
    rows?: number
    total?: number
    setId?: string
    setName?: string | null
  }
}

function parseCardEffects(desc: string) {
  const pendulumEffectMatch = desc.match(/\[ Pendulum Effect \]([\s\S]*?)(?=\[ Monster Effect \]|$)/)
  const monsterEffectMatch = desc.match(/\[ Monster Effect \]([\s\S]*?)(?=\[ Pendulum Effect \]|$)/)
  
  if (!pendulumEffectMatch && !monsterEffectMatch) {
    return {
      pendulumEffect: null,
      monsterEffect: desc.trim()
    }
  }

  return {
    pendulumEffect: pendulumEffectMatch ? pendulumEffectMatch[1].trim() : null,
    monsterEffect: monsterEffectMatch ? monsterEffectMatch[1].trim() : desc.trim()
  }
}

export function YugiohCardDetail({ card, navigationContext }: YugiohCardDetailProps) {
  const router = useRouter()
  const [navStatus, setNavStatus] = useState<"prev" | "next" | null>(null)
  const imageUrl = card.image_url
  const { pendulumEffect, monsterEffect } = parseCardEffects(card.desc || '')
  const navigation = navigationContext && navigationContext.query ? navigationContext : null
  const currentPosition = typeof navigation?.position === "number" ? navigation.position : undefined
  const totalResults = typeof navigation?.total === "number" ? navigation.total : undefined
  const defaultRows = navigation?.rows ?? 10
  const canGoPrev = typeof currentPosition === "number" && currentPosition > 0
  const canGoNext = typeof currentPosition === "number" && (typeof totalResults === "number" ? currentPosition < totalResults - 1 : true)

  const buildNavQuery = (position: number) => {
    const params = new URLSearchParams()
    if (navigation) {
      params.set("q", navigation.query)
      if (navigation.displayQuery) {
        params.set("display", navigation.displayQuery)
      }
    }
    params.set("pos", String(position))
    params.set("rows", String(defaultRows))
    if (typeof totalResults === "number") {
      params.set("total", String(totalResults))
    }
    if (navigation?.setId) {
      params.set("setId", navigation.setId)
      if (navigation.setName) {
        params.set("setName", navigation.setName)
      }
    }
    return params
  }

  const handleNavigate = async (direction: "prev" | "next") => {
    if (!navigation || typeof currentPosition !== "number") {
      return
    }

    const delta = direction === "next" ? 1 : -1
    const targetPosition = currentPosition + delta

    if (targetPosition < 0) {
      return
    }

    if (typeof totalResults === "number" && targetPosition >= totalResults) {
      return
    }

    try {
      setNavStatus(direction)
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(navigation.query)}&rows=1&start=${targetPosition}`
      )

      if (!response.ok) {
        console.error("Navigation search failed", await response.text())
        return
      }

      const data = await response.json()
      const nextCard = data.response?.docs?.[0]
      if (!nextCard) {
        console.warn("No card found for navigation target", targetPosition)
        return
      }

      const nextParams = buildNavQuery(targetPosition)
      router.push(`/cards/${nextCard.id}?${nextParams.toString()}`)
    } catch (error) {
      console.error("Error navigating between cards", error)
    } finally {
      setNavStatus(null)
    }
  }

  const handleBack = () => {
    const params = new URLSearchParams()
    const trimmedDisplay = navigation?.displayQuery?.trim()

    if (trimmedDisplay) {
      params.set("q", trimmedDisplay)
    }

    if (navigation?.setId) {
      params.set("setId", navigation.setId)
      if (navigation.setName) {
        params.set("setName", navigation.setName)
      }
    }

    const nextUrl = params.toString() ? `/?${params.toString()}` : "/"
    router.push(nextUrl)
  }

  const navigateToSet = (setId?: string, setName?: string | null) => {
    if (!setId) return
    const params = new URLSearchParams({ setId })
    if (setName) {
      params.set("setName", setName)
    }
    router.push(`/?${params.toString()}`)
  }

  const primaryStats = [
    { label: "Archetype", value: card.archetype },
    { label: "Race", value: card.race },
    { label: "Property", value: card.property },
    { label: "Attribute", value: card.attribute },
    { label: "Level / Rank", value: card.level },
    { label: "Scale", value: card.scale },
    { label: "ATK", value: card.atk },
    { label: "DEF", value: card.def },
    { label: "Staple", value: card.staple ? "Yes" : "No" }
  ].filter(stat => stat.value !== undefined && stat.value !== null && stat.value !== "")

  const banStatuses = [
    { label: "TCG", value: card.ban_tcg },
    { label: "OCG", value: card.ban_ocg },
    { label: "Goat", value: card.ban_goat },
    { label: "Master Duel", value: card.md_ban }
  ].filter(status => status.value)

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return null
    const date = new Date(dateString)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}/${month}/${year}`
  }

  const releaseInfo = [
    { label: "TCG Release", value: formatDate(card.tcg_date) },
    { label: "OCG Release", value: formatDate(card.ocg_date) },
    { label: "MD Release", value: formatDate(card.md_date) }
  ].filter(info => info.value)

  const rarityImages: Record<string, string> = {
    N: "https://ms.yugipedia.com//thumb/c/c3/N-MADU.png/56px-N-MADU.png",
    R: "https://ms.yugipedia.com//thumb/d/dc/R-MADU.png/56px-R-MADU.png",
    SR: "https://ms.yugipedia.com//thumb/3/39/SR-MADU.png/56px-SR-MADU.png",
    UR: "https://ms.yugipedia.com//thumb/1/16/UR-MADU.png/56px-UR-MADU.png"
  };

  const propertyImages: Record<string, string> = {
    "Normal": "https://ms.yugipedia.com//0/01/Normal.svg",
    "Continuous": "https://ms.yugipedia.com//7/7c/Continuous.svg",
    "Equip": "https://ms.yugipedia.com//9/90/Equip.svg",
    "Field": "https://ms.yugipedia.com//1/14/Field.svg",
    "Quick-Play": "https://ms.yugipedia.com//0/05/Quick-Play.svg",
    "Ritual": "https://ms.yugipedia.com//f/f5/Ritual.svg",
    "Counter": "https://ms.yugipedia.com//0/06/Counter.svg"
  };

  const banStatusImages: Record<string, string> = {
    "Forbidden": "https://img.game8.co/3480494/1a1293a6f8f273c82701de8aca60face.png/show",
    "Limited": "https://img.game8.co/3480495/aa5f2c2c930c7a31734582194f12c034.png/show",
    "Semi-Limited": "https://img.game8.co/3480493/0341495be9a8b691e5ed09d1bb339db1.png/show"
  };

  const attributeImages: Record<string, string> = {
    "DARK": "https://ms.yugipedia.com//d/de/DARK.svg",
    "LIGHT": "https://ms.yugipedia.com//3/39/LIGHT.svg",
    "EARTH": "https://ms.yugipedia.com//a/a1/EARTH.svg",
    "WATER": "https://ms.yugipedia.com//4/40/WATER.svg",
    "FIRE": "https://ms.yugipedia.com//d/d6/FIRE.svg",
    "WIND": "https://ms.yugipedia.com//0/01/WIND.svg",
    "DIVINE": "https://ms.yugipedia.com//7/7c/DIVINE.svg"
  };

  const typeImages: Record<string, string> = {
    "Trap": "https://ms.yugipedia.com//2/28/TRAP.svg",
    "Spell": "https://ms.yugipedia.com//0/09/SPELL.svg"
  };

  const mdInfo = [
    { 
      label: "Rarity", 
      value: card.md_rarity,
      image: card.md_rarity ? rarityImages[card.md_rarity] : null 
    },
    { 
      label: "Craftable", 
      value: card.md_craftable === undefined ? null : card.md_craftable ? "Yes" : "No",
      image: null 
    }
  ].filter(info => info.value)

  const linkMarkerImages: Record<string, string> = {
    "Top-Left": "/linkmarkers/TopLeft.png",
    "Top": "/linkmarkers/Top.png",
    "Top-Right": "/linkmarkers/TopRight.png",
    "Right": "/linkmarkers/Right.png",
    "Bottom-Right": "/linkmarkers/BottomRight.png",
    "Bottom": "/linkmarkers/Bottom.png",
    "Bottom-Left": "/linkmarkers/BottomLeft.png",
    "Left": "/linkmarkers/Left.png"
  };

  const linkMarkerOffImages: Record<string, string> = {
    "Top-Left": "/linkmarkers/TopLeftOff.png",
    "Top": "/linkmarkers/TopOff.png",
    "Top-Right": "/linkmarkers/TopRightOff.png",
    "Right": "/linkmarkers/RightOff.png",
    "Bottom-Right": "/linkmarkers/BottomRightOff.png",
    "Bottom": "/linkmarkers/BottomOff.png",
    "Bottom-Left": "/linkmarkers/BottomLeftOff.png",
    "Left": "/linkmarkers/LeftOff.png"
  };

  // Define the 3x3 grid positions
  const gridPositions = [
    { position: "Top-Left", row: 1, col: 1 },
    { position: "Top", row: 1, col: 2 },
    { position: "Top-Right", row: 1, col: 3 },
    { position: "Left", row: 2, col: 1 },
    { position: "Center", row: 2, col: 2 }, // Empty center for the card
    { position: "Right", row: 2, col: 3 },
    { position: "Bottom-Left", row: 3, col: 1 },
    { position: "Bottom", row: 3, col: 2 },
    { position: "Bottom-Right", row: 3, col: 3 }
  ];

  return (
    <div className="w-full">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex justify-center">
          <div className="mb-4 sm:mb-0 sm:absolute sm:left-0 sm:top-4 sm:-translate-x-full sm:pr-25">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-300 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800"
            >
              ← Back to Search
            </button>
          </div>
          <div className="bg-gray-100 dark:bg-gray-900/80 rounded-2xl shadow-xl p-6 sm:p-8 border border-white/50 dark:border-gray-800/80">
          {navigation && typeof currentPosition === "number" && (
            <div className="mb-6">
              <div className="relative flex w-full items-center justify-center py-1">
                <button
                  type="button"
                  className="absolute left-0 px-3 py-2 rounded-md border border-gray-400 bg-white text-sm disabled:opacity-50 hover:bg-gray-300 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800"
                  disabled={!canGoPrev || navStatus === "prev"}
                  onClick={() => handleNavigate("prev")}
                >
                  ← Previous
                </button>
                <div className="text-sm text-gray-700 dark:text-gray-300 text-center px-4">
                  {typeof totalResults === "number" ? (
                    <span>
                      Result {currentPosition + 1} of {totalResults}
                    </span>
                  ) : (
                    <span>Result {currentPosition + 1}</span>
                  )}
                  {navigation.displayQuery ? (
                    <span className="block text-gray-500 dark:text-gray-400">
                      Matching "{navigation.displayQuery}"
                    </span>
                  ) : (
                    <span className="block text-gray-500 dark:text-gray-400">
                      Filtered results
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="absolute right-0 px-3 py-2 rounded-md border border-gray-400 bg-white text-sm disabled:opacity-50 hover:bg-gray-300 dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-800"
                  disabled={!canGoNext || navStatus === "next"}
                  onClick={() => handleNavigate("next")}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
          <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">

            {/* Left Column - Card Image + ID + Link Markers*/}
            <div className="flex flex-col items-center gap-4 text-gray-900 dark:text-gray-100">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={card.name}
                  className="w-full max-w-sm rounded-xl shadow-md object-contain"
                />
              ) : (
                <div className="w-full max-w-sm h-[520px] bg-gray-100 dark:bg-gray-900/60 rounded-xl flex items-center justify-center text-gray-500 dark:text-gray-400">
                  No Image Available
                </div>
              )}

              {/* Card ID */}
              <div className="w-full pt-0 pb-4 text-center">
                <p className="text-sm uppercase tracking-wide text-gray-700 dark:text-gray-300">Card ID</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{card.id}</p>
              </div>

              {card.linkmarkers && card.linkmarkers.length > 0 && (
                <section>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 text-center">Link Markers</h2>
                  <div className="grid grid-cols-3 grid-rows-3 gap-1 w-64 h-64 mx-auto relative">
                    {gridPositions.map((gridPos) => {
                      const hasMarker = card.linkmarkers?.includes(gridPos.position);
                      const markerImage = hasMarker ? linkMarkerImages[gridPos.position] : linkMarkerOffImages[gridPos.position];
                      
                      return (
                        <div
                          key={gridPos.position}
                          className={`flex items-center justify-center rounded-lg ${
                            gridPos.position === "Center" 
                              ? "bg-gray-200 dark:bg-gray-800 border-2 border-dashed border-gray-800 dark:border-gray-500" 
                              : "bg-blue-100 dark:bg-blue-950/30 border-2 border-gray-600 dark:border-blue-700"
                          }`}
                        >
                          {gridPos.position === "Center" ? (
                            <span className="text-sm font-bold text-gray-900 dark:text-gray-100">LINK-{card.linkval}</span>
                          ) : markerImage ? (
                            <img
                              src={markerImage}
                              alt={gridPos.position}
                              className="w-18 h-18 object-contain p-1"
                              title={gridPos.position}
                            />
                          ) : (
                            <div className="w-16 h-16 flex items-center justify-center">
                              <span className="text-xs text-gray-400 dark:text-gray-500">-</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 text-center">
                    <p className="text-sm text-gray-800 dark:text-gray-200">
                      {(() => {
                        if (!card.linkmarkers || card.linkmarkers.length === 0) return "No link markers.";
                        if (card.linkmarkers.length === 1) return card.linkmarkers[0] + ".";
                        if (card.linkmarkers.length === 2) return card.linkmarkers.join(" and ") + ".";
                        return card.linkmarkers.slice(0, -1).join(", ") + ", and " + card.linkmarkers[card.linkmarkers.length - 1];
                      })()}
                    </p>
                  </div>
                </section>
              )}
            </div>

            {/* Right Column - Everything Else*/}
            <div className="space-y-8 text-gray-900 dark:text-gray-100">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">{card.name}</h1>

                {/* Card Type */}
                {card.type && (
                  <div className="mt-2 flex items-center gap-2">
                    {(() => {
                      const typeStr = typeof card.type === "string" ? card.type : "";
                      const typeLower = typeStr.toLowerCase();
                      
                      // Check for trap or spell types
                      if (typeLower.includes("trap") && typeImages["Trap"]) {
                        return (
                          <>
                            <img
                              src={typeImages["Trap"]}
                              alt="Trap"
                              className="w-6 h-6 object-contain"
                            />
                            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">{card.type}</p>
                          </>
                        );
                      } else if (typeLower.includes("spell") && typeImages["Spell"]) {
                        return (
                          <>
                            <img
                              src={typeImages["Spell"]}
                              alt="Spell"
                              className="w-6 h-6 object-contain"
                            />
                            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">{card.type}</p>
                          </>
                        );
                      } else {
                        return (
                          <p className="text-lg font-medium text-gray-700 dark:text-gray-300">{card.type}</p>
                        );
                      }
                    })()}
                  </div>
                )}
              </div>

                {/* Card Stats Section */}
                {(() => {
                  const atkVal = card.atk !== undefined && card.atk !== null ? String(card.atk) : null
                  const defVal = card.def !== undefined && card.def !== null ? String(card.def) : null

                  // Keep all stats except the separate ATK and DEF entries
                  const stats = primaryStats.filter(s => s.label !== "ATK" && s.label !== "DEF")

                  // Add combined or single ATK/DEF display based on availability
                  if (atkVal !== null && defVal !== null) {
                  stats.push({
                  label: "ATK/DEF",
                  value: `${atkVal}/${defVal}`
                  })
                  } else if (atkVal !== null) {
                  stats.push({
                  label: "ATK",
                  value: atkVal
                  })
                  } else if (defVal !== null) {
                  stats.push({
                  label: "DEF",
                  value: defVal
                  })
                  }

                  if (stats.length === 0) return null

                  return (
                  <section>
                  <div className="rounded-xl border border-gray-600 bg-gray-50 dark:bg-gray-900/60 dark:border-gray-700 p-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Card Statistics</h2>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-700 dark:text-gray-300">
                  {stats.map((stat, index) => (
                    <li key={index} className="flex items-center py-1">
                    <span className="font-bold text-gray-900 dark:text-gray-100 w-1/2 pr-2">{stat.label}:</span>
                    <span className="font-semibold text-gray-700 dark:text-gray-200 w-1/2 text-left flex items-center gap-2">
                    {stat.label === "Property" && typeof stat.value === "string" && propertyImages[stat.value] ? (
                      <>
                      <img
                      src={propertyImages[stat.value]}
                      alt={String(stat.value)}
                      className="w-6 h-6 object-contain"
                      />
                      {stat.value}
                      </>
                    ) : stat.label === "Attribute" && typeof stat.value === "string" && attributeImages[stat.value] ? (
                      <>
                      <img
                      src={attributeImages[stat.value]}
                      alt={String(stat.value)}
                      className="w-6 h-6 object-contain"
                      />
                      {stat.value}
                      </>
                    ) : Array.isArray(stat.value) ? (
                      stat.value.join(", ")
                      ) : (
                      stat.value
                    )}
                    </span>
                    </li>
                  ))}
                  </ul>
                  </div>
                  </section>
                  )
                })()}

              {/* Ban Status Section */}
                {banStatuses.length > 0 && (
                <section>
                  <div className="rounded-2xl border border-gray-400 bg-gray-50 dark:bg-gray-900/60 dark:border-gray-700 p-4">
                  <h2 className="text-l font-semibold text-gray-900 dark:text-gray-100 mb-3">Ban Status</h2>
                  <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${Math.min(4, banStatuses.length)}, minmax(0, 1fr))` }}
                  >
                  {banStatuses.map((status, index) => (
                  <div
                    key={index}
                    className={`rounded-md px-2 py-1 text-center text-xs font-semibold relative
                    ${status.value === "Forbidden"
                    ? "bg-red-600 text-white"
                    : status.value === "Limited"
                    ? "bg-orange-300 text-black"
                    : status.value === "Semi-Limited"
                    ? "bg-yellow-300 text-gray-800"
                    : "bg-green-600 text-white"
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center">
                    <div className="tracking-wide font-bold">{status.label}</div>
                    <div className="mt-0.5">{status.value}</div>
                    </div>
                    {status.value && banStatusImages[status.value] && (
                    <img
                    src={banStatusImages[status.value]}
                    alt={status.value}
                    className="w-6 h-6 object-contain absolute right-2 top-1/2 transform -translate-y-1/2"
                    />
                    )}
                  </div>
                  ))}
                  </div>
                  
                  {/* Available Formats Section */}
                  {card.formats && card.formats.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-700">
                    <h2 className="text-l font-semibold text-gray-900 dark:text-gray-100 mb-3">Available Formats</h2>
                    <div className="flex flex-wrap gap-1 justify-center">
                      {card.formats.map((format, index) => (
                        <span
                          key={`${format}-${index}`}
                          className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200 text-xs font-medium rounded-md"
                        >
                          {String(format).trim()}
                        </span>
                      ))}
                    </div>
                    </div>
                  )}
                  </div>
                </section>
              )}

              {(pendulumEffect || monsterEffect) && (
                <section className="space-y-4">
                  {(() => {
                    const typeStr = typeof card.type === "string" ? card.type : ""
                    const typeLower = typeStr.toLowerCase()

                    const isTrap = typeLower.includes("trap")
                    const isSpell = typeLower.includes("spell")
                    const isMonster = typeLower.includes("monster")
                    const isNormalMonster = isMonster && typeLower.includes("normal")
                    const isFusion = isMonster && typeLower.includes("fusion")
                    const isSynchro = isMonster && typeLower.includes("synchro")
                    const isXyz = isMonster && typeLower.includes("xyz")
                    const isLink = isMonster && typeLower.includes("link")
                    const isRitual = isMonster && typeLower.includes("ritual")

                    const descStyles = {
                      box: "border-gray-400 bg-gray-100 dark:bg-gray-900/60 dark:border-gray-700",
                      text: "text-gray-700 dark:text-gray-200",
                      border: "border-gray-300 dark:border-gray-700"
                    }

                    if (isTrap) {
                      descStyles.box = "border-trap-400 bg-trap-100 dark:bg-trap-900/50 dark:border-trap-500"
                      descStyles.text = "text-trap-800 dark:text-trap-50"
                      descStyles.border = "border-trap-300 dark:border-trap-500"
                    } else if (isSpell) {
                      descStyles.box = "border-teal-600 bg-teal-100 dark:bg-teal-900/50 dark:border-teal-500"
                      descStyles.text = "text-teal-900 dark:text-teal-100"
                      descStyles.border = "border-teal-300 dark:border-teal-600"
                    } else if (isMonster) {
                      if (isLink) {
                      descStyles.box = "border-link-400 bg-link-100 dark:bg-link-900/40 dark:border-link-500"
                      descStyles.text = "text-link-900 dark:text-link-50"
                      descStyles.border = "border-link-300 dark:border-link-600"
                      } else if (isSynchro) {
                      descStyles.box = "border-synchro-400 bg-synchro-100 dark:bg-synchro-900/40 dark:border-synchro-500"
                      descStyles.text = "text-synchro-700 dark:text-synchro-50"
                      descStyles.border = "border-synchro-300 dark:border-synchro-500"
                      } else if (isXyz) {
                      descStyles.box = "border-xyz-400 bg-xyz-200 dark:bg-xyz-900/40 dark:border-xyz-500"
                      descStyles.text = "text-xyz-800 dark:text-xyz-50"
                      descStyles.border = "border-xyz-300 dark:border-xyz-500"
                      } else if (isFusion) {
                      descStyles.box = "border-fusion-600 bg-fusion-300 dark:bg-fusion-900/40 dark:border-fusion-500"
                      descStyles.text = "text-fusion-900 dark:text-fusion-50"
                      descStyles.border = "border-fusion-300 dark:border-fusion-500"
                      } else if (isRitual) {
                      descStyles.box = "border-[color:var(--color-ritual-500)] bg-[color:var(--color-ritual-200)] dark:bg-[color:var(--color-ritual-950)]/40 dark:border-[color:var(--color-ritual-500)]/70"
                      descStyles.text = "text-[color:var(--color-ritual-700)] dark:text-[color:var(--color-ritual-100)]"
                      descStyles.border = "border-[color:var(--color-ritual-300)] dark:border-[color:var(--color-ritual-600)]"
                      } else if (isNormalMonster) {
                      descStyles.box = "border-vanilla-400 bg-vanilla-100 dark:bg-vanilla-900/40 dark:border-vanilla-600"
                      descStyles.text = "text-vanilla-700 dark:text-vanilla-100"
                      descStyles.border = "border-vanilla-300 dark:border-vanilla-600"
                      } else {
                      descStyles.box = "border-effect-400 bg-effect-100 dark:bg-effect-900/40 dark:border-effect-500"
                      descStyles.text = "text-effect-700 dark:text-effect-50"
                      descStyles.border = "border-effect-300 dark:border-effect-500"
                      }
                    }

                  const { box: descBorderBg, text: descText, border: borderColor } = descStyles

                  return (
                    <>
                      {monsterEffect && (
                        <div className={`rounded-2xl border ${descBorderBg} p-4`}>
                          <h3 className={`font-semibold ${descText} mb-2`}>
                            {pendulumEffect ? "Monster Description" : "Description"}
                          </h3>
                          <p className={`${descText} leading-relaxed whitespace-pre-line`}>{monsterEffect}</p>
                          {/* Add effect types for monster effect */}
                          {card.monster_effect && card.monster_effect.length > 0 && (
                            <div className={`mt-3 pt-3 border-t ${borderColor}`}>
                              <h3 className={`font-semibold ${descText} mb-1`}>Effect Types:</h3>
                              <div className="flex flex-wrap gap-1">
                                {card.monster_effect.map((effectType, index) => (
                                  <span
                                    key={index}
                                    className={`px-2 py-1 bg-white dark:bg-gray-900/70 ${descText} text-base font-medium rounded-md`}
                                  >
                                    {effectType}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {/* Add effect types for non-monster cards INSIDE this box */}
                          {!isMonster && card.effect && card.effect.length > 0 && (
                            <div className={`mt-3 pt-3 border-t ${borderColor}`}>
                              <p className={`font-semibold ${descText} mb-1`}>Effect Types:</p>
                              <div className="flex flex-wrap gap-1">
                                {card.effect.map((effectType, index) => (
                                  <span
                                    key={index}
                                    className={`px-2 py-1 bg-white dark:bg-gray-900/70 ${descText} text-base font-medium rounded-md`}
                                  >
                                    {effectType}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {pendulumEffect && (
                        <div className="rounded-2xl border border-teal-500 bg-teal-100 dark:bg-teal-950/30 p-4">
                          <h3 className="font-semibold text-teal-800 dark:text-teal-200 mb-2">Pendulum Description</h3>
                          <p className="text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line">{pendulumEffect}</p>
                          {/* Add effect types for pendulum effect */}
                          {card.pendulum_effect && card.pendulum_effect.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-teal-300 dark:border-teal-800">
                              <p className="font-semibold text-teal-700 dark:text-teal-200 mb-1">Effect Types:</p>
                              <div className="flex flex-wrap gap-1">
                                {card.pendulum_effect.map((effectType, index) => (
                                  <span
                                    key={index}
                                    className="px-2 py-1 bg-white dark:bg-gray-900/70 text-teal-800 dark:text-teal-200 text-base font-medium rounded-md"
                                  >
                                    {effectType}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )
                  })()}
                </section>
              )}

              {/* Release & Master Duel Info */}
              <section className="grid gap-6 lg:grid-cols-2">
                {releaseInfo.length > 0 && (
                  <div className="rounded-2xl border border-gray-400 bg-gray-50 dark:bg-gray-900/60 dark:border-gray-700 p-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Release Timeline</h2>
                    <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      {releaseInfo.map((info, index) => (
                        <li key={index} className="flex justify-between">
                          <span className="font-bold text-gray-900 dark:text-gray-100">{info.label}:</span>
                          <span>{info.value}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-2xl border border-gray-400 bg-gray-50 dark:bg-gray-900/60 dark:border-gray-700 p-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Master Duel Information</h2>
                  {mdInfo.length > 0 ? (
                    <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                      {mdInfo.map((info, index) => (
                        <li key={index} className="flex justify-between items-center">
                          <span className="font-bold text-gray-900 dark:text-gray-100">{info.label}:</span>
                          <div className="flex items-center gap-2">
                            {info.image ? (
                              <img
                                src={info.image}
                                alt={info.label || ''}
                                className="w-10 h-5 object-contain"
                              />
                            ) : (
                              <span>{info.value}</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-center">
                      <p className="text-gray-600 dark:text-gray-300 font-medium">
                        This card is not currently available in Master Duel
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Card Sets Section */}
              {(card.sets_id && card.sets_id.length > 0) && (
                <section>
                  <div className="rounded-2xl border border-gray-400 bg-gray-50 dark:bg-gray-900/60 dark:border-gray-700 p-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">Card Sets including {card.name}</h2>
                    <div className="overflow-y-auto max-h-80">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-100 dark:bg-gray-900/60 sticky top-0">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Set Name</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Code</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Cards in Set</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Release Date</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-900/40 divide-y divide-gray-200 dark:divide-gray-700">
                          {(() => {
                            // Build array of set objects from parallel arrays, then sort by TCG date (newest first).
                            const sets = (card.sets_id || []).map((setId, index) => ({
                              id: setId,
                              name: card.sets_name?.[index] || "Unknown Set",
                              code: card.sets_code?.[index] || "N/A",
                              num: card.sets_num_of_cards?.[index] || "N/A",
                              tcg_date: card.sets_tcg_date?.[index] || null
                            }));

                            sets.sort((a, b) => {
                              const ta = a.tcg_date ? new Date(a.tcg_date).getTime() : 0;
                              const tb = b.tcg_date ? new Date(b.tcg_date).getTime() : 0;
                              // Newest first:
                              if (isNaN(ta) && isNaN(tb)) return 0;
                              if (isNaN(ta)) return 1;
                              if (isNaN(tb)) return -1;
                              return tb - ta;
                            });

                            return sets.map((set, index) => (
                              <tr
                                key={`${set.id}-${index}`}
                                className="hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
                                onClick={() => navigateToSet(set.id, set.name)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault()
                                    navigateToSet(set.id, set.name)
                                  }
                                }}
                              >
                                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {set.name}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                  {set.code}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                  {set.num}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                  {set.tcg_date ? formatDate(set.tcg_date) : "N/A"}
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
                      {card.sets_id.length} set(s) available
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}