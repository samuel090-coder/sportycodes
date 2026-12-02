CREATE TABLE public.betting_platforms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  display_name text NOT NULL,
  logo_path text,
  is_active boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT betting_platforms_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  CONSTRAINT betting_platforms_name_length CHECK (length(trim(display_name)) BETWEEN 2 AND 80),
  CONSTRAINT betting_platforms_logo_path_prefix CHECK (logo_path IS NULL OR logo_path LIKE 'approved/%')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.betting_platforms TO anon, authenticated;
GRANT ALL ON public.betting_platforms TO service_role;
ALTER TABLE public.betting_platforms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read active betting platforms" ON public.betting_platforms
  FOR SELECT TO anon, authenticated
  USING (is_active OR public.is_admin_user(auth.uid()));
CREATE POLICY "Admins manage betting platforms" ON public.betting_platforms
  FOR ALL TO authenticated
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));
CREATE INDEX idx_betting_platforms_active ON public.betting_platforms (is_active, display_name);

CREATE TABLE public.community_code_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  platform_id uuid NOT NULL REFERENCES public.betting_platforms(id) ON DELETE RESTRICT,
  request_id uuid NOT NULL,
  title text NOT NULL,
  caption text,
  analysis text,
  supporting_image_path text,
  total_odds numeric(12,4) NOT NULL,
  stake_amount numeric(12,2) NOT NULL,
  potential_return numeric(14,2) NOT NULL,
  unlock_price numeric(10,2) NOT NULL,
  confidence_estimate integer NOT NULL,
  activation_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  current_version integer NOT NULL DEFAULT 1,
  settlement_result text,
  settled_at timestamptz,
  settled_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_code_posts_request_unique UNIQUE (publisher_id, request_id),
  CONSTRAINT community_code_posts_title_length CHECK (length(trim(title)) BETWEEN 3 AND 120),
  CONSTRAINT community_code_posts_caption_length CHECK (caption IS NULL OR length(caption) <= 500),
  CONSTRAINT community_code_posts_analysis_length CHECK (analysis IS NULL OR length(analysis) <= 3000),
  CONSTRAINT community_code_posts_positive_values CHECK (total_odds > 0 AND stake_amount > 0 AND potential_return > 0 AND unlock_price > 0),
  CONSTRAINT community_code_posts_return_formula CHECK (potential_return = round(stake_amount * total_odds, 2)),
  CONSTRAINT community_code_posts_confidence CHECK (confidence_estimate BETWEEN 1 AND 100),
  CONSTRAINT community_code_posts_schedule CHECK (expires_at > activation_at),
  CONSTRAINT community_code_posts_status CHECK (status IN ('draft','pending_review','published','rejected','suspended','expired','settled','archived')),
  CONSTRAINT community_code_posts_settlement CHECK (settlement_result IS NULL OR settlement_result IN ('won','lost','void')),
  CONSTRAINT community_code_posts_image_path CHECK (supporting_image_path IS NULL OR supporting_image_path LIKE publisher_id::text || '/marketplace/%')
);
GRANT SELECT ON public.community_code_posts TO anon, authenticated;
GRANT ALL ON public.community_code_posts TO service_role;
ALTER TABLE public.community_code_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public and owners read safe community code previews" ON public.community_code_posts
  FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND public.is_admin_user(auth.uid()) IS NOT TRUE)
    OR publisher_id = auth.uid()
    OR public.is_admin_user(auth.uid())
  );
CREATE INDEX idx_community_code_posts_feed ON public.community_code_posts (status, created_at DESC, id DESC);
CREATE INDEX idx_community_code_posts_publisher ON public.community_code_posts (publisher_id, created_at DESC);
CREATE INDEX idx_community_code_posts_expiry ON public.community_code_posts (expires_at) WHERE status = 'published';

CREATE TABLE public.community_code_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  version_number integer NOT NULL,
  booking_code text NOT NULL,
  selections jsonb NOT NULL,
  match_details jsonb NOT NULL DEFAULT '[]'::jsonb,
  change_reason text,
  status text NOT NULL DEFAULT 'pending_review',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  CONSTRAINT community_code_versions_post_version_unique UNIQUE (post_id, version_number),
  CONSTRAINT community_code_versions_code_length CHECK (length(trim(booking_code)) BETWEEN 2 AND 160),
  CONSTRAINT community_code_versions_selections_array CHECK (jsonb_typeof(selections) = 'array' AND jsonb_array_length(selections) BETWEEN 1 AND 40),
  CONSTRAINT community_code_versions_matches_array CHECK (jsonb_typeof(match_details) = 'array' AND jsonb_array_length(match_details) <= 40),
  CONSTRAINT community_code_versions_status CHECK (status IN ('pending_review','active','rejected','superseded'))
);
GRANT ALL ON public.community_code_versions TO service_role;
ALTER TABLE public.community_code_versions ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_community_code_versions_post ON public.community_code_versions (post_id, version_number DESC);

