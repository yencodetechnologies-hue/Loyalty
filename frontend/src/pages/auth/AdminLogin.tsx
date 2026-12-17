
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gift, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiError } from "../../services/api";
import { APP_NAME } from "../../utils/cn";
import { Button, Card, Field, Input } from "../../components/ui";
import { toast } from "sonner";
import AdminLoginLeft from "../../assets/AdminLoginLeft.png";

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
    <div className="grid min-h-screen bg-[#fff7fd] lg:grid-cols-[1.05fr_0.95fr]">

      {/* LEFT SIDE */}
      <section
        className="relative hidden min-h-screen overflow-hidden bg-cover bg-center bg-no-repeat px-12 py-14 text-[#42134f] lg:flex lg:flex-col lg:justify-between"
        style={{
          backgroundImage: `url(${AdminLoginLeft})`,
        }}
      >
        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-xl font-extrabold text-white shadow-lg">
            LR
          </span>

          <p className="text-xl font-bold text-[#42134f]">
            {APP_NAME}
          </p>
        </div>

        {/* Main text */}
        <div className="relative z-10 -translate-y-12 max-w-[550px]">
          <div className="flex items-center gap-4">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-purple-800">
              Platform Control
            </p>

            <span className="h-[2px] w-20 rounded-full bg-purple-400" />
          </div>

          <h2 className="mt-5 text-5xl font-extrabold leading-[1.15] tracking-tight text-[#351044]">
            Run every shop, customer, and reward from one place.
          </h2>

          <div className="mt-5 h-1 w-28 rounded-full bg-gradient-to-r from-pink-400 to-purple-500" />

          <p className="mt-6 max-w-md text-lg leading-8 text-[#583b68]">
            Approve shops, review loyalty activity, and keep the network
            consistent.
          </p>
        </div>

        {/* Bottom features */}
        <div className="relative z-10 flex flex-wrap gap-3 text-sm font-semibold text-[#54216b]">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/70 bg-white/65 px-4 py-3 shadow-sm backdrop-blur-sm">
            <ShieldCheck size={17} />
            Secure admin access
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/70 bg-white/65 px-4 py-3 shadow-sm backdrop-blur-sm">
            <Gift size={17} />
            Rewards overview
          </span>
        </div>
      </section>

      {/* RIGHT SIDE */}
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#fffafd] via-[#fdf1ff] to-[#f3e5ff] px-5 py-12 sm:px-10 lg:px-14">

        <div className="w-full max-w-[500px]">

          {/* Login card */}
          <Card className="relative overflow-hidden rounded-[28px] border border-purple-100/80 bg-white/90 p-8 shadow-[0_20px_60px_rgba(132,68,160,0.13)] sm:p-10">

            {/* Decorative glow */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-purple-200/40 blur-3xl" />

            <div className="relative z-10">
              <p className="text-sm font-bold text-purple-700">
                {APP_NAME}
              </p>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#351044] sm:text-4xl">
                Super Admin Login
              </h1>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Sign in to manage the loyalty network.
              </p>

              <form className="mt-8 space-y-6" onSubmit={onSubmit}>

                <Field label="Email">
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    required
                  />
                </Field>

                <Field label="Password">
                  <Input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    required
                  />
                </Field>

                <Button
                  className="w-full !rounded-full !bg-gradient-to-r !from-pink-500 !to-purple-600 !py-3 !font-bold !text-white shadow-[0_8px_20px_rgba(174,64,190,0.25)] hover:!from-pink-600 hover:!to-purple-700"
                  disabled={loading}
                >
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <div className="mt-7 border-t border-purple-100 pt-6">
                <p className="text-sm text-slate-500">
                  Shop owner?{" "}
                  <Link
                    className="font-bold text-purple-700 transition-colors hover:text-pink-600"
                    to="/shop/login"
                  >
                    Open shop login
                  </Link>
                </p>
              </div>
            </div>
          </Card>

          <p className="mt-6 text-center text-xs text-purple-400">
            Secure platform access · {APP_NAME}
          </p>
        </div>
      </section>
    </div>
  );
}
