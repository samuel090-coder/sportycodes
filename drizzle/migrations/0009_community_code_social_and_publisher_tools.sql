CREATE OR REPLACE FUNCTION public.enrich_community_code_version_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_platform uuid;
BEGIN
  IF NOT (NEW.public_snapshot ? 'platform_id') THEN
    SELECT platform_id INTO v_platform FROM public.community_code_posts WHERE id = NEW.post_id;
    IF v_platform IS NOT NULL THEN
      NEW.public_snapshot := jsonb_set(NEW.public_snapshot, '{platform_id}', to_jsonb(v_platform), true);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
CREATE TRIGGER community_code_versions_snapshot_platform
  BEFORE INSERT ON public.community_code_versions
  FOR EACH ROW EXECUTE FUNCTION public.enrich_community_code_version_snapshot();

CREATE TRIGGER betting_platforms_updated_at
  BEFORE UPDATE ON public.betting_platforms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER community_code_posts_updated_at
  BEFORE UPDATE ON public.community_code_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER community_code_comments_updated_at
  BEFORE UPDATE ON public.community_code_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.toggle_community_follow(_publisher_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_existing uuid;
  v_following boolean;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to follow publishers'; END IF;
  IF _publisher_id IS NULL OR _publisher_id = v_user THEN RAISE EXCEPTION 'You cannot follow this account'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _publisher_id) THEN RAISE EXCEPTION 'Publisher not found'; END IF;
  SELECT id INTO v_existing FROM public.follows WHERE follower_id = v_user AND following_id = _publisher_id;
  IF FOUND THEN
    DELETE FROM public.follows WHERE id = v_existing;
    v_following := false;
  ELSE
    INSERT INTO public.follows (follower_id, following_id) VALUES (v_user, _publisher_id)
    ON CONFLICT (follower_id, following_id) DO NOTHING;
    v_following := true;
  END IF;
  RETURN jsonb_build_object('following',v_following,'publisher_id',_publisher_id);
