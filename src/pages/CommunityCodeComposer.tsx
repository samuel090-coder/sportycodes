import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { calculateCombinedOdds, calculatePotentialProfit, calculatePotentialReturn, splitCommunityPurchase } from "@/lib/communityCodeMath";
import { CommunityCodeSelection, CommunityUnlockedCode } from "@/lib/communityTypes";
import { ArrowLeft, ImagePlus, LockKeyhole, Plus, Trash2, TrendingUp } from "lucide-react";

interface PlatformOption {
  id: string;
  slug: string;
  display_name: string;
  logo_path: string | null;
}

interface SelectionDraft extends CommunityCodeSelection {
  localId: string;
}

const emptySelection = (): SelectionDraft => ({
  localId: crypto.randomUUID(),
  home_team: "",
  away_team: "",
  competition: "",
  market: "",
  pick: "",
  odds: "",
  kickoff: "",
});

const localInputDate = (date: Date) => {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
};

const numberField = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const CommunityCodeComposer = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const requestId = useRef(crypto.randomUUID());
  const [userId, setUserId] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<PlatformOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("draft");
  const [platformId, setPlatformId] = useState("");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [bookingCode, setBookingCode] = useState("");
  const [stakeAmount, setStakeAmount] = useState("2000");
  const [unlockPrice, setUnlockPrice] = useState("50");
  const [confidence, setConfidence] = useState("75");
  const [activationAt, setActivationAt] = useState(localInputDate(new Date(Date.now() + 60 * 60 * 1000)));
  const [expiresAt, setExpiresAt] = useState(localInputDate(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  const [selections, setSelections] = useState<SelectionDraft[]>([emptySelection()]);
  const [supportingImagePath, setSupportingImagePath] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [changeReason, setChangeReason] = useState("");

  const odds = useMemo(() => calculateCombinedOdds(selections), [selections]);
  const stake = useMemo(() => numberField(stakeAmount), [stakeAmount]);
  const price = useMemo(() => numberField(unlockPrice), [unlockPrice]);
  const potentialReturn = useMemo(() => calculatePotentialReturn(stake, odds), [stake, odds]);
  const potentialProfit = useMemo(() => calculatePotentialProfit(stake, odds), [stake, odds]);
  const revenueSplit = useMemo(() => splitCommunityPurchase(price), [price]);
  const hasSales = currentStatus === "published";
  const selectedPlatform = platforms.find((platform) => platform.id === platformId);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        navigate("/auth", { state: { returnTo: editId ? `/community/create?edit=${editId}` : "/community/create" } });
        return;
      }
      if (!active) return;
      setUserId(user.id);
      const { data: platformData, error: platformError } = await supabase
        .from("betting_platforms")
        .select("id,slug,display_name,logo_path")
        .eq("is_active", true)
        .order("display_name");
      if (platformError) toast.error("Betting platforms could not be loaded");
      if (active) setPlatforms((platformData || []) as PlatformOption[]);

      if (editId) await loadExistingCode(editId);
      if (active) setLoading(false);
    };
    void initialize();
    return () => {
      active = false;
    };
  }, [editId, navigate]);

  const loadExistingCode = async (id: string) => {
    const [postResult, codeResult] = await Promise.all([
      supabase.from("community_code_posts").select("*").eq("id", id).single(),
      supabase.rpc("get_community_code_content", { _post_id: id }),
    ]);
    if (postResult.error || !postResult.data || codeResult.error || !codeResult.data) {
      toast.error("This code could not be opened for editing");
      navigate("/publisher");
      return;
    }
    const post = postResult.data;
    const code = codeResult.data as unknown as CommunityUnlockedCode;
    setCurrentStatus(post.status);
    setPlatformId(post.platform_id);
    setTitle(post.title);
    setCaption(post.caption || "");
    setAnalysis(post.analysis || "");
    setBookingCode(code.booking_code);
    setStakeAmount(String(post.stake_amount));
    setUnlockPrice(String(post.unlock_price));
    setConfidence(String(post.confidence_estimate));
    setActivationAt(localInputDate(new Date(post.activation_at)));
    setExpiresAt(localInputDate(new Date(post.expires_at)));
    setSupportingImagePath(post.supporting_image_path);
    if (post.supporting_image_path) {
      setImagePreview(supabase.storage.from("shorts-media").getPublicUrl(post.supporting_image_path).data.publicUrl);
    }
    setSelections(code.selections.map((selection) => ({ ...selection, localId: crypto.randomUUID() })));
  };

  const updateSelection = (localId: string, field: keyof CommunityCodeSelection, value: string) => {
    setSelections((previous) => previous.map((selection) => selection.localId === localId ? { ...selection, [field]: value } : selection));
  };

  const chooseImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Choose an image under 5 MB");
      event.target.value = "";
      return;
    }
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const uploadSupportingImage = async () => {
    if (!selectedImage || !userId) return supportingImagePath;
    const extension = selectedImage.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${userId}/marketplace/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("shorts-media").upload(path, selectedImage, {
      cacheControl: "3600",
      upsert: false,
      contentType: selectedImage.type,
    });
    if (error) throw error;
    return path;
  };

  const createPayload = (imagePath: string | null) => {
    const cleanSelections = selections.map(({ localId: _localId, ...selection }) => ({
      ...selection,
      odds: numberField(String(selection.odds)),
    }));
    return {
      platform_id: platformId,
      title: title.trim(),
      caption: caption.trim() || null,
      analysis: analysis.trim() || null,
      booking_code: bookingCode.trim(),
      selections: cleanSelections,
      match_details: cleanSelections,
      stake_amount: stake,
      unlock_price: price,
      confidence_estimate: Number(confidence),
      activation_at: new Date(activationAt).toISOString(),
      expires_at: new Date(expiresAt).toISOString(),
      supporting_image_path: imagePath,
    };
  };

  const saveCode = async (submitForReview: boolean) => {
    if (!userId) return;
    if (!platformId || !title.trim() || bookingCode.trim().length < 2) {
      toast.error("Choose a platform, add a title, and enter the booking code");
      return;
    }
    if (!selections.length || selections.some((selection) => !selection.home_team.trim() || !selection.away_team.trim() || !selection.market.trim() || !selection.pick.trim() || numberField(String(selection.odds)) <= 0)) {
      toast.error("Complete every selection with teams, market, pick, and odds");
      return;
    }
    if (!Number.isFinite(stake) || stake <= 0 || !Number.isFinite(price) || price <= 0 || !Number.isFinite(Number(confidence)) || Number(confidence) < 1 || Number(confidence) > 100) {
      toast.error("Check the stake, unlock price, and confidence estimate");
      return;
    }
    if (new Date(expiresAt).getTime() <= new Date(activationAt).getTime() || new Date(expiresAt).getTime() <= Date.now()) {
      toast.error("Set an expiry after the start time and in the future");
      return;
    }
    if (hasSales && changeReason.trim().length < 10) {
      toast.error("Explain the change for previous buyers");
      return;
    }

    setSaving(true);
    try {
      const imagePath = await uploadSupportingImage();
      const payload = createPayload(imagePath);
      if (editId) {
        const { data, error } = await supabase.rpc("update_community_code", {
          _post_id: editId,
          _payload: payload,
          _change_reason: changeReason.trim() || null,
        });
        if (error) throw error;
        const result = data as { status?: string; requires_review?: boolean } | null;
        if (submitForReview && ["draft", "rejected"].includes(currentStatus)) {
          const { error: submitError } = await supabase.rpc("submit_community_code", { _post_id: editId });
          if (submitError) throw submitError;
        }
        toast.success(result?.requires_review ? "Revision sent for review" : "Code updated");
      } else {
        const { data, error } = await supabase.rpc("create_community_code", {
          _payload: payload,
          _request_id: requestId.current,
          _submit: submitForReview,
        });
        if (error) throw error;
        const result = data as { post_id?: string; status?: string; already_created?: boolean } | null;
        if (submitForReview && result?.post_id && result.status === "draft") {
          const { error: submitError } = await supabase.rpc("submit_community_code", { _post_id: result.post_id });
          if (submitError) throw submitError;
        }
        toast.success(submitForReview ? "Code submitted for review" : "Draft saved");
      }
      navigate("/publisher");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Code could not be saved");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background pb-24"><div className="mx-auto max-w-3xl space-y-4 p-4"><div className="h-8 w-40 animate-pulse rounded bg-secondary" /><div className="h-56 animate-pulse rounded-lg bg-secondary" /><div className="h-64 animate-pulse rounded-lg bg-secondary" /></div><BottomNav /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Button size="icon" variant="ghost" title="Back to publisher tools" aria-label="Back" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">SPORTY CODES / PUBLISHER</p><h1 className="truncate text-lg font-black">{editId ? "Edit code" : "Create a code"}</h1></div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
        {platforms.length === 0 ? (
          <Card className="rounded-lg border-border p-4 text-sm text-muted-foreground">No betting platforms are open for publishing yet. The moderation team must add a platform and its approved logo first.</Card>
        ) : null}

        <Card className="space-y-4 rounded-lg border-border p-4">
          <div><h2 className="font-bold">Post details</h2><p className="text-sm text-muted-foreground">Your public preview is reviewed before it appears in the feed.</p></div>
          <div className="space-y-2">
            <Label htmlFor="platform">Betting platform</Label>
            <select id="platform" value={platformId} onChange={(event) => setPlatformId(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground">
              <option value="">Select platform</option>
              {platforms.map((platform) => <option key={platform.id} value={platform.id}>{platform.display_name}</option>)}
            </select>
          </div>
          <div className="space-y-2"><Label htmlFor="title">Post title</Label><Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="e.g. Weekend double chance picks" /></div>
          <div className="space-y-2"><Label htmlFor="caption">Short caption</Label><Textarea id="caption" value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={500} rows={2} placeholder="Give the pick a little context" /></div>
          <div className="space-y-2"><Label htmlFor="analysis">Analysis (optional)</Label><Textarea id="analysis" value={analysis} onChange={(event) => setAnalysis(event.target.value)} maxLength={3000} rows={4} placeholder="Share your reasoning and what readers should consider" /></div>
          <div className="space-y-2">
            <Label htmlFor="supporting-image">Supporting image (optional)</Label>
            <Input id="supporting-image" type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} className="file:mr-3 file:rounded file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-foreground" />
            {imagePreview ? <div className="relative"><img src={imagePreview} alt="Selected supporting image" className="max-h-64 w-full rounded-md border border-border object-cover" /><Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => { setSelectedImage(null); setImagePreview(null); setSupportingImagePath(null); }}>Remove image</Button></div> : null}
          </div>
        </Card>

        <Card className="space-y-4 rounded-lg border-border p-4">
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Betting selections</h2><p className="text-sm text-muted-foreground">Combined odds are calculated from each match.</p></div><BadgeValue value={`${selections.length}/40`} /></div>
          {selections.map((selection, index) => (
            <div key={selection.localId} className="space-y-3 rounded-md border border-border bg-secondary/30 p-3">
              <div className="flex items-center justify-between gap-3"><p className="text-sm font-bold">Match {index + 1}</p>{selections.length > 1 ? <Button type="button" size="icon" variant="ghost" aria-label={`Remove match ${index + 1}`} title="Remove match" onClick={() => setSelections((previous) => previous.filter((item) => item.localId !== selection.localId))}><Trash2 className="h-4 w-4" /></Button> : null}</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Home team" value={selection.home_team} onChange={(value) => updateSelection(selection.localId, "home_team", value)} placeholder="Home team" />
                <Field label="Away team" value={selection.away_team} onChange={(value) => updateSelection(selection.localId, "away_team", value)} placeholder="Away team" />
                <Field label="Competition" value={selection.competition} onChange={(value) => updateSelection(selection.localId, "competition", value)} placeholder="League or competition" />
                <Field label="Market" value={selection.market} onChange={(value) => updateSelection(selection.localId, "market", value)} placeholder="e.g. Match result" />
                <Field label="Your pick" value={selection.pick} onChange={(value) => updateSelection(selection.localId, "pick", value)} placeholder="e.g. Home win" />
                <Field label="Odds" type="number" value={String(selection.odds)} onChange={(value) => updateSelection(selection.localId, "odds", value)} placeholder="1.50" min="1" step="0.01" />
                <Field label="Kickoff (optional)" type="datetime-local" value={selection.kickoff} onChange={(value) => updateSelection(selection.localId, "kickoff", value)} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" disabled={selections.length >= 40} onClick={() => setSelections((previous) => [...previous, emptySelection()])} className="w-full gap-2"><Plus className="h-4 w-4" /> Add match</Button>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Stake amount (₦)" type="number" value={stakeAmount} onChange={setStakeAmount} min="1" step="0.01" />
            <Field label="Unlock price (₦)" type="number" value={unlockPrice} onChange={setUnlockPrice} min="1" step="0.01" />
            <Field label="Confidence self-estimate (%)" type="number" value={confidence} onChange={setConfidence} min="1" max="100" step="1" />
            <Field label="Scheduled start" type="datetime-local" value={activationAt} onChange={setActivationAt} />
            <Field label="Code expires" type="datetime-local" value={expiresAt} onChange={setExpiresAt} />
            <div className="flex items-end"><p className="text-xs text-muted-foreground">Your code remains available to buyers after its listing expires.</p></div>
          </div>
          {hasSales ? <div className="space-y-2"><Label htmlFor="change-reason">What changed for previous buyers?</Label><Textarea id="change-reason" value={changeReason} onChange={(event) => setChangeReason(event.target.value)} maxLength={500} rows={3} placeholder="Explain why this revision is needed" /></div> : null}
        </Card>

        <Card className="rounded-lg border-primary/30 bg-primary/5 p-4">
          <div className="flex items-start gap-3"><TrendingUp className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div className="min-w-0 flex-1"><h2 className="font-bold">Preview</h2><p className="mt-1 text-sm text-muted-foreground">{selectedPlatform?.display_name || "Select a platform"} · {title || "Your code title"}</p></div></div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <PreviewMetric label="Total odds" value={odds.toFixed(2)} />
            <PreviewMetric label="Potential return" value={`₦${potentialReturn.toLocaleString("en-NG")}`} />
            <PreviewMetric label="Potential profit" value={`₦${potentialProfit.toLocaleString("en-NG")}`} />
            <PreviewMetric label="Unlock price" value={`₦${price.toLocaleString("en-NG")}`} />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-background p-3 text-sm"><LockKeyhole className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="text-muted-foreground">Matches and booking code stay locked until purchase.</span></div>
          <p className="mt-3 text-xs text-muted-foreground">At ₦{price.toLocaleString("en-NG")} per sale, your share is ₦{revenueSplit.publisherEarnings.toLocaleString("en-NG")} and SPORTY CODES receives ₦{revenueSplit.platformCommission.toLocaleString("en-NG")}.</p>
        </Card>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {!editId || currentStatus === "draft" || currentStatus === "rejected" ? <Button variant="outline" disabled={saving} onClick={() => void saveCode(false)}>{saving ? "Saving…" : "Save draft"}</Button> : null}
          <Button disabled={saving || platforms.length === 0} onClick={() => void saveCode(true)}>{saving ? "Saving…" : hasSales ? "Submit revision for review" : editId ? "Save changes" : "Submit for review"}</Button>
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

function Field({ label, value, onChange, type = "text", placeholder, min, max, step }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; min?: string; max?: string; step?: string }) {
  const id = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} min={min} max={max} step={step} /></div>;
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-md border border-border bg-background p-2"><p className="text-[11px] text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-bold text-foreground">{value}</p></div>;
}

function BadgeValue({ value }: { value: string }) {
  return <span className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">{value}</span>;
}

export default CommunityCodeComposer;