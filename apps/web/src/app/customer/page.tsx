"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useBookwell } from "@/lib/store";

export default function CustomerPortalEntryPage() {
  const router = useRouter();
  const { business } = useBookwell();

  useEffect(() => {
    const targetSlug = business?.slug || "aura-wellness-studio";
    router.replace(`/b/${targetSlug}`);
  }, [business?.slug, router]);

  return null;
}
