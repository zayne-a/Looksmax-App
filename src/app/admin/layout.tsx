import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminGateShell from "@/components/admin/AdminGateShell";

export const metadata: Metadata = {
  title: "MewMax Admin",
  robots: { index: false, follow: false },
};

/**
 * Admin layout (2026-12-27): gate once, shell persists. AdminGate
 * keeps the invisible-admin rule (checking loader, real 404 for
 * signed-out and non-admin visitors); AdminShell is presentation.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGateShell>{children}</AdminGateShell>;
}
