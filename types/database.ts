export type ExhibitionStatus = "upcoming" | "ongoing" | "ended"

export interface Museum {
  id: string
  name: string
  name_kana: string | null
  prefecture: string
  city: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  url: string | null
  phone: string | null
  opening_hours: string | null
  description: string | null
  image_url: string | null
  created_at: string
  updated_at: string
}

export interface AiEditorial {
  overview: string
  highlights: string[]
  artist_intro: string | null
  generated_at: string
  search_queries: string[]
}

export interface Exhibition {
  id: string
  museum_id: string
  title: string
  title_sub: string | null
  description: string | null
  start_date: string
  end_date: string
  admission_info: string | null
  admission_fee_adult: number | null
  official_url: string | null
  poster_image_url: string | null
  ai_editorial: AiEditorial | null
  ai_editorial_updated_at: string | null
  status: ExhibitionStatus
  wishlist_count: number
  created_at: string
  updated_at: string
  // joined
  museum?: Museum
  tags?: Tag[]
}

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  prefecture: string | null
  role: "user" | "admin"
  created_at: string
  updated_at: string
}

export interface Visit {
  id: string
  user_id: string
  exhibition_id: string
  visited_date: string | null
  created_at: string
  updated_at: string
  // joined
  exhibition?: Exhibition
}

export interface Review {
  id: string
  user_id: string
  exhibition_id: string
  favorite: string | null      // 私のお気に入り（常に非公開／body_public=trueのとき公開）
  body: string
  body_public: boolean         // 感想（body・favorite）の公開フラグ
  tags: string[] | null        // トグルボタンで選択した評価タグ（複数）
  visit_time: string | null    // ⏱ 滞在時間（ラジオ）
  entry_wait: string | null    // 👥 混雑感（ラジオ）
  comfort: string | null       // 😌 快適さ・鑑賞環境（ラジオ）
  is_holiday: boolean | null   // 訪問日が土日祝かどうか
  likes_count: number
  created_at: string
  updated_at: string
  // joined
  profile?: Profile
  exhibition?: Exhibition
  liked_by_me?: boolean
}

export interface Wishlist {
  id: string
  user_id: string
  exhibition_id: string
  created_at: string
  // joined
  exhibition?: Exhibition
}

export interface ReviewLike {
  id: string
  user_id: string
  review_id: string
  created_at: string
}

export interface Tag {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface ExhibitionTag {
  exhibition_id: string
  tag_id: string
}

// DB上の生データ型（joinedフィールドなし）
export type MuseumRow = Omit<Museum, "id" | "created_at" | "updated_at"> & { id: string; created_at: string; updated_at: string }
export type ExhibitionRow = {
  id: string
  museum_id: string
  title: string
  title_sub: string | null
  description: string | null
  start_date: string
  end_date: string
  admission_info: string | null
  admission_fee_adult: number | null
  official_url: string | null
  poster_image_url: string | null
  ai_editorial: AiEditorial | null
  ai_editorial_updated_at: string | null
  wishlist_count: number
  created_at: string
  updated_at: string
}

// Supabase Database型（supabase gen types で自動生成する想定、それまでは手動定義）
export type Database = {
  public: {
    Tables: {
      museums: {
        Row: Museum
        Insert: Omit<Museum, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Museum, "id">>
        Relationships: []
      }
      exhibitions: {
        Row: ExhibitionRow
        Insert: Omit<ExhibitionRow, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<ExhibitionRow, "id">>
        Relationships: [{ foreignKeyName: "exhibitions_museum_id_fkey"; columns: ["museum_id"]; referencedRelation: "museums"; referencedColumns: ["id"] }]
      }
      profiles: {
        Row: Profile
        Insert: Omit<Profile, "created_at" | "updated_at">
        Update: Partial<Omit<Profile, "id">>
        Relationships: []
      }
      visits: {
        Row: Visit
        Insert: Omit<Visit, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Visit, "id">>
        Relationships: []
      }
      reviews: {
        Row: Review
        Insert: Omit<Review, "id" | "likes_count" | "created_at" | "updated_at">
        Update: Partial<Omit<Review, "id">>
        Relationships: []
      }
      wishlists: {
        Row: Wishlist
        Insert: Omit<Wishlist, "id" | "created_at">
        Update: Partial<Omit<Wishlist, "id">>
        Relationships: []
      }
      review_likes: {
        Row: ReviewLike
        Insert: Omit<ReviewLike, "id" | "created_at">
        Update: Partial<Omit<ReviewLike, "id">>
        Relationships: []
      }
      tags: {
        Row: Tag
        Insert: Omit<Tag, "id" | "created_at">
        Update: Partial<Omit<Tag, "id">>
        Relationships: []
      }
      exhibition_tags: {
        Row: ExhibitionTag
        Insert: ExhibitionTag
        Update: Partial<ExhibitionTag>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
