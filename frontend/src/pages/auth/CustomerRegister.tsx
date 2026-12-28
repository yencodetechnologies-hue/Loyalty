
import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gift, Sparkles } from "lucide-react";
import { APP_NAME } from "../../utils/cn";
import { Field, Input, PasswordInput } from "../../components/ui";
import { toast } from "sonner";
import { api, apiError } from "../../services/api";
import CreateAccountLeft from "../../assets/optimized/CreateAccountLeft.jpg";

export function CustomerRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/customer/register", {
        fullName: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        password: form.password,
      });

      toast.success("Account created! Please verify your mobile number.");

      navigate("/customer/verify-otp", {
        state: {
          mobile: form.mobile.trim(),
        },
      });
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#fff8fd] lg:grid-cols-[0.9fr_1.1fr]">
      <section
        className="relative hidden min-h-screen overflow-hidden bg-cover bg-center px-12 py-12 text-[#51245f] lg:flex lg:flex-col"
        style={{ backgroundImage: `url(${CreateAccountLeft})` }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c16bd0] to-[#9142b0] text-xl font-extrabold text-white shadow-lg">
            LR
          </span>
          <p className="text-xl font-bold text-[#54265f]">{APP_NAME}</p>
        </div>

        <div className="relative z-10 mt-24 max-w-[540px]">
          <p className="text-base font-bold uppercase tracking-[0.18em] text-[#a33c9e]">
            Join the Rewards Club
          </p>

          <h2 className="mt-6 font-serif text-[48px] font-bold leading-[1.25] text-[#51245f]">
            Your favourite shops. Your exclusive rewards.
          </h2>

          <div className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-[#e64b9c] to-[#a84bc4]" />

          <p className="mt-8 max-w-[390px] text-xl leading-8 text-[#68436f]">
            Create your account, discover participating shops,
            collect stamps and enjoy rewards every time you shop.
          </p>
        </div>

        <div className="relative z-10 mt-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <Gift size={19} />
            Rewards made special for you
          </span>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-[#fff8fd] px-5 py-10 lg:px-12">
        <div className="w-full max-w-[560px]">
          <div className="rounded-[30px] border border-[#f1e1f2] bg-white/90 px-7 py-8 shadow-[0_12px_35px_rgba(105,55,120,0.10)] sm:px-10">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f9e7fa] text-[#a33c9e]">
              <Sparkles size={24} />
            </div>

            <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">Discover &amp; Earn</p>

            <h1 className="mt-2 text-3xl font-bold text-[#32183f] sm:text-4xl">
              Create your account
            </h1>

            <p className="mt-1 text-sm text-[#74647b]">
              Join and start collecting rewards from your favourite shops.
            </p>

            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              <Field label="Full name">
                <Input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />
              </Field>

              <Field label="Email address">
                <Input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  required
                />
              </Field>

              <Field label="Mobile number">
                <Input
                  name="mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="Enter your mobile number"
                  required
                />
              </Field>

              <Field label="Password">
                <PasswordInput
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
              </Field>

              <Field label="Confirm password">
                <PasswordInput
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  required
                />
              </Field>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-base font-bold text-white shadow-[0_5px_12px_rgba(151,55,174,0.25)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#65566d]">
              Already have an account?{" "}
              <Link to="/customer/login" className="font-bold text-[#8735a5] hover:underline">
                Sign in
              </Link>
            </p>

            <p className="mt-4 text-center text-sm text-[#65566d]">
              Are you a shop owner?{" "}
              <Link to="/shop/login" className="font-bold text-[#8735a5] hover:underline">
                Shop Login
              </Link>
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-[#a99baa]">
            Customer Registration · {APP_NAME}
          </p>
        </div>
      </section>
    </div>
  );
}