CREATE TABLE public.community_code_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  version_number integer NOT NULL,
  request_id uuid NOT NULL,
  payment_reference text NOT NULL UNIQUE,
  amount_paid numeric(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  platform_commission numeric(10,2) NOT NULL,
  publisher_earnings numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'completed',
  created_at timestamptz NOT NULL DEFAULT now(),
  reversed_at timestamptz,
  refunded_at timestamptz,
  CONSTRAINT community_code_purchases_buyer_request_unique UNIQUE (buyer_id, request_id),
  CONSTRAINT community_code_purchases_post_buyer_unique UNIQUE (post_id, buyer_id),
  CONSTRAINT community_code_purchases_split CHECK (amount_paid > 0 AND platform_commission >= 0 AND publisher_earnings >= 0 AND platform_commission + publisher_earnings = amount_paid),
  CONSTRAINT community_code_purchases_currency CHECK (currency = 'NGN'),
  CONSTRAINT community_code_purchases_status CHECK (status IN ('completed','refunded','reversed'))
);
GRANT SELECT ON public.community_code_purchases TO authenticated;
GRANT ALL ON public.community_code_purchases TO service_role;
ALTER TABLE public.community_code_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyers and publishers read their purchase records" ON public.community_code_purchases
  FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR publisher_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_code_purchases_buyer ON public.community_code_purchases (buyer_id, created_at DESC);
CREATE INDEX idx_community_code_purchases_publisher ON public.community_code_purchases (publisher_id, created_at DESC);
CREATE INDEX idx_community_code_purchases_post ON public.community_code_purchases (post_id, created_at DESC);

CREATE TABLE public.community_code_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.community_code_purchases(id) ON DELETE RESTRICT,
  post_id uuid NOT NULL REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  entry_type text NOT NULL,
  amount numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'available',
  reference text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  reversed_at timestamptz,
  CONSTRAINT community_code_ledger_type CHECK (entry_type IN ('publisher_earning','platform_commission','refund','reversal')),
  CONSTRAINT community_code_ledger_status CHECK (status IN ('pending','available','paid','reversed','refunded')),
  CONSTRAINT community_code_ledger_amount CHECK (amount >= 0)
);
GRANT SELECT ON public.community_code_ledger TO authenticated;
GRANT ALL ON public.community_code_ledger TO service_role;
ALTER TABLE public.community_code_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Publisher and admin read code earnings ledger" ON public.community_code_ledger
  FOR SELECT TO authenticated
  USING (publisher_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_code_ledger_publisher ON public.community_code_ledger (publisher_id, created_at DESC);
CREATE INDEX idx_community_code_ledger_post ON public.community_code_ledger (post_id, created_at DESC);

CREATE TABLE public.community_reputation_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  vote_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_reputation_votes_unique UNIQUE (voter_id, publisher_id),
  CONSTRAINT community_reputation_votes_not_self CHECK (voter_id <> publisher_id),
  CONSTRAINT community_reputation_votes_type CHECK (vote_type IN ('trust','untrust'))
);
GRANT ALL ON public.community_reputation_votes TO service_role;
ALTER TABLE public.community_reputation_votes ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_community_reputation_votes_publisher ON public.community_reputation_votes (publisher_id, vote_type);

