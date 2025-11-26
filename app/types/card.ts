export interface YugiohCardData {
    id: string | number
    name: string
    type: string
    desc: string
    atk?: number
    def?: number
    level?: number
    race?: string
    attribute?: string
    archetype?: string
    linkval?: number
    linkmarkers?: string[]
    image_url?: string
    image_url_small?: string
    card_images?: Array<{
      image_url: string
      image_url_small: string
    }>
    ban_tcg?: string
    ban_ocg?: string
    ban_goat?: string
    staple?: boolean
  }