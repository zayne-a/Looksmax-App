import type { ReactNode } from "react";
import { AppProvider } from "@/lib/store";

/** Calculators are the only public route using quiz state, so the
 *  provider lives here instead of wrapping every public page. */
export default function CalculatorsLayout({ children }: { children: ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
