import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Calorie, Macro, BMI and Body Fat Calculators — MewMax",
  description: "Free MewMax calculators for calories, macros, protein, BMI, BMR, TDEE and body fat, built for looksmaxxing, debloat and daily nutrition targets.",
  alternates: { canonical: "/calculators" },
};

/** Calculators are the only public route using quiz state, so the
 *  provider lives here instead of wrapping every public page. */
export default function CalculatorsLayout({ children }: { children: ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
