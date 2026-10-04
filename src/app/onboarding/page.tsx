"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { Screen, StepDots, TopBar, btn } from "@/components/ui";
import { useLang, useT } from "@/lib/i18n";
import { useDictation, useSpeechSupported } from "@/lib/speech";
import { setState, useAppState, useHydrated } from "@/lib/store";
import type { Lang, Profile } from "@/lib/types";

const BUSINESS_TYPES = ["bizHandmade", "bizClothing", "bizFood", "bizVintage", "bizServices", "bizOther"] as const;

/** Languages from the roadmap. Only Spanish and English are live in the demo. */
const LANGUAGES: { code: string; label: string; live: boolean }[] = [
  { code: "es", label: "Español", live: true },
  { code: "en", label: "English", live: true },
  { code: "pt", label: "Português", live: false },
  { code: "ht", label: "Kreyòl", live: false },
  { code: "ar", label: "العربية", live: false },
];

type Field = keyof Pick<Profile, "name" | "email" | "businessName" | "location">;

/** A text input with a mic beside it: say it or type it. */
function VoiceField({
  label,
  value,
  onChange,
  type = "text",
  lang,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  lang: Lang;
}) {
  const supported = useSpeechSupported();
  const { listening, start, stop } = useDictation(lang, (text) => onChange(text));

  return (
    <label className="block">
      <span className="mb-1.5 block text-[15px] font-semibold text-ink">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-2xl border border-line bg-card px-4 py-3.5 text-[17px] outline-none focus:border-teal"
          autoComplete="off"
        />
        {supported && type !== "email" && (
          <button
            type="button"
            aria-label={label}
            onClick={() => (listening ? stop() : start())}
            className={`grid size-[52px] shrink-0 place-items-center rounded-2xl text-white ${listening ? "listening bg-accent" : "bg-deep"}`}
          >
            <Icon name={listening ? "stop" : "mic"} size={22} />
          </button>
        )}
      </div>
    </label>
  );
}

/**
 * The business profile, right after sign-up (3 short steps). With a profile
 * already saved it doubles as the editor behind My business → Edit.
 */
export default function Onboarding() {
  const router = useRouter();
  const hydrated = useHydrated();
  const uiLang = useLang();
  const account = useAppState((s) => s.account);
  const session = useAppState((s) => s.session);
  const profile = useAppState((s) => s.profile);
  const signedIn = Boolean(account && session);

  useEffect(() => {
    if (hydrated && !signedIn) router.replace("/");
  }, [hydrated, signedIn, router]);

  if (!hydrated || !account || !signedIn) return null;
  return (
    <OnboardingForm
      editing={Boolean(profile)}
      initial={
        profile ?? {
          name: account.name,
          email: account.email,
          businessName: "",
          businessType: "",
          location: "",
          language: uiLang,
        }
      }
    />
  );
}

function OnboardingForm({ initial, editing }: { initial: Profile; editing: boolean }) {
  const router = useRouter();
  const t = useT();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Profile>(initial);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setForm((f) => ({ ...f, [key]: value }));
  const fieldProps = (key: Field) => ({
    value: form[key],
    onChange: (v: string) => set(key, v),
    lang: form.language,
  });

  const finish = () => {
    setState((s) => ({ ...s, profile: form, uiLang: form.language }));
    router.push(editing ? "/business" : "/home");
  };

  const canNext = [form.name.trim(), form.businessName.trim() && form.businessType, form.location.trim()][step];
  const titles = [t("obYouTitle"), t("obBizTitle"), t("obWhereTitle")];

  return (
    <Screen>
      <TopBar back={step > 0 ? () => setStep(step - 1) : editing ? "/business" : undefined} />
      <div className="mt-2 flex items-center justify-between gap-4">
        <span className="text-[14px] font-semibold text-muted">{t("obStep", { n: step + 1 })}</span>
      </div>
      <div className="mt-3">
        <StepDots total={3} current={step} />
      </div>

      <section key={step} className="rise mt-7 flex flex-1 flex-col gap-5">
        <div>
          <h1 className="text-[30px] font-bold leading-tight tracking-tight text-deep">{titles[step]}</h1>
          {step === 0 && <p className="mt-2 text-[16px] leading-relaxed text-muted">{t("obYouSub")}</p>}
        </div>

        {step === 0 && (
          <>
            <VoiceField label={t("obName")} {...fieldProps("name")} />
            <VoiceField label={t("obEmail")} type="email" {...fieldProps("email")} />
          </>
        )}

        {step === 1 && (
          <>
            <VoiceField label={t("obBizName")} {...fieldProps("businessName")} />
            <div>
              <span className="mb-2 block text-[15px] font-semibold text-ink">{t("obBizType")}</span>
              <div className="grid grid-cols-2 gap-2">
                {BUSINESS_TYPES.map((key) => {
                  const label = t(key);
                  const on = form.businessType === label;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => set("businessType", label)}
                      aria-pressed={on}
                      className={`rounded-2xl border px-4 py-3.5 text-[16px] font-semibold transition ${on ? "border-deep bg-deep text-white" : "border-line bg-card text-ink hover:border-deep/30"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <VoiceField label={t("obLocation")} {...fieldProps("location")} />
            <div>
              <span className="mb-2 block text-[15px] font-semibold text-ink">{t("obLanguage")}</span>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => {
                  const on = form.language === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      disabled={!l.live}
                      onClick={() => l.live && set("language", l.code as Lang)}
                      aria-pressed={on}
                      className={`rounded-full border px-4 py-2.5 text-[15px] font-semibold ${on ? "border-deep bg-deep text-white" : "border-line bg-card text-ink"} disabled:text-muted`}
                    >
                      {l.label}
                      {!l.live && (
                        <span className="ml-1.5 rounded-full bg-sand px-1.5 py-0.5 text-[11px] uppercase tracking-wide">
                          {t("obPhase2")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>

      <div className="pt-6">
        <button
          type="button"
          className={btn.primary}
          disabled={!canNext}
          onClick={() => (step < 2 ? setStep(step + 1) : finish())}
        >
          {step < 2 ? t("continue") : editing ? t("saveProfile") : t("obFinish")}
        </button>
      </div>
    </Screen>
  );
}
