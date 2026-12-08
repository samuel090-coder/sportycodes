import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { calculatePotentialProfit } from "@/lib/communityCodeMath";
import { CommunityCodeFeedItem, CommunityCodeSelection, CommunityUnlockedCode } from "@/lib/communityTypes";
import { promptDeposit } from "@/lib/insufficientFunds";
import {
  CalendarClock,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Copy,
  Eye,
  Flag,
  HeartHandshake,
  LockKeyhole,
  MessageCircle,
  Share2,
  ShieldAlert,
  TicketCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";

interface CommunityCodeCardProps {
  post: CommunityCodeFeedItem;
}

interface CommunityComment {
  id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  profile?: { display_name: string | null; username: string | null; avatar_url: string | null };
}

const money = (value: number | string | null | undefined) => `₦${Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

const dateTime = (value: string | null) => {
  if (!value) return "Schedule pending";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Schedule pending" : date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
};

const initials = (value: string) => value.trim().slice(0, 2).toUpperCase() || "SC";

export function CommunityCodeCard({ post }: CommunityCodeCardProps) {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<CommunityUnlockedCode | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [voteBusy, setVoteBusy] = useState(false);
  const [following, setFollowing] = useState(Boolean(post.is_following));
  const [vote, setVote] = useState<"trust" | "untrust" | null>(post.current_vote || null);
  const [trustCount, setTrustCount] = useState(post.trust_count || 0);
  const [untrustCount, setUntrustCount] = useState(post.untrust_count || 0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(null);
  const [commentBusy, setCommentBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const isCommunityPost = post.source_type === "community";
  const isClosed = ["expired", "settled", "archived", "rejected", "suspended"].includes(post.status);
  const potentialProfit = useMemo(
    () => calculatePotentialProfit(Number(post.stake_amount || 0), Number(post.total_odds || 0)),
    [post.stake_amount, post.total_odds],
  );

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUserId(data.session?.user.id || null);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id || null);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLogoUrl(null);
    if (post.platform.logo_path) {
      supabase.storage
        .from("sportycodes-betting-platform-logos")
        .createSignedUrl(post.platform.logo_path, 3600)
        .then(({ data }) => {
          if (active && data?.signedUrl) setLogoUrl(data.signedUrl);
        });
    }
    return () => {
      active = false;
    };
  }, [post.platform.logo_path]);

  useEffect(() => {
    if (!isCommunityPost || !post.has_unlocked || !userId || unlocked) return;
    supabase.rpc("get_community_code_content", { _post_id: post.id }).then(({ data }) => {
      if (data) setUnlocked(data as unknown as CommunityUnlockedCode);
    });
  }, [isCommunityPost, post.has_unlocked, post.id, userId, unlocked]);

  useEffect(() => {
    setFollowing(Boolean(post.is_following));
    setVote(post.current_vote || null);
    setTrustCount(post.trust_count || 0);
    setUntrustCount(post.untrust_count || 0);
  }, [post.id, post.is_following, post.current_vote, post.trust_count, post.untrust_count]);

  useEffect(() => {
    if (commentsOpen && isCommunityPost) void loadComments();
  }, [commentsOpen, post.id]);

  const loadComments = async () => {
    const { data, error } = await supabase
      .from("community_code_comments")
      .select("id,user_id,parent_id,content,created_at")
      .eq("post_id", post.id)
      .eq("status", "visible")
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) {
      toast.error("Comments could not be loaded");
      return;
    }
    const userIds = [...new Set((data || []).map((comment) => comment.user_id))];
    const profileResult = userIds.length
      ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", userIds)
      : { data: [] };
    const profileMap = new Map((profileResult.data || []).map((profile) => [profile.id, profile]));
    setComments((data || []).map((comment) => ({
      ...comment,
      profile: profileMap.get(comment.user_id),
    })));
  };

  const requireSignIn = () => {
    if (userId) return true;
    navigate("/auth", { state: { returnTo: `${window.location.pathname}${window.location.search}${window.location.hash}` } });
    return false;
  };

  const toggleFollow = async () => {
    if (!isCommunityPost || !post.publisher.id || !requireSignIn()) return;
    setFollowBusy(true);
    const { data, error } = await supabase.rpc("toggle_community_follow", { _publisher_id: post.publisher.id });
    if (error) toast.error(error.message || "Follow could not be updated");
    else {
      const result = data as { following?: boolean } | null;
      setFollowing(Boolean(result?.following));
    }
    setFollowBusy(false);
  };

  const castVote = async (voteType: "trust" | "untrust") => {
    if (!isCommunityPost || !post.publisher.id || !requireSignIn()) return;
    setVoteBusy(true);
    const { data, error } = await supabase.rpc("vote_community_publisher", { _publisher_id: post.publisher.id, _vote_type: voteType });
    if (error) {
      toast.error(error.message || "Your vote could not be saved");
    } else if (data) {
      const result = data as { vote_type?: "trust" | "untrust" | null; trust_count?: number; untrust_count?: number };
      setVote(result.vote_type || null);
      setTrustCount(Number(result.trust_count || 0));
      setUntrustCount(Number(result.untrust_count || 0));
      if (Number(result.untrust_count || 0) >= 1000) toast.info("This publisher has reached the review threshold");
    }
    setVoteBusy(false);
  };

  const unlockCode = async () => {
    if (isCommunityPost && isClosed) {
      toast.info("This code is no longer available for new purchases");
      return;
    }
    if (!isCommunityPost) {
      navigate("/sure-odds");
      return;
    }
    if (!requireSignIn()) return;
    setUnlocking(true);
    const requestId = crypto.randomUUID();
    const { error: purchaseError } = await supabase.rpc("purchase_community_code", {
      _post_id: post.id,
      _request_id: requestId,
    });
    if (purchaseError) {
      const message = purchaseError.message || "Purchase could not be completed";
      if (message.toLowerCase().includes("insufficient")) {
        promptDeposit({ needed: Number(post.unlock_price), context: "Add funds to unlock this community code." });
      } else {
        toast.error(message);
      }
      setUnlocking(false);
      return;
    }
    const { data, error } = await supabase.rpc("get_community_code_content", { _post_id: post.id });
    if (error || !data) {
      toast.error(error?.message || "Purchase complete, but code details could not be loaded");
    } else {
      setUnlocked(data as unknown as CommunityUnlockedCode);
      toast.success("Code unlocked");
    }
    setUnlocking(false);
  };

  const sharePost = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.hash = `code-${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: post.title, text: "SPORTY CODES community pick", url: shareUrl.toString() });
      else {
        await navigator.clipboard.writeText(shareUrl.toString());
        toast.success("Link copied");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") toast.error("Share link could not be copied");
    }
  };

  const submitComment = async () => {
    if (!requireSignIn()) return;
    if (!commentText.trim()) return;
    setCommentBusy(true);
    const { error } = await supabase.rpc("create_community_code_comment", {
      _post_id: post.id,
      _content: commentText.trim(),
      _parent_id: replyTo?.id || null,
    });
    if (error) toast.error(error.message || "Comment could not be posted");
    else {
      setCommentText("");
      setReplyTo(null);
      await loadComments();
    }
    setCommentBusy(false);
  };

  const submitReport = async () => {
    if (!requireSignIn()) return;
    setReportBusy(true);
    const { error } = await supabase.rpc("report_community_code", {
      _post_id: post.id,
      _reason: reportReason.trim(),
      _details: reportDetails.trim() || null,
    });
    if (error) toast.error(error.message || "Report could not be sent");
    else {
      toast.success("Report sent to moderation");
      setReportOpen(false);
      setReportReason("");
      setReportDetails("");
    }
    setReportBusy(false);
  };

  const publisherRoute = post.publisher.id ? `/tipster/${post.publisher.id}` : "/sure-odds";
  const supportingImageUrl = post.supporting_image_path
    ? supabase.storage.from("shorts-media").getPublicUrl(post.supporting_image_path).data.publicUrl
    : null;
  const confidence = post.confidence_estimate === null || post.confidence_estimate === undefined
    ? "Not listed"
    : `${post.confidence_estimate}${typeof post.confidence_estimate === "number" || /^\d+$/.test(String(post.confidence_estimate)) ? "% · self-estimate" : ""}`;
  const timeLabel = post.status === "upcoming" ? "Starts" : "Active since";

  return (
    <Card id={`code-${post.id}`} className="overflow-hidden rounded-lg border-border/80 bg-card shadow-card">
      <div className="flex items-center gap-3 border-b border-border/70 p-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`View ${post.publisher.display_name} profile`}
          title={`View ${post.publisher.display_name} profile`}
          onClick={() => post.publisher.id && navigate(publisherRoute)}
          className="h-12 w-12 shrink-0 rounded-full p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="h-12 w-12">
            <AvatarImage src={post.publisher.avatar_url || ""} />
            <AvatarFallback>{initials(post.publisher.display_name)}</AvatarFallback>
          </Avatar>
        </Button>
        <div className="min-w-0 flex-1">
          <Button type="button" variant="link" size="sm" onClick={() => post.publisher.id && navigate(publisherRoute)} className="h-auto max-w-full justify-start truncate p-0 text-left font-bold text-foreground hover:text-primary">
            {post.publisher.display_name}
          </Button>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{post.source_type === "admin" ? "Official pick" : `@${post.publisher.username || "tipster"}`}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(post.created_at || post.activation_at || Date.now()).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
        </div>
        {isCommunityPost ? (
          <Button size="sm" variant={following ? "secondary" : "outline"} disabled={followBusy} onClick={toggleFollow} className="shrink-0 gap-1.5">
            {following ? <Check className="h-4 w-4" /> : <Users className="h-4 w-4" />}
            {following ? "Following" : "Follow"}
          </Button>
        ) : (
          <Badge variant="outline" className="shrink-0 border-primary/40 text-primary">SPORTY CODES</Badge>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary">
            {logoUrl ? <img src={logoUrl} alt={`${post.platform.display_name} logo`} className="h-full w-full object-contain" /> : <span className="px-1 text-center text-xs font-bold text-foreground">{initials(post.platform.display_name)}</span>}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black leading-tight text-foreground">{post.platform.display_name}</h2>
              <Badge variant="secondary" className="text-[11px]">{post.match_count} {post.match_count === 1 ? "match" : "matches"}</Badge>
              <Badge variant={post.status === "upcoming" ? "outline" : "default"} className="text-[11px] capitalize">{post.status}</Badge>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.title}{post.caption ? ` · ${post.caption}` : ""}</p>
            {post.source_type === "community" && post.publisher.settled_count ? (
              <p className="mt-1 text-xs text-muted-foreground">Moderator-reviewed results: {post.publisher.won_count}/{post.publisher.settled_count} won</p>
            ) : null}
          </div>
          <div className="shrink-0 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-2 text-center">
            <TrendingUp className="mx-auto h-4 w-4 text-primary" />
            <p className="mt-1 text-sm font-bold text-foreground">{confidence}</p>
          </div>
        </div>

        {supportingImageUrl ? <img src={supportingImageUrl} alt="Publisher's supporting betting image" className="max-h-72 w-full rounded-lg border border-border object-cover" /> : null}

        <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-border sm:grid-cols-3">
          <Metric label="Total odds" value={Number(post.total_odds || 0).toLocaleString("en-NG", { maximumFractionDigits: 4 })} icon={<TrendingUp className="h-5 w-5" />} />
          <Metric label="Stake amount" value={money(post.stake_amount)} icon={<Wallet className="h-5 w-5" />} />
          <Metric label="Potential return" value={money(post.potential_return)} emphasis icon={<CircleDollarSign className="h-5 w-5" />} />
          <Metric label="Unlock price" value={money(post.unlock_price)} emphasis icon={<LockKeyhole className="h-5 w-5" />} />
          <Metric label={timeLabel} value={dateTime(post.activation_at)} icon={<CalendarClock className="h-5 w-5" />} />
          <Metric label="Buyers" value={`${Number(post.purchase_count || 0).toLocaleString()} people`} icon={<Users className="h-5 w-5" />} />
        </div>
        <p className="text-right text-xs text-muted-foreground">Potential profit: {money(potentialProfit)} · before bookmaker terms</p>

        {unlocked ? (
          <section className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-4" aria-label="Unlocked code details">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground"><TicketCheck className="h-5 w-5 text-primary" /> Booking code</div>
              <Badge variant="outline">Version {unlocked.version_number}</Badge>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-3">
              <code className="min-w-0 flex-1 break-all font-mono text-lg font-bold text-primary">{unlocked.booking_code}</code>
              <Button size="icon" variant="outline" aria-label="Copy booking code" title="Copy booking code" onClick={() => { void navigator.clipboard.writeText(unlocked.booking_code); toast.success("Code copied"); }}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            {unlocked.newer_version_available ? <p className="text-xs text-primary">An updated version is available; your purchase now shows the latest approved version.</p> : null}
            <div className="space-y-2">
              {unlocked.selections.map((selection, index) => <SelectionRow key={`${index}-${selection.home_team}`} selection={selection} index={index} />)}
            </div>
          </section>
        ) : (
          <section className="flex flex-col items-center gap-3 rounded-lg border border-border bg-secondary/60 px-4 py-5 text-center sm:flex-row sm:text-left">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-foreground">Betting selections are locked</p>
              <p className="mt-1 text-sm text-muted-foreground">Unlock to see the matches, markets, picks, and booking code.</p>
            </div>
            <Button onClick={unlockCode} disabled={unlocking || isClosed} className="w-full shrink-0 gap-2 sm:w-auto">
              {unlocking ? <Clock3 className="h-4 w-4 animate-pulse" /> : <LockKeyhole className="h-4 w-4" />}
              {post.source_type === "admin" ? "Open Official Odds" : isClosed ? "Code Closed" : unlocking ? "Unlocking…" : `Unlock for ${money(post.unlock_price)}`}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </section>
        )}

        {isCommunityPost ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={vote === "trust" ? "default" : "ghost"} disabled={voteBusy} onClick={() => void castVote("trust")} className="gap-1.5 text-bet-success">
                <HeartHandshake className="h-4 w-4" /> {trustCount.toLocaleString()} Trust
              </Button>
              <Button size="sm" variant={vote === "untrust" ? "destructive" : "ghost"} disabled={voteBusy} onClick={() => void castVote("untrust")} className="gap-1.5">
                <ShieldAlert className="h-4 w-4" /> {untrustCount.toLocaleString()} Untrust
              </Button>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setCommentsOpen(true)} className="gap-1.5">
                <MessageCircle className="h-4 w-4" /> {Number(post.comment_count || 0).toLocaleString()} Comments
              </Button>
              <Button size="icon" variant="ghost" aria-label="Share code" title="Share code" onClick={() => void sharePost()}>
                <Share2 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Report code" title="Report code" onClick={() => setReportOpen(true)}>
                <Flag className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end border-t border-border pt-3">
            <Button size="sm" variant="ghost" onClick={() => navigate("/sure-odds")} className="gap-1.5">
              <Eye className="h-4 w-4" /> Official Odds <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Code discussion</DialogTitle>
            <DialogDescription>Keep comments focused on the match and selections.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {replyTo ? (
              <div className="flex items-center justify-between rounded-md bg-secondary px-3 py-2 text-xs text-muted-foreground">
                <span>Replying to {replyTo.profile?.display_name || "member"}</span>
                <Button size="icon" variant="ghost" aria-label="Cancel reply" onClick={() => setReplyTo(null)}><X className="h-4 w-4" /></Button>
              </div>
            ) : null}
            <Textarea value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a comment…" maxLength={1000} rows={3} />
            <Button onClick={submitComment} disabled={commentBusy || !commentText.trim()} className="w-full">{commentBusy ? "Posting…" : "Post comment"}</Button>
          </div>
          <div className="space-y-3 border-t border-border pt-3">
            {comments.map((comment) => (
              <div key={comment.id} className={`flex gap-2 ${comment.parent_id ? "ml-8" : ""}`}>
                <Avatar className="h-8 w-8 shrink-0"><AvatarImage src={comment.profile?.avatar_url || ""} /><AvatarFallback>{initials(comment.profile?.display_name || "Member")}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1 rounded-md bg-secondary px-3 py-2">
                  <p className="text-xs font-semibold text-foreground">{comment.profile?.display_name || comment.profile?.username || "Member"}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{comment.content}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{new Date(comment.created_at).toLocaleString("en-NG", { dateStyle: "short", timeStyle: "short" })}</span>
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setReplyTo(comment)}>Reply</Button>
                  </div>
                </div>
              </div>
            ))}
            {comments.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">No comments yet.</p> : null}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this code</DialogTitle>
            <DialogDescription>Reports are reviewed by the SPORTY CODES moderation team.</DialogDescription>
          </DialogHeader>
          <Input value={reportReason} onChange={(event) => setReportReason(event.target.value)} placeholder="Reason for report" maxLength={120} />
          <Textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} placeholder="Add details (optional)" maxLength={1000} />
          <Button onClick={submitReport} disabled={reportBusy || reportReason.trim().length < 3}>{reportBusy ? "Sending…" : "Send report"}</Button>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Metric({ label, value, icon, emphasis = false }: { label: string; value: string; icon: ReactNode; emphasis?: boolean }) {
  return (
    <div className="flex min-h-20 items-center gap-2 border-b border-r border-border p-3 last:border-r-0 sm:min-h-24">
      <span className={emphasis ? "shrink-0 text-primary" : "shrink-0 text-muted-foreground"}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
        <p className={`mt-1 break-words text-sm font-bold leading-tight ${emphasis ? "text-primary" : "text-foreground"}`}>{value}</p>
      </div>
    </div>
  );
}

function SelectionRow({ selection, index }: { selection: CommunityCodeSelection; index: number }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-foreground">{index + 1}. {selection.home_team} vs {selection.away_team}</p>
        <Badge variant="secondary">{Number(selection.odds).toLocaleString("en-NG", { maximumFractionDigits: 2 })}</Badge>
      </div>
      {selection.competition ? <p className="mt-1 text-xs text-muted-foreground">{selection.competition}</p> : null}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{selection.market}</span>
        <span className="font-semibold text-primary">{selection.pick}</span>
      </div>
      {selection.kickoff ? <p className="mt-1 text-xs text-muted-foreground">Kickoff: {dateTime(selection.kickoff)}</p> : null}
    </div>
  );
}