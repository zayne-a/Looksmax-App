import BrandLoading from "@/components/BrandLoading";
import { AdminSkeleton } from "@/components/admin/ui";

export default function AdminLoading() {
  return (
    <div>
      <BrandLoading label="Loading MewMax admin…" compact />
      <div className="mt-8"><AdminSkeleton /></div>
    </div>
  );
}
