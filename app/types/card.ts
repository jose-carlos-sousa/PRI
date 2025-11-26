export interface YugiohCardData {
  id: string | number
  name: string
  type: string
  desc: string
  atk?: number
  def?: number
  level?: number
  race?: string
  property?: string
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
  formats?: string[]
  tcg_date?: string
  ocg_date?: string
  is_monster?: boolean
  monster_effect?: string[]
  md_rarity?: string
  md_craftable?: boolean
  md_date?: string
  md_ban?: string
  sets_id?: string[]
  sets_name?: string[]
  sets_code?: string[]
  sets_num_of_cards?: number[]
  sets_tcg_date?: string[]
  scale?: string[]  // é um array até levar fix
}