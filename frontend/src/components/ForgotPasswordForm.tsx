import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Field, Input, PasswordInput } from "./ui";
import { api, apiError } from "../services/api";

type ResetRole = "customer" | "shop" | "admin";

interface ForgotPasswordFormProps {
  role: ResetRole;
  initialIdentifier: string;
  onCancel: () => void;
}

export function ForgotPasswordForm({ role, initialIdentifier, onCancel }: ForgotPasswordFormProps) {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [devOtp, setDevOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (step === "request") {
        const response = await api.post("/auth/forgot-password", { role, identifier });
        setDevOtp(response.data.data.devOtp ?? "");
        setStep("reset");
      } else if (step === "reset") {
        await api.post("/auth/reset-password", { role, identifier, otp, password });
        setStep("done");
      }
    } catch (submitError) {
      setError(apiError(submitError));
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <div className="mt-6 rounded-[5px] border border-emerald-200 bg-emerald-50 p-5 text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={30} />
        <p className="mt-2 font-semibold text-emerald-900">Password updated</p>
        <p className="mt-1 text-sm text-emerald-800">You can now sign in with your new password.</p>
        <button type="button" onClick={onCancel} className="mt-4 text-sm font-bold text-[#8735a5] hover:underline">
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={submit}>
      <div>
        <h2 className="text-xl font-bold text-[#32183f]">Reset your password</h2>
        <p className="mt-1 text-sm text-[#74647b]">
          {step === "request"
            ? "We’ll send a one-time code to the mobile number on your account."
            : "Enter the code and choose a new password."}
        </p>
      </div>

      <Field label={role === "admin" ? "Admin email" : "Email or mobile"}>
        <Input
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          autoComplete="username"
          required
          disabled={step === "reset"}
        />
      </Field>

      {step === "reset" && (
        <>
          <Field label="6-digit reset code">
            <Input
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              minLength={6}
              maxLength={6}
              required
            />
          </Field>
          {devOtp && <p className="text-xs font-semibold text-amber-700">Development code: {devOtp}</p>}
          <Field label="New password">
            <PasswordInput
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </Field>
        </>
      )}

      {error && <p role="alert" className="rounded-[5px] bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-[5px] bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {loading ? "Please wait..." : step === "request" ? "Send reset code" : "Update password"}
      </button>
      <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 text-sm font-semibold text-[#8735a5] hover:underline">
        <ArrowLeft size={15} /> Back to sign in
      </button>
    </form>
  );
}
