import { Suspense } from "react";

import { SellFlow } from "./SellFlow";

// SellFlow reads ?platform= with useSearchParams, which must sit under a
// Suspense boundary for the production build to prerender this route.
export default function SellPage() {
  return (
    <Suspense>
      <SellFlow />
    </Suspense>
  );
}
