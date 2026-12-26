import type { Metadata } from "next";
import RatingsTemplateBuilder from "@/components/creator/RatingsTemplateBuilder";

export const metadata: Metadata = {
  alternates: { canonical: "/creator/ratings-template" },
  title: "Original Ratings Template — MewMax Creator Tools",
  description:
    "The full ratings card: PSL, Potential, Eyes, Midface, Lower Third and Upper Third in one 1080x1920 download.",
};

export default function RatingsTemplatePage() {
  return <RatingsTemplateBuilder />;
}
