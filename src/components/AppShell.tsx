"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { logOut, useRequireSession } from "@/lib/account";
import { openHelp } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";

import { Brand, Icon, type IconName } from "./Icon";
import { LangToggle, LogoPress } from "./ui";

/*
  The signed-in app frame, following the teammate's CAPITAL mock:
  - desktop: a left sidebar with every section, language, settings, Get help;
  - phone: a slim top bar, bottom tabs and a floating "Help me" button on the
    main sections. Five tabs fit; "My business" lives in Settings there. Task screens (listing, posting, shipping) bring their own
    header and hide the tabs so the owner focuses on one thing.
*/

const NAV: {
  href: string;
  icon: IconName;
  label: "navHome" | "navProducts" | "navSell" | "navOrders" | "navAnalytics" | "navHelp" | "navBusiness";
}[] = [
  { href: "/home", icon: "home", label: "navHome" },
  { href: "/products", icon: "pack", label: "navProducts" },
  { href: "/channels", icon: "plusCircle", label: "navSell" },
  { href: "/orders", icon: "bag", label: "navOrders" },
  { href: "/analytics", icon: "chart", label: "navAnalytics" },
  { href: "/help", icon: "help", label: "navHelp" },
  { href: "/business", icon: "store", label: "navBusiness" },
];

const MAIN_SECTIONS = ["/home", "/products", "/channels", "/orders", "/analytics", "/help", "/business", "/settings"];

function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const item = (active: boolean) =>
    `flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition ${active ? "bg-white/10 font-semibold text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`;

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-deep px-4 py-7 text-white lg:flex">
      <div className="px-2">
        <LogoPress>
          <Brand size={34} inverse />
        </LogoPress>
        <span className="mt-4 block h-[2px] w-10 bg-accent" aria-hidden="true" />
      </div>
      <nav className="mt-8 flex flex-col gap-1">
        {NAV.map((n) => {
          const active = pathname === n.href;
          return (
            <Link key={n.href} href={n.href} className={item(active)} aria-current={active ? "page" : undefined}>
              <Icon name={n.icon} size={20} className={active ? "text-accent" : undefined} />
              {t(n.label)}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-white/10 pt-4">
        <div className="flex items-center gap-3 px-3 py-2 text-[15px] text-white/70">
          <Icon name="globe" size={20} />
          <LangToggle lang={lang} inverse />
        </div>
        <Link href="/settings" className={item(pathname === "/settings")}>
          <Icon name="settings" size={20} />
          {t("navSettings")}
        </Link>
        <button
          type="button"
          onClick={() => openHelp()}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-accent px-3 py-3 text-[15px] font-semibold text-deep transition hover:bg-accent/90 active:scale-[0.98]"
        >
          <Icon name="help" size={20} />
          {t("getHelp")}
        </button>
        <button
          type="button"
          onClick={() => {
            logOut();
            router.replace("/login");
          }}
          className={item(false)}
        >
          <Icon name="logout" size={20} />
          {t("logOut")}
        </button>
      </div>
    </aside>
  );
}

function MobileTopBar() {
  const t = useT();
  const lang = useLang();
  return (
    <header className="sticky top-0 z-20 flex items-center gap-2 bg-deep px-4 pb-2.5 pt-[max(env(safe-area-inset-top),12px)] text-white lg:hidden">
      <LogoPress>
        <Brand size={28} inverse />
      </LogoPress>
      <div className="ml-auto flex items-center gap-2">
        <LangToggle lang={lang} inverse />
        <Link href="/settings" aria-label={t("navSettings")} className="grid size-9 place-items-center rounded-full text-white active:bg-white/10">
          <Icon name="settings" size={21} />
        </Link>
      </div>
    </header>
  );
}

function BottomTabs() {
  const pathname = usePathname();
  const t = useT();
  const tab = (href: string, icon: IconName, label: string) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 flex-col items-center gap-0.5 pt-1 text-[11px] font-semibold ${active ? "text-deep" : "text-muted"}`}
      >
        <Icon name={icon} size={23} strokeWidth={active ? 2.4 : 2} />
        <span className={`h-[2px] w-5 ${active ? "bg-accent" : "bg-transparent"}`} aria-hidden="true" />
        {label}
      </Link>
    );
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-line bg-card px-2 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 lg:hidden">
      {tab("/home", "home", t("navHome"))}
      {tab("/products", "pack", t("tabProducts"))}
      <Link href="/sell" aria-label={t("listProduct")} className="flex flex-1 flex-col items-center gap-0.5 text-[11px] font-semibold text-deep">
        <span className="-mt-6 grid size-14 place-items-center rounded-full bg-accent text-deep ring-4 ring-card">
          <Icon name="plus" size={28} strokeWidth={2.6} />
        </span>
        {t("tabSell")}
      </Link>
      {tab("/orders", "bag", t("navOrders"))}
      {tab("/analytics", "chart", t("navAnalytics"))}
    </nav>
  );
}

function HelpPill() {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => openHelp()}
      className="fixed bottom-[calc(max(env(safe-area-inset-bottom),10px)+84px)] right-4 z-30 flex items-center gap-2 rounded-full bg-deep py-3 pl-3.5 pr-4 text-[15px] font-semibold text-white shadow-lg shadow-deep/20 active:scale-95 lg:hidden"
    >
      <Icon name="help" size={20} className="text-accent" />
      {t("helpMe")}
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const ready = useRequireSession();
  const pathname = usePathname();
  const main = MAIN_SECTIONS.includes(pathname);
  if (!ready) return null;

  return (
    <div className="min-h-dvh lg:pl-[248px]">
      <Sidebar />
      {main && <MobileTopBar />}
      {children}
      {main && <BottomTabs />}
      {main && <HelpPill />}
    </div>
  );
}
