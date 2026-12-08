import { ChangeEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { CommunityCodeSelection } from "@/lib/communityTypes";
import { Check, CircleDollarSign, FileCheck2, Flag, Gavel, ImagePlus, Loader2, ShieldAlert, Store, X } from "lucide-react";

type SectionTab = "queue" | "codes" | "reports" | "appeals" | "platforms";

interface PlatformRow {
  id: string;
  slug: string;
  display_name: string;
  logo_path: string | null;
  is_active: boolean;
  logo_url?: string;
}

interface QueueItem {
  post_id: string;
  title: string;
  status: string;
  publisher_id: string;
  publisher_name: string;
  publisher_avatar: string | null;
  platform_id: string;
  platform_name: string;
  unlock_price: number;
  created_at: string;
  current_version: number;
  pending_version: number | null;
  report_count: number;
}

interface ModerationDetail {
  post_id: string;
  publisher_id: string;
  title: string;
  version_number: number;
  booking_code: string;
  selections: CommunityCodeSelection[];
  match_details: CommunityCodeSelection[];
  change_reason: string | null;
  public_snapshot: Record<string, unknown>;
  created_at: string;
}

interface ReportRow {
  id: string;
  post_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

interface AppealRow {
  id: string;
  publisher_id: string;
  restriction_id: string;
  appeal_text: string;
  created_at: string;
  publisher_name?: string;
  publisher_avatar?: string | null;
}

interface ActiveCode {
  id: string;
  publisher_id: string;
  title: string;
  status: string;
  unlock_price: number;
  expires_at: string;
  created_at: string;
  settlement_result: string | null;
}

const money = (value: number | string | null | undefined) => `₦${Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

export function CommunityModerationSection() {
  const [tab, setTab] = useState<SectionTab>("queue");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [activeCodes, setActiveCodes] = useState<ActiveCode[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [appeals, setAppeals] = useState<AppealRow[]>([]);
  const [platforms, setPlatforms] = useState<PlatformRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [platformName, setPlatformName] = useState("");
  const [savingPlatform, setSavingPlatform] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<ModerationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [moderationReason, setModerationReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [settleDialog, setSettleDialog] = useState<ActiveCode | null>(null);
  const [settlementResult, setSettlementResult] = useState<"won" | "lost" | "void">("won");

  const loadData = async () => {
    setLoading(true);
    const [queueResult, reportsResult, appealsResult, activeResult, platformsResult] = await Promise.all([
      supabase.rpc("get_community_moderation_queue"),
      supabase.from("community_code_reports").select("id,post_id,reporter_id,reason,details,created_at").eq("status", "pending").order("created_at", { ascending: true }),
      supabase.from("community_restriction_appeals").select("id,publisher_id,restriction_id,appeal_text,created_at").eq("status", "pending").order("created_at", { ascending: true }),
      supabase.from("community_code_posts").select("id,publisher_id,title,status,unlock_price,expires_at,created_at,settlement_result").eq("status", "published").order("created_at", { ascending: false }).limit(100),
      supabase.from("betting_platforms").select("id,slug,display_name,logo_path,is_active").order("display_name"),
    ]);
    if (queueResult.error) toast.error("Moderation queue could not be loaded");
    if (reportsResult.error || appealsResult.error || activeResult.error || platformsResult.error) toast.error("Some moderation records could not be loaded");
    setQueue((queueResult.data || []) as unknown as QueueItem[]);
    setReports((reportsResult.data || []) as ReportRow[]);
    setActiveCodes((activeResult.data || []) as ActiveCode[]);
    setPlatforms((platformsResult.data || []) as PlatformRow[]);
    const appealRows = (appealsResult.data || []) as AppealRow[];
    const publisherIds = [...new Set(appealRows.map((appeal) => appeal.publisher_id))];
    const profiles = publisherIds.length ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", publisherIds) : { data: [] };
    const profileMap = new Map((profiles.data || []).map((profile) => [profile.id, profile]));
    setAppeals(appealRows.map((appeal) => ({
      ...appeal,
      publisher_name: profileMap.get(appeal.publisher_id)?.display_name || profileMap.get(appeal.publisher_id)?.username || "Publisher",
      publisher_avatar: profileMap.get(appeal.publisher_id)?.avatar_url || null,
    })));
    setLoading(false);
  };

  useEffect(() => { void loadData(); }, []);

  const createPlatform = async () => {
    const displayName = platformName.trim();
    if (displayName.length < 2) return;
    const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setSavingPlatform(true);
    const { error } = await supabase.from("betting_platforms").insert({ slug, display_name: displayName, is_active: false });
    if (error) toast.error(error.message || "Platform could not be added");
    else {
      toast.success("Platform added. Upload its approved logo before enabling it.");
      setPlatformName("");
      await loadData();
    }
    setSavingPlatform(false);
  };

  const uploadPlatformLogo = async (platform: PlatformRow, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1024 * 1024) {
      toast.error("Choose an image under 1 MB");
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `approved/${platform.slug}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("sportycodes-betting-platform-logos").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });
    if (uploadError) {
      toast.error(uploadError.message || "Logo upload failed");
      return;
    }
    const { error: updateError } = await supabase.from("betting_platforms").update({ logo_path: path, is_active: true }).eq("id", platform.id);
    if (updateError) toast.error(updateError.message || "Logo uploaded but platform could not be enabled");
    else toast.success("Logo saved and platform enabled");
    await loadData();
  };

  const togglePlatform = async (platform: PlatformRow) => {
    if (!platform.is_active && !platform.logo_path) {
      toast.error("Upload an approved logo before enabling this platform");
      return;
    }
    const { error } = await supabase.from("betting_platforms").update({ is_active: !platform.is_active }).eq("id", platform.id);
    if (error) toast.error(error.message || "Platform status could not be changed");
    else await loadData();
  };

  const openDetail = async (postId: string) => {
    setDetailLoading(true);
    const { data, error } = await supabase.rpc("get_community_moderation_detail", { _post_id: postId });
    if (error || !data) toast.error(error?.message || "Protected review details could not be loaded");
    else setSelectedDetail(data as unknown as ModerationDetail);
    setDetailLoading(false);
  };

  const moderate = async (postId: string, decision: string, result?: "won" | "lost" | "void") => {
    setIsSubmitting(true);
    const { error } = await supabase.rpc("moderate_community_code", {
      _post_id: postId,
      _decision: decision,
      _reason: moderationReason.trim() || null,
      _settlement_result: result || null,
    });
    if (error) toast.error(error.message || "Moderation action could not be saved");
    else {
      toast.success(`Code ${decision === "approve" ? "approved" : decision === "settle" ? "settled" : decision === "reject" ? "rejected" : decision === "suspend" ? "suspended" : decision}`);
      setSelectedDetail(null);
      setSettleDialog(null);
      setModerationReason("");
      await loadData();
    }
    setIsSubmitting(false);
  };

  const decideReport = async (reportId: string, decision: "reviewed" | "dismissed" | "actioned") => {
    const { error } = await supabase.rpc("review_community_code_report", { _report_id: reportId, _decision: decision });
    if (error) toast.error(error.message || "Report could not be updated");
    else {
      toast.success("Report reviewed");
      await loadData();
    }
  };

  const decideAppeal = async (appealId: string, decision: "reinstate" | "uphold") => {
    const { error } = await supabase.rpc("review_community_restriction_appeal", { _appeal_id: appealId, _decision: decision, _review_note: moderationReason.trim() || null });
    if (error) toast.error(error.message || "Appeal could not be resolved");
    else {
      toast.success(decision === "reinstate" ? "Publishing access restored" : "Restriction upheld");
      setModerationReason("");
      await loadData();
    }
  };

  const tabs: { value: SectionTab; label: string; icon: typeof FileCheck2; count?: number }[] = [
    { value: "queue", label: "Review queue", icon: FileCheck2, count: queue.length },
    { value: "codes", label: "Published codes", icon: Gavel, count: activeCodes.length },
    { value: "reports", label: "Reports", icon: Flag, count: reports.length },
    { value: "appeals", label: "Appeals", icon: ShieldAlert, count: appeals.length },
    { value: "platforms", label: "Platforms", icon: Store, count: platforms.length },
  ];

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-black text-foreground">Community codes</h1><p className="mt-1 text-sm text-muted-foreground">Review code versions, platform logos, user reports, and publisher appeals.</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {tabs.map(({ value, label, icon: Icon, count }) => <Button key={value} variant={tab === value ? "default" : "outline"} onClick={() => setTab(value)} className="h-auto min-h-11 justify-between gap-2 px-3 py-2"><span className="flex items-center gap-2"><Icon className="h-4 w-4" /><span className="text-xs sm:text-sm">{label}</span></span><Badge variant="secondary">{count}</Badge></Button>)}
      </div>

      {loading ? <Card className="h-48 animate-pulse rounded-lg border-border bg-secondary/40" /> : null}

      {!loading && tab === "queue" ? (
        <div className="space-y-3">
          {queue.map((item) => <Card key={item.post_id} className="flex flex-col gap-3 rounded-lg border-border p-4 sm:flex-row sm:items-center">
            <Avatar className="h-10 w-10"><AvatarImage src={item.publisher_avatar || ""} /><AvatarFallback>{item.publisher_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{item.title}</h2><Badge variant="outline">v{item.pending_version || item.current_version}</Badge></div><p className="text-sm text-muted-foreground">{item.publisher_name} · {item.platform_name} · {money(item.unlock_price)}</p><p className="text-xs text-muted-foreground">{item.report_count} pending reports · {new Date(item.created_at).toLocaleString("en-NG")}</p></div>
            <Button onClick={() => void openDetail(item.post_id)} disabled={detailLoading} className="gap-2"><EyeIcon /> Review protected details</Button>
          </Card>)}
          {queue.length === 0 ? <EmptyPanel title="Queue is clear" text="New codes and revisions awaiting review will appear here." /> : null}
        </div>
      ) : null}

      {!loading && tab === "codes" ? (
        <div className="space-y-3">
          {activeCodes.map((code) => <Card key={code.id} className="flex flex-col gap-3 rounded-lg border-border p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{code.title}</h2><Badge variant="outline">Published</Badge></div><p className="text-xs text-muted-foreground">Unlock {money(code.unlock_price)} · Expires {new Date(code.expires_at).toLocaleString("en-NG")}</p></div>
            <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => void openDetail(code.id)}>Inspect</Button><Button size="sm" variant="destructive" onClick={() => void moderate(code.id,"suspend")}>Suspend</Button><Button size="sm" variant="outline" onClick={() => { setSettleDialog(code); setSettlementResult("won"); }}>Settle result</Button></div>
          </Card>)}
          {activeCodes.length === 0 ? <EmptyPanel title="No published codes" text="Currently active marketplace codes will appear here." /> : null}
        </div>
      ) : null}

      {!loading && tab === "reports" ? (
        <div className="space-y-3">
          {reports.map((report) => <Card key={report.id} className="space-y-3 rounded-lg border-border p-4"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold">{report.reason}</h2><p className="text-xs text-muted-foreground">Code {report.post_id} · {new Date(report.created_at).toLocaleString("en-NG")}</p></div><Badge variant="outline">Pending</Badge></div>{report.details ? <p className="whitespace-pre-wrap text-sm text-muted-foreground">{report.details}</p> : null}<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => void openDetail(report.post_id)}>Inspect code</Button><Button size="sm" variant="outline" onClick={() => void decideReport(report.id,"dismissed")}>Dismiss</Button><Button size="sm" onClick={() => void decideReport(report.id,"reviewed")}>Review</Button><Button size="sm" variant="destructive" onClick={() => void decideReport(report.id,"actioned")}>Actioned</Button></div></Card>)}
          {reports.length === 0 ? <EmptyPanel title="No pending reports" text="User reports will appear here for moderator review." /> : null}
        </div>
      ) : null}

      {!loading && tab === "appeals" ? (
        <div className="space-y-3">
          {appeals.map((appeal) => <Card key={appeal.id} className="space-y-3 rounded-lg border-border p-4"><div className="flex items-center gap-3"><Avatar className="h-9 w-9"><AvatarImage src={appeal.publisher_avatar || ""} /><AvatarFallback>{(appeal.publisher_name || "P").slice(0, 1)}</AvatarFallback></Avatar><div><h2 className="font-bold">{appeal.publisher_name}</h2><p className="text-xs text-muted-foreground">{new Date(appeal.created_at).toLocaleString("en-NG")}</p></div></div><p className="whitespace-pre-wrap text-sm text-muted-foreground">{appeal.appeal_text}</p><Textarea value={moderationReason} onChange={(event) => setModerationReason(event.target.value)} maxLength={500} rows={2} placeholder="Optional review note" /><div className="flex gap-2"><Button onClick={() => void decideAppeal(appeal.id,"reinstate")} className="gap-1.5"><Check className="h-4 w-4" /> Reinstate</Button><Button variant="destructive" onClick={() => void decideAppeal(appeal.id,"uphold")} className="gap-1.5"><X className="h-4 w-4" /> Uphold restriction</Button></div></Card>)}
          {appeals.length === 0 ? <EmptyPanel title="No pending appeals" text="Publisher appeals will appear here." /> : null}
        </div>
      ) : null}

      {!loading && tab === "platforms" ? (
        <div className="space-y-4">
          <Card className="space-y-3 rounded-lg border-border p-4"><h2 className="font-bold">Add betting platform</h2><div className="flex gap-2"><Input value={platformName} onChange={(event) => setPlatformName(event.target.value)} maxLength={80} placeholder="Platform name" /><Button onClick={() => void createPlatform()} disabled={savingPlatform || platformName.trim().length < 2}>{savingPlatform ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}</Button></div><p className="text-xs text-muted-foreground">New platforms stay inactive until an administrator uploads an approved logo.</p></Card>
          <div className="space-y-3">
            {platforms.map((platform) => <PlatformCard key={platform.id} platform={platform} onUpload={uploadPlatformLogo} onToggle={togglePlatform} />)}
            {platforms.length === 0 ? <EmptyPanel title="No platforms yet" text="Add approved betting platforms for publishers to select." /> : null}
          </div>
        </div>
      ) : null}

      <Dialog open={Boolean(selectedDetail)} onOpenChange={(open) => { if (!open) { setSelectedDetail(null); setModerationReason(""); } }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Protected code review</DialogTitle><DialogDescription>Only authorized moderators can view this version before publication.</DialogDescription></DialogHeader>
          {selectedDetail ? <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{selectedDetail.title}</h3><p className="text-xs text-muted-foreground">Version {selectedDetail.version_number}</p></div><Badge variant="outline">Submitted {new Date(selectedDetail.created_at).toLocaleString("en-NG")}</Badge></div>
            <div className="rounded-md border border-border bg-secondary p-3"><p className="text-xs text-muted-foreground">Booking code</p><code className="mt-1 block break-all font-mono font-bold text-primary">{selectedDetail.booking_code}</code></div>
            {selectedDetail.change_reason ? <p className="rounded-md border border-border p-3 text-sm">Revision reason: {selectedDetail.change_reason}</p> : null}
            <div className="space-y-2">{selectedDetail.selections.map((selection,index) => <Card key={`${index}-${selection.home_team}`} className="rounded-md border-border p-3"><p className="font-semibold">{selection.home_team} vs {selection.away_team}</p><p className="text-sm text-muted-foreground">{selection.competition} · {selection.market}: {selection.pick} · {selection.odds}</p></Card>)}</div>
            <Textarea value={moderationReason} onChange={(event) => setModerationReason(event.target.value)} maxLength={1000} rows={2} placeholder="Moderator note (optional)" />
            <div className="grid grid-cols-2 gap-2"><Button onClick={() => void moderate(selectedDetail.post_id,"approve")} disabled={isSubmitting} className="gap-2"><Check className="h-4 w-4" /> Approve</Button><Button variant="destructive" onClick={() => void moderate(selectedDetail.post_id,"reject")} disabled={isSubmitting} className="gap-2"><X className="h-4 w-4" /> Reject</Button></div>
          </div> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(settleDialog)} onOpenChange={(open) => { if (!open) setSettleDialog(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Settle verified result</DialogTitle><DialogDescription>This result is shown as administrator-reviewed history on the publisher profile.</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="settlement-result">Result</Label><select id="settlement-result" value={settlementResult} onChange={(event) => setSettlementResult(event.target.value as "won" | "lost" | "void")} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="won">Won</option><option value="lost">Lost</option><option value="void">Void</option></select></div>
          <Button disabled={!settleDialog || isSubmitting} onClick={() => settleDialog && void moderate(settleDialog.id,"settle",settlementResult)} className="gap-2"><CircleDollarSign className="h-4 w-4" /> Save result</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PlatformCard({ platform, onUpload, onToggle }: { platform: PlatformRow; onUpload: (platform: PlatformRow, event: ChangeEvent<HTMLInputElement>) => void; onToggle: (platform: PlatformRow) => void }) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    let active = true;
    if (platform.logo_path) {
      supabase.storage.from("sportycodes-betting-platform-logos").createSignedUrl(platform.logo_path, 3600).then(({ data }) => {
        if (active) setLogoUrl(data?.signedUrl || null);
      });
    }
    return () => { active = false; };
  }, [platform.logo_path]);
  return (
    <Card className="flex flex-wrap items-center gap-3 rounded-lg border-border p-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary">{logoUrl ? <img src={logoUrl} alt={`${platform.display_name} logo`} className="h-full w-full object-contain" /> : <ImagePlus className="h-5 w-5 text-muted-foreground" />}</div>
      <div className="min-w-0 flex-1"><h3 className="font-bold">{platform.display_name}</h3><p className="text-xs text-muted-foreground">{platform.slug} · {platform.logo_path ? "Logo saved" : "Logo required"}</p></div>
      <Badge variant={platform.is_active ? "default" : "outline"}>{platform.is_active ? "Active" : "Inactive"}</Badge>
      <label className="inline-flex cursor-pointer"><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" disabled={uploading} onChange={(event) => { setUploading(true); onUpload(platform,event); window.setTimeout(() => setUploading(false), 1200); }} /><span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input px-3 text-sm font-medium hover:bg-accent">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Logo</span></label>
      <Button size="sm" variant={platform.is_active ? "outline" : "default"} disabled={!platform.logo_path && !platform.is_active} onClick={() => onToggle(platform)}>{platform.is_active ? "Disable" : "Enable"}</Button>
    </Card>
  );
}

function EmptyPanel({ title, text }: { title: string; text: string }) {
  return <Card className="rounded-lg border-border p-8 text-center"><FileCheck2 className="mx-auto h-9 w-9 text-muted-foreground" /><h2 className="mt-3 font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{text}</p></Card>;
}

function EyeIcon() {
  return <FileCheck2 className="h-4 w-4" />;
}