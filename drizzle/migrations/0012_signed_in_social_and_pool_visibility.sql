DROP POLICY IF EXISTS "Anyone can view follows" ON public.follows;
CREATE POLICY "Signed-in members can view follows"
  ON public.follows FOR SELECT TO authenticated
  USING ((select auth.uid()) IS NOT NULL);
REVOKE SELECT ON public.follows FROM anon;
GRANT SELECT ON public.follows TO authenticated;

DROP POLICY IF EXISTS "Anyone can view poll votes" ON public.poll_votes;
CREATE POLICY "Signed-in members can view poll votes"
  ON public.poll_votes FOR SELECT TO authenticated
  USING ((select auth.uid()) IS NOT NULL);
REVOKE SELECT ON public.poll_votes FROM anon;
GRANT SELECT ON public.poll_votes TO authenticated;

DROP POLICY IF EXISTS "Anyone can view likes" ON public.shorts_likes;
CREATE POLICY "Signed-in members can view likes"
  ON public.shorts_likes FOR SELECT TO authenticated
  USING ((select auth.uid()) IS NOT NULL);
REVOKE SELECT ON public.shorts_likes FROM anon;
GRANT SELECT ON public.shorts_likes TO authenticated;

DROP POLICY IF EXISTS "Users can view entries" ON public.betting_entries;
DROP POLICY IF EXISTS "Users can view entries" ON public.betting_entries;
CREATE POLICY "Signed-in members can view betting entries"
  ON public.betting_entries FOR SELECT TO authenticated
  USING ((select auth.uid()) IS NOT NULL);
REVOKE SELECT ON public.betting_entries FROM anon;
GRANT SELECT ON public.betting_entries TO authenticated;