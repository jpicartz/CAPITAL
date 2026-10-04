"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFrame, Field } from "@/components/AuthFrame";
import { btn } from "@/components/ui";
import { enterDemoAccount, signUp } from "@/lib/account";
import { useT } from "@/lib/i18n";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUp() {
  const router = useRouter();
  const t = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: name.trim() ? undefined : t("nameRequired"),
    email: EMAIL.test(email.trim()) ? undefined : t("emailInvalid"),
    password: password.length >= 6 ? undefined : t("passwordShort"),
  };
  const valid = !errors.name && !errors.email && !errors.password;

  return (
    <AuthFrame>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-deep">{t("signupTitle")}</h1>
      <p className="mt-1 text-[17px] text-muted">{t("signupSub")}</p>

      <form
        className="mt-8 flex flex-col gap-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (!valid) return;
          setBusy(true);
          await signUp(name, email, password);
          router.push("/onboarding");
        }}
      >
        <Field label={t("fieldName")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" error={tried ? errors.name : undefined} />
        <Field
          label={t("fieldEmail")}
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          error={tried ? errors.email : undefined}
        />
        <Field
          label={t("fieldPassword")}
          hint={t("passwordHint")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          error={tried ? errors.password : undefined}
        />
        <button type="submit" className={`${btn.accent} mt-2`} disabled={busy}>
          {t("createAccount")}
        </button>
      </form>

      <p className="mt-5 text-center text-[15px] text-muted">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-teal">
          {t("logIn")}
        </Link>
      </p>
      <p className="mt-6 text-center text-[13px] text-muted">{t("nextProfile")}</p>
      <button
        type="button"
        className="mx-auto mt-6 block text-[13px] font-semibold text-muted underline-offset-4 hover:underline"
        onClick={async () => {
          await enterDemoAccount();
          router.push("/home");
        }}
      >
        {t("useDemoAccount")}
      </button>
    </AuthFrame>
  );
}