END;
$function$;
REVOKE ALL ON FUNCTION public.toggle_community_follow(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_community_follow(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.vote_community_publisher(_publisher_id uuid, _vote_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_existing text;
  v_trust integer;
  v_untrust integer;
  v_restriction_id uuid;
  v_admin uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to rate a publisher'; END IF;
  IF _publisher_id IS NULL OR _publisher_id = v_user THEN RAISE EXCEPTION 'You cannot rate this account'; END IF;
  IF _vote_type NOT IN ('trust','untrust') THEN RAISE EXCEPTION 'Choose trust or untrust'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _publisher_id) THEN RAISE EXCEPTION 'Publisher not found'; END IF;

  SELECT vote_type INTO v_existing FROM public.community_reputation_votes WHERE voter_id=v_user AND publisher_id=_publisher_id FOR UPDATE;
  IF FOUND AND v_existing = _vote_type THEN
    DELETE FROM public.community_reputation_votes WHERE voter_id=v_user AND publisher_id=_publisher_id;
  ELSE
    INSERT INTO public.community_reputation_votes (voter_id,publisher_id,vote_type)
    VALUES (v_user,_publisher_id,_vote_type)
    ON CONFLICT (voter_id,publisher_id) DO UPDATE SET vote_type=EXCLUDED.vote_type,updated_at=now();
  END IF;

  SELECT count(*) FILTER (WHERE vote_type='trust')::integer,
         count(*) FILTER (WHERE vote_type='untrust')::integer
  INTO v_trust,v_untrust
  FROM public.community_reputation_votes WHERE publisher_id=_publisher_id;

  IF v_untrust >= 1000 THEN
    SELECT id INTO v_restriction_id FROM public.community_publisher_restrictions
    WHERE publisher_id=_publisher_id AND status IN ('review_required','permanently_restricted') LIMIT 1;
    IF FOUND THEN
      UPDATE public.community_publisher_restrictions SET untrust_count=v_untrust WHERE id=v_restriction_id;
    ELSE
      INSERT INTO public.community_publisher_restrictions (publisher_id,status,reason,untrust_count)
      VALUES (_publisher_id,'review_required','Reached 1,000 distinct untrusting accounts',v_untrust)
      RETURNING id INTO v_restriction_id;
      INSERT INTO public.community_moderation_history (actor_id,publisher_id,action,reason,details)
      VALUES (NULL,_publisher_id,'restriction_review_required','Reached 1,000 distinct untrusting accounts',jsonb_build_object('untrust_count',v_untrust));
      PERFORM public.create_notification(_publisher_id,'Publishing access under review','Your account reached 1,000 distinct untrusting votes. Publishing is paused while an administrator reviews the account. You may appeal.','community','/publisher',jsonb_build_object('restriction_id',v_restriction_id));
      FOR v_admin IN SELECT p.id FROM public.profiles p WHERE public.is_admin_user(p.id) LOOP
        PERFORM public.create_notification(v_admin,'Publisher review required','A community publisher reached the 1,000-account untrust threshold.','community','/admin/community',jsonb_build_object('publisher_id',_publisher_id,'restriction_id',v_restriction_id));
      END LOOP;
    END IF;
  END IF;

  RETURN jsonb_build_object('publisher_id',_publisher_id,'vote_type',CASE WHEN v_existing=_vote_type THEN NULL ELSE _vote_type END,'trust_count',COALESCE(v_trust,0),'untrust_count',COALESCE(v_untrust,0),'restricted',v_untrust>=1000);
END;
$function$;
REVOKE ALL ON FUNCTION public.vote_community_publisher(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vote_community_publisher(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_community_restriction_appeal(_appeal_text text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_restriction public.community_publisher_restrictions%ROWTYPE;
  v_appeal_id uuid;
  v_admin uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to submit an appeal'; END IF;
  IF length(trim(COALESCE(_appeal_text,''))) NOT BETWEEN 20 AND 3000 THEN RAISE EXCEPTION 'Appeal must contain 20 to 3,000 characters'; END IF;
  SELECT * INTO v_restriction FROM public.community_publisher_restrictions
  WHERE publisher_id=v_user AND status IN ('review_required','permanently_restricted')
  ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No active publishing restriction was found'; END IF;
  INSERT INTO public.community_restriction_appeals (publisher_id,restriction_id,appeal_text)
  VALUES (v_user,v_restriction.id,trim(_appeal_text))
  ON CONFLICT (restriction_id) WHERE status='pending' DO UPDATE SET appeal_text=EXCLUDED.appeal_text,created_at=now()
  RETURNING id INTO v_appeal_id;
  FOR v_admin IN SELECT p.id FROM public.profiles p WHERE public.is_admin_user(p.id) LOOP
    PERFORM public.create_notification(v_admin,'Publisher appeal received','A community publisher submitted a restriction appeal.','community','/admin/community',jsonb_build_object('appeal_id',v_appeal_id,'publisher_id',v_user));
  END LOOP;
  RETURN v_appeal_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.submit_community_restriction_appeal(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_community_restriction_appeal(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_community_restriction_appeal(_appeal_id uuid, _decision text, _review_note text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_appeal public.community_restriction_appeals%ROWTYPE;
  v_status text;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_user(v_actor) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _decision NOT IN ('reinstate','uphold') THEN RAISE EXCEPTION 'Choose reinstate or uphold'; END IF;
  SELECT * INTO v_appeal FROM public.community_restriction_appeals WHERE id=_appeal_id FOR UPDATE;
  IF NOT FOUND OR v_appeal.status <> 'pending' THEN RAISE EXCEPTION 'Pending appeal not found'; END IF;
  v_status := CASE WHEN _decision='reinstate' THEN 'reinstated' ELSE 'permanently_restricted' END;
  UPDATE public.community_restriction_appeals SET status=CASE WHEN _decision='reinstate' THEN 'reinstated' ELSE 'upheld' END,reviewed_at=now(),reviewed_by=v_actor,review_note=NULLIF(trim(COALESCE(_review_note,'')),'') WHERE id=_appeal_id;
  UPDATE public.community_publisher_restrictions SET status=v_status,reviewed_at=now(),reviewed_by=v_actor,review_note=NULLIF(trim(COALESCE(_review_note,'')),'') WHERE id=v_appeal.restriction_id;
  INSERT INTO public.community_moderation_history (actor_id,publisher_id,action,reason,details)
  VALUES (v_actor,v_appeal.publisher_id,'appeal_' || _decision,_review_note,jsonb_build_object('appeal_id',_appeal_id));
  PERFORM public.create_notification(v_appeal.publisher_id,CASE WHEN _decision='reinstate' THEN 'Publishing access restored' ELSE 'Appeal reviewed' END,COALESCE(NULLIF(trim(COALESCE(_review_note,'')),''),CASE WHEN _decision='reinstate' THEN 'Your appeal was accepted.' ELSE 'Your appeal was reviewed and the restriction remains.' END),'community','/publisher',jsonb_build_object('appeal_id',_appeal_id,'decision',_decision));
  PERFORM public.log_audit_event('community_appeal_' || _decision,'community_restriction_appeals',_appeal_id::text,v_appeal.publisher_id,jsonb_build_object('review_note',_review_note));
  RETURN jsonb_build_object('success',true,'appeal_id',_appeal_id,'decision',_decision);
END;
$function$;
REVOKE ALL ON FUNCTION public.review_community_restriction_appeal(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_community_restriction_appeal(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_community_code_comment(_post_id uuid, _content text, _parent_id uuid DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_post public.community_code_posts%ROWTYPE;
  v_owner uuid;
  v_parent_owner uuid;
  v_comment_id uuid;
  v_name text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to comment'; END IF;
  IF length(trim(COALESCE(_content,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Comment must contain 1 to 1,000 characters'; END IF;
  SELECT * INTO v_post FROM public.community_code_posts WHERE id=_post_id AND status='published' AND expires_at>now();
  IF NOT FOUND THEN RAISE EXCEPTION 'This code is not available for comments'; END IF;
  IF EXISTS (SELECT 1 FROM public.community_code_comments WHERE post_id=_post_id AND user_id=v_user AND created_at>now()-interval '3 seconds') THEN RAISE EXCEPTION 'Please wait before posting another comment'; END IF;
  IF _parent_id IS NOT NULL THEN
    SELECT user_id INTO v_parent_owner FROM public.community_code_comments WHERE id=_parent_id AND post_id=_post_id AND status='visible';
    IF NOT FOUND THEN RAISE EXCEPTION 'Reply target not found'; END IF;
  END IF;
  INSERT INTO public.community_code_comments (post_id,user_id,parent_id,content,status)
  VALUES (_post_id,v_user,_parent_id,trim(_content),'visible') RETURNING id INTO v_comment_id;
  SELECT COALESCE(display_name,username,'Someone') INTO v_name FROM public.profiles WHERE id=v_user;
  IF _parent_id IS NOT NULL AND v_parent_owner IS NOT NULL AND v_parent_owner<>v_user THEN
    PERFORM public.create_notification(v_parent_owner,'New reply',COALESCE(v_name,'Someone') || ' replied to your community comment','comment','/community',jsonb_build_object('post_id',_post_id,'comment_id',v_comment_id));
  END IF;
  IF v_post.publisher_id<>v_user AND v_post.publisher_id IS DISTINCT FROM v_parent_owner THEN
    PERFORM public.create_notification(v_post.publisher_id,'New code comment',COALESCE(v_name,'Someone') || ' commented on your community code','comment','/community',jsonb_build_object('post_id',_post_id,'comment_id',v_comment_id));
  END IF;
  RETURN v_comment_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.create_community_code_comment(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_community_code_comment(uuid, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.report_community_code(_post_id uuid, _reason text, _details text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_report_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to report a code'; END IF;
  IF length(trim(COALESCE(_reason,''))) NOT BETWEEN 3 AND 120 THEN RAISE EXCEPTION 'Enter a clear report reason'; END IF;
  IF _details IS NOT NULL AND length(_details)>1000 THEN RAISE EXCEPTION 'Report details are too long'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.community_code_posts WHERE id=_post_id AND status='published') THEN RAISE EXCEPTION 'Code not found'; END IF;
  INSERT INTO public.community_code_reports (post_id,reporter_id,reason,details,status)
  VALUES (_post_id,v_user,trim(_reason),NULLIF(trim(COALESCE(_details,'')),''),'pending')
  ON CONFLICT (post_id,reporter_id) DO UPDATE SET reason=EXCLUDED.reason,details=EXCLUDED.details,status='pending',created_at=now(),reviewed_at=NULL,reviewed_by=NULL
  RETURNING id INTO v_report_id;
  RETURN v_report_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.report_community_code(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_community_code(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_community_code_report(_report_id uuid, _decision text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_report public.community_code_reports%ROWTYPE;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin_user(v_actor) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _decision NOT IN ('reviewed','dismissed','actioned') THEN RAISE EXCEPTION 'Invalid report decision'; END IF;
  SELECT * INTO v_report FROM public.community_code_reports WHERE id=_report_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Report not found'; END IF;
  UPDATE public.community_code_reports SET status=_decision,reviewed_at=now(),reviewed_by=v_actor WHERE id=_report_id;
  INSERT INTO public.community_moderation_history (actor_id,publisher_id,post_id,action,reason,details)
  SELECT v_actor,p.publisher_id,p.id,'report_' || _decision,v_report.reason,jsonb_build_object('report_id',_report_id)
  FROM public.community_code_posts p WHERE p.id=v_report.post_id;
  PERFORM public.log_audit_event('community_report_' || _decision,'community_code_reports',_report_id::text,NULL,jsonb_build_object('post_id',v_report.post_id));
  RETURN jsonb_build_object('success',true,'report_id',_report_id,'decision',_decision);
END;
$function$;
REVOKE ALL ON FUNCTION public.review_community_code_report(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_community_code_report(uuid, text) TO authenticated;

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
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'caption',p.caption,'platform_id',p.platform_id,'total_odds',p.total_odds,'stake_amount',p.stake_amount,'potential_return',p.potential_return,'unlock_price',p.unlock_price,'confidence_estimate',p.confidence_estimate,'activation_at',p.activation_at,'expires_at',p.expires_at,'match_count',p.match_count,'status',CASE WHEN p.expires_at<=now() AND p.status='published' THEN 'expired' ELSE p.status END,'purchase_count',(SELECT count(*) FROM public.community_code_purchases cp WHERE cp.post_id=p.id AND cp.status='completed'),'created_at',p.created_at) ORDER BY p.created_at DESC),'[]'::jsonb)
  INTO v_posts FROM public.community_code_posts p WHERE p.publisher_id=_publisher_id AND p.status IN ('published','settled','expired','archived') AND (p.status<>'published' OR p.expires_at>now() OR p.settled_at IS NOT NULL) LIMIT 50;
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

CREATE OR REPLACE FUNCTION public.get_community_publisher_dashboard()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_codes jsonb;
  v_sales jsonb;
  v_unlocks jsonb;
  v_available numeric;
  v_paid numeric;
  v_sales_count integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in to view publisher tools'; END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',p.id,'title',p.title,'status',CASE WHEN p.status='published' AND p.expires_at<=now() THEN 'expired' ELSE p.status END,
    'total_odds',p.total_odds,'stake_amount',p.stake_amount,'potential_return',p.potential_return,'unlock_price',p.unlock_price,
    'match_count',p.match_count,'created_at',p.created_at,'expires_at',p.expires_at,'settlement_result',p.settlement_result,
    'purchase_count',(SELECT count(*) FROM public.community_code_purchases cp WHERE cp.post_id=p.id AND cp.status='completed'),
    'pending_revision',EXISTS(SELECT 1 FROM public.community_code_versions cv WHERE cv.post_id=p.id AND cv.status='pending_review' AND cv.version_number>p.current_version)
  ) ORDER BY p.created_at DESC),'[]'::jsonb)
  INTO v_codes FROM public.community_code_posts p WHERE p.publisher_id=v_user;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'purchase_id',cp.id,'post_id',cp.post_id,'title',p.title,'buyer_id',cp.buyer_id,
    'buyer_name',COALESCE(NULLIF(bp.display_name,''),NULLIF(bp.username,''),'Member'),
    'buyer_avatar',bp.avatar_url,'amount_paid',cp.amount_paid,'publisher_earnings',cp.publisher_earnings,
    'version_number',cp.version_number,'created_at',cp.created_at
  ) ORDER BY cp.created_at DESC),'[]'::jsonb)
  INTO v_sales FROM public.community_code_purchases cp
  JOIN public.community_code_posts p ON p.id=cp.post_id
  JOIN public.profiles bp ON bp.id=cp.buyer_id
  WHERE cp.publisher_id=v_user AND cp.status='completed';

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'purchase_id',cp.id,'post_id',cp.post_id,'title',p.title,'publisher_id',cp.publisher_id,
    'publisher_name',COALESCE(NULLIF(pp.display_name,''),NULLIF(pp.username,''),'Tipster'),
    'publisher_avatar',pp.avatar_url,'amount_paid',cp.amount_paid,'version_number',cp.version_number,'created_at',cp.created_at,
    'newer_version_available',EXISTS(SELECT 1 FROM public.community_code_versions cv WHERE cv.post_id=p.id AND cv.status='active' AND cv.version_number>cp.version_number)
  ) ORDER BY cp.created_at DESC),'[]'::jsonb)
  INTO v_unlocks FROM public.community_code_purchases cp
  JOIN public.community_code_posts p ON p.id=cp.post_id
  JOIN public.profiles pp ON pp.id=cp.publisher_id
  WHERE cp.buyer_id=v_user AND cp.status='completed';

  SELECT COALESCE(sum(amount) FILTER (WHERE entry_type='publisher_earning' AND status='available'),0),
         COALESCE(sum(amount) FILTER (WHERE entry_type='publisher_earning' AND status='paid'),0)
  INTO v_available,v_paid FROM public.community_code_ledger WHERE publisher_id=v_user;
  SELECT count(*)::integer INTO v_sales_count FROM public.community_code_purchases WHERE publisher_id=v_user AND status='completed';
  RETURN jsonb_build_object('codes',COALESCE(v_codes,'[]'::jsonb),'sales',COALESCE(v_sales,'[]'::jsonb),'purchases',COALESCE(v_unlocks,'[]'::jsonb),'earnings_available',COALESCE(v_available,0),'earnings_paid',COALESCE(v_paid,0),'sales_count',COALESCE(v_sales_count,0));
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_publisher_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_publisher_dashboard() TO authenticated;