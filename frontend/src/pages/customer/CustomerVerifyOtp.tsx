
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { APP_NAME } from "../../utils/cn";
import { Field, Input } from "../../components/ui";
import { api, apiError } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

interface LocationState {
  mobile?: string;
}

export function CustomerVerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyCustomerOtp } = useAuth();

  const state = location.state as LocationState | null;
  const mobile = state?.mobile ?? "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!mobile) {
      toast.error("Mobile number is missing. Please register again.");
      navigate("/customer/register");
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      await verifyCustomerOtp(mobile, otp.trim());
      toast.success("Mobile number verified successfully!");
      navigate("/customer/dashboard");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!mobile) {
      toast.error("Mobile number is missing. Please register again.");
      navigate("/customer/register");
      return;
    }

    setResending(true);

    try {
      await api.post("/auth/customer/send-otp", {
        mobile,
        purpose: "register",
      });

      toast.success("A new OTP has been sent.");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fff8fd] px-5 py-10">
      <div className="w-full max-w-[480px] rounded-[30px] border border-[#f1e1f2] bg-white/90 px-7 py-9 shadow-[0_12px_35px_rgba(105,55,120,0.10)] sm:px-10">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f9e7fa] text-[#a33c9e]">
          <ShieldCheck size={27} />
        </div>

        <p className="flex items-center gap-2 text-sm font-semibold text-[#963ca5]">
          <Sparkles size={16} />
          {APP_NAME}
        </p>

        <h1 className="mt-3 text-[30px] font-bold tracking-tight text-[#32183f]">
          Verify your mobile
        </h1>

        <p className="mt-2 text-sm leading-6 text-[#74647b]">
          Enter the 6-digit verification code sent to your registered mobile
          number.
        </p>

        {mobile && (
          <p className="mt-3 text-sm font-semibold text-[#8735a5]">
            Mobile number: {mobile}
          </p>
        )}

        <form className="mt-7 space-y-5" onSubmit={handleVerify}>
          <Field label="Verification code">
            <Input
              name="otp"
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6-digit OTP"
              maxLength={6}
              required
            />
          </Field>

          <button
            type="submit"
            disabled={loading || !mobile}
            className="w-full rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-base font-bold text-white shadow-[0_5px_12px_rgba(151,55,174,0.25)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify & Continue"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-[#74647b]">
            Didn't receive the code?
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending || !mobile}
            className="mt-2 text-sm font-bold text-[#8735a5] hover:underline disabled:opacity-60"
          >
            {resending ? "Sending..." : "Resend OTP"}
          </button>
        </div>

        <p className="mt-7 text-center text-sm text-[#65566d]">
          Wrong mobile number?{" "}
          <Link
            to="/customer/register"
            className="font-bold text-[#8735a5] hover:underline"
          >
            Register again
          </Link>
        </p>
      </div>
    </div>
  );
}

