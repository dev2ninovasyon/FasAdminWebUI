"use client";

import React from "react";
import PageContainer from "@/app/components/Container/PageContainer";
import Breadcrumb from "@/app/components/Layout/Shared/Breadcrumb/Breadcrumb";
import StandartCalismaKagidiEditor from "@/app/(AdminUI)/components/StandartCalismaKagitlari/StandartCalismaKagidiEditor";

const BCrumb = [
  {
    to: "/StandartCalismaKagitlari/BagimsizDenetimMetodolojisi",
    title: "Standart Çalışma Kağıtları",
  },
  {
    title: "Tespit Edilen Hususların Yönetime Bildirim Belgesi",
  },
];

export default function Page() {
  return (
    <PageContainer title="Tespit Edilen Hususların Yönetime Bildirim Belgesi" description="Standart Tespit Edilen Hususların Yönetime Bildirim Belgesi">
      <Breadcrumb title="Tespit Edilen Hususların Yönetime Bildirim Belgesi" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="TespitEdilenHususlarinYonetimeBildirimi"
        title="Tespit Edilen Hususların Yönetime Bildirim Belgesi"
      />
    </PageContainer>
  );
}
