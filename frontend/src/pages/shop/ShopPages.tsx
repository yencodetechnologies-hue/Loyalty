import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Html5Qrcode } from "html5-qrcode";
import { CreditCard, Gift, Store, Ticket, Users, Stamp } from "lucide-react";
import { toast } from "sonner";
import { api, apiError, downloadExport } from "../../services/api";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatCard, StatusBadge, Textarea, Toolbar, fieldLabel } from "../../components/ui";
import { DataTable } from "../../components/DataTable";

function useShop(key: string, url: string, params?: Record<string, string>) {
  return useQuery({ queryKey: [key, params], queryFn: async () => (await api.get(url, { params })).data.data });
}

export function ShopDashboard() {
  const query = useQuery({ queryKey: ["shop-dashboard"], queryFn: async () => (await api.get("/shop/dashboard")).data.data });
  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  const data = query.data;
  return (
    <div>
      <PageHeader title="Shop dashboard" subtitle="Today’s loyalty activity for this shop." action={<Link to="/shop/scan"><Button>Scan QR</Button></Link>} />
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Customers" value={data.totalCustomers} icon={<Users size={18} />} />
        <StatCard label="Today" value={data.todayCustomers} icon={<Store size={18} />} accent="sky" />
        <StatCard label="Loyalty cards" value={data.totalLoyaltyCards} icon={<CreditCard size={18} />} />
        <StatCard label="Active offers" value={data.activeOffers} icon={<Ticket size={18} />} accent="amber" />
        <StatCard label="Stamps awarded" value={data.stampsAwarded} icon={<Stamp size={18} />} />
        <StatCard label="Rewards available" value={data.rewardsAvailable} icon={<Gift size={18} />} accent="amber" />
        <StatCard label="Rewards redeemed" value={data.rewardsRedeemed} icon={<Gift size={18} />} accent="rose" />
      </div>
      <div className="mt-6">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-slate-900">Recent transactions</h2>
        {data.recent?.length ? (
          <DataTable
            columns={["Customer", "Offer", "Type", "When"]}
            rows={data.recent.map((item: { customerId?: { name?: string }; offerId?: { title?: string }; type: string; createdAt: string }) => [
              <span className="font-semibold text-slate-800">{item.customerId?.name ?? ""}</span>,
              item.offerId?.title ?? "",
              <Badge>{item.type}</Badge>,
              new Date(item.createdAt).toLocaleString(),
            ])}
          />
        ) : <EmptyState title="No transactions yet" body="Scan a customer QR code to award the first stamp." />}
      </div>
    </div>
  );
}

