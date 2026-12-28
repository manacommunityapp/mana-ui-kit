import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { Input, Select } from "./Input";
import { NotificationBanner, type NotificationVariant } from "./NotificationBanner";
import { PageHeader } from "./PageHeader";

export interface AuthPanelClient {
  login(payload: { identifier: string; password?: string }): Promise<unknown>;
  sendSignupOtp(payload: { email: string; phone?: string }): Promise<{ message?: string }>;
  verifySignupOtp(payload: { email: string; phone?: string; code: string }): Promise<{ message?: string }>;
  register(payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    gender?: string;
    inviteCode?: string;
    block?: string;
    flatNo?: string;
    emailOtpCode?: string;
    consentToPrivacyNotice: boolean;
  }): Promise<unknown>;
  forgotPassword(email: string): Promise<{ message?: string }>;
  resetPassword(payload: { email: string; code: string; newPassword: string }): Promise<{ message?: string }>;
}

export interface AuthPanelProps {
  title?: string;
  description: string;
  auth: AuthPanelClient;
  onAuthenticated: () => Promise<void> | void;
  allowSignUp?: boolean;
  allowForgotPassword?: boolean;
  signUpTitle?: string;
  signUpDescription?: string;
  signUpNote?: string;
  /** Optional message displayed above the form (e.g. session expired notice). */
  notice?: string;
  noticeVariant?: NotificationVariant;
  footer?: ReactNode;
}

type AuthMode = "login" | "signup-details" | "signup-otp" | "forgot-email" | "forgot-reset";

