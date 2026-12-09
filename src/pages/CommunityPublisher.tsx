import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { CommunityUnlockedCode } from "@/lib/communityTypes";
import { ArrowLeft, ArrowUpRight, BadgeCheck, CircleDollarSign, Clock3, Eye, FilePlus2, KeyRound, PenLine, ShieldAlert, TicketCheck, Wallet } from "lucide-react";

type PublisherCode = {
  id: string;
  title: string;
  status: string;
  total_odds: number;
  stake_amount: number;
  potential_return: number;
  unlock_price: number;
  match_count: number;
  created_at: string;
  expires_at: string;
  settlement_result: string | null;
  purchase_count: number;
  pending_revision: boolean;
};

type PublisherSale = {
  purchase_id: string;
  post_id: string;
  title: string;
  buyer_id: string;
  buyer_name: string;
  buyer_avatar: string | null;
  amount_paid: number;
  publisher_earnings: number;
  version_number: number;
  created_at: string;
};

type UserUnlock = {
  purchase_id: string;
  post_id: string;
  title: string;
  publisher_id: string;
  publisher_name: string;
  publisher_avatar: string | null;
  amount_paid: number;
  version_number: number;
  created_at: string;
  newer_version_available: boolean;
};

type PublisherData = {
  codes: PublisherCode[];
  sales: PublisherSale[];
  purchases: UserUnlock[];
  earnings_available: number;
  earnings_paid: number;
  sales_count: number;
};

