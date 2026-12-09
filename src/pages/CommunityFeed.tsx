import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import BottomNav from "@/components/BottomNav";
import { CommunityCodeCard } from "@/components/community/CommunityCodeCard";
import { supabase } from "@/integrations/supabase/client";
import { CommunityCodeFeedItem } from "@/lib/communityTypes";
import { Compass, Crown, Plus, ShieldCheck, Sparkles, Users, Wallet } from "lucide-react";
import { toast } from "sonner";

const PAGE_SIZE = 12;

const CommunityFeed = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"for-you" | "following">("for-you");
  const [items, setItems] = useState<CommunityCodeFeedItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const requestRef = useRef(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id || null));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id || null));
    return () => authListener.subscription.unsubscribe();
  }, []);

  const loadPage = useCallback(async (reset = false) => {
    if ((!reset && busyRef.current) || (!reset && !hasMore)) return;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    busyRef.current = true;
    if (reset) {
      setIsLoading(true);
      setLoadError(false);
    } else {
      setIsLoadingMore(true);
    }

    const currentItems = reset ? [] : items;
    const lastItem = currentItems[currentItems.length - 1];
    const { data, error } = await supabase.rpc("get_community_feed_page", {
      _mode: mode,
      _cursor_at: reset ? null : lastItem?.created_at || null,
      _cursor_id: reset ? null : lastItem?.id || null,
      _limit: PAGE_SIZE,
    });

    if (requestId !== requestRef.current) return;

    if (error) {
      setLoadError(true);
      if (reset) setItems([]);
      toast.error("The code feed could not be loaded");
    } else {
      const next = (data || []) as unknown as CommunityCodeFeedItem[];
      setItems((previous) => {
        if (reset) return next;
        const ids = new Set(previous.map((item) => `${item.source_type}:${item.id}`));
        return [...previous, ...next.filter((item) => !ids.has(`${item.source_type}:${item.id}`))];
      });
      setHasMore(next.length === PAGE_SIZE);
    }
    setIsLoading(false);
    setIsLoadingMore(false);
    busyRef.current = false;
  }, [hasMore, items, mode]);

  useEffect(() => {
    void loadPage(true);
  }, [mode]);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || isLoading || isLoadingMore || !hasMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void loadPage(false);
    }, { rootMargin: "500px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, loadPage]);

  useEffect(() => {
    if (!window.location.hash.startsWith("#code-") || items.length === 0) return;
    const targetId = window.location.hash.slice(1);
    window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }, [items]);

  const chooseMode = (nextMode: "for-you" | "following") => {
    if (nextMode === mode) return;
    setItems([]);
    setHasMore(true);
    setMode(nextMode);
  };

  const openComposer = () => {
    if (!userId) {
      navigate("/auth", { state: { returnTo: "/community/create" } });
      return;
    }
    navigate("/community/create");
  };

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">SPORTY</p>
            <h1 className="-mt-1 text-xl font-black text-foreground">CODES<span className="text-primary">.</span></h1>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button size="icon" variant="ghost" title="Wallet" aria-label="Wallet" onClick={() => navigate("/wallet")}>
              <Wallet className="h-5 w-5" />
            </Button>
            <Button size="icon" variant="ghost" title="Publisher studio" aria-label="Publisher studio" onClick={() => navigate("/publisher")}>
              <Users className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
        <section className="relative overflow-hidden border-b border-border px-1 pb-4 pt-2">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-primary"><Sparkles className="h-3.5 w-3.5" /> Community picks</p>
              <h2 className="mt-1 text-2xl font-black leading-tight">Discover. <span className="text-primary">Follow.</span> Unlock.</h2>
              <p className="mt-1 text-sm text-muted-foreground">Betting codes from experts and the community.</p>
            </div>
            <Button onClick={openComposer} className="shrink-0 gap-2">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Create Code</span><span className="sm:hidden">Create</span>
            </Button>
          </div>
        </section>

        <div className="flex items-center gap-2" role="tablist" aria-label="Community feed">
          <Button role="tab" aria-selected={mode === "for-you"} variant={mode === "for-you" ? "default" : "outline"} onClick={() => chooseMode("for-you")} className="flex-1 gap-2">
            <Compass className="h-4 w-4" /> For You
          </Button>
          <Button role="tab" aria-selected={mode === "following"} variant={mode === "following" ? "default" : "outline"} onClick={() => chooseMode("following")} className="flex-1 gap-2">
            <Users className="h-4 w-4" /> Following
          </Button>
          <Button variant="ghost" onClick={() => navigate("/sure-odds")} className="hidden gap-2 sm:flex">
            <ShieldCheck className="h-4 w-4 text-primary" /> Official Odds
          </Button>
        </div>

        {mode === "for-you" ? (
          <section className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary"><Crown className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-foreground">Join the Sporty Codes community</h3>
              <p className="text-xs text-muted-foreground">Follow tipsters · Unlock codes · Earn from your own tips</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/publisher")} className="hidden shrink-0 sm:flex">Publisher tools</Button>
          </section>
        ) : null}

        {isLoading ? <FeedSkeleton /> : null}

        {!isLoading && mode === "following" && !userId ? (
          <Card className="rounded-lg border-border p-8 text-center">
            <Users className="mx-auto h-10 w-10 text-muted-foreground" />
            <h3 className="mt-3 text-lg font-bold">Sign in to see your Following feed</h3>
            <p className="mt-1 text-sm text-muted-foreground">Follow tipsters to see their new codes here.</p>
            <Button className="mt-4" onClick={() => navigate("/auth", { state: { returnTo: "/" } })}>Sign in</Button>
          </Card>
        ) : null}

        {!isLoading && loadError ? (
          <Card className="rounded-lg border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">The feed is temporarily unavailable.</p>
            <Button variant="outline" className="mt-3" onClick={() => void loadPage(true)}>Try again</Button>
          </Card>
        ) : null}

        {!isLoading && !loadError && items.length === 0 && !(mode === "following" && !userId) ? (
          <Card className="rounded-lg border-border p-8 text-center">
            <Compass className="mx-auto h-10 w-10 text-muted-foreground" />
            <h3 className="mt-3 text-lg font-bold">{mode === "following" ? "Your Following feed is quiet" : "No codes to show yet"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{mode === "following" ? "Follow publishers from For You to see their picks here." : "New community codes will appear here after review."}</p>
            {mode === "following" ? <Button variant="outline" className="mt-4" onClick={() => chooseMode("for-you")}>Explore For You</Button> : null}
          </Card>
        ) : null}

        <div className="space-y-4">
          {items.map((item) => <CommunityCodeCard key={`${item.source_type}:${item.id}`} post={item} />)}
        </div>

        {isLoadingMore ? <FeedSkeleton count={1} /> : null}
        {!isLoading && hasMore && items.length > 0 ? <div ref={sentinelRef} className="h-4" aria-hidden="true" /> : null}
        {!isLoading && !hasMore && items.length > 0 ? <p className="py-5 text-center text-xs text-muted-foreground">You’re all caught up.</p> : null}
      </main>
      <BottomNav />
    </div>
  );
};

function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-label="Loading codes">
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="animate-pulse rounded-lg border-border p-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-secondary" />
            <div className="flex-1 space-y-2"><div className="h-3 w-1/3 rounded bg-secondary" /><div className="h-3 w-1/2 rounded bg-secondary" /></div>
          </div>
          <div className="mt-4 h-6 w-2/3 rounded bg-secondary" />
          <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border">
            {Array.from({ length: 6 }, (_, metric) => <div key={metric} className="h-16 bg-card" />)}
          </div>
          <div className="mt-4 h-16 rounded-md bg-secondary" />
        </Card>
      ))}
    </div>
  );
}

export default CommunityFeed;