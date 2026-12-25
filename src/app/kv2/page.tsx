import type { Metadata } from "next";
import Kv2Login from "@/components/Kv2Login";

export const metadata: Metadata = {
  title: "Restricted",
  robots: { index: false, follow: false, nocache: true },
};

export default function Kv2Page() {
  return <Kv2Login />;
}
