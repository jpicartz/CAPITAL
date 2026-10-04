import type { ReactNode } from "react";

import { AppShell } from "@/components/AppShell";

// Every signed-in screen shares the sidebar / tab-bar frame and the session check.
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