CREATE TABLE public.community_publisher_restrictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'review_required',
  reason text NOT NULL,
  untrust_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  review_note text,
  CONSTRAINT community_publisher_restrictions_status CHECK (status IN ('review_required','permanently_restricted','reinstated')),
  CONSTRAINT community_publisher_restrictions_count CHECK (untrust_count >= 0)
);
GRANT SELECT ON public.community_publisher_restrictions TO authenticated;
GRANT ALL ON public.community_publisher_restrictions TO service_role;
ALTER TABLE public.community_publisher_restrictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Publishers and admins view restrictions" ON public.community_publisher_restrictions
  FOR SELECT TO authenticated
  USING (publisher_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE UNIQUE INDEX idx_community_active_restriction ON public.community_publisher_restrictions (publisher_id)
  WHERE status IN ('review_required','permanently_restricted');
CREATE INDEX idx_community_restrictions_review ON public.community_publisher_restrictions (status, created_at DESC);

CREATE TABLE public.community_restriction_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  restriction_id uuid NOT NULL REFERENCES public.community_publisher_restrictions(id) ON DELETE RESTRICT,
  appeal_text text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  review_note text,
  CONSTRAINT community_restriction_appeal_length CHECK (length(trim(appeal_text)) BETWEEN 20 AND 3000),
  CONSTRAINT community_restriction_appeal_status CHECK (status IN ('pending','reinstated','upheld'))
);
GRANT SELECT ON public.community_restriction_appeals TO authenticated;
GRANT ALL ON public.community_restriction_appeals TO service_role;
ALTER TABLE public.community_restriction_appeals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Publishers and admins view restriction appeals" ON public.community_restriction_appeals
  FOR SELECT TO authenticated
  USING (publisher_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_restriction_appeals_status ON public.community_restriction_appeals (status, created_at DESC);

CREATE TABLE public.community_moderation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  publisher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  post_id uuid REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  action text NOT NULL,
  reason text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.community_moderation_history TO authenticated;
GRANT ALL ON public.community_moderation_history TO service_role;
ALTER TABLE public.community_moderation_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Publishers and admins view community moderation history" ON public.community_moderation_history
  FOR SELECT TO authenticated
  USING (publisher_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_moderation_publisher ON public.community_moderation_history (publisher_id, created_at DESC);
CREATE INDEX idx_community_moderation_post ON public.community_moderation_history (post_id, created_at DESC);

CREATE TABLE public.community_code_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  parent_id uuid REFERENCES public.community_code_comments(id) ON DELETE RESTRICT,
  content text NOT NULL,
  status text NOT NULL DEFAULT 'visible',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_code_comments_content_length CHECK (length(trim(content)) BETWEEN 1 AND 1000),
  CONSTRAINT community_code_comments_status CHECK (status IN ('visible','hidden','removed'))
);
GRANT SELECT ON public.community_code_comments TO anon, authenticated;
GRANT DELETE ON public.community_code_comments TO authenticated;
GRANT ALL ON public.community_code_comments TO service_role;
ALTER TABLE public.community_code_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read visible community code comments" ON public.community_code_comments
  FOR SELECT TO anon, authenticated
  USING (status = 'visible' OR user_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE POLICY "Users delete own community code comments" ON public.community_code_comments
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_code_comments_post ON public.community_code_comments (post_id, created_at DESC);
CREATE INDEX idx_community_code_comments_parent ON public.community_code_comments (parent_id, created_at ASC);

CREATE TABLE public.community_code_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_code_posts(id) ON DELETE RESTRICT,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  CONSTRAINT community_code_reports_once UNIQUE (post_id, reporter_id),
  CONSTRAINT community_code_reports_reason_length CHECK (length(trim(reason)) BETWEEN 3 AND 120),
  CONSTRAINT community_code_reports_status CHECK (status IN ('pending','reviewed','dismissed','actioned'))
);
GRANT SELECT ON public.community_code_reports TO authenticated;
GRANT ALL ON public.community_code_reports TO service_role;
ALTER TABLE public.community_code_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporters and admins view community reports" ON public.community_code_reports
  FOR SELECT TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE INDEX idx_community_code_reports_pending ON public.community_code_reports (status, created_at DESC);

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS payment_reference text;
CREATE UNIQUE INDEX IF NOT EXISTS payments_payment_reference_unique
  ON public.payments (payment_reference) WHERE payment_reference IS NOT NULL;

INSERT INTO public.app_settings (setting_key, setting_value)
VALUES ('community_code_commission_pct', '20')
ON CONFLICT (setting_key) DO NOTHING;

CREATE POLICY "Public can view approved betting platform logos"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'sportycodes-betting-platform-logos' AND name LIKE 'approved/%');
CREATE POLICY "Admins manage approved betting platform logos"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'sportycodes-betting-platform-logos' AND public.is_admin_user(auth.uid()))
  WITH CHECK (bucket_id = 'sportycodes-betting-platform-logos' AND name LIKE 'approved/%' AND public.is_admin_user(auth.uid()));