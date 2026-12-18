import { Suspense } from "react";
import StaffPortalClient from "@/components/staff-portal-client";

export const instant = false;

export default function StaffPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6] p-8 text-xs text-[#6B7280]">Loading staff portal...</div>}>
      <StaffPortalClient />
    </Suspense>
  );
}
