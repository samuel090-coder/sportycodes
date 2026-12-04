export interface CommunityPublisherPreview {
  id: string | null;
  display_name: string;
  username: string | null;
  avatar_url: string | null;
  followers_count: number;
  trust_count: number;
  untrust_count: number;
  settled_count?: number;
  won_count?: number;
}

export interface CommunityPlatformPreview {
  id: string | null;
  slug: string;
  display_name: string;
  logo_path: string | null;
}

export interface CommunityCodeFeedItem {
  id: string;
  source_type: "admin" | "community";
  title: string;
  caption: string | null;
  analysis?: string | null;
  publisher: CommunityPublisherPreview;
  platform: CommunityPlatformPreview;
  supporting_image_path?: string | null;
  total_odds: number | null;
  stake_amount: number | null;
  potential_return: number | null;
  unlock_price: number;
  confidence_estimate: number | string | null;
  activation_at: string | null;
  expires_at: string | null;
  match_count: number;
  status: string;
  purchase_count: number;
  trust_count: number;
  untrust_count: number;
  comment_count: number;
  is_following?: boolean;
  current_vote?: "trust" | "untrust" | null;
  has_unlocked: boolean;
  home_team?: string | null;
  away_team?: string | null;
  home_team_logo?: string | null;
  away_team_logo?: string | null;
  competition?: string | null;
  league?: string | null;
  is_postcard?: boolean;
  created_at?: string;
}

export interface CommunityCodeSelection {
  home_team: string;
  away_team: string;
  competition: string;
  market: string;
  pick: string;
  odds: number | string;
  kickoff: string;
}

export interface CommunityUnlockedCode {
  post_id: string;
  title: string;
  version_number: number;
  purchased_version: number | null;
  booking_code: string;
  selections: CommunityCodeSelection[];
  match_details: CommunityCodeSelection[];
  updated_at: string;
  change_reason: string | null;
  newer_version_available: boolean;
}