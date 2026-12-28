
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store } from "lucide-react";
import { api, apiError } from "../../services/api";
import { APP_NAME } from "../../utils/cn";
import { Field, Input } from "../../components/ui";
import { ShopLocationPicker, type ShopLocation } from "../../components/ShopLocationPicker";
import { toast } from "sonner";
import CreateAccountLeft from "../../assets/optimized/CreateAccountLeft.jpg";

export function ShopRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    ownerName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    category: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    location: null as ShopLocation | null,
  });

  const [loading, setLoading] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const {
        confirmPassword,
        ...registrationData
      } = form;

      await api.post("/auth/shop/register", {
        ...registrationData,
        location: registrationData.location ?? undefined,
      });

      toast.success(
        "Registration submitted! Awaiting admin approval."
      );

      navigate("/shop/login");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#fff8fd] lg:grid-cols-[0.9fr_1.1fr]">

      {/* LEFT SIDE */}
      <section
        className="relative hidden min-h-screen overflow-hidden bg-cover bg-center px-12 py-12 text-[#51245f] lg:flex lg:flex-col"
        style={{
          backgroundImage: `url(${CreateAccountLeft})`,
        }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c16bd0] to-[#9142b0] text-xl font-extrabold text-white shadow-lg">
            LR
          </span>

          <p className="text-xl font-bold text-[#54265f]">
            {APP_NAME}
          </p>
        </div>

        <div className="relative z-10 mt-24 max-w-[540px]">
          <p className="text-base font-bold uppercase tracking-[0.18em] text-[#a33c9e]">
            Join Loyalty Rewards
          </p>

          <h2 className="mt-6 font-serif text-[48px] font-bold leading-[1.25] text-[#51245f]">
            Grow your business. Reward your loyal customers.
          </h2>

          <div className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-[#e64b9c] to-[#a84bc4]" />

          <p className="mt-8 max-w-[390px] text-xl leading-8 text-[#68436f]">
            Create your shop account and start building
            meaningful customer relationships.
          </p>
        </div>

        <div className="relative z-10 mt-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c88bd6] bg-white/65 px-5 py-3 text-sm font-semibold text-[#682d82] shadow-sm backdrop-blur-sm">
            <Store size={19} />
            Join our shop community
          </span>
        </div>
      </section>

      {/* RIGHT SIDE */}
      <section className="flex min-h-screen items-center justify-center bg-[#fff8fd] px-5 py-10 lg:px-12">
        <div className="w-full max-w-[560px]">

          <div className="rounded-[30px] border border-[#f1e1f2] bg-white/90 px-7 py-8 shadow-[0_12px_35px_rgba(105,55,120,0.10)] sm:px-10">

            <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
              Shop Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#32183f] sm:text-4xl">
              Create your shop account
            </h1>

            <p className="mt-1 text-sm text-[#74647b]">
              Register your business to get started.
            </p>

            <form
              className="mt-7 space-y-4"
              onSubmit={handleSubmit}
            >
              <Field label="Shop name">
                <Input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter shop name"
                  required
                />
              </Field>

              <Field label="Owner name">
                <Input
                  name="ownerName"
                  value={form.ownerName}
                  onChange={handleChange}
                  placeholder="Enter owner name"
                  required
                />
              </Field>

              <Field label="Email address">
                <Input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  required
                />
              </Field>

              <Field label="Mobile number">
                <Input
                  name="mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="Enter mobile number"
                  required
                />
              </Field>

              <Field label="Shop category">
                <Input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="e.g. Restaurant, Juice Shop"
                  required
                />
              </Field>

              <Field label="Shop address">
                <Input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter shop address"
                  required
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="City">
                  <Input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    required
                  />
                </Field>

                <Field label="State">
                  <Input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    required
                  />
                </Field>
              </div>

              <ShopLocationPicker
                value={form.location}
                onChange={(location) => setForm((current) => ({ ...current, location }))}
              />

              <Field label="Password">
                <Input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                />
              </Field>

              <Field label="Confirm password">
                <Input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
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
              <Link
                to="/shop/login"
                className="font-bold text-[#8735a5] hover:underline"
              >
                Sign in
              </Link>
            </p>

          </div>

          <p className="mt-5 text-center text-xs text-[#a99baa]">
            Shop registration · {APP_NAME}
          </p>
        </div>
      </section>
    </div>
  );
}
