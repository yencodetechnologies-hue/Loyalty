
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gift, QrCode } from "lucide-react";
import { toast } from "sonner";
import { APP_NAME } from "../../utils/cn";
import { Field, Input, PasswordInput } from "../../components/ui";
import CustomerLoginLeft from "../../assets/optimized/CustomerLoginLeft.jpg";
import { useAuth } from "../../context/AuthContext";
import { apiError } from "../../services/api";
import { LoginTypeToggle } from "../../components/LoginTypeToggle";
import { ForgotPasswordForm } from "../../components/ForgotPasswordForm";

export function CustomerLogin() {
  const navigate = useNavigate();
  const { loginCustomer } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!identifier.trim() || !password) {
      toast.error("Please enter your email or mobile number and password.");
      return;
    }

    setLoading(true);

    try {
      await loginCustomer(identifier.trim(), password);
      toast.success("Login successful!");
      navigate("/customer/dashboard");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#fff8fd] lg:grid-cols-[1.05fr_0.95fr]">
      <section
        className="relative hidden min-h-screen overflow-hidden bg-cover bg-center px-12 py-12 text-[#51245f] lg:flex lg:flex-col"
        style={{ backgroundImage: `url(${CustomerLoginLeft})` }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c16bd0] to-[#9142b0] text-xl font-extrabold text-white shadow-lg">
            LR
          </span>
          <p className="text-xl font-bold text-[#54265f]">{APP_NAME}</p>
        </div>

        <div className="relative z-10 mt-24 max-w-[540px]">
          <p className="text-base font-bold uppercase tracking-[0.18em] text-[#a33c9e]">
            Your Rewards Journey
            <span className="ml-4 inline-block w-16 border-t-2 border-[#d98bc8] align-middle" />
          </p>

          <h2 className="mt-6 max-w-[520px] font-serif text-[48px] font-bold leading-[1.25] text-[#51245f]">
            Every purchase brings you closer to a reward.
          </h2>

          <div className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-[#e64b9c] to-[#a84bc4]" />

          <p className="mt-8 max-w-[390px] text-xl leading-8 text-[#68436f]">
            Discover your favourite shops, collect loyalty stamps,
            and enjoy exciting rewards along the way.
          </p>
        </div>

        <div className="relative z-10 mt-auto flex flex-wrap gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <Gift size={19} />
            Exciting rewards
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <QrCode size={19} />
            Easy QR scanning
          </span>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-[#fff8fd] px-6 py-8 lg:px-12">
        <div className="w-full max-w-[560px]">
          <div className="relative rounded-[30px] border border-[#f1e1f2] bg-white/90 px-8 py-9 shadow-[0_12px_35px_rgba(105,55,120,0.10)]">
            <LoginTypeToggle active="customer" />
            <div className="relative z-10">
              <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">Discover &amp; Earn</p>

              <h1 className="mt-2 text-3xl font-bold text-[#32183f] sm:text-4xl">
                Welcome Back!
              </h1>

              <p className="mt-1 text-sm text-[#74647b]">
                Sign in to explore offers and track your rewards.
              </p>

              {showForgotPassword ? (
                <ForgotPasswordForm
                  role="customer"
                  initialIdentifier={identifier}
                  onCancel={() => setShowForgotPassword(false)}
                />
              ) : <>
              <form className="mt-7 space-y-5" onSubmit={onSubmit}>
                <Field label="Email or mobile">
                  <Input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter your email or mobile"
                    required
                  />
                </Field>

                <Field label="Password">
                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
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

              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="mt-3 block w-full text-right text-sm font-semibold text-[#8735a5] hover:underline"
              >
                Forgot password?
              </button>
              </>}

              <p className="mt-6 text-center text-sm text-[#65566d]">
                New here?{" "}
                <Link to="/customer/register" className="font-bold text-[#8735a5] hover:underline">
                  Create an account
                </Link>
              </p>

            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#a99baa]">
            Your loyalty journey starts here · {APP_NAME}
          </p>
        </div>
      </section>
    </div>
  );
}