function errorText(cause: unknown): string {
  return cause instanceof Error && cause.message ? cause.message : "Something went wrong. Please try again.";
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/**
 * Shared sign-in, 2-step email-OTP registration, and password-reset card for all Mana web portals.
 * Uses only the backend's existing /api/auth/* endpoints; self-registered accounts always start as USER.
 */
export function AuthPanel({
  title = "Sign in to Mana",
  description,
  auth,
  onAuthenticated,
  allowSignUp = true,
  allowForgotPassword = true,
  signUpTitle = "Create your Mana account",
  signUpDescription = "Verify your email to register as a Mana member.",
  signUpNote,
  notice,
  noticeVariant = "warning",
  footer,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Sign-in state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // Registration state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [gender, setGender] = useState("OTHER");
  const [inviteCode, setInviteCode] = useState("");
  const [block, setBlock] = useState("");
  const [flatNo, setFlatNo] = useState("");
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState("");

  // Reset state
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetPasswordValue, setResetPasswordValue] = useState("");

  function switchMode(next: AuthMode) {
    setError("");
    setInfo("");
    setMode(next);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await auth.login({ identifier: identifier.trim(), password });
      setPassword("");
      await onAuthenticated();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendSignupOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedPhone = normalizePhone(phone);
    if (!/^\d{10}$/.test(cleanedPhone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!consent) {
      setError("Please accept the Privacy Notice to create your account.");
      return;
    }
    if (inviteCode.trim() && (!block.trim() || !flatNo.trim())) {
      setError("Block and flat number are required when joining a community with an invite code.");
      return;
    }
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await auth.sendSignupOtp({ email: email.trim().toLowerCase(), phone: cleanedPhone });
      setInfo(res?.message || "A 6-digit verification code has been sent to your email.");
      setOtp("");
      setMode("signup-otp");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyAndRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedPhone = normalizePhone(phone);
    const cleanedEmail = email.trim().toLowerCase();
    const cleanedCode = otp.trim();
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await auth.verifySignupOtp({ email: cleanedEmail, phone: cleanedPhone, code: cleanedCode });
      await auth.register({
        fullName: fullName.trim(),
        email: cleanedEmail,
        phone: cleanedPhone,
        password: newPassword,
        gender,
        ...(inviteCode.trim()
          ? { inviteCode: inviteCode.trim(), block: block.trim(), flatNo: flatNo.trim() }
          : {}),
        emailOtpCode: cleanedCode,
        consentToPrivacyNotice: consent,
      });
      setNewPassword("");
      setOtp("");
      await onAuthenticated();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await auth.sendSignupOtp({ email: email.trim().toLowerCase(), phone: normalizePhone(phone) });
      setInfo(res?.message || "A new verification code has been sent.");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await auth.forgotPassword(resetEmail.trim().toLowerCase());
      setInfo(res?.message || "If an account exists with that email, a verification code has been sent.");
      setMode("forgot-reset");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const res = await auth.resetPassword({
        email: resetEmail.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword: resetPasswordValue,
      });
      setIdentifier(resetEmail.trim().toLowerCase());
      setResetCode("");
      setResetPasswordValue("");
      setMode("login");
      setInfo(res?.message || "Password updated. Sign in with your new password.");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const headerTitle =
    mode === "login"
      ? title
      : mode === "signup-details" || mode === "signup-otp"
        ? signUpTitle
        : "Reset your password";

  const headerDescription =
    mode === "login"
      ? description
      : mode === "signup-details"
        ? signUpDescription
        : mode === "signup-otp"
          ? `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`
          : mode === "forgot-email"
            ? "Enter your account email to receive a 6-digit reset code."
            : `Enter the reset code sent to ${resetEmail.trim().toLowerCase()} and choose a new password.`;

  return (
    <main className="mx-auto grid min-h-screen max-w-md place-items-center p-6">
      <Card className="w-full">
        <CardContent className="space-y-5 p-6">
          <PageHeader title={headerTitle} description={headerDescription} />

          {!info && !error && notice ? <NotificationBanner variant={noticeVariant}>{notice}</NotificationBanner> : null}
          {info ? <NotificationBanner variant="success">{info}</NotificationBanner> : null}
          {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}

          {mode === "login" ? (
            <form className="space-y-4" onSubmit={handleLogin}>
              <label className="block space-y-1.5 text-sm font-medium">
                Email or mobile number
                <Input autoComplete="username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Password
                <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
                {allowForgotPassword ? (
                  <button
                    type="button"
                    className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
                    onClick={() => {
                      setResetEmail(identifier.includes("@") ? identifier.trim() : "");
                      switchMode("forgot-email");
                    }}
                  >
                    Forgot password?
                  </button>
                ) : <span />}
                {allowSignUp ? (
                  <button
                    type="button"
                    className="font-medium text-emerald-700 hover:underline"
                    onClick={() => switchMode("signup-details")}
                  >
                    Create account
                  </button>
                ) : null}
              </div>
            </form>
          ) : null}

          {mode === "signup-details" ? (
            <form className="space-y-3" onSubmit={handleSendSignupOtp}>
              {signUpNote ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {signUpNote}
                </p>
              ) : null}
              <label className="block space-y-1 text-sm font-medium">
                Full name
                <Input autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Email address
                <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Mobile number
                <Input
                  type="tel"
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Password
                <Input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Gender
                <Select value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="OTHER">Prefer not to say / Other</option>
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                </Select>
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Community invite code <span className="font-normal text-slate-500">(optional)</span>
                <Input
                  placeholder="Leave blank to join a community later"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                />
              </label>
              {inviteCode.trim() ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-sm font-medium">
                    Block / Tower
                    <Input required value={block} onChange={(e) => setBlock(e.target.value)} />
                  </label>
                  <label className="block space-y-1 text-sm font-medium">
                    Flat number
                    <Input required value={flatNo} onChange={(e) => setFlatNo(e.target.value)} />
                  </label>
                </div>
              ) : null}
              <label className="flex items-start gap-2 pt-1 text-xs text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>I agree to the Mana Privacy Notice and consent to processing my details to create this account.</span>
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Sending code…" : "Send verification code"}
              </Button>
              <div className="text-center text-sm">
                <button type="button" className="font-medium text-slate-600 hover:text-slate-900 hover:underline" onClick={() => switchMode("login")}>
                  Already have an account? Sign in
                </button>
              </div>
            </form>
          ) : null}

          {mode === "signup-otp" ? (
            <form className="space-y-4" onSubmit={handleVerifyAndRegister}>
              <label className="block space-y-1.5 text-sm font-medium">
                6-digit verification code
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Creating account…" : "Verify & create account"}
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button type="button" className="font-medium text-slate-600 hover:underline" onClick={() => switchMode("signup-details")}>
                  Edit details
                </button>
                <button type="button" className="font-medium text-emerald-700 hover:underline" disabled={busy} onClick={() => void handleResendOtp()}>
                  Resend code
                </button>
              </div>
            </form>
          ) : null}

          {mode === "forgot-email" ? (
            <form className="space-y-4" onSubmit={handleForgotPassword}>
              <label className="block space-y-1.5 text-sm font-medium">
                Email address
                <Input type="email" autoComplete="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Sending reset code…" : "Send reset code"}
              </Button>
              <div className="text-center text-sm">
                <button type="button" className="font-medium text-slate-600 hover:underline" onClick={() => switchMode("login")}>
                  Back to sign in
                </button>
              </div>
            </form>
          ) : null}

          {mode === "forgot-reset" ? (
            <form className="space-y-4" onSubmit={handleResetPassword}>
              <label className="block space-y-1.5 text-sm font-medium">
                6-digit reset code
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                New password
                <Input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                />
              </label>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Updating password…" : "Reset password"}
              </Button>
              <div className="text-center text-sm">
                <button type="button" className="font-medium text-slate-600 hover:underline" onClick={() => switchMode("login")}>
                  Back to sign in
                </button>
              </div>
            </form>
          ) : null}

          {footer}
        </CardContent>
      </Card>
    </main>
  );
}
