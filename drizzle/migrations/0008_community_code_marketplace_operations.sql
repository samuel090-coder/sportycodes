ALTER TABLE public.community_code_posts
  ADD COLUMN match_count integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT community_code_posts_match_count CHECK (match_count BETWEEN 1 AND 40);
ALTER TABLE public.community_code_versions
  ADD COLUMN public_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD CONSTRAINT community_code_versions_snapshot_object CHECK (jsonb_typeof(public_snapshot) = 'object');
CREATE UNIQUE INDEX community_restriction_one_pending_appeal
  ON public.community_restriction_appeals (restriction_id) WHERE status = 'pending';
DELETE FROM public.app_settings WHERE setting_key = 'community_code_commission_pct';

CREATE OR REPLACE FUNCTION public.get_community_feed(
  _mode text DEFAULT 'for-you',
  _cursor_at timestamptz DEFAULT NULL,
  _cursor_id uuid DEFAULT NULL,
  _limit integer DEFAULT 12
)
RETURNS SETOF jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_mode text := lower(COALESCE(_mode, 'for-you'));
  v_limit integer := LEAST(GREATEST(COALESCE(_limit, 12), 1), 30);
BEGIN
  IF v_mode NOT IN ('for-you', 'following') THEN
    RAISE EXCEPTION 'Invalid feed mode';
  END IF;
  IF v_mode = 'following' AND auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT feed.payload
  FROM (
    SELECT
      s.id AS item_id,
      COALESCE(s.created_at, now()) AS item_created_at,
      jsonb_build_object(
        'id', s.id,
        'source_type', 'admin',
        'title', COALESCE(NULLIF(concat_ws(' vs ', NULLIF(s.home_team, ''), NULLIF(s.away_team, '')), ''), s.competition, 'Sure Odds'),
        'caption', COALESCE(s.league, s.competition),
        'publisher', jsonb_build_object('id', NULL, 'display_name', 'SPORTY CODES', 'username', 'sportycodes', 'avatar_url', NULL, 'followers_count', 0, 'trust_count', 0, 'untrust_count', 0),
        'platform', jsonb_build_object('id', NULL, 'slug', 'sportycodes', 'display_name', 'SPORTY CODES', 'logo_path', NULL),
        'total_odds', s.odds,
        'stake_amount', s.stake,
        'potential_return', s.payout,
        'unlock_price', s.price,
        'confidence_estimate', s.confidence,
        'activation_at', s.scheduled_time,
        'expires_at', NULL,
        'match_count', s.match_count,
        'status', s.status,
        'purchase_count', (SELECT count(*) FROM public.payments pay WHERE pay.status = 'approved' AND (pay.item_id = s.id OR pay.sure_odd_id = s.id::text)),
        'comment_count', 0,
        'has_unlocked', (
          auth.uid() IS NOT NULL AND (
            EXISTS (SELECT 1 FROM public.vip_subscriptions vip WHERE vip.user_id = auth.uid() AND vip.status = 'active' AND vip.expires_at > now())
            OR EXISTS (SELECT 1 FROM public.payments pay WHERE pay.user_email = public.current_user_email() AND pay.status = 'approved' AND (pay.item_id = s.id OR pay.sure_odd_id = s.id::text))
          )
          OR EXISTS (SELECT 1 FROM public.ad_view_attempts attempt WHERE attempt.user_email = public.current_user_email() AND attempt.sure_odd_id = s.id AND attempt.granted_access IS TRUE)
        ),
        'home_team', s.home_team,
        'away_team', s.away_team,
        'home_team_logo', s.home_team_logo,
        'away_team_logo', s.away_team_logo,
        'competition', s.competition,
        'league', s.league,
        'is_postcard', s.is_postcard
      ) AS payload
    FROM public.sure_odds s
    WHERE v_mode = 'for-you'
      AND s.status NOT IN ('scored', 'lost', 'cancelled')

    UNION ALL

    SELECT
      p.id AS item_id,
      p.created_at AS item_created_at,
      jsonb_build_object(
        'id', p.id,
        'source_type', 'community',
        'title', p.title,
        'caption', p.caption,
        'analysis', p.analysis,
        'publisher', jsonb_build_object(
          'id', p.publisher_id,
          'display_name', COALESCE(NULLIF(pr.display_name, ''), NULLIF(pr.username, ''), 'Tipster'),
          'username', pr.username,
          'avatar_url', pr.avatar_url,
          'followers_count', COALESCE(pr.followers_count, 0),
          'trust_count', (SELECT count(*) FROM public.community_reputation_votes rv WHERE rv.publisher_id = p.publisher_id AND rv.vote_type = 'trust'),
          'untrust_count', (SELECT count(*) FROM public.community_reputation_votes rv WHERE rv.publisher_id = p.publisher_id AND rv.vote_type = 'untrust'),
          'settled_count', (SELECT count(*) FROM public.community_code_posts settled WHERE settled.publisher_id = p.publisher_id AND settled.status = 'settled' AND settled.settlement_result IN ('won','lost')),
          'won_count', (SELECT count(*) FROM public.community_code_posts settled WHERE settled.publisher_id = p.publisher_id AND settled.status = 'settled' AND settled.settlement_result = 'won')
        ),
        'platform', jsonb_build_object('id', bp.id, 'slug', bp.slug, 'display_name', bp.display_name, 'logo_path', bp.logo_path),
        'supporting_image_path', p.supporting_image_path,
        'total_odds', p.total_odds,
        'stake_amount', p.stake_amount,
        'potential_return', p.potential_return,
        'unlock_price', p.unlock_price,
        'confidence_estimate', p.confidence_estimate,
        'activation_at', p.activation_at,
        'expires_at', p.expires_at,
        'match_count', p.match_count,
        'status', CASE WHEN p.activation_at > now() THEN 'upcoming' ELSE 'active' END,
        'purchase_count', (SELECT count(*) FROM public.community_code_purchases cp WHERE cp.post_id = p.id AND cp.status = 'completed'),
        'trust_count', (SELECT count(*) FROM public.community_reputation_votes rv WHERE rv.publisher_id = p.publisher_id AND rv.vote_type = 'trust'),
        'untrust_count', (SELECT count(*) FROM public.community_reputation_votes rv WHERE rv.publisher_id = p.publisher_id AND rv.vote_type = 'untrust'),
        'comment_count', (SELECT count(*) FROM public.community_code_comments cc WHERE cc.post_id = p.id AND cc.status = 'visible'),
        'is_following', (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = auth.uid() AND f.following_id = p.publisher_id)),
        'current_vote', (SELECT rv.vote_type FROM public.community_reputation_votes rv WHERE rv.voter_id = auth.uid() AND rv.publisher_id = p.publisher_id),
        'has_unlocked', (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.community_code_purchases cp WHERE cp.post_id = p.id AND cp.buyer_id = auth.uid() AND cp.status = 'completed'))
      ) AS payload
    FROM public.community_code_posts p
    JOIN public.profiles pr ON pr.id = p.publisher_id
    JOIN public.betting_platforms bp ON bp.id = p.platform_id AND bp.is_active
    WHERE p.status = 'published'
      AND p.expires_at > now()
      AND (v_mode = 'for-you' OR EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = auth.uid() AND f.following_id = p.publisher_id))
  ) AS feed
  WHERE _cursor_at IS NULL
     OR feed.item_created_at < _cursor_at
     OR (feed.item_created_at = _cursor_at AND feed.item_id < _cursor_id)
  ORDER BY feed.item_created_at DESC, feed.item_id DESC
  LIMIT v_limit;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_feed(text, timestamptz, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_feed(text, timestamptz, uuid, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_community_code(
  _payload jsonb,
  _request_id uuid DEFAULT gen_random_uuid(),
  _submit boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_existing public.community_code_posts%ROWTYPE;
  v_platform uuid;
  v_title text;
  v_caption text;
  v_analysis text;
  v_image_path text;
  v_code text;
  v_selections jsonb;
  v_matches jsonb;
  v_selection jsonb;
  v_leg_odds numeric;
  v_total_odds numeric := 1;
  v_stake numeric;
  v_return numeric;
  v_price numeric;
  v_confidence integer;
  v_activation timestamptz;
  v_expiry timestamptz;
  v_status text;
  v_snapshot jsonb;
  v_post_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to publish a code'; END IF;
  IF _payload IS NULL OR jsonb_typeof(_payload) <> 'object' THEN RAISE EXCEPTION 'Invalid code details'; END IF;
  IF _request_id IS NULL THEN RAISE EXCEPTION 'Missing request reference'; END IF;

  SELECT * INTO v_existing FROM public.community_code_posts WHERE publisher_id = v_user AND request_id = _request_id;
  IF FOUND THEN RETURN jsonb_build_object('post_id', v_existing.id, 'status', v_existing.status, 'already_created', true); END IF;

  IF EXISTS (SELECT 1 FROM public.community_publisher_restrictions WHERE publisher_id = v_user AND status IN ('review_required','permanently_restricted')) THEN
    RAISE EXCEPTION 'Your publishing access is restricted while your account is under review';
  END IF;

  v_platform := NULLIF(_payload->>'platform_id', '')::uuid;
  IF v_platform IS NULL OR NOT EXISTS (SELECT 1 FROM public.betting_platforms WHERE id = v_platform AND is_active) THEN
    RAISE EXCEPTION 'Choose an active betting platform';
  END IF;
  v_title := trim(COALESCE(_payload->>'title', ''));
  v_caption := NULLIF(trim(COALESCE(_payload->>'caption', '')), '');
  v_analysis := NULLIF(trim(COALESCE(_payload->>'analysis', '')), '');
  v_image_path := NULLIF(trim(COALESCE(_payload->>'supporting_image_path', '')), '');
  v_code := trim(COALESCE(_payload->>'booking_code', ''));
  v_selections := _payload->'selections';
  v_matches := COALESCE(_payload->'match_details', v_selections, '[]'::jsonb);
  v_stake := NULLIF(_payload->>'stake_amount', '')::numeric;
  v_price := NULLIF(_payload->>'unlock_price', '')::numeric;
  v_confidence := NULLIF(_payload->>'confidence_estimate', '')::integer;
  v_activation := NULLIF(_payload->>'activation_at', '')::timestamptz;
  v_expiry := NULLIF(_payload->>'expires_at', '')::timestamptz;

  IF length(v_title) NOT BETWEEN 3 AND 120 OR length(v_code) NOT BETWEEN 2 AND 160 THEN RAISE EXCEPTION 'Enter a title and booking code'; END IF;
  IF v_caption IS NOT NULL AND length(v_caption) > 500 THEN RAISE EXCEPTION 'Caption is too long'; END IF;
  IF v_analysis IS NOT NULL AND length(v_analysis) > 3000 THEN RAISE EXCEPTION 'Analysis is too long'; END IF;
  IF v_image_path IS NOT NULL AND v_image_path NOT LIKE v_user::text || '/marketplace/%' THEN RAISE EXCEPTION 'Choose an image uploaded from this account'; END IF;
  IF jsonb_typeof(v_selections) <> 'array' OR jsonb_array_length(v_selections) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Add between 1 and 40 match selections'; END IF;
  IF jsonb_typeof(v_matches) <> 'array' OR jsonb_array_length(v_matches) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Match details are incomplete'; END IF;
  IF v_stake IS NULL OR v_stake <= 0 OR v_price IS NULL OR v_price <= 0 THEN RAISE EXCEPTION 'Stake and unlock price must be greater than zero'; END IF;
  IF v_confidence IS NULL OR v_confidence NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Confidence must be between 1 and 100'; END IF;
  IF v_activation IS NULL OR v_expiry IS NULL OR v_expiry <= v_activation OR v_expiry <= now() THEN RAISE EXCEPTION 'Choose a valid active period'; END IF;

  FOR v_selection IN SELECT value FROM jsonb_array_elements(v_selections) AS entries(value) LOOP
    IF jsonb_typeof(v_selection) <> 'object'
       OR length(trim(COALESCE(v_selection->>'home_team',''))) = 0
       OR length(trim(COALESCE(v_selection->>'away_team',''))) = 0
       OR length(trim(COALESCE(v_selection->>'market',''))) = 0
       OR length(trim(COALESCE(v_selection->>'pick',''))) = 0 THEN
      RAISE EXCEPTION 'Every selection needs teams, a market, and a pick';
    END IF;
    v_leg_odds := NULLIF(v_selection->>'odds', '')::numeric;
    IF v_leg_odds IS NULL OR v_leg_odds <= 0 OR v_leg_odds > 1000 THEN RAISE EXCEPTION 'Each selection needs valid odds'; END IF;
    v_total_odds := v_total_odds * v_leg_odds;
  END LOOP;
  v_total_odds := round(v_total_odds, 4);
  IF v_total_odds > 99999999 THEN RAISE EXCEPTION 'Combined odds are too high'; END IF;
  v_return := round(v_stake * v_total_odds, 2);
  v_status := CASE WHEN COALESCE(_submit, true) THEN 'pending_review' ELSE 'draft' END;
  v_snapshot := jsonb_build_object('title',v_title,'caption',v_caption,'analysis',v_analysis,'supporting_image_path',v_image_path,'total_odds',v_total_odds,'stake_amount',v_stake,'potential_return',v_return,'unlock_price',v_price,'confidence_estimate',v_confidence,'activation_at',v_activation,'expires_at',v_expiry,'match_count',jsonb_array_length(v_matches));

  INSERT INTO public.community_code_posts (
    publisher_id, platform_id, request_id, title, caption, analysis, supporting_image_path,
    total_odds, stake_amount, potential_return, unlock_price, confidence_estimate,
    activation_at, expires_at, status, current_version, match_count
  ) VALUES (
    v_user, v_platform, _request_id, v_title, v_caption, v_analysis, v_image_path,
    v_total_odds, v_stake, v_return, v_price, v_confidence,
    v_activation, v_expiry, v_status, 1, jsonb_array_length(v_matches)
  ) RETURNING id INTO v_post_id;

  INSERT INTO public.community_code_versions (
    post_id, version_number, booking_code, selections, match_details, change_reason,
    status, created_by, public_snapshot
  ) VALUES (
    v_post_id, 1, v_code, v_selections, v_matches, NULL,
    'pending_review', v_user, v_snapshot
  );
  INSERT INTO public.community_moderation_history (actor_id, publisher_id, post_id, action, reason)
  VALUES (v_user, v_user, v_post_id, CASE WHEN v_status = 'draft' THEN 'draft_saved' ELSE 'submitted_for_review' END, NULL);
  RETURN jsonb_build_object('post_id', v_post_id, 'status', v_status, 'already_created', false);
END;
$function$;
REVOKE ALL ON FUNCTION public.create_community_code(jsonb, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_community_code(jsonb, uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_community_code(
  _post_id uuid,
  _payload jsonb,
  _change_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_platform uuid;
  v_title text;
  v_caption text;
  v_analysis text;
  v_image_path text;
  v_code text;
  v_selections jsonb;
  v_matches jsonb;
  v_selection jsonb;
  v_leg_odds numeric;
  v_total_odds numeric := 1;
  v_stake numeric;
  v_return numeric;
  v_price numeric;
  v_confidence integer;
  v_activation timestamptz;
  v_expiry timestamptz;
  v_version integer;
  v_has_sales boolean;
  v_version_status text;
  v_snapshot jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to edit this code'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id = _post_id FOR UPDATE;
  IF NOT FOUND OR v_post.publisher_id <> v_user THEN RAISE EXCEPTION 'Code not found or not owned by this account'; END IF;
  IF v_post.status NOT IN ('draft','pending_review','published') THEN RAISE EXCEPTION 'This code can no longer be edited'; END IF;
  IF _payload IS NULL OR jsonb_typeof(_payload) <> 'object' THEN RAISE EXCEPTION 'Invalid code details'; END IF;

  v_platform := NULLIF(_payload->>'platform_id', '')::uuid;
  IF v_platform IS NULL OR NOT EXISTS (SELECT 1 FROM public.betting_platforms WHERE id = v_platform AND is_active) THEN RAISE EXCEPTION 'Choose an active betting platform'; END IF;
  v_title := trim(COALESCE(_payload->>'title', ''));
  v_caption := NULLIF(trim(COALESCE(_payload->>'caption', '')), '');
  v_analysis := NULLIF(trim(COALESCE(_payload->>'analysis', '')), '');
  v_image_path := NULLIF(trim(COALESCE(_payload->>'supporting_image_path', '')), '');
  v_code := trim(COALESCE(_payload->>'booking_code', ''));
  v_selections := _payload->'selections';
  v_matches := COALESCE(_payload->'match_details', v_selections, '[]'::jsonb);
  v_stake := NULLIF(_payload->>'stake_amount', '')::numeric;
  v_price := NULLIF(_payload->>'unlock_price', '')::numeric;
  v_confidence := NULLIF(_payload->>'confidence_estimate', '')::integer;
  v_activation := NULLIF(_payload->>'activation_at', '')::timestamptz;
  v_expiry := NULLIF(_payload->>'expires_at', '')::timestamptz;

  IF length(v_title) NOT BETWEEN 3 AND 120 OR length(v_code) NOT BETWEEN 2 AND 160 THEN RAISE EXCEPTION 'Enter a title and booking code'; END IF;
  IF v_caption IS NOT NULL AND length(v_caption) > 500 THEN RAISE EXCEPTION 'Caption is too long'; END IF;
  IF v_analysis IS NOT NULL AND length(v_analysis) > 3000 THEN RAISE EXCEPTION 'Analysis is too long'; END IF;
  IF v_image_path IS NOT NULL AND v_image_path NOT LIKE v_user::text || '/marketplace/%' THEN RAISE EXCEPTION 'Choose an image uploaded from this account'; END IF;
  IF jsonb_typeof(v_selections) <> 'array' OR jsonb_array_length(v_selections) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Add between 1 and 40 match selections'; END IF;
  IF jsonb_typeof(v_matches) <> 'array' OR jsonb_array_length(v_matches) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Match details are incomplete'; END IF;
  IF v_stake IS NULL OR v_stake <= 0 OR v_price IS NULL OR v_price <= 0 THEN RAISE EXCEPTION 'Stake and unlock price must be greater than zero'; END IF;
  IF v_confidence IS NULL OR v_confidence NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Confidence must be between 1 and 100'; END IF;
  IF v_activation IS NULL OR v_expiry IS NULL OR v_expiry <= v_activation OR v_expiry <= now() THEN RAISE EXCEPTION 'Choose a valid active period'; END IF;
  FOR v_selection IN SELECT value FROM jsonb_array_elements(v_selections) AS entries(value) LOOP
    IF jsonb_typeof(v_selection) <> 'object'
       OR length(trim(COALESCE(v_selection->>'home_team',''))) = 0
       OR length(trim(COALESCE(v_selection->>'away_team',''))) = 0
       OR length(trim(COALESCE(v_selection->>'market',''))) = 0
       OR length(trim(COALESCE(v_selection->>'pick',''))) = 0 THEN RAISE EXCEPTION 'Every selection needs teams, a market, and a pick'; END IF;
    v_leg_odds := NULLIF(v_selection->>'odds', '')::numeric;
    IF v_leg_odds IS NULL OR v_leg_odds <= 0 OR v_leg_odds > 1000 THEN RAISE EXCEPTION 'Each selection needs valid odds'; END IF;
    v_total_odds := v_total_odds * v_leg_odds;
  END LOOP;
  v_total_odds := round(v_total_odds, 4);
  IF v_total_odds > 99999999 THEN RAISE EXCEPTION 'Combined odds are too high'; END IF;
  v_return := round(v_stake * v_total_odds, 2);
  SELECT EXISTS (SELECT 1 FROM public.community_code_purchases WHERE post_id = _post_id AND status = 'completed') INTO v_has_sales;
  IF v_has_sales AND length(trim(COALESCE(_change_reason,''))) NOT BETWEEN 10 AND 500 THEN RAISE EXCEPTION 'Explain the change for previous buyers'; END IF;
  SELECT COALESCE(MAX(version_number), v_post.current_version) + 1 INTO v_version FROM public.community_code_versions WHERE post_id = _post_id;
  UPDATE public.community_code_versions SET status = 'superseded' WHERE post_id = _post_id AND status = 'pending_review';
  v_version_status := CASE WHEN v_post.status = 'published' AND NOT v_has_sales THEN 'active' ELSE 'pending_review' END;
  v_snapshot := jsonb_build_object('title',v_title,'caption',v_caption,'analysis',v_analysis,'supporting_image_path',v_image_path,'total_odds',v_total_odds,'stake_amount',v_stake,'potential_return',v_return,'unlock_price',v_price,'confidence_estimate',v_confidence,'activation_at',v_activation,'expires_at',v_expiry,'match_count',jsonb_array_length(v_matches));
  INSERT INTO public.community_code_versions (post_id,version_number,booking_code,selections,match_details,change_reason,status,created_by,public_snapshot)
  VALUES (_post_id,v_version,v_code,v_selections,v_matches,NULLIF(trim(COALESCE(_change_reason,'')),''),v_version_status,v_user,v_snapshot);

  IF v_version_status = 'active' THEN
    UPDATE public.community_code_versions SET status = 'superseded' WHERE post_id = _post_id AND version_number <> v_version AND status = 'active';
    UPDATE public.community_code_posts SET
      platform_id=v_platform,title=v_title,caption=v_caption,analysis=v_analysis,supporting_image_path=v_image_path,
      total_odds=v_total_odds,stake_amount=v_stake,potential_return=v_return,unlock_price=v_price,
      confidence_estimate=v_confidence,activation_at=v_activation,expires_at=v_expiry,
      current_version=v_version,match_count=jsonb_array_length(v_matches)
    WHERE id = _post_id;
  END IF;
  INSERT INTO public.community_moderation_history (actor_id,publisher_id,post_id,action,reason,details)
  VALUES (v_user,v_user,_post_id,CASE WHEN v_version_status='active' THEN 'code_edited' ELSE 'revision_submitted' END,_change_reason,jsonb_build_object('version',v_version,'sales_exist',v_has_sales));
  RETURN jsonb_build_object('post_id',_post_id,'version_number',v_version,'status',v_version_status,'requires_review',v_version_status='pending_review');
END;
$function$;
REVOKE ALL ON FUNCTION public.update_community_code(uuid, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_community_code(uuid, jsonb, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_community_code_content(_post_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_version public.community_code_versions%ROWTYPE;
  v_purchased_version integer;
  v_version_number integer;
  v_is_owner boolean;
  v_is_admin boolean;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in to view this code'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id = _post_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Code not found'; END IF;
  v_is_owner := v_post.publisher_id = v_user;
  v_is_admin := public.is_admin_user(v_user);
  IF NOT v_is_owner AND NOT v_is_admin THEN
    IF v_post.status = 'suspended' THEN RAISE EXCEPTION 'This code is temporarily unavailable'; END IF;
    SELECT version_number INTO v_purchased_version
    FROM public.community_code_purchases
    WHERE post_id = _post_id AND buyer_id = v_user AND status = 'completed'
    ORDER BY created_at DESC LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Purchase this code to unlock its details'; END IF;
    SELECT MAX(version_number) INTO v_version_number
    FROM public.community_code_versions WHERE post_id = _post_id AND status = 'active';
    v_version_number := COALESCE(v_version_number, v_purchased_version);
  ELSE
    v_version_number := v_post.current_version;
  END IF;

  SELECT * INTO v_version FROM public.community_code_versions
  WHERE post_id = _post_id AND version_number = v_version_number
    AND (status = 'active' OR v_is_owner OR v_is_admin);
  IF NOT FOUND THEN RAISE EXCEPTION 'Code details are not available'; END IF;
  RETURN jsonb_build_object(
    'post_id',_post_id,'title',v_post.title,'publisher_id',v_post.publisher_id,
    'version_number',v_version.version_number,'purchased_version',v_purchased_version,
    'booking_code',v_version.booking_code,'selections',v_version.selections,
    'match_details',v_version.match_details,'updated_at',v_version.created_at,
    'change_reason',v_version.change_reason,
    'newer_version_available',v_purchased_version IS NOT NULL AND v_version.version_number > v_purchased_version
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_code_content(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_code_content(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.purchase_community_code(_post_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_buyer uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_existing public.community_code_purchases%ROWTYPE;
  v_balance numeric;
  v_amount numeric(10,2);
  v_commission numeric(10,2);
  v_earnings numeric(10,2);
  v_purchase_id uuid;
  v_version integer;
BEGIN
  IF v_buyer IS NULL THEN RAISE EXCEPTION 'Please sign in to unlock this code'; END IF;
  IF _post_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'Missing purchase reference'; END IF;
  SELECT * INTO v_existing FROM public.community_code_purchases WHERE buyer_id = v_buyer AND request_id = _request_id;
  IF FOUND THEN
    IF v_existing.post_id <> _post_id THEN RAISE EXCEPTION 'Purchase reference was already used'; END IF;
    RETURN jsonb_build_object('success',true,'already_owned',true,'purchase_id',v_existing.id,'amount_paid',v_existing.amount_paid,'publisher_earnings',v_existing.publisher_earnings);
  END IF;

  SELECT * INTO v_post FROM public.community_code_posts WHERE id = _post_id FOR UPDATE;
  IF NOT FOUND OR v_post.status <> 'published' OR v_post.expires_at <= now() THEN RAISE EXCEPTION 'This code is not available for purchase'; END IF;
  IF v_post.publisher_id = v_buyer THEN RAISE EXCEPTION 'You cannot purchase your own code'; END IF;
  SELECT version_number INTO v_version FROM public.community_code_versions WHERE post_id = _post_id AND version_number = v_post.current_version AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'This code is awaiting review'; END IF;

  SELECT * INTO v_existing FROM public.community_code_purchases WHERE post_id = _post_id AND buyer_id = v_buyer AND status = 'completed';
  IF FOUND THEN RETURN jsonb_build_object('success',true,'already_owned',true,'purchase_id',v_existing.id,'amount_paid',v_existing.amount_paid,'publisher_earnings',v_existing.publisher_earnings); END IF;

  v_amount := round(v_post.unlock_price, 2);
  IF v_amount <= 0 THEN RAISE EXCEPTION 'This code has an invalid price'; END IF;
  v_commission := round(v_amount * 0.20, 2);
  v_earnings := v_amount - v_commission;
  INSERT INTO public.wallets (user_id) VALUES (v_post.publisher_id) ON CONFLICT (user_id) DO NOTHING;
  PERFORM 1 FROM public.wallets WHERE user_id IN (v_buyer, v_post.publisher_id) ORDER BY user_id FOR UPDATE;
  SELECT COALESCE(balance,0) INTO v_balance FROM public.wallets WHERE user_id = v_buyer;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found'; END IF;
  IF v_balance < v_amount THEN RAISE EXCEPTION 'Insufficient wallet balance'; END IF;

  UPDATE public.wallets SET balance = COALESCE(balance,0) - v_amount, updated_at = now() WHERE user_id = v_buyer;
  UPDATE public.wallets SET balance = COALESCE(balance,0) + v_earnings, updated_at = now() WHERE user_id = v_post.publisher_id;
  UPDATE public.profiles SET total_earned = COALESCE(total_earned,0) + v_earnings, updated_at = now() WHERE id = v_post.publisher_id;

  INSERT INTO public.community_code_purchases (
    post_id,buyer_id,publisher_id,version_number,request_id,payment_reference,
    amount_paid,currency,platform_commission,publisher_earnings,status
  ) VALUES (
    _post_id,v_buyer,v_post.publisher_id,v_version,_request_id,
    'community:' || v_buyer::text || ':' || _request_id::text,
    v_amount,'NGN',v_commission,v_earnings,'completed'
  ) RETURNING id INTO v_purchase_id;
  INSERT INTO public.community_code_ledger (purchase_id,post_id,publisher_id,entry_type,amount,status,reference)
  VALUES
    (v_purchase_id,_post_id,v_post.publisher_id,'publisher_earning',v_earnings,'available','community:' || v_purchase_id::text || ':publisher'),
    (v_purchase_id,_post_id,v_post.publisher_id,'platform_commission',v_commission,'available','community:' || v_purchase_id::text || ':platform');
  PERFORM public.create_notification(v_post.publisher_id,'New community code purchase','A buyer unlocked your code. Your 80% earnings are now in your wallet.','payment','/publisher',jsonb_build_object('post_id',_post_id,'purchase_id',v_purchase_id,'amount',v_amount,'publisher_earnings',v_earnings));
  PERFORM public.create_notification(v_buyer,'Code unlocked','Your purchase is complete. The protected code details are ready.','payment','/community/purchases',jsonb_build_object('post_id',_post_id,'purchase_id',v_purchase_id));
  RETURN jsonb_build_object('success',true,'already_owned',false,'purchase_id',v_purchase_id,'amount_paid',v_amount,'platform_commission',v_commission,'publisher_earnings',v_earnings,'version_number',v_version);
END;
$function$;
REVOKE ALL ON FUNCTION public.purchase_community_code(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_community_code(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.moderate_community_code(
  _post_id uuid,
  _decision text,
  _reason text DEFAULT NULL,
  _settlement_result text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_version public.community_code_versions%ROWTYPE;
  v_reason text := NULLIF(trim(COALESCE(_reason,'')), '');
  v_decision text := lower(COALESCE(_decision,''));
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_user(v_actor) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id = _post_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Code not found'; END IF;

  IF v_decision = 'approve' THEN
    SELECT * INTO v_version FROM public.community_code_versions
    WHERE post_id = _post_id AND status = 'pending_review'
    ORDER BY version_number DESC LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No pending version is available'; END IF;
    UPDATE public.community_code_versions SET status='superseded' WHERE post_id=_post_id AND status='active' AND version_number <> v_version.version_number;
    UPDATE public.community_code_versions SET status='active', reviewed_by=v_actor, reviewed_at=now() WHERE id=v_version.id;
    UPDATE public.community_code_posts SET
      platform_id=(v_version.public_snapshot->>'platform_id')::uuid,
      title=v_version.public_snapshot->>'title',
      caption=NULLIF(v_version.public_snapshot->>'caption',''),
      analysis=NULLIF(v_version.public_snapshot->>'analysis',''),
      supporting_image_path=NULLIF(v_version.public_snapshot->>'supporting_image_path',''),
      total_odds=(v_version.public_snapshot->>'total_odds')::numeric,
      stake_amount=(v_version.public_snapshot->>'stake_amount')::numeric,
      potential_return=(v_version.public_snapshot->>'potential_return')::numeric,
      unlock_price=(v_version.public_snapshot->>'unlock_price')::numeric,
      confidence_estimate=(v_version.public_snapshot->>'confidence_estimate')::integer,
      activation_at=(v_version.public_snapshot->>'activation_at')::timestamptz,
      expires_at=(v_version.public_snapshot->>'expires_at')::timestamptz,
      match_count=(v_version.public_snapshot->>'match_count')::integer,
      current_version=v_version.version_number,
      status='published'
    WHERE id=_post_id;
    PERFORM public.create_notification(v_post.publisher_id,'Community code approved','Your code is approved and available in the community feed.','community','/publisher',jsonb_build_object('post_id',_post_id,'version_number',v_version.version_number));
    IF v_version.version_number > 1 THEN
      PERFORM public.create_notification(cp.buyer_id,'Code details updated','A code you purchased has an approved update. Open your purchase to view the latest version.','community','/community/purchases',jsonb_build_object('post_id',_post_id,'version_number',v_version.version_number))
      FROM public.community_code_purchases cp WHERE cp.post_id=_post_id AND cp.status='completed';
    END IF;
  ELSIF v_decision = 'reject' THEN
    SELECT * INTO v_version FROM public.community_code_versions WHERE post_id=_post_id AND status='pending_review' ORDER BY version_number DESC LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No pending version is available'; END IF;
    UPDATE public.community_code_versions SET status='rejected',reviewed_by=v_actor,reviewed_at=now() WHERE id=v_version.id;
    IF v_post.status='pending_review' AND v_post.current_version=v_version.version_number THEN
      UPDATE public.community_code_posts SET status='rejected' WHERE id=_post_id;
    END IF;
    PERFORM public.create_notification(v_post.publisher_id,'Community code needs changes',COALESCE(v_reason,'Your code was not approved. Review the moderation note.'),'community','/publisher',jsonb_build_object('post_id',_post_id,'version_number',v_version.version_number));
  ELSIF v_decision = 'suspend' THEN
    UPDATE public.community_code_posts SET status='suspended' WHERE id=_post_id;
    PERFORM public.create_notification(v_post.publisher_id,'Community code suspended',COALESCE(v_reason,'A moderator temporarily suspended this code.'),'community','/publisher',jsonb_build_object('post_id',_post_id));
  ELSIF v_decision = 'restore' THEN
    IF v_post.expires_at <= now() THEN UPDATE public.community_code_posts SET status='expired' WHERE id=_post_id;
    ELSE UPDATE public.community_code_posts SET status='published' WHERE id=_post_id; END IF;
    PERFORM public.create_notification(v_post.publisher_id,'Community code restored','A moderator restored your code.','community','/publisher',jsonb_build_object('post_id',_post_id));
  ELSIF v_decision = 'archive' THEN
    UPDATE public.community_code_posts SET status='archived' WHERE id=_post_id;
    PERFORM public.create_notification(v_post.publisher_id,'Community code archived',COALESCE(v_reason,'A moderator archived this code.'),'community','/publisher',jsonb_build_object('post_id',_post_id));
  ELSIF v_decision = 'settle' THEN
    IF _settlement_result NOT IN ('won','lost','void') THEN RAISE EXCEPTION 'Choose a valid verified result'; END IF;
    UPDATE public.community_code_posts SET status='settled',settlement_result=_settlement_result,settled_at=now(),settled_by=v_actor WHERE id=_post_id;
  ELSE
    RAISE EXCEPTION 'Invalid moderation action';
  END IF;

  INSERT INTO public.community_moderation_history (actor_id,publisher_id,post_id,action,reason,details)
  VALUES (v_actor,v_post.publisher_id,_post_id,'moderated_' || v_decision,v_reason,jsonb_build_object('settlement_result',_settlement_result));
  PERFORM public.log_audit_event('community_code_' || v_decision,'community_code_posts',_post_id::text,v_post.publisher_id,jsonb_build_object('reason',v_reason,'settlement_result',_settlement_result));
  RETURN jsonb_build_object('success',true,'post_id',_post_id,'decision',v_decision);
END;
$function$;
REVOKE ALL ON FUNCTION public.moderate_community_code(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.moderate_community_code(uuid, text, text, text) TO authenticated;