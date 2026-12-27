"use client";

import type { ReactNode } from "react";
import AdminGate from "./AdminGate";
import AdminShell from "./AdminShell";

/** Client boundary: gate once, then persistent shell. */
export default function AdminGateShell({ children }: { children: ReactNode }) {
  return (
    <AdminGate>{(token) => <AdminShell token={token}>{children}</AdminShell>}</AdminGate>
  );
}
