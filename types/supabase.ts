// Supabase クライアントに渡す Database 型（生のDBスキーマのみ、joinedフィールドなし）
// `supabase gen types typescript` で自動生成されるものと同等の手動定義

export type Database = {
  public: {
    Tables: {
      museums: {
        Row: {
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
          description: string | null
          image_url: string | null
          opening_hours: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          name_kana?: string | null
          prefecture: string
          city?: string | null
          address?: string | null
          latitude?: number | null
          longitude?: number | null
          url?: string | null
          phone?: string | null
          description?: string | null
          image_url?: string | null
          opening_hours?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          name_kana?: string | null
          prefecture?: string
          city?: string | null
          address?: string | null
          latitude?: number | null
          longitude?: number | null
          url?: string | null
          phone?: string | null
          description?: string | null
          image_url?: string | null
          opening_hours?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      exhibitions: {
        Row: {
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
          ai_editorial: import("./database").AiEditorial | null
          ai_editorial_updated_at: string | null
          wishlist_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          museum_id: string
          title: string
          title_sub?: string | null
          description?: string | null
          start_date: string
          end_date: string
          admission_info?: string | null
          admission_fee_adult?: number | null
          official_url?: string | null
          poster_image_url?: string | null
          ai_editorial?: import("./database").AiEditorial | null
          ai_editorial_updated_at?: string | null
          wishlist_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          museum_id?: string
          title?: string
          title_sub?: string | null
          description?: string | null
          start_date?: string
          end_date?: string
          admission_info?: string | null
          admission_fee_adult?: number | null
          official_url?: string | null
          poster_image_url?: string | null
          ai_editorial?: import("./database").AiEditorial | null
          ai_editorial_updated_at?: string | null
          wishlist_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exhibitions_museum_id_fkey"
            columns: ["museum_id"]
            isOneToOne: false
            referencedRelation: "museums"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string | null
          avatar_url: string | null
          bio: string | null
          role: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          role?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          id: string
          user_id: string
          exhibition_id: string
          visited_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          exhibition_id: string
          visited_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          visited_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      reviews: {
        Row: {
          id: string
          user_id: string
          exhibition_id: string
          body: string
          tags: string[] | null
          visit_time: string | null
          entry_wait: string | null
          comfort: string | null
          is_holiday: boolean | null
          likes_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          exhibition_id: string
          body?: string
          tags?: string[] | null
          visit_time?: string | null
          entry_wait?: string | null
          comfort?: string | null
          is_holiday?: boolean | null
          likes_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          body?: string
          tags?: string[] | null
          visit_time?: string | null
          entry_wait?: string | null
          comfort?: string | null
          is_holiday?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      wishlists: {
        Row: {
          id: string
          user_id: string
          exhibition_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          exhibition_id: string
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: "wishlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      review_likes: {
        Row: {
          id: string
          user_id: string
          review_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          review_id: string
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: [
          {
            foreignKeyName: "review_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      tags: {
        Row: {
          id: string
          name: string
          slug: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          created_at?: string
        }
        Update: {
          name?: string
          slug?: string
        }
        Relationships: []
      }
      exhibition_tags: {
        Row: {
          exhibition_id: string
          tag_id: string
        }
        Insert: {
          exhibition_id: string
          tag_id: string
        }
        Update: Record<string, never>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