export function ShopProfile() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["shop-profile"], queryFn: async () => (await api.get("/shop/profile")).data.data });
  const [form, setForm] = useState<Record<string, string> | null>(null);
  if (query.isLoading) return <Skeleton className="h-48" />;
  const shop = query.data;
  const values = form ?? {
    name: shop.name,
    ownerName: shop.ownerName,
    mobile: shop.mobile,
    email: shop.email,
    category: shop.category,
    address: shop.address,
    city: shop.city,
    state: shop.state,
    country: shop.country,
    description: shop.description ?? "",
    status: shop.status === "inactive" ? "inactive" : "active",
  };
  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api.put("/shop/profile", values);
      toast.success("Profile saved");
      client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append("logo", file);
    try {
      await api.post("/shop/logo", body);
      toast.success("Logo updated");
      client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title="Shop profile" subtitle="Contact details, status, and logo." />
      <Card>
        <div className="panel-3d mb-5 flex items-center gap-4 rounded-2xl bg-gradient-to-b from-teal-50 to-white p-4">
          {shop.logo ? <img src={shop.logo} alt="Shop logo" className="h-16 w-16 rounded-2xl object-cover shadow-md ring-2 ring-white" /> : <span className="icon-3d flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-b from-white to-teal-50 text-lg font-bold text-teal-800">{String(shop.name ?? "S").slice(0, 1)}</span>}
          <div>
            <p className="font-semibold text-slate-900">{shop.name}</p>
            <p className="text-sm text-slate-500">{shop.category} · {shop.city}</p>
          </div>
        </div>
        <Field label="Logo"><Input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} /></Field>
        <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={save}>
          {Object.entries(values).map(([key, value]) => (
            <Field key={key} label={fieldLabel(key)}>
              {key === "status" ? (
                <Select value={value} onChange={(e) => setForm({ ...values, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              ) : key === "description" ? (
                <Textarea value={value} onChange={(e) => setForm({ ...values, [key]: e.target.value })} />
              ) : (
                <Input value={value} onChange={(e) => setForm({ ...values, [key]: e.target.value })} />
              )}
            </Field>
          ))}
          <div><Button>Save profile</Button></div>
        </form>
      </Card>
    </div>
  );
}

export function ShopOffers() {
  const [search, setSearch] = useState("");
  const query = useShop("shop-offers", "/shop/offers", { search, limit: "50" });
  return (
    <div>
      <PageHeader title="Offers" subtitle="Loyalty offers for this shop." action={<Link to="/shop/offers/create"><Button>Create offer</Button></Link>} />
      <Toolbar>
        <Input className="max-w-xs" placeholder="Search offers" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Toolbar>
      {query.data?.items?.length ? (
        <DataTable
          columns={["Title", "Type", "Required", "Status", ""]}
          rows={query.data.items.map((offer: { _id: string; title: string; rewardType: string; requiredStamps: number; status: string }) => [
            <span className="font-semibold text-slate-800">{offer.title}</span>,
            <Badge>{offer.rewardType}</Badge>,
            offer.requiredStamps,
            <StatusBadge status={offer.status} />,
            <Link className="font-semibold text-teal-700 hover:underline" to={`/shop/offers/${offer._id}`}>Open</Link>,
          ])}
        />
      ) : <EmptyState title="No offers" body="Create a stamp or spend offer to start rewarding customers." />}
    </div>
  );
}

function OfferFields({ form, setForm }: { form: Record<string, string>; setForm: Dispatch<SetStateAction<Record<string, string>>> | ((value: Record<string, string>) => void) }) {
  const set = (key: string, value: string) => setForm({ ...form, [key]: value });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Title"><Input value={form.title} onChange={(e) => set("title", e.target.value)} required /></Field>
      <Field label="Reward type">
        <Select value={form.rewardType} onChange={(e) => set("rewardType", e.target.value)}>
          <option value="stamps">Stamps</option>
          <option value="spend">Spend</option>
        </Select>
      </Field>
      <Field label="Required stamps"><Input type="number" value={form.requiredStamps} onChange={(e) => set("requiredStamps", e.target.value)} /></Field>
      <Field label="Spend threshold"><Input type="number" value={form.spendThreshold} onChange={(e) => set("spendThreshold", e.target.value)} /></Field>
      <Field label="Reward"><Input value={form.rewardDescription} onChange={(e) => set("rewardDescription", e.target.value)} required /></Field>
      <Field label="Reward quantity"><Input type="number" value={form.rewardQuantity} onChange={(e) => set("rewardQuantity", e.target.value)} /></Field>
      <Field label="Start date"><Input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} required /></Field>
      <Field label="Expiry date"><Input type="date" value={form.expiryDate} onChange={(e) => set("expiryDate", e.target.value)} required /></Field>
      <Field label="Maximum redemptions"><Input type="number" value={form.maxRedemptions} onChange={(e) => set("maxRedemptions", e.target.value)} /></Field>
      <Field label="Status">
        <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </Select>
      </Field>
      <div className="md:col-span-2"><Field label="Description"><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} /></Field></div>
      <div className="md:col-span-2"><Field label="Terms"><Textarea value={form.terms} onChange={(e) => set("terms", e.target.value)} /></Field></div>
      <label className="panel-3d flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.repeatable === "true"} onChange={(e) => set("repeatable", e.target.checked ? "true" : "false")} /> Repeat after redemption</label>
    </div>
  );
}

function offerPayload(form: Record<string, string>) {
  return {
    title: form.title,
    description: form.description,
    rewardType: form.rewardType,
    requiredStamps: Number(form.requiredStamps),
    spendThreshold: Number(form.spendThreshold || 0),
    rewardDescription: form.rewardDescription,
    rewardQuantity: Number(form.rewardQuantity || 1),
    startDate: form.startDate,
    expiryDate: form.expiryDate,
    maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : undefined,
    terms: form.terms,
    status: form.status,
    repeatable: form.repeatable === "true",
  };
}

const blankOffer = {
  title: "Buy 5 Juices, Get 1 Free",
  description: "",
  rewardType: "stamps",
  requiredStamps: "5",
  spendThreshold: "0",
  rewardDescription: "1 Free Juice",
  rewardQuantity: "1",
  startDate: new Date().toISOString().slice(0, 10),
  expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  maxRedemptions: "",
  terms: "",
  status: "active",
  repeatable: "true",
};

