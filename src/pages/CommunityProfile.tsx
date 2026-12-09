import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { CommunityCodeCard } from "@/components/community/CommunityCodeCard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { CommunityCodeFeedItem } from "@/lib/communityTypes";
import { ArrowLeft, ArrowUpRight, BadgeCheck, ShieldCheck, ShieldX, Users } from "lucide-react";

interface ProfilePost {
  id: string;
  title: string;
  caption: string | null;
  platform_id: string;
  platform_name: string;
  logo_path: string | null;
  total_odds: number;
  stake_amount: number;
  potential_return: number;
  unlock_price: number;
  confidence_estimate: number;
  activation_at: string;
  expires_at: string;
  match_count: number;
  status: string;
  purchase_count: number;
  created_at: string;
}

interface PublicPublisherProfile {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  followers_count: number;
  trust_count: number;
  untrust_count: number;
  settled_count: number;
  won_count: number;
  accuracy_percent: number | null;
  current_vote: "trust" | "untrust" | null;
  is_following: boolean;
  posts: ProfilePost[];
}

const CommunityProfile = () => {
  const { userId: publisherId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<PublicPublisherProfile | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (user && active) {
        setViewerId(user.id);
        const { data: purchases } = await supabase.from("community_code_purchases").select("post_id").eq("buyer_id", user.id).eq("status", "completed");
        if (purchases && active) setUnlockedIds(new Set(purchases.map((purchase) => purchase.post_id)));
      }
      if (!publisherId) {
        if (active) setIsLoading(false);
        return;
      }
      const { data, error } = await supabase.rpc("get_community_profile_summary", { _publisher_id: publisherId });
      if (error) toast.error("Publisher profile could not be loaded");
      if (active) {
        setProfile(data as unknown as PublicPublisherProfile | null);
        setIsLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [publisherId]);

  const changeFollow = async () => {
    if (!publisherId) return;
    if (!viewerId) {
      navigate("/auth", { state: { returnTo: `/tipster/${publisherId}` } });
      return;
    }
    setIsBusy(true);
    const { data, error } = await supabase.rpc("toggle_community_follow", { _publisher_id: publisherId });
    if (error) toast.error(error.message || "Follow could not be updated");
    else {
      const result = data as { following?: boolean };
      setProfile((current) => current ? { ...current, is_following: Boolean(result.following), followers_count: current.followers_count + (result.following ? 1 : -1) } : current);
    }
    setIsBusy(false);
  };

  const changeVote = async (voteType: "trust" | "untrust") => {
    if (!publisherId) return;
    if (!viewerId) {
      navigate("/auth", { state: { returnTo: `/tipster/${publisherId}` } });
      return;
    }
    setIsBusy(true);
    const { data, error } = await supabase.rpc("vote_community_publisher", { _publisher_id: publisherId, _vote_type: voteType });
    if (error) toast.error(error.message || "Vote could not be updated");
    else if (data) {
      const result = data as { vote_type?: "trust" | "untrust" | null; trust_count?: number; untrust_count?: number };
      setProfile((current) => current ? { ...current, current_vote: result.vote_type || null, trust_count: Number(result.trust_count || 0), untrust_count: Number(result.untrust_count || 0) } : current);
    }
    setIsBusy(false);
  };

  if (isLoading) {
    return <div className="min-h-screen bg-background pb-24"><div className="mx-auto max-w-3xl space-y-3 p-4"><div className="h-28 animate-pulse rounded-lg bg-secondary" /><div className="h-44 animate-pulse rounded-lg bg-secondary" /></div><BottomNav /></div>;
  }

  if (!profile) {
    return <div className="min-h-screen bg-background pb-24"><main className="mx-auto max-w-3xl p-4"><Card className="rounded-lg border-border p-8 text-center"><h1 className="font-bold">Publisher not found</h1><Button className="mt-4" onClick={() => navigate("/")}>Back to codes</Button></Card></main><BottomNav /></div>;
  }

  const feedItems = profile.posts.map((post): CommunityCodeFeedItem => ({
    id: post.id,
    source_type: "community",
    title: post.title,
    caption: post.caption,
    publisher: {
      id: profile.id,
      display_name: profile.display_name,
      username: profile.username,
      avatar_url: profile.avatar_url,
      followers_count: profile.followers_count,
      trust_count: profile.trust_count,
      untrust_count: profile.untrust_count,
      settled_count: profile.settled_count,
      won_count: profile.won_count,
    },
    platform: { id: post.platform_id, slug: "", display_name: post.platform_name, logo_path: post.logo_path },
    total_odds: post.total_odds,
    stake_amount: post.stake_amount,
    potential_return: post.potential_return,
    unlock_price: post.unlock_price,
    confidence_estimate: post.confidence_estimate,
    activation_at: post.activation_at,
    expires_at: post.expires_at,
    match_count: post.match_count,
    status: post.status === "published" && new Date(post.expires_at).getTime() <= Date.now() ? "expired" : post.status,
    purchase_count: post.purchase_count,
    trust_count: profile.trust_count,
    untrust_count: profile.untrust_count,
    comment_count: 0,
    is_following: profile.is_following,
    current_vote: profile.current_vote,
    has_unlocked: unlockedIds.has(post.id),
    created_at: post.created_at,
  }));

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur"><div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3"><Button size="icon" variant="ghost" title="Back" aria-label="Back" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button><h1 className="font-black">Tipster profile</h1></div></header>
      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
        <Card className="rounded-lg border-border p-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 shrink-0"><AvatarImage src={profile.avatar_url || ""} /><AvatarFallback>{profile.display_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
            <div className="min-w-0 flex-1"><h2 className="break-words text-xl font-black">{profile.display_name}</h2><p className="text-sm text-muted-foreground">@{profile.username || "tipster"}</p>{profile.bio ? <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{profile.bio}</p> : null}</div>
            {viewerId === profile.id ? <Button variant="outline" onClick={() => navigate("/publisher")}>Publisher tools</Button> : <Button variant={profile.is_following ? "secondary" : "outline"} disabled={isBusy} onClick={() => void changeFollow()} className="gap-2"><Users className="h-4 w-4" />{profile.is_following ? "Following" : "Follow"}</Button>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <ProfileStat label="Followers" value={profile.followers_count} icon={<Users className="h-4 w-4" />} />
            <ProfileStat label="Trust" value={profile.trust_count} icon={<ShieldCheck className="h-4 w-4" />} />
            <ProfileStat label="Untrust" value={profile.untrust_count} icon={<ShieldX className="h-4 w-4" />} />
            <ProfileStat label="Reviewed results" value={profile.settled_count} icon={<BadgeCheck className="h-4 w-4" />} />
          </div>
          {profile.settled_count > 0 ? <p className="mt-3 text-xs text-muted-foreground">Administrator-reviewed outcomes: {profile.won_count} wins from {profile.settled_count} settled codes{profile.accuracy_percent === null ? "" : ` · ${profile.accuracy_percent}%`}</p> : <p className="mt-3 text-xs text-muted-foreground">No administrator-reviewed results yet. Trust totals are community feedback, not verification.</p>}
          {viewerId && viewerId !== profile.id ? <div className="mt-4 flex gap-2 border-t border-border pt-3"><Button size="sm" variant={profile.current_vote === "trust" ? "default" : "outline"} disabled={isBusy} onClick={() => void changeVote("trust")}>Trust</Button><Button size="sm" variant={profile.current_vote === "untrust" ? "destructive" : "outline"} disabled={isBusy} onClick={() => void changeVote("untrust")}>Untrust</Button></div> : null}
          {!viewerId ? <div className="mt-4 flex gap-2 border-t border-border pt-3"><Button size="sm" variant="outline" onClick={() => void changeVote("trust")}>Trust</Button><Button size="sm" variant="outline" onClick={() => void changeVote("untrust")}>Untrust</Button></div> : null}
        </Card>
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-black">Community codes</h2><Badge variant="outline">{profile.posts.length}</Badge></div>
        {feedItems.map((item) => <CommunityCodeCard key={item.id} post={item} />)}
        {feedItems.length === 0 ? <Card className="rounded-lg border-border p-8 text-center"><p className="font-semibold">No published codes yet.</p><p className="mt-1 text-sm text-muted-foreground">Approved codes will appear here.</p><Button variant="ghost" className="mt-3 gap-1" onClick={() => navigate("/")}>Explore codes <ArrowUpRight className="h-4 w-4" /></Button></Card> : null}
      </main>
      <BottomNav />
    </div>
  );
};

function ProfileStat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className="flex items-center gap-2 rounded-md border border-border bg-secondary/50 p-2"><span className="text-muted-foreground">{icon}</span><div><p className="text-xs text-muted-foreground">{label}</p><p className="font-bold">{Number(value || 0).toLocaleString()}</p></div></div>;
}

export default CommunityProfile;