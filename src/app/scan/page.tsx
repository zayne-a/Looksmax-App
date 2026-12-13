import { redirect } from "next/navigation";
// The web funnel was removed: scanning, quiz, plan and coach live in
// the MewMax app. Old links land on the product site instead.
export default function RemovedWebFunnelPage() { redirect("/how-the-scan-works"); }