export function ShopOfferCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState(blankOffer);
  const [image, setImage] = useState<File | null>(null);
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      const created = await api.post("/shop/offers", offerPayload(form));
      if (image) {
        const body = new FormData();
        body.append("image", image);
        await api.post(`/shop/offers/${created.data.data._id}/image`, body);
      }
      toast.success("Offer created");
      navigate(`/shop/offers/${created.data.data._id}`);
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title="Create offer" subtitle="Buy 5 get 1, spend rewards, or a custom loyalty offer." />
      <Card>
        <h2 className="mb-4 font-semibold text-slate-900">Offer rules</h2>
        <form className="space-y-4" onSubmit={onSubmit}>
          <OfferFields form={form} setForm={(value: Record<string, string>) => setForm(value as typeof form)} />
          <Field label="Offer image"><Input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] ?? null)} /></Field>
          <Button>Create offer</Button>
        </form>
      </Card>
    </div>
  );
}

export function ShopOfferDetail() {
  const { id } = useParams();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["shop-offer", id], queryFn: async () => (await api.get(`/shop/offers/${id}`)).data.data });
  const [form, setForm] = useState<Record<string, string> | null>(null);
  if (query.isLoading) return <Skeleton className="h-48" />;
  if (query.isError) return <ErrorState message={apiError(query.error)} />;
  const offer = query.data;
  const values = form ?? {
    title: offer.title,
    description: offer.description ?? "",
    rewardType: offer.rewardType,
    requiredStamps: String(offer.requiredStamps),
    spendThreshold: String(offer.spendThreshold ?? 0),
    rewardDescription: offer.rewardDescription,
    rewardQuantity: String(offer.rewardQuantity),
    startDate: String(offer.startDate).slice(0, 10),
    expiryDate: String(offer.expiryDate).slice(0, 10),
    maxRedemptions: offer.maxRedemptions ? String(offer.maxRedemptions) : "",
    terms: offer.terms ?? "",
    status: offer.status === "expired" ? "inactive" : offer.status,
    repeatable: offer.repeatable ? "true" : "false",
  };
  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api.put(`/shop/offers/${id}`, offerPayload(values));
      toast.success("Offer saved");
      client.invalidateQueries({ queryKey: ["shop-offer", id] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function deactivate() {
    try {
      await api.delete(`/shop/offers/${id}`);
      toast.success("Offer deactivated");
      client.invalidateQueries({ queryKey: ["shop-offer", id] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title={offer.title} subtitle="Update offer rules or deactivate the offer." action={<Button variant="danger" onClick={deactivate}>Deactivate</Button>} />
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">Offer details</h2>
          <StatusBadge status={offer.status} />
        </div>
        {offer.image ? <img src={offer.image} alt="" className="mb-4 h-28 rounded-2xl object-cover shadow-[0_12px_24px_rgba(11,63,60,0.16)]" /> : null}
        <form className="space-y-4" onSubmit={save}>
          <OfferFields form={values} setForm={setForm} />
          <Button>Save offer</Button>
        </form>
      </Card>
    </div>
  );
}

type ScanOffer = {
  id: string;
  title: string;
  rewardType: string;
  required: number;
  current: number;
  remaining: number;
  rewardAvailable: boolean;
  rewardId: string | null;
  rewardDescription: string;
};

export function ShopScan() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [manual, setManual] = useState("");
  const [scan, setScan] = useState<{ scanTicket: string; customer: { name: string; mobile: string }; offers: ScanOffer[] } | null>(null);
  const [offerId, setOfferId] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const selected = scan?.offers.find((item) => item.id === offerId) ?? scan?.offers[0];

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;
    let active = true;
    let started = false;
    scanner
      .start(
        { facingMode: "environment" },
        { fps: 8, qrbox: 220 },
        (text) => {
          if (!active) return;
          void verify(text);
          if (started) scanner.stop().catch(() => undefined);
        },
        () => undefined
      )
      .then(() => {
        started = true;
        if (!active) scanner.stop().catch(() => undefined);
      })
      .catch(() => {
        if (active) setMessage("Camera is unavailable. Paste a QR token or use a webcam that the browser can access.");
      });
    return () => {
      active = false;
      if (started) {
        try {
          scanner.stop().catch(() => undefined);
        } catch {
          // Scanner may already be stopped when the camera is unavailable.
        }
      }
      try {
        scanner.clear();
      } catch {
        // Ignore cleanup errors from an unused scanner.
      }
    };
  }, []);

  async function verify(token: string) {
    try {
      const res = await api.post("/qr/verify", { token });
      setScan(res.data.data);
      setOfferId(res.data.data.offers[0]?.id ?? "");
      setMessage("");
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function award() {
    if (!scan || !selected) return;
    if (!window.confirm(`Award progress for ${selected.title}? Current progress is ${selected.current}/${selected.required}.`)) return;
    try {
      const res = await api.post(
        "/loyalty/award-stamp",
        { scanTicket: scan.scanTicket, offerId: selected.id, confirmed: true, purchaseAmount: amount ? Number(amount) : undefined },
        { headers: { "Idempotency-Key": crypto.randomUUID() } }
      );
      const card = res.data.data.card;
      toast.success(`Progress updated to ${card.current}/${card.required}`);
      setScan({
        ...scan,
        offers: scan.offers.map((item) => item.id === selected.id ? { ...item, current: card.current, remaining: card.remaining, rewardAvailable: card.rewardAvailable, rewardId: card.rewardId } : item),
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  async function redeem() {
    if (!scan || !selected?.rewardId) return;
    if (!window.confirm(`Redeem ${selected.rewardDescription}?`)) return;
    try {
      await api.post(
        "/loyalty/redeem-reward",
        { scanTicket: scan.scanTicket, rewardId: selected.rewardId, confirmed: true },
        { headers: { "Idempotency-Key": crypto.randomUUID() } }
      );
      toast.success("Reward redeemed");
      setScan({
        ...scan,
        offers: scan.offers.map((item) => item.id === selected.id ? { ...item, rewardAvailable: false, rewardId: null, current: 0 } : item),
      });
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div>
      <PageHeader title="Scan customer QR" subtitle="Verify the code, review the loyalty card, then confirm the stamp or redemption." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold text-slate-900">Camera</h2>
          <div className="panel-3d rounded-2xl border-dashed bg-gradient-to-b from-teal-50 to-white p-3">
            <div id="qr-reader" className="overflow-hidden rounded-xl bg-white shadow-inner" />
          </div>
          <div className="mt-4 flex gap-2">
            <Input placeholder="Paste QR token" value={manual} onChange={(e) => setManual(e.target.value)} />
            <Button variant="secondary" onClick={() => verify(manual)}>Verify</Button>
          </div>
          {message ? <p className="mt-3 text-sm text-slate-500">{message}</p> : null}
        </Card>
        <Card>
          {!scan ? <EmptyState title="Waiting for a scan" body="Ask the customer to show the QR code from the Loyalty Rewards app." /> : (
            <div className="space-y-4">
              <div className="panel-3d flex items-center gap-3 rounded-2xl bg-gradient-to-b from-teal-50 to-white p-4">
                <span className="icon-3d flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-b from-white to-teal-50 text-lg font-bold text-teal-800">{scan.customer.name.slice(0, 1).toUpperCase()}</span>
                <div>
                  <p className="text-sm text-slate-500">Customer</p>
                  <p className="text-lg font-semibold">{scan.customer.name}</p>
                  <p className="text-sm text-slate-500">{scan.customer.mobile}</p>
                </div>
              </div>
              {scan.offers.length === 0 ? <EmptyState title="No eligible offers" body="Create an active offer before awarding stamps." /> : (
                <>
                  <Field label="Offer">
                    <Select value={selected?.id ?? ""} onChange={(e) => setOfferId(e.target.value)}>
                      {scan.offers.map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}
                    </Select>
                  </Field>
                  {selected ? (
                    <div>
                      <div className="mb-2 flex justify-between text-sm font-medium"><span>{selected.current}/{selected.required}</span><span>{selected.remaining} remaining</span></div>
                      <div className="h-3 overflow-hidden rounded-full bg-teal-50 shadow-inner">
                        <div className="h-full rounded-full bg-gradient-to-r from-teal-800 via-teal-500 to-emerald-300 shadow-[0_0_12px_rgba(45,212,191,0.45)]" style={{ width: `${Math.min(100, (selected.current / Math.max(1, selected.required)) * 100)}%` }} />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Array.from({ length: Math.min(selected.required, 12) }).map((_, index) => (
                          <span key={index} className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${index < selected.current ? "bg-gradient-to-b from-teal-500 to-teal-800 text-white shadow-[0_4px_0_rgba(6,48,45,0.28)]" : "bg-gradient-to-b from-white to-slate-200 text-slate-400 shadow-inner"}`}>{index < selected.current ? "✓" : ""}</span>
                        ))}
                      </div>
                      {selected.rewardType === "spend" ? <div className="mt-3"><Field label="Purchase amount"><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field></div> : null}
                      {selected.rewardAvailable ? <p className="panel-3d mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-teal-800">Reward available: {selected.rewardDescription}</p> : null}
                      <div className="mt-4 flex gap-2">
                        <Button onClick={award} disabled={selected.rewardAvailable}>Award stamp</Button>
                        <Button variant="secondary" onClick={redeem} disabled={!selected.rewardAvailable}>Redeem reward</Button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function ShopCustomers() {
  const [search, setSearch] = useState("");
  const query = useShop("shop-customers", "/shop/customers", { search, limit: "50" });
  return (
    <div>
      <PageHeader title="Customers" subtitle="Customers who have earned progress at this shop." />
      <Toolbar>
        <Input className="max-w-xs" placeholder="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Toolbar>
      {query.data?.items?.length ? (
        <DataTable
          columns={["Name", "Mobile", "Status"]}
          rows={query.data.items.map((item: { name: string; mobile: string; status: string }) => [
            <span className="font-semibold text-slate-800">{item.name}</span>,
            item.mobile,
            <StatusBadge status={item.status} />,
          ])}
        />
      ) : <EmptyState title="No customers yet" body="Customers appear after their first stamp at this shop." />}
    </div>
  );
}

export function ShopCards() {
  const client = useQueryClient();
  const query = useShop("shop-cards", "/shop/loyalty-cards", { limit: "50" });
  async function adjust(id: string) {
    const stamps = window.prompt("Set stamp count");
    const reason = window.prompt("Reason for this audited adjustment");
    if (stamps == null || !reason) return;
    try {
      await api.post(`/shop/loyalty-cards/${id}/adjust`, { stamps: Number(stamps), reason });
      toast.success("Adjustment recorded");
      client.invalidateQueries({ queryKey: ["shop-cards"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div>
      <PageHeader title="Loyalty cards" subtitle="Progress stays server-calculated. Adjustments require a reason and are audited." />
      {query.data?.items?.length ? (
        <DataTable
          columns={["Customer", "Offer", "Stamps", "Cycle", ""]}
          rows={query.data.items.map((item: { _id: string; currentStamps: number; cycle: number; customerId?: { name?: string }; offerId?: { title?: string } }) => [
            <span className="font-semibold text-slate-800">{item.customerId?.name ?? ""}</span>,
            item.offerId?.title ?? "",
            <Badge tone="green">{item.currentStamps}</Badge>,
            item.cycle,
            <Button variant="secondary" className="px-3 py-1.5" onClick={() => adjust(item._id)}>Adjust</Button>,
          ])}
        />
      ) : <EmptyState title="No loyalty cards" body="A card is created when a customer receives the first stamp." />}
    </div>
  );
}

export function ShopTransactions() {
  const query = useShop("shop-transactions", "/shop/transactions", { limit: "50" });
  return (
    <div>
      <PageHeader title="Transactions" subtitle="Every stamp, redemption, and adjustment for this shop." />
      {query.data?.items?.length ? (
        <DataTable
          columns={["Type", "Customer", "Offer", "Before", "After", "When"]}
          rows={query.data.items.map((item: { type: string; customerId?: { name?: string }; offerId?: { title?: string }; stampsBefore: number; stampsAfter: number; createdAt: string }) => [
            <Badge>{item.type}</Badge>, item.customerId?.name ?? "", item.offerId?.title ?? "", item.stampsBefore, item.stampsAfter, new Date(item.createdAt).toLocaleString(),
          ])}
        />
      ) : <EmptyState title="No transactions" body="Confirmed scans are recorded here." />}
    </div>
  );
}

export function ShopRedemptions() {
  const query = useShop("shop-redemptions", "/shop/redemptions", { limit: "50" });
  return (
    <div>
      <PageHeader title="Redemptions" subtitle="Rewards redeemed at this shop." />
      {query.data?.items?.length ? (
        <DataTable
          columns={["Customer", "Offer", "When", "Transaction"]}
          rows={query.data.items.map((item: { customerId?: { name?: string }; offerId?: { title?: string }; redeemedAt: string; transactionId: string }) => [
            <span className="font-semibold text-slate-800">{item.customerId?.name ?? ""}</span>, item.offerId?.title ?? "", new Date(item.redeemedAt).toLocaleString(), item.transactionId,
          ])}
        />
      ) : <EmptyState title="No redemptions" body="Redeemed rewards appear here." />}
    </div>
  );
}

export function ShopReports() {
  const [type, setType] = useState("transactions");
  const query = useQuery({ queryKey: ["shop-reports", type], queryFn: async () => (await api.get("/shop/reports", { params: { type } })).data.data });
  const rows: Record<string, unknown>[] = query.data?.rows ?? [];
  const columns = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <div>
      <PageHeader
        title="Reports"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => downloadExport(`/shop/reports/export?type=${type}&format=csv`, `${type}.csv`)}>CSV</Button>
            <Button onClick={() => downloadExport(`/shop/reports/export?type=${type}&format=xlsx`, `${type}.xlsx`)}>Excel</Button>
          </div>
        }
      />
      <Toolbar>
        <Select className="max-w-xs" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="transactions">Transactions</option>
          <option value="customers">Customers</option>
          <option value="redemptions">Redemptions</option>
        </Select>
      </Toolbar>
      {rows.length ? <DataTable columns={columns} rows={rows.map((row) => columns.map((column) => String(row[column] ?? "")))} /> : <EmptyState title="No report rows" body="Reports fill in as loyalty activity is recorded." />}
    </div>
  );
}

export function ShopSettings() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["shop-profile"], queryFn: async () => (await api.get("/shop/profile")).data.data });
  const staff = useQuery({ queryKey: ["shop-staff"], queryFn: async () => (await api.get("/shop/staff")).data.data });
  const [hours, setHours] = useState("");
  const [member, setMember] = useState({ name: "", mobile: "", email: "", password: "" });
  if (query.isLoading) return <Skeleton className="h-40" />;
  async function saveHours(event: FormEvent) {
    event.preventDefault();
    try {
      const openingHours = hours
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [day, open, close] = line.split(",").map((part) => part.trim());
          return { day, open: open || "09:00", close: close || "21:00", closed: open === "closed" };
        });
      await api.put("/shop/settings", { openingHours });
      toast.success("Opening hours saved");
      client.invalidateQueries({ queryKey: ["shop-profile"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  async function addStaff(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/shop/staff", member);
      toast.success("Staff member added");
      client.invalidateQueries({ queryKey: ["shop-staff"] });
    } catch (error) {
      toast.error(apiError(error));
    }
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Opening hours and staff who can scan QR codes." />
      <Card>
        <h2 className="mb-3 font-semibold text-slate-900">Opening hours</h2>
        <form className="space-y-3" onSubmit={saveHours}>
          <Field label="Opening hours, one line per day: Monday, 09:00, 21:00">
            <Textarea
              rows={6}
              value={hours || (query.data.openingHours ?? []).map((item: { day: string; open: string; close: string }) => `${item.day}, ${item.open}, ${item.close}`).join("\n")}
              onChange={(e) => setHours(e.target.value)}
            />
          </Field>
          <Button>Save hours</Button>
        </form>
      </Card>
      <Card>
        <h2 className="font-semibold text-slate-900">Staff</h2>
        <div className="mt-3 space-y-2">
          {(staff.data ?? []).map((item: { _id: string; userId?: { name?: string; email?: string } }) => (
            <div key={item._id} className="panel-3d flex items-center gap-3 rounded-xl px-3 py-2 text-sm">
              <span className="icon-3d flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-white to-teal-50 font-bold text-teal-800">{String(item.userId?.name ?? "S").slice(0, 1)}</span>
              <p>{item.userId?.name} · {item.userId?.email}</p>
            </div>
          ))}
        </div>
        <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={addStaff}>
          <Input placeholder="Name" value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} required />
          <Input placeholder="Mobile" value={member.mobile} onChange={(e) => setMember({ ...member, mobile: e.target.value })} required />
          <Input placeholder="Email" value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} required />
          <Input placeholder="Password" type="password" value={member.password} onChange={(e) => setMember({ ...member, password: e.target.value })} required />
          <Button>Add staff</Button>
        </form>
      </Card>
    </div>
  );
}
