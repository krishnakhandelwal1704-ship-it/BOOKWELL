"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useBookwell } from "@/lib/store";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const { session } = useBookwell();
  const router = useRouter();

  useEffect(() => {
    if (!session || session.role !== "owner") {
      router.replace("/login");
    }
  }, [session, router]);

  if (!session || session.role !== "owner") return null;

  return <div className="min-h-screen bg-[#F8F9FA]">{children}</div>;
}
