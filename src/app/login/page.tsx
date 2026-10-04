"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFrame, Field } from "@/components/AuthFrame";
import { btn } from "@/components/ui";
import { enterDemoAccount, logIn } from "@/lib/account";
import { useT } from "@/lib/i18n";
import { getState } from "@/lib/store";

export default function LogIn() {
  const router = useRouter();
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <AuthFrame>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-deep">{t("loginTitle")}</h1>
      <p className="mt-1 text-[17px] text-muted">{t("loginSub")}</p>

      <form
        className="mt-8 flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await logIn(email, password);
          setBusy(false);
          if (!ok) return setWrong(true);
          router.push(getState().profile ? "/home" : "/onboarding");
        }}
      >
        <Field
          label={t("fieldEmail")}
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setWrong(false);
          }}
          autoComplete="email"
        />
        <Field
          label={t("fieldPassword")}
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setWrong(false);
          }}
          autoComplete="current-password"
          error={wrong ? t("loginWrong") : undefined}
        />
        <button type="submit" className={`${btn.primary} mt-2`} disabled={busy || !email || !password}>
          {t("logIn")}
        </button>
      </form>

      <p className="mt-5 text-center text-[15px] text-muted">
        {t("noAccount")}{" "}
        <Link href="/signup" className="font-semibold text-teal">
          {t("createNew")}
        </Link>
      </p>
      <button
        type="button"
        className="mx-auto mt-8 block text-[13px] font-semibold text-muted underline-offset-4 hover:underline"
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
