CREATE OR REPLACE FUNCTION public.get_community_feed_page(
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
BEGIN
  RETURN QUERY
  SELECT item.payload || jsonb_build_object(
    'created_at',
    CASE
      WHEN item.payload->>'source_type' = 'admin' THEN COALESCE((SELECT s.created_at FROM public.sure_odds s WHERE s.id=(item.payload->>'id')::uuid), now())
      ELSE (SELECT p.created_at FROM public.community_code_posts p WHERE p.id=(item.payload->>'id')::uuid)
    END
  )
  FROM public.get_community_feed(_mode,_cursor_at,_cursor_id,_limit) AS item(payload);
END;
$function$;
REVOKE ALL ON FUNCTION public.get_community_feed_page(text, timestamptz, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_feed_page(text, timestamptz, uuid, integer) TO anon, authenticated;