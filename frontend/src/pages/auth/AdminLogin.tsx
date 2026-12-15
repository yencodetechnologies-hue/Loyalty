import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gift, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiError } from "../../services/api";
import { APP_NAME } from "../../utils/cn";
import { Button, Card, Field, Input } from "../../components/ui";
import { toast } from "sonner";

export function AdminLogin() {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@loyalty.local");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await loginAdmin(email, password);
      navigate("/admin/dashboard");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#0e5a54_0%,#0b3f3c_48%,#062826_100%)] px-12 py-14 text-white shadow-[inset_-18px_0_40px_rgba(0,0,0,0.18)] lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="absolute bottom-10 left-10 h-40 w-40 rounded-full bg-emerald-300/10 blur-xl" />
        <div className="relative flex items-center gap-3">
          <span className="icon-3d flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-b from-white/25 to-white/5 font-extrabold">LR</span>
          <p className="text-lg font-bold">{APP_NAME}</p>
        </div>
        <div className="relative max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">Platform control</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-tight">Run every shop, customer, and reward from one place.</h2>
          <p className="mt-4 text-sm leading-6 text-teal-50/75">Approve shops, review loyalty activity, and keep the network consistent.</p>
        </div>
        <div className="relative flex gap-3 text-sm text-teal-50/80">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5"><ShieldCheck size={15} /> Secure admin access</span>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5"><Gift size={15} /> Rewards overview</span>
        </div>
      </section>
      <section className="stage-3d flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md p-7 [transform:rotateX(4deg)]">
          <p className="text-sm font-semibold text-teal-700">{APP_NAME}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Super Admin login</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage the loyalty network.</p>
          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <Field label="Email"><Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required /></Field>
            <Field label="Password"><Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required /></Field>
            <Button className="w-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</Button>
          </form>
          <p className="mt-4 text-sm text-slate-500">Shop owner? <Link className="font-semibold text-teal-700" to="/shop/login">Open shop login</Link></p>
        </Card>
      </section>
    </div>
  );
}