const emptyData: PublisherData = { codes: [], sales: [], purchases: [], earnings_available: 0, earnings_paid: 0, sales_count: 0 };
const money = (value: number | string | null | undefined) => `₦${Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

const CommunityPublisher = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = window.location.pathname === "/community/purchases" || searchParams.get("view") === "purchases" ? "purchases" : "codes";
  const [tab, setTab] = useState<"codes" | "sales" | "purchases">(initialTab);
  const [userId, setUserId] = useState<string | null>(null);
  const [data, setData] = useState<PublisherData>(emptyData);
  const [walletBalance, setWalletBalance] = useState(0);
  const [restriction, setRestriction] = useState<{ id: string; status: string; reason: string } | null>(null);
  const [appealText, setAppealText] = useState("");
  const [appealOpen, setAppealOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAppealing, setIsAppealing] = useState(false);
  const [detail, setDetail] = useState<CommunityUnlockedCode | null>(null);
  const [detailTitle, setDetailTitle] = useState("");

  useEffect(() => {
    const initialize = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUserId = sessionData.session?.user.id;
      if (!currentUserId) {
        navigate("/auth", { state: { returnTo: "/publisher" } });
        return;
      }
      setUserId(currentUserId);
      await Promise.all([loadDashboard(), loadWallet(currentUserId), loadRestriction(currentUserId)]);
      setIsLoading(false);
    };
    void initialize();
  }, [navigate]);

  const loadDashboard = async () => {
    const { data: result, error } = await supabase.rpc("get_community_publisher_dashboard");
    if (error) {
      toast.error("Publisher activity could not be loaded");
      return;
    }
    setData({ ...emptyData, ...(result as Partial<PublisherData>) });
  };

  const loadWallet = async (id: string) => {
    const { data: wallet, error } = await supabase.from("wallets").select("balance").eq("user_id", id).maybeSingle();
    if (!error) setWalletBalance(Number(wallet?.balance || 0));
  };

  const loadRestriction = async (id: string) => {
    const { data: rows } = await supabase.from("community_publisher_restrictions").select("id,status,reason,created_at").eq("publisher_id", id).order("created_at", { ascending: false }).limit(1);
    const latest = rows?.[0];
    setRestriction(latest && latest.status !== "reinstated" ? latest : null);
  };

  const selectTab = (next: "codes" | "sales" | "purchases") => {
    setTab(next);
    if (next === "purchases") setSearchParams({ view: "purchases" });
    else setSearchParams({ view: next });
  };

  const submitAppeal = async () => {
    if (!appealText.trim()) return;
    setIsAppealing(true);
    const { error } = await supabase.rpc("submit_community_restriction_appeal", { _appeal_text: appealText.trim() });
    if (error) toast.error(error.message || "Appeal could not be sent");
    else {
      toast.success("Appeal sent for review");
      setAppealOpen(false);
      setAppealText("");
    }
    setIsAppealing(false);
  };

  const openPurchasedCode = async (purchase: UserUnlock) => {
    const { data: content, error } = await supabase.rpc("get_community_code_content", { _post_id: purchase.post_id });
    if (error || !content) {
      toast.error(error?.message || "Code details could not be loaded");
      return;
    }
    setDetail(content as unknown as CommunityUnlockedCode);
    setDetailTitle(purchase.title);
  };

  if (isLoading) {
    return <div className="min-h-screen bg-background pb-24"><div className="mx-auto max-w-3xl space-y-3 p-4"><div className="h-9 w-48 animate-pulse rounded bg-secondary" /><div className="h-28 animate-pulse rounded-lg bg-secondary" /><div className="h-56 animate-pulse rounded-lg bg-secondary" /></div><BottomNav /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Button size="icon" variant="ghost" title="Back" aria-label="Back" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">SPORTY CODES</p><h1 className="text-lg font-black">Publisher studio</h1></div>
          <Button variant="outline" onClick={() => navigate("/community/create")} className="gap-2"><FilePlus2 className="h-4 w-4" /><span className="hidden sm:inline">Create code</span><span className="sm:hidden">Create</span></Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4">
        {restriction ? (
          <Card className="rounded-lg border-destructive/40 bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div className="min-w-0 flex-1"><h2 className="font-bold">Publishing access under review</h2><p className="mt-1 text-sm text-muted-foreground">{restriction.reason}</p><p className="mt-1 text-xs text-muted-foreground">You may appeal this restriction. Existing purchases remain available unless a code is suspended for safety.</p></div>
              <Button size="sm" variant="outline" onClick={() => setAppealOpen(true)}>Appeal</Button>
            </div>
          </Card>
        ) : null}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard label="Wallet balance" value={money(walletBalance)} icon={<Wallet className="h-5 w-5" />} onClick={() => navigate("/wallet")} />
          <StatCard label="Code sales" value={Number(data.sales_count || 0).toLocaleString()} icon={<TicketCheck className="h-5 w-5" />} />
          <StatCard label="Publisher earnings" value={money(data.earnings_available)} icon={<CircleDollarSign className="h-5 w-5" />} />
        </section>
        <p className="-mt-2 text-xs text-muted-foreground">Marketplace earnings are credited to your existing wallet. Withdrawals keep the current wallet requirements.</p>

        <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Publisher activity">
          <Button role="tab" aria-selected={tab === "codes"} variant={tab === "codes" ? "default" : "outline"} onClick={() => selectTab("codes")}>My codes</Button>
          <Button role="tab" aria-selected={tab === "sales"} variant={tab === "sales" ? "default" : "outline"} onClick={() => selectTab("sales")}>Sales</Button>
          <Button role="tab" aria-selected={tab === "purchases"} variant={tab === "purchases" ? "default" : "outline"} onClick={() => selectTab("purchases")}>Unlocked</Button>
        </div>

        {tab === "codes" ? (
          <div className="space-y-3">
            {data.codes.map((code) => (
              <Card key={code.id} className="rounded-lg border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{code.title}</h2><StatusBadge status={code.status} /></div><p className="mt-1 text-xs text-muted-foreground">{code.match_count} matches · {Number(code.total_odds).toFixed(2)} odds · {code.purchase_count} buyers</p><p className="mt-1 text-xs text-muted-foreground">Unlock: {money(code.unlock_price)} · Return: {money(code.potential_return)}</p>{code.settlement_result ? <p className="mt-1 text-xs text-muted-foreground">Moderator-reviewed result: {code.settlement_result}</p> : null}{code.pending_revision ? <p className="mt-1 text-xs font-medium text-primary">Revision waiting for review</p> : null}</div>
                  {(code.status === "draft" || code.status === "pending_review" || code.status === "published" || code.status === "rejected") ? <Button size="icon" variant="outline" title="Edit code" aria-label="Edit code" onClick={() => navigate(`/community/create?edit=${code.id}`)}><PenLine className="h-4 w-4" /></Button> : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="ghost" onClick={() => navigate(`/tipster/${userId}`)} className="gap-1.5"><Eye className="h-4 w-4" /> View profile</Button>{code.status === "published" ? <Button size="sm" variant="ghost" onClick={() => { window.location.href = `/#code-${code.id}`; }} className="gap-1.5">Open in feed <ArrowUpRight className="h-4 w-4" /></Button> : null}</div>
              </Card>
            ))}
            {data.codes.length === 0 ? <EmptyState title="No codes yet" text="Build your first preview and send it for moderation." action={<Button onClick={() => navigate("/community/create")} className="gap-2"><FilePlus2 className="h-4 w-4" /> Create code</Button>} /> : null}
          </div>
        ) : null}

        {tab === "sales" ? (
          <div className="space-y-3">
            {data.sales.map((sale) => (
              <Card key={sale.purchase_id} className="flex items-center gap-3 rounded-lg border-border p-4">
                <Avatar className="h-10 w-10"><AvatarImage src={sale.buyer_avatar || ""} /><AvatarFallback>{sale.buyer_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{sale.title}</p><p className="text-xs text-muted-foreground">Unlocked by {sale.buyer_name} · {new Date(sale.created_at).toLocaleDateString("en-NG")}</p></div>
                <div className="text-right"><p className="font-bold text-primary">+{money(sale.publisher_earnings)}</p><p className="text-[11px] text-muted-foreground">your 80% share</p></div>
              </Card>
            ))}
            {data.sales.length === 0 ? <EmptyState title="No sales yet" text="Your approved codes will appear in the For You feed." /> : null}
          </div>
        ) : null}

        {tab === "purchases" ? (
          <div className="space-y-3">
            {data.purchases.map((purchase) => (
              <Card key={purchase.purchase_id} className="flex items-center gap-3 rounded-lg border-border p-4">
                <Avatar className="h-10 w-10"><AvatarImage src={purchase.publisher_avatar || ""} /><AvatarFallback>{purchase.publisher_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{purchase.title}</p><p className="text-xs text-muted-foreground">By {purchase.publisher_name} · {new Date(purchase.created_at).toLocaleDateString("en-NG")}</p>{purchase.newer_version_available ? <p className="mt-1 text-xs text-primary">Latest approved code updated</p> : null}</div>
                <Button size="sm" variant="outline" onClick={() => void openPurchasedCode(purchase)} className="gap-1.5"><KeyRound className="h-4 w-4" /> Open</Button>
              </Card>
            ))}
            {data.purchases.length === 0 ? <EmptyState title="No unlocked codes yet" text="Purchased community codes are kept here for quick access." action={<Button variant="outline" onClick={() => navigate("/")}>Browse codes</Button>} /> : null}
          </div>
        ) : null}
      </main>
      <BottomNav />

      <Dialog open={appealOpen} onOpenChange={setAppealOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Appeal publishing restriction</DialogTitle><DialogDescription>Explain why you believe your publishing access should be restored.</DialogDescription></DialogHeader>
          <Textarea value={appealText} onChange={(event) => setAppealText(event.target.value)} maxLength={3000} rows={6} placeholder="Include the context the review team should consider" />
          <Button onClick={() => void submitAppeal()} disabled={isAppealing || appealText.trim().length < 20}>{isAppealing ? "Sending…" : "Submit appeal"}</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(detail)} onOpenChange={(open) => { if (!open) setDetail(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{detailTitle}</DialogTitle><DialogDescription>Purchased code · Version {detail?.version_number}</DialogDescription></DialogHeader>
          {detail ? <div className="space-y-3"><div className="flex items-center gap-2 rounded-md border border-border bg-secondary p-3"><KeyRound className="h-4 w-4 text-primary" /><code className="break-all font-mono font-bold text-primary">{detail.booking_code}</code></div>{detail.selections.map((selection, index) => <Card key={`${index}-${selection.home_team}`} className="rounded-md border-border p-3"><p className="font-semibold">{selection.home_team} vs {selection.away_team}</p><p className="mt-1 text-sm text-muted-foreground">{selection.market}: <span className="font-semibold text-foreground">{selection.pick}</span> · {selection.odds}</p></Card>)}{detail.newer_version_available ? <Badge variant="outline">Updated version</Badge> : null}</div> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

function StatCard({ label, value, icon, onClick }: { label: string; value: string; icon: ReactNode; onClick?: () => void }) {
  const content = <><span className="text-primary">{icon}</span><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 truncate text-base font-black text-foreground">{value}</p></div></>;
  return onClick ? <Button variant="outline" onClick={onClick} className="h-auto justify-start gap-3 rounded-lg p-3 text-left">{content}</Button> : <Card className="flex min-w-0 items-center gap-3 rounded-lg border-border p-3">{content}</Card>;
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === "published" ? "default" : status === "rejected" || status === "suspended" ? "destructive" : "outline";
  return <Badge variant={variant} className="capitalize">{status.replace(/_/g, " ")}</Badge>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <Card className="rounded-lg border-border p-8 text-center"><Clock3 className="mx-auto h-9 w-9 text-muted-foreground" /><h2 className="mt-3 font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{text}</p>{action ? <div className="mt-4 flex justify-center">{action}</div> : null}</Card>;
}

export default CommunityPublisher;