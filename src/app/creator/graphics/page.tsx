import type { Metadata } from "next";
import ComingSoon from "@/components/creator/ComingSoon";

export const metadata: Metadata = {
  alternates: { canonical: "/creator/graphics" },
  title: "Graphics — MewMax Creator Tools",
  description: "The MewMax creator graphics library. Coming soon.",
};

export default function GraphicsPage() {
  return <ComingSoon title="Graphics" />;
}
