"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";

/** Navbar account entry: nothing when signed out (public sign
 *  in/up removed 2026-12-25); Portal/Admin when signed in. */
export default function AccountLink() {
  const { user, profile } = useApp();
  if (!user) return null;
  const tag = profile?.is_admin ? " · Admin" : profile?.is_premium ? " · Pro" : "";
  return (
    <Link href={profile?.is_admin ? "/admin" : "/portal"} className="transition hover:text-bone">
      Portal{tag}
    </Link>
  );
}
