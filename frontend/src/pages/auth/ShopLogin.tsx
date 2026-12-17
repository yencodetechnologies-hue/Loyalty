
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { QrCode, Store } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api, apiError } from "../../services/api";
import { APP_NAME } from "../../utils/cn";
import { Field, Input } from "../../components/ui";
import { toast } from "sonner";
import LoginLeft from "../../assets/LoginLeft.png";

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
      await api.post("/auth/shop/accept-invite", {
        token: invite,
        password: invitePassword,
      });

      toast.success("Password set. Sign in with your email.");
      setInvite("");
      setInvitePassword("");
    } catch (error) {
      toast.error(apiError(error));
    }
  }

  return (
    <div className="grid min-h-screen bg-[#fff8fd] lg:grid-cols-[1.05fr_0.95fr]">

      {/* LEFT SIDE */}
      <section
        className="relative hidden min-h-screen overflow-hidden bg-cover bg-center px-12 py-12 text-[#51245f] lg:flex lg:flex-col"
        style={{
          backgroundImage: `url(${LoginLeft})`,
        }}
      >
        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c16bd0] to-[#9142b0] text-xl font-extrabold text-white shadow-lg">
            LR
          </span>

          <p className="text-xl font-bold text-[#54265f]">
            {APP_NAME}
          </p>
        </div>

        {/* Main Text */}
        <div className="relative z-10 mt-24 max-w-[540px]">
          <p className="text-base font-bold uppercase tracking-[0.18em] text-[#a33c9e]">
            Shop Workspace
            <span className="ml-4 inline-block w-16 border-t-2 border-[#d98bc8] align-middle" />
          </p>

          <h2 className="mt-6 max-w-[520px] font-serif text-[48px] font-bold leading-[1.25] text-[#51245f]">
            Scan, stamp, and reward customers at the counter.
          </h2>

          <div className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-[#e64b9c] to-[#a84bc4]" />

          <p className="mt-8 max-w-[390px] text-xl leading-8 text-[#68436f]">
            Manage offers, loyalty cards, and daily activity for your shop.
          </p>
        </div>

        {/* Bottom Labels */}
        <div className="relative z-10 mt-auto flex gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <Store size={19} />
            Shop tools
          </span>

          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <QrCode size={19} />
            QR scanning
          </span>
        </div>
      </section>

      {/* RIGHT SIDE */}
      <section className="flex min-h-screen items-center justify-center bg-[#fff8fd] px-6 py-8 lg:px-12">
        <div className="w-full max-w-[560px] space-y-5">

          {/* SHOP LOGIN CARD */}
          <div className="relative rounded-[30px] border border-[#f1e1f2] bg-white/90 px-8 py-7 shadow-[0_12px_35px_rgba(105,55,120,0.10)]">

            <div className="relative z-10">
              <p className="text-sm font-semibold text-[#963ca5]">
                {APP_NAME}
              </p>

              <h1 className="mt-2 text-[30px] font-bold tracking-tight text-[#32183f]">
                Shop Login
              </h1>

              <p className="mt-1 text-sm text-[#74647b]">
                Use the owner or staff account for this shop.
              </p>

              <form className="mt-5 space-y-4" onSubmit={onSubmit}>
                <Field label="Email or mobile">
                  <Input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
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

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-base font-bold text-white shadow-[0_5px_12px_rgba(151,55,174,0.25)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
              </form>

              {/* CREATE ACCOUNT LINK */}
              <p className="mt-4 text-center text-sm text-[#65566d]">
                New shop?{" "}
                <Link
                  to="/shop/register"
                  className="font-bold text-[#8735a5] hover:underline"
                >
                  Create an account
                </Link>
              </p>

              <p className="mt-5 text-sm text-[#65566d]">
                Administrator?{" "}
                <Link
                  className="font-bold text-[#8735a5] hover:underline"
                  to="/admin/login"
                >
                  Open admin login
                </Link>
              </p>
            </div>
          </div>

          {/* ACCEPT INVITATION CARD */}
          <div className="rounded-[30px] border border-[#f1e1f2] bg-white/90 px-8 py-6 shadow-[0_12px_35px_rgba(105,55,120,0.10)]">
            <h2 className="text-2xl font-bold text-[#32183f]">
              Accept invitation
            </h2>

            <p className="mt-1 text-sm text-[#74647b]">
              Set a password if the shop was created without one.
            </p>

            <form className="mt-4 space-y-4" onSubmit={acceptInvite}>
              <Field label="Invitation token">
                <Input
                  value={invite}
                  onChange={(e) => setInvite(e.target.value)}
                  required
                />
              </Field>

              <Field label="New password">
                <Input
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  required
                />
              </Field>

              <button
                type="submit"
                className="w-full rounded-full bg-gradient-to-r from-[#ead2ff] to-[#d5a8f4] py-3 font-bold text-[#67318c] shadow-[0_4px_10px_rgba(151,90,190,0.18)] transition hover:-translate-y-0.5"
              >
                Set password
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#a99baa]">
            Secure shop access · {APP_NAME}
          </p>
        </div>
      </section>
    </div>
  );
}
