"use client";

import { useGetApiBanners } from "@/api/stetsom";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminEditorFooterSkeleton,
  AdminFormSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";
import { useParams } from "next/navigation";
import { BannerFormPage } from "../_components/banner-form-page";

export default function AdminBannerEditPage() {
  const params = useParams<{ id: string }>();
  // No single-banner endpoint: load the whole list (the API caps it at 200).
  const { data, isLoading } = useGetApiBanners({ limit: 200 });

  if (isLoading || !data) {
    return (
      <AdminPageLayout footer={<AdminEditorFooterSkeleton />}>
        <AdminFormSkeleton sections={2} />
      </AdminPageLayout>
    );
  }

  const banner = data.items.find((b) => b.id === params.id);

  if (!banner) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-4 lg:px-11.75 lg:py-7.25">
        <p className="text-sm text-muted-foreground">Banner não encontrado.</p>
      </div>
    );
  }

  // Keep the editor mounted while position changes update the collection so
  // unsaved fields in the current draft are never discarded.
  return (
    <BannerFormPage
      key={banner.id}
      mode="edit"
      banner={banner}
      banners={data.items}
    />
  );
}
