CREATE OR REPLACE FUNCTION public.submit_community_code(_post_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_version public.community_code_versions%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to submit this code'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id=_post_id FOR UPDATE;
  IF NOT FOUND OR v_post.publisher_id<>v_user THEN RAISE EXCEPTION 'Code not found or not owned by this account'; END IF;
  IF v_post.status NOT IN ('draft','rejected') THEN RAISE EXCEPTION 'This code is not ready for submission'; END IF;
  IF EXISTS (SELECT 1 FROM public.community_publisher_restrictions WHERE publisher_id=v_user AND status IN ('review_required','permanently_restricted')) THEN RAISE EXCEPTION 'Publishing access is restricted while your account is under review'; END IF;
  SELECT * INTO v_version FROM public.community_code_versions WHERE post_id=_post_id AND status IN ('pending_review','rejected') ORDER BY version_number DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Save an updated code version before submitting'; END IF;
  UPDATE public.community_code_versions SET status='pending_review',reviewed_by=NULL,reviewed_at=NULL WHERE id=v_version.id;
  UPDATE public.community_code_posts SET status='pending_review' WHERE id=_post_id;
  INSERT INTO public.community_moderation_history (actor_id,publisher_id,post_id,action,details)
  VALUES (v_user,v_user,_post_id,'resubmitted_for_review',jsonb_build_object('version',v_version.version_number));
  RETURN jsonb_build_object('post_id',_post_id,'status','pending_review','version_number',v_version.version_number);
END;
$function$;
REVOKE ALL ON FUNCTION public.submit_community_code(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_community_code(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_community_moderation_queue()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_items jsonb;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_user(v_actor) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'post_id',p.id,'title',p.title,'status',p.status,'publisher_id',p.publisher_id,
    'publisher_name',COALESCE(NULLIF(pr.display_name,''),NULLIF(pr.username,''),'Tipster'),
    'publisher_avatar',pr.avatar_url,'platform_id',bp.id,'platform_name',bp.display_name,
    'unlock_price',p.unlock_price,'created_at',p.created_at,'current_version',p.current_version,
    'pending_version',(SELECT max(v.version_number) FROM public.community_code_versions v WHERE v.post_id=p.id AND v.status='pending_review'),
    'report_count',(SELECT count(*) FROM public.community_code_reports r WHERE r.post_id=p.id AND r.status='pending')
  ) ORDER BY p.created_at ASC),'[]'::jsonb)
  INTO v_items
  FROM public.community_code_posts p
  JOIN public.profiles pr ON pr.id=p.publisher_id
  JOIN public.betting_platforms bp ON bp.id=p.platform_id
  WHERE p.status='pending_review'
     OR EXISTS (SELECT 1 FROM public.community_code_versions v WHERE v.post_id=p.id AND v.status='pending_review' AND v.version_number>p.current_version);
  RETURN v_items;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_moderation_queue() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_moderation_queue() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_community_moderation_detail(_post_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_version public.community_code_versions%ROWTYPE;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_user(v_actor) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id=_post_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Code not found'; END IF;
  SELECT * INTO v_version FROM public.community_code_versions
  WHERE post_id=_post_id AND status='pending_review'
  ORDER BY version_number DESC LIMIT 1;
  IF NOT FOUND THEN
    SELECT * INTO v_version FROM public.community_code_versions WHERE post_id=_post_id AND version_number=v_post.current_version;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Protected version not found'; END IF;
  RETURN jsonb_build_object(
    'post_id',v_post.id,'publisher_id',v_post.publisher_id,'title',v_version.public_snapshot->>'title',
    'version_number',v_version.version_number,'booking_code',v_version.booking_code,
    'selections',v_version.selections,'match_details',v_version.match_details,
    'change_reason',v_version.change_reason,'public_snapshot',v_version.public_snapshot,
    'created_at',v_version.created_at
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_moderation_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_moderation_detail(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_community_profile_summary(_publisher_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_trust integer;
  v_untrust integer;
  v_settled integer;
  v_won integer;
  v_posts jsonb;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id=_publisher_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT count(*) FILTER (WHERE vote_type='trust')::integer,count(*) FILTER (WHERE vote_type='untrust')::integer
  INTO v_trust,v_untrust FROM public.community_reputation_votes WHERE publisher_id=_publisher_id;
  SELECT count(*) FILTER (WHERE status='settled' AND settlement_result IN ('won','lost'))::integer,
         count(*) FILTER (WHERE status='settled' AND settlement_result='won')::integer
  INTO v_settled,v_won FROM public.community_code_posts WHERE publisher_id=_publisher_id;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',items.id,'title',items.title,'caption',items.caption,'platform_id',items.platform_id,
    'platform_name',items.platform_name,'logo_path',items.logo_path,'total_odds',items.total_odds,
    'stake_amount',items.stake_amount,'potential_return',items.potential_return,'unlock_price',items.unlock_price,
    'confidence_estimate',items.confidence_estimate,'activation_at',items.activation_at,'expires_at',items.expires_at,
    'match_count',items.match_count,'status',items.public_status,'purchase_count',items.purchase_count,'created_at',items.created_at
  ) ORDER BY items.created_at DESC),'[]'::jsonb)
  INTO v_posts
  FROM (
    SELECT p.id,p.title,p.caption,p.platform_id,bp.display_name AS platform_name,bp.logo_path,
      p.total_odds,p.stake_amount,p.potential_return,p.unlock_price,p.confidence_estimate,
      p.activation_at,p.expires_at,p.match_count,p.created_at,
      CASE WHEN p.status='published' AND p.expires_at<=now() THEN 'expired' ELSE p.status END AS public_status,
      (SELECT count(*) FROM public.community_code_purchases cp WHERE cp.post_id=p.id AND cp.status='completed') AS purchase_count
    FROM public.community_code_posts p
    JOIN public.betting_platforms bp ON bp.id=p.platform_id
    WHERE p.publisher_id=_publisher_id AND p.status IN ('published','settled','expired','archived')
    ORDER BY p.created_at DESC LIMIT 50
  ) items;
  RETURN jsonb_build_object(
    'id',v_profile.id,'username',v_profile.username,'display_name',COALESCE(v_profile.display_name,v_profile.username,'Tipster'),
    'avatar_url',v_profile.avatar_url,'bio',v_profile.bio,'followers_count',COALESCE(v_profile.followers_count,0),
    'trust_count',COALESCE(v_trust,0),'untrust_count',COALESCE(v_untrust,0),
    'settled_count',COALESCE(v_settled,0),'won_count',COALESCE(v_won,0),
    'accuracy_percent',CASE WHEN COALESCE(v_settled,0)=0 THEN NULL ELSE round((v_won::numeric/v_settled::numeric)*100,1) END,
    'current_vote',(SELECT vote_type FROM public.community_reputation_votes WHERE voter_id=auth.uid() AND publisher_id=_publisher_id),
    'is_following',(auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.follows WHERE follower_id=auth.uid() AND following_id=_publisher_id)),
    'posts',COALESCE(v_posts,'[]'::jsonb)
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_profile_summary(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_community_profile_summary(uuid) TO anon, authenticated;