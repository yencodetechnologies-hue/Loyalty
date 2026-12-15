import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { QrCode, Store } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api, apiError } from "../../services/api";
import { APP_NAME } from "../../utils/cn";
import { Button, Card, Field, Input } from "../../components/ui";
import { toast } from "sonner";

export function ShopLogin() {
  const { loginShop } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("owner@freshjuice.local");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await loginShop(identifier, password);
      navigate("/shop/dashboard");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  async function acceptInvite(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/auth/shop/accept-invite", { token: invite, password: invitePassword });
      toast.success("Password set. Sign in with your email.");
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#0e5a54_0%,#0b3f3c_48%,#062826_100%)] px-12 py-14 text-white shadow-[inset_-18px_0_40px_rgba(0,0,0,0.18)] lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <span className="icon-3d flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-b from-white/25 to-white/5 font-extrabold">LR</span>
          <p className="text-lg font-bold">{APP_NAME}</p>
        </div>
        <div className="relative max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">Shop workspace</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-tight">Scan, stamp, and reward customers at the counter.</h2>
          <p className="mt-4 text-sm leading-6 text-teal-50/75">Manage offers, loyalty cards, and daily activity for this shop.</p>
        </div>
        <div className="relative flex gap-3 text-sm text-teal-50/80">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5"><Store size={15} /> Shop tools</span>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5"><QrCode size={15} /> QR scanning</span>
        </div>
      </section>
      <section className="stage-3d flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-4">
          <Card className="p-7 [transform:rotateX(4deg)]">
            <p className="text-sm font-semibold text-teal-700">{APP_NAME}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">Shop login</h1>
            <p className="mt-1 text-sm text-slate-500">Use the owner or staff account for this shop.</p>
            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
              <Field label="Email or mobile"><Input value={identifier} onChange={(e) => setIdentifier(e.target.value)} required /></Field>
              <Field label="Password"><Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required /></Field>
              <Button className="w-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</Button>
            </form>
            <p className="mt-4 text-sm text-slate-500">Administrator? <Link className="font-semibold text-teal-700" to="/admin/login">Open admin login</Link></p>
          </Card>
          <Card>
            <h2 className="font-semibold">Accept invitation</h2>
            <p className="mt-1 text-sm text-slate-500">Set a password if the shop was created without one.</p>
            <form className="mt-4 space-y-3" onSubmit={acceptInvite}>
              <Field label="Invitation token"><Input value={invite} onChange={(e) => setInvite(e.target.value)} /></Field>
              <Field label="New password"><Input type="password" value={invitePassword} onChange={(e) => setInvitePassword(e.target.value)} /></Field>
              <Button variant="secondary" className="w-full">Set password</Button>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
}
