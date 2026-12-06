export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ad_view_attempts: {
        Row: {
          attempted_at: string
          granted_access: boolean | null
          id: string
          sure_odd_id: string
          user_email: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          granted_access?: boolean | null
          id?: string
          sure_odd_id: string
          user_email: string
        }
        Update: {
          attempted_at?: string
          granted_access?: boolean | null
          id?: string
          sure_odd_id?: string
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_view_attempts_sure_odd_id_fkey"
            columns: ["sure_odd_id"]
            isOneToOne: false
            referencedRelation: "sure_odds"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_adverts: {
        Row: {
          content: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          link_url: string | null
          placement: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          title: string
        }
        Update: {
          content?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          title?: string
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          target_id: string | null
          target_table: string | null
          target_user_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_id?: string | null
          target_table?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_id?: string | null
          target_table?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      announcement_dismissals: {
        Row: {
          announcement_id: string
          dismissed_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          dismissed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          dismissed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_dismissals_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          bg_color: string | null
          content: string
          created_at: string
          created_by: string | null
          display_type: string
          end_at: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_dismissible: boolean | null
          link_text: string | null
          link_url: string | null
          priority: number | null
          show_once: boolean | null
          start_at: string | null
          text_color: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bg_color?: string | null
          content: string
          created_at?: string
          created_by?: string | null
          display_type?: string
          end_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_dismissible?: boolean | null
          link_text?: string | null
          link_url?: string | null
          priority?: number | null
          show_once?: boolean | null
          start_at?: string | null
          text_color?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          bg_color?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          display_type?: string
          end_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_dismissible?: boolean | null
          link_text?: string | null
          link_url?: string | null
          priority?: number | null
          show_once?: boolean | null
          start_at?: string | null
          text_color?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: string
          setting_key: string
          setting_value: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          bank_name: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          logo_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          bank_name: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          logo_url?: string | null
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_name?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          logo_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      betting_entries: {
        Row: {
          amount: number
          created_at: string
          id: string
          is_winner: boolean | null
          payout: number | null
          pool_id: string
          selected_option: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          is_winner?: boolean | null
          payout?: number | null
          pool_id: string
          selected_option: number
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          is_winner?: boolean | null
          payout?: number | null
          pool_id?: string
          selected_option?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "betting_entries_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "betting_pools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "betting_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "betting_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      betting_platforms: {
        Row: {
          created_at: string
          created_by: string | null
          display_name: string
          id: string
          is_active: boolean
          logo_path: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_name: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      betting_pools: {
        Row: {
          closes_at: string
          created_at: string
          creator_deposit: number
          creator_id: string
          description: string | null
          entry_fee: number
          id: string
          match_details: NonNullable<Json>
          options: NonNullable<Json>
          prize_pool: number
          settled_at: string | null
          status: string
          title: string
          updated_at: string
          winning_option: number | null
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          created_at?: string
          creator_deposit?: number
          creator_id: string
          description?: string | null
          entry_fee?: number
          id?: string
          match_details?: NonNullable<Json>
          options?: NonNullable<Json>
          prize_pool?: number
          settled_at?: string | null
          status?: string
          title: string
          updated_at?: string
          winning_option?: number | null
        }
        Update: {
          closes_at?: string
          created_at?: string
          creator_deposit?: number
          creator_id?: string
          description?: string | null
          entry_fee?: number
          id?: string
          match_details?: NonNullable<Json>
          options?: NonNullable<Json>
          prize_pool?: number
          settled_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          winning_option?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "betting_pools_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "betting_pools_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bonus_wheel_config: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          probability: number
          segment_color: string
          segment_label: string
          segment_type: string
          segment_value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          probability?: number
          segment_color?: string
          segment_label: string
          segment_type?: string
          segment_value?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          probability?: number
          segment_color?: string
          segment_label?: string
          segment_type?: string
          segment_value?: number
        }
        Relationships: []
      }
      community_code_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          post_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_code_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_code_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_code_ledger: {
        Row: {
          amount: number
          created_at: string
          entry_type: string
          id: string
          post_id: string
          publisher_id: string
          purchase_id: string
          reference: string
          reversed_at: string | null
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          entry_type: string
          id?: string
          post_id: string
          publisher_id: string
          purchase_id: string
          reference: string
          reversed_at?: string | null
          settled_at?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_type?: string
          id?: string
          post_id?: string
          publisher_id?: string
          purchase_id?: string
          reference?: string
          reversed_at?: string | null
          settled_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_code_ledger_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_ledger_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_ledger_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_ledger_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "community_code_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      community_code_posts: {
        Row: {
          activation_at: string
          analysis: string | null
          caption: string | null
          confidence_estimate: number
          created_at: string
          current_version: number
          expires_at: string
          id: string
          match_count: number
          platform_id: string
          potential_return: number
          publisher_id: string
          request_id: string
          settled_at: string | null
          settled_by: string | null
          settlement_result: string | null
          stake_amount: number
          status: string
          supporting_image_path: string | null
          title: string
          total_odds: number
          unlock_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_at: string
          analysis?: string | null
          caption?: string | null
          confidence_estimate: number
          created_at?: string
          current_version?: number
          expires_at: string
          id?: string
          match_count?: number
          platform_id: string
          potential_return: number
          publisher_id: string
          request_id: string
          settled_at?: string | null
          settled_by?: string | null
          settlement_result?: string | null
          stake_amount: number
          status?: string
          supporting_image_path?: string | null
          title: string
          total_odds: number
          unlock_price: number
          updated_at?: string
        }
        Update: {
          activation_at?: string
          analysis?: string | null
          caption?: string | null
          confidence_estimate?: number
          created_at?: string
          current_version?: number
          expires_at?: string
          id?: string
          match_count?: number
          platform_id?: string
          potential_return?: number
          publisher_id?: string
          request_id?: string
          settled_at?: string | null
          settled_by?: string | null
          settlement_result?: string | null
          stake_amount?: number
          status?: string
          supporting_image_path?: string | null
          title?: string
          total_odds?: number
          unlock_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_code_posts_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "betting_platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_posts_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_posts_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_code_purchases: {
        Row: {
          amount_paid: number
          buyer_id: string
          created_at: string
          currency: string
          id: string
          payment_reference: string
          platform_commission: number
          post_id: string
          publisher_earnings: number
          publisher_id: string
          refunded_at: string | null
          request_id: string
          reversed_at: string | null
          status: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          buyer_id: string
          created_at?: string
          currency?: string
          id?: string
          payment_reference: string
          platform_commission: number
          post_id: string
          publisher_earnings: number
          publisher_id: string
          refunded_at?: string | null
          request_id: string
          reversed_at?: string | null
          status?: string
          version_number: number
        }
        Update: {
          amount_paid?: number
          buyer_id?: string
          created_at?: string
          currency?: string
          id?: string
          payment_reference?: string
          platform_commission?: number
          post_id?: string
          publisher_earnings?: number
          publisher_id?: string
          refunded_at?: string | null
          request_id?: string
          reversed_at?: string | null
          status?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_code_purchases_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_purchases_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_purchases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_purchases_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_purchases_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_code_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          post_id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          post_id: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          post_id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_code_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_code_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_code_versions: {
        Row: {
          booking_code: string
          change_reason: string | null
          created_at: string
          created_by: string
          id: string
          match_details: NonNullable<Json>
          post_id: string
          public_snapshot: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          selections: NonNullable<Json>
          status: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          booking_code: string
          change_reason?: string | null
          created_at?: string
          created_by: string
          id?: string
          match_details?: NonNullable<Json>
          post_id: string
          public_snapshot?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          selections: NonNullable<Json>
          status?: string
          version_number: number
        }
        Update: {
          booking_code?: string
          change_reason?: string | null
          created_at?: string
          created_by?: string
          id?: string
          match_details?: NonNullable<Json>
          post_id?: string
          public_snapshot?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          selections?: NonNullable<Json>
          status?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_code_versions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_moderation_history: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          post_id: string | null
          publisher_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          post_id?: string | null
          publisher_id: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          post_id?: string | null
          publisher_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "community_moderation_history_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_code_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_moderation_history_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_moderation_history_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_publisher_restrictions: {
        Row: {
          created_at: string
          id: string
          publisher_id: string
          reason: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          untrust_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          publisher_id: string
          reason: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          untrust_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          publisher_id?: string
          reason?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          untrust_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_publisher_restrictions_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_publisher_restrictions_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reputation_votes: {
        Row: {
          created_at: string
          id: string
          publisher_id: string
          updated_at: string
          vote_type: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          publisher_id: string
          updated_at?: string
          vote_type: string
          voter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          publisher_id?: string
          updated_at?: string
          vote_type?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reputation_votes_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_reputation_votes_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_reputation_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_reputation_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_restriction_appeals: {
        Row: {
          appeal_text: string
          created_at: string
          id: string
          publisher_id: string
          restriction_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          appeal_text: string
          created_at?: string
          id?: string
          publisher_id: string
          restriction_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          appeal_text?: string
          created_at?: string
          id?: string
          publisher_id?: string
          restriction_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_restriction_appeals_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_restriction_appeals_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_restriction_appeals_restriction_id_fkey"
            columns: ["restriction_id"]
            isOneToOne: false
            referencedRelation: "community_publisher_restrictions"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_challenges: {
        Row: {
          challenge_type: string
          created_at: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          reward_coins: number | null
          reward_xp: number | null
          start_date: string | null
          target_value: number
          title: string
        }
        ComputedFields: never
        Insert: {
          challenge_type: string
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          reward_coins?: number | null
          reward_xp?: number | null
          start_date?: string | null
          target_value?: number
          title: string
        }
        Update: {
          challenge_type?: string
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          reward_coins?: number | null
          reward_xp?: number | null
          start_date?: string | null
          target_value?: number
          title?: string
        }
        Relationships: []
      }
      daily_spins: {
        Row: {
          created_at: string
          id: string
          reward_amount: number
          reward_type: string
          segment_label: string | null
          spin_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reward_amount?: number
          reward_type?: string
          segment_label?: string | null
          spin_date?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reward_amount?: number
          reward_type?: string
          segment_label?: string | null
          spin_date?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_taps: {
        Row: {
          created_at: string
          earnings: number | null
          id: string
          tap_count: number | null
          tap_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          earnings?: number | null
          id?: string
          tap_count?: number | null
          tap_date?: string
          user_id: string
        }
        Update: {
          created_at?: string
          earnings?: number | null
          id?: string
          tap_count?: number | null
          tap_date?: string
          user_id?: string
        }
        Relationships: []
      }
      deposit_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          payment_method: string
          processed_at: string | null
          processed_by: string | null
          screenshot_hash: string | null
          screenshot_path: string | null
          screenshot_url: string | null
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          payment_method: string
          processed_at?: string | null
          processed_by?: string | null
          screenshot_hash?: string | null
          screenshot_path?: string | null
          screenshot_url?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          screenshot_hash?: string | null
          screenshot_path?: string | null
          screenshot_url?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          email_type: string
          error_message: string | null
          id: string
          message_id: string | null
          provider: string
          recipient: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_type: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          provider?: string
          recipient: string
          status: string
        }
        Update: {
          created_at?: string
          email_type?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          provider?: string
          recipient?: string
          status?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      gamification_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      global_ad_zones: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          placement: string
          updated_at: string | null
          zone_id: string
          zone_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          placement: string
          updated_at?: string | null
          zone_id: string
          zone_name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          placement?: string
          updated_at?: string | null
          zone_id?: string
          zone_name?: string
        }
        Relationships: []
      }
      house_earnings: {
        Row: {
          amount: number
          betting_pool_id: string | null
          created_at: string
          description: string | null
          id: string
          percentage: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          betting_pool_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          percentage?: number
        }
        Update: {
          amount?: number
          betting_pool_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "house_earnings_betting_pool_id_fkey"
            columns: ["betting_pool_id"]
            isOneToOne: false
            referencedRelation: "betting_pools"
            referencedColumns: ["id"]
          },
        ]
      }
      jackpot_entries: {
        Row: {
          created_at: string | null
          entry_count: number | null
          id: string
          jackpot_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entry_count?: number | null
          id?: string
          jackpot_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          entry_count?: number | null
          id?: string
          jackpot_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jackpot_entries_jackpot_id_fkey"
            columns: ["jackpot_id"]
            isOneToOne: false
            referencedRelation: "weekly_jackpots"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_prizes: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          prize_amount: number
          prize_type: string
          rank_position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          prize_amount?: number
          prize_type?: string
          rank_position: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          prize_amount?: number
          prize_type?: string
          rank_position?: number
          updated_at?: string
        }
        Relationships: []
      }
      live_videos: {
        Row: {
          created_at: string
          created_by: string | null
          display_order: number
          embed_url: string
          id: string
          is_active: boolean
          thumbnail_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_order?: number
          embed_url: string
          id?: string
          is_active?: boolean
          thumbnail_url?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_order?: number
          embed_url?: string
          id?: string
          is_active?: boolean
          thumbnail_url?: string | null
          title?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          away_odds: number
          away_team: string
          away_team_logo: string | null
          bet_code: string
          created_at: string | null
          home_odds: number
          home_team: string
          home_team_logo: string | null
          id: string
          match_time: string
          price: number
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          away_odds: number
          away_team: string
          away_team_logo?: string | null
          bet_code: string
          created_at?: string | null
          home_odds: number
          home_team: string
          home_team_logo?: string | null
          id?: string
          match_time: string
          price?: number
          status: string
          updated_at?: string | null
        }
        Update: {
          away_odds?: number
          away_team?: string
          away_team_logo?: string | null
          bet_code?: string
          created_at?: string | null
          home_odds?: number
          home_team?: string
          home_team_logo?: string | null
          id?: string
          match_time?: string
          price?: number
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string | null
          daily_tap_reminder: boolean | null
          daily_tips_afternoon: boolean | null
          daily_tips_morning: boolean | null
          daily_tips_night: boolean | null
          deposit_approved: boolean | null
          id: string
          new_follower: boolean | null
          post_comments: boolean | null
          post_likes: boolean | null
          quiet_hours_enabled: boolean | null
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          referral_signup: boolean | null
          streak_reminder: boolean | null
          updated_at: string | null
          user_id: string
          withdrawal_completed: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          daily_tap_reminder?: boolean | null
          daily_tips_afternoon?: boolean | null
          daily_tips_morning?: boolean | null
          daily_tips_night?: boolean | null
          deposit_approved?: boolean | null
          id?: string
          new_follower?: boolean | null
          post_comments?: boolean | null
          post_likes?: boolean | null
          quiet_hours_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          referral_signup?: boolean | null
          streak_reminder?: boolean | null
          updated_at?: string | null
          user_id: string
          withdrawal_completed?: boolean | null
        }
        Update: {
          created_at?: string | null
          daily_tap_reminder?: boolean | null
          daily_tips_afternoon?: boolean | null
          daily_tips_morning?: boolean | null
          daily_tips_night?: boolean | null
          deposit_approved?: boolean | null
          id?: string
          new_follower?: boolean | null
          post_comments?: boolean | null
          post_likes?: boolean | null
          quiet_hours_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          referral_signup?: boolean | null
          streak_reminder?: boolean | null
          updated_at?: string | null
          user_id?: string
          withdrawal_completed?: boolean | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          category: string
          created_at: string
          id: string
          image_url: string | null
          is_broadcast: boolean
          is_read: boolean
          metadata: NonNullable<Json>
          title: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_broadcast?: boolean
          is_read?: boolean
          metadata?: NonNullable<Json>
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_broadcast?: boolean
          is_read?: boolean
          metadata?: NonNullable<Json>
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string
          item_id: string | null
          item_type: string | null
          payment_reference: string | null
          screenshot_url: string | null
          status: string
          sure_odd_id: string
          updated_at: string | null
          user_email: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string | null
          id?: string
          item_id?: string | null
          item_type?: string | null
          payment_reference?: string | null
          screenshot_url?: string | null
          status?: string
          sure_odd_id: string
          updated_at?: string | null
          user_email: string
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          id?: string
          item_id?: string | null
          item_type?: string | null
          payment_reference?: string | null
          screenshot_url?: string | null
          status?: string
          sure_odd_id?: string
          updated_at?: string | null
          user_email?: string
        }
        Relationships: []
      }
      poll_votes: {
        Row: {
          created_at: string | null
          id: string
          option_index: number
          short_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          option_index: number
          short_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          option_index?: number
          short_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      prize_distributions: {
        Row: {
          distributed_at: string
          id: string
          prize_amount: number
          rank_position: number
          user_id: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          distributed_at?: string
          id?: string
          prize_amount: number
          rank_position: number
          user_id: string
          week_end: string
          week_start: string
        }
        Update: {
          distributed_at?: string
          id?: string
          prize_amount?: number
          rank_position?: number
          user_id?: string
          week_end?: string
          week_start?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          chat_frame: string
          country: string | null
          created_at: string
          daily_bet_count: number | null
          display_name: string | null
          followers_count: number | null
          following_count: number | null
          id: string
          last_bet_date: string | null
          phone: string | null
          posts_count: number | null
          referral_code: string | null
          referral_earnings: number | null
          referral_short_code: string
          referred_by: string | null
          total_earned: number | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          chat_frame?: string
          country?: string | null
          created_at?: string
          daily_bet_count?: number | null
          display_name?: string | null
          followers_count?: number | null
          following_count?: number | null
          id: string
          last_bet_date?: string | null
          phone?: string | null
          posts_count?: number | null
          referral_code?: string | null
          referral_earnings?: number | null
          referral_short_code?: string
          referred_by?: string | null
          total_earned?: number | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          chat_frame?: string
          country?: string | null
          created_at?: string
          daily_bet_count?: number | null
          display_name?: string | null
          followers_count?: number | null
          following_count?: number | null
          id?: string
          last_bet_date?: string | null
          phone?: string | null
          posts_count?: number | null
          referral_code?: string | null
          referral_earnings?: number | null
          referral_short_code?: string
          referred_by?: string | null
          total_earned?: number | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string | null
          id: string
          preferred_leagues: string[] | null
          subscription: NonNullable<Json>
          user_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          preferred_leagues?: string[] | null
          subscription: NonNullable<Json>
          user_email: string
        }
        Update: {
          created_at?: string | null
          id?: string
          preferred_leagues?: string[] | null
          subscription?: NonNullable<Json>
          user_email?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          bonus_amount: number | null
          completed_at: string | null
          created_at: string | null
          id: string
          referred_id: string
          referrer_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          referred_id: string
          referrer_id: string
          status?: string | null
        }
        Update: {
          bonus_amount?: number | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          referred_id?: string
          referrer_id?: string
          status?: string | null
        }
        Relationships: []
      }
      room_cross_posts: {
        Row: {
          created_at: string
          event_type: string
          id: string
          posted_by: string
          source_data: NonNullable<Json>
          source_room_id: string
          target_room_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string
          id?: string
          posted_by: string
          source_data?: NonNullable<Json>
          source_room_id: string
          target_room_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          posted_by?: string
          source_data?: NonNullable<Json>
          source_room_id?: string
          target_room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_cross_posts_source_room_id_fkey"
            columns: ["source_room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_cross_posts_target_room_id_fkey"
            columns: ["target_room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_event_purchases: {
        Row: {
          amount: number
          created_at: string
          id: string
          room_event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          room_event_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          room_event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_event_purchases_room_event_id_fkey"
            columns: ["room_event_id"]
            isOneToOne: false
            referencedRelation: "room_events"
            referencedColumns: ["id"]
          },
        ]
      }
      room_events: {
        Row: {
          created_at: string
          custom_price: number
          description: string | null
          event_type: string
          id: string
          is_active: boolean
          posted_by: string
          room_id: string
          source_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_price?: number
          description?: string | null
          event_type: string
          id?: string
          is_active?: boolean
          posted_by: string
          room_id: string
          source_id: string
        }
        Update: {
          created_at?: string
          custom_price?: number
          description?: string | null
          event_type?: string
          id?: string
          is_active?: boolean
          posted_by?: string
          room_id?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_game_entries: {
        Row: {
          created_at: string
          entry_data: NonNullable<Json>
          game_id: string
          id: string
          is_winner: boolean
          payout: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_data?: NonNullable<Json>
          game_id: string
          id?: string
          is_winner?: boolean
          payout?: number
          user_id: string
        }
        Update: {
          created_at?: string
          entry_data?: NonNullable<Json>
          game_id?: string
          id?: string
          is_winner?: boolean
          payout?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_game_entries_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "room_games"
            referencedColumns: ["id"]
          },
        ]
      }
      room_games: {
        Row: {
          created_at: string
          created_by: string
          entry_fee: number
          game_data: NonNullable<Json>
          game_type: string
          id: string
          max_players: number
          prize_pool: number
          room_id: string
          status: string
          title: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          entry_fee?: number
          game_data?: NonNullable<Json>
          game_type: string
          id?: string
          max_players?: number
          prize_pool?: number
          room_id: string
          status?: string
          title: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          entry_fee?: number
          game_data?: NonNullable<Json>
          game_type?: string
          id?: string
          max_players?: number
          prize_pool?: number
          room_id?: string
          status?: string
          title?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "room_games_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_join_requests: {
        Row: {
          created_at: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          room_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          room_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          room_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_join_requests_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_members: {
        Row: {
          id: string
          is_blocked: boolean
          joined_at: string
          role: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_blocked?: boolean
          joined_at?: string
          role?: string
          room_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_blocked?: boolean
          joined_at?: string
          role?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "room_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      room_messages: {
        Row: {
          content: string | null
          created_at: string
          id: string
          message_type: string
          metadata: Json | null
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          room_id: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_transfers: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string | null
          receiver_id: string
          room_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          receiver_id: string
          room_id: string
          sender_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          receiver_id?: string
          room_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_transfers_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          avatar_url: string | null
          cover_url: string | null
          created_at: string
          creator_id: string
          description: string | null
          id: string
          invite_code: string
          is_public: boolean
          join_fee: number
          member_count: number
          name: string
          require_approval: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cover_url?: string | null
          created_at?: string
          creator_id: string
          description?: string | null
          id?: string
          invite_code?: string
          is_public?: boolean
          join_fee?: number
          member_count?: number
          name: string
          require_approval?: boolean
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          cover_url?: string | null
          created_at?: string
          creator_id?: string
          description?: string | null
          id?: string
          invite_code?: string
          is_public?: boolean
          join_fee?: number
          member_count?: number
          name?: string
          require_approval?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      shorts: {
        Row: {
          comments_count: number | null
          content: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          likes_count: number | null
          media_type: string | null
          media_url: string | null
          poll_options: Json | null
          shares_count: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          likes_count?: number | null
          media_type?: string | null
          media_url?: string | null
          poll_options?: Json | null
          shares_count?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          comments_count?: number | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          likes_count?: number | null
          media_type?: string | null
          media_url?: string | null
          poll_options?: Json | null
          shares_count?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shorts_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          likes_count: number | null
          parent_id: string | null
          short_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          likes_count?: number | null
          parent_id?: string | null
          short_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          likes_count?: number | null
          parent_id?: string | null
          short_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shorts_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "shorts_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_comments_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts_likes: {
        Row: {
          created_at: string | null
          id: string
          short_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          short_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          short_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shorts_likes_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      support_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          status: string
          unread_for_admin: number
          unread_for_user: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          status?: string
          unread_for_admin?: number
          unread_for_user?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          status?: string
          unread_for_admin?: number
          unread_for_user?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          id: string
          image_url: string | null
          sender_id: string | null
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id?: string | null
          sender_role: string
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id?: string | null
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "support_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      sure_odds: {
        Row: {
          ad_enabled: boolean | null
          ad_zone_id: string | null
          away_team: string
          away_team_logo: string | null
          bet_code: string
          bonus: number
          competition: string | null
          confidence: string
          created_at: string | null
          home_team: string
          home_team_logo: string | null
          id: string
          is_postcard: boolean
          league: string | null
          match_count: number
          odds: number
          payout: number | null
          prediction: string
          price: number
          scheduled_time: string | null
          selections: NonNullable<Json>
          stake: number | null
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ad_enabled?: boolean | null
          ad_zone_id?: string | null
          away_team: string
          away_team_logo?: string | null
          bet_code: string
          bonus?: number
          competition?: string | null
          confidence: string
          created_at?: string | null
          home_team: string
          home_team_logo?: string | null
          id?: string
          is_postcard?: boolean
          league?: string | null
          match_count?: number
          odds: number
          payout?: number | null
          prediction: string
          price?: number
          scheduled_time?: string | null
          selections?: NonNullable<Json>
          stake?: number | null
          status: string
          updated_at?: string | null
        }
        Update: {
          ad_enabled?: boolean | null
          ad_zone_id?: string | null
          away_team?: string
          away_team_logo?: string | null
          bet_code?: string
          bonus?: number
          competition?: string | null
          confidence?: string
          created_at?: string | null
          home_team?: string
          home_team_logo?: string | null
          id?: string
          is_postcard?: boolean
          league?: string | null
          match_count?: number
          odds?: number
          payout?: number | null
          prediction?: string
          price?: number
          scheduled_time?: string | null
          selections?: NonNullable<Json>
          stake?: number | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      ufitpay_deposits: {
        Row: {
          amount: number
          created_at: string
          credited_at: string | null
          currency: string
          failure_reason: string | null
          id: string
          provider_reference: string | null
          provider_status: string | null
          reference: string
          status: string
          user_id: string
          verified_amount: number | null
          verified_at: string | null
          verified_currency: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credited_at?: string | null
          currency?: string
          failure_reason?: string | null
          id?: string
          provider_reference?: string | null
          provider_status?: string | null
          reference: string
          status?: string
          user_id: string
          verified_amount?: number | null
          verified_at?: string | null
          verified_currency?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          credited_at?: string | null
          currency?: string
          failure_reason?: string | null
          id?: string
          provider_reference?: string | null
          provider_status?: string | null
          reference?: string
          status?: string
          user_id?: string
          verified_amount?: number | null
          verified_at?: string | null
          verified_currency?: string | null
        }
        Relationships: []
      }
      ui_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achieved_at: string | null
          achievement_name: string
          achievement_type: string
          id: string
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string | null
          achievement_name: string
          achievement_type: string
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          achieved_at?: string | null
          achievement_name?: string
          achievement_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      user_challenge_progress: {
        Row: {
          challenge_id: string
          completed_at: string | null
          created_at: string | null
          current_progress: number | null
          id: string
          is_completed: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          created_at?: string | null
          current_progress?: number | null
          id?: string
          is_completed?: boolean | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          created_at?: string | null
          current_progress?: number | null
          id?: string
          is_completed?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_levels: {
        Row: {
          current_level: number | null
          current_xp: number | null
          id: string
          total_xp: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_level?: number | null
          current_xp?: number | null
          id?: string
          total_xp?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          current_level?: number | null
          current_xp?: number | null
          id?: string
          total_xp?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          created_at: string | null
          current_streak: number | null
          id: string
          last_tap_date: string | null
          longest_streak: number | null
          streak_multiplier: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_tap_date?: string | null
          longest_streak?: number | null
          streak_multiplier?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_tap_date?: string | null
          longest_streak?: number | null
          streak_multiplier?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      vip_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          payment_reference: string | null
          payment_screenshot_path: string | null
          payment_screenshot_url: string | null
          price: number
          starts_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_reference?: string | null
          payment_screenshot_path?: string | null
          payment_screenshot_url?: string | null
          price?: number
          starts_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_reference?: string | null
          payment_screenshot_path?: string | null
          payment_screenshot_url?: string | null
          price?: number
          starts_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number | null
          created_at: string
          id: string
          total_deposited: number | null
          total_withdrawn: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          created_at?: string
          id?: string
          total_deposited?: number | null
          total_withdrawn?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number | null
          created_at?: string
          id?: string
          total_deposited?: number | null
          total_withdrawn?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_jackpots: {
        Row: {
          created_at: string | null
          description: string | null
          ends_at: string
          entry_fee: number | null
          id: string
          prize_pool: number | null
          starts_at: string
          status: string | null
          title: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          ends_at: string
          entry_fee?: number | null
          id?: string
          prize_pool?: number | null
          starts_at: string
          status?: string | null
          title: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          ends_at?: string
          entry_fee?: number | null
          id?: string
          prize_pool?: number | null
          starts_at?: string
          status?: string | null
          title?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      winning_reviews: {
        Row: {
          bet_type: string | null
          bookmaker: string | null
          caption: string | null
          created_at: string
          created_by_admin: boolean
          display_name: string | null
          id: string
          screenshot_url: string | null
          selections: Json | null
          status: string
          ticket_id: string | null
          total_bonus: number | null
          total_odds: number | null
          total_return: number | null
          total_stake: number | null
          updated_at: string
          user_id: string | null
          verify_code: string | null
        }
        ComputedFields: never
        Insert: {
          bet_type?: string | null
          bookmaker?: string | null
          caption?: string | null
          created_at?: string
          created_by_admin?: boolean
          display_name?: string | null
          id?: string
          screenshot_url?: string | null
          selections?: Json | null
          status?: string
          ticket_id?: string | null
          total_bonus?: number | null
          total_odds?: number | null
          total_return?: number | null
          total_stake?: number | null
          updated_at?: string
          user_id?: string | null
          verify_code?: string | null
        }
        Update: {
          bet_type?: string | null
          bookmaker?: string | null
          caption?: string | null
          created_at?: string
          created_by_admin?: boolean
          display_name?: string | null
          id?: string
          screenshot_url?: string | null
          selections?: Json | null
          status?: string
          ticket_id?: string | null
          total_bonus?: number | null
          total_odds?: number | null
          total_return?: number | null
          total_stake?: number | null
          updated_at?: string
          user_id?: string | null
          verify_code?: string | null
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          account_details: string
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          payment_method: string
          processed_at: string | null
          processed_by: string | null
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_details: string
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          payment_method: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          account_details?: string
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard: {
        Row: {
          avatar_url: string | null
          current_streak: number | null
          display_name: string | null
          followers_count: number | null
          id: string | null
          longest_streak: number | null
          referral_earnings: number | null
          total_earned: number | null
          username: string | null
          weekly_earnings: number | null
          weekly_taps: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_tap_earnings: {
        Args: { _amount: number; _user_id: string }
        Returns: number
      }
      assert_user_minimum_deposit: {
        Args: { _user_id: string }
        Returns: undefined
      }
      cancel_my_vip: { Args: Record<PropertyKey, never>; Returns: number }
      complete_ufitpay_deposit: {
        Args: {
          _currency: string
          _provider_reference: string
          _reference: string
          _verified_amount: number
        }
        Returns: Json
      }
      create_community_code: {
        Args: { _payload: Json; _request_id?: string; _submit?: boolean }
        Returns: Json
      }
      create_community_code_comment: {
        Args: { _content: string; _parent_id?: string; _post_id: string }
        Returns: string
      }
      create_notification: {
        Args: {
          _body?: string
          _category?: string
          _metadata?: Json
          _title: string
          _url?: string
          _user_id: string
        }
        Returns: string
      }
      current_user_email: { Args: Record<PropertyKey, never>; Returns: string }
      expire_vip_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      generate_referral_short_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_room_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_community_code_content: { Args: { _post_id: string }; Returns: Json }
      get_community_feed: {
        Args: {
          _cursor_at?: string
          _cursor_id?: string
          _limit?: number
          _mode?: string
        }
        Returns: Json[]
      }
      get_community_feed_page: {
        Args: {
          _cursor_at?: string
          _cursor_id?: string
          _limit?: number
          _mode?: string
        }
        Returns: Json[]
      }
      get_community_moderation_detail: {
        Args: { _post_id: string }
        Returns: Json
      }
      get_community_moderation_queue: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_community_profile_summary: {
        Args: { _publisher_id: string }
        Returns: Json
      }
      get_community_publisher_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_phone: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { user_email: string }; Returns: boolean }
      is_admin_user: { Args: { _user_id: string }; Returns: boolean }
      is_room_admin: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      is_room_member: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      log_audit_event: {
        Args: {
          _action: string
          _details?: Json
          _target_id?: string
          _target_table?: string
          _target_user_id?: string
        }
        Returns: string
      }
      manual_deposits_are_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      moderate_community_code: {
        Args: {
          _decision: string
          _post_id: string
          _reason?: string
          _settlement_result?: string
        }
        Returns: Json
      }
      purchase_community_code: {
        Args: { _post_id: string; _request_id: string }
        Returns: Json
      }
      purchase_vip_with_wallet: {
        Args: { _expected_price: number; _request_id: string }
        Returns: Json
      }
      report_community_code: {
        Args: { _details?: string; _post_id: string; _reason: string }
        Returns: string
      }
      review_community_code_report: {
        Args: { _decision: string; _report_id: string }
        Returns: Json
      }
      review_community_restriction_appeal: {
        Args: { _appeal_id: string; _decision: string; _review_note?: string }
        Returns: Json
      }
      submit_community_code: { Args: { _post_id: string }; Returns: Json }
      submit_community_restriction_appeal: {
        Args: { _appeal_text: string }
        Returns: string
      }
      toggle_community_follow: {
        Args: { _publisher_id: string }
        Returns: Json
      }
      update_community_code: {
        Args: { _change_reason?: string; _payload: Json; _post_id: string }
        Returns: Json
      }
      update_user_streak: { Args: { _user_id: string }; Returns: Json }
      vip_renewal_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      vote_community_publisher: {
        Args: { _publisher_id: string; _vote_type: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
