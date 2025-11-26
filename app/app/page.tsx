"use client"

import { useState } from "react"
import { YugiohCard } from "@/components/yugioh-card"
import { CardSearch } from "@/components/card-search"
import type { YugiohCardData } from "@/types/card"

export default function Home() {
  const [selectedCard, setSelectedCard] = useState<YugiohCardData | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-foreground mb-3 text-balance">Yu-Gi-Oh! Card Viewer</h1>
          <p className="text-muted-foreground text-lg">Search and view cards from the Yu-Gi-Oh! TCG database</p>
        </div>

        <CardSearch onCardSelect={setSelectedCard} onLoadingChange={setIsLoading} />

        {isLoading && (
          <div className="flex justify-center mt-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
          </div>
        )}

        {selectedCard && !isLoading && (
          <div className="flex justify-center mt-12">
            <YugiohCard card={selectedCard} />
          </div>
        )}

        {!selectedCard && !isLoading && (
          <div className="text-center mt-16 text-muted-foreground">
            <p className="text-lg">Search for a card to view its details</p>
          </div>
        )}
      </div>
    </main>
  )
}
