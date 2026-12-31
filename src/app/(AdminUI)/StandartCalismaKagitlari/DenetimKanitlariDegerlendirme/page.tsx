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
    title: "Denetim Kanıtları Değerlendirme Belgesi",
  },
];

export default function Page() {
  return (
    <PageContainer title="Denetim Kanıtları Değerlendirme Belgesi" description="Standart Denetim Kanıtları Değerlendirme Belgesi">
      <Breadcrumb title="Denetim Kanıtları Değerlendirme Belgesi" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="DenetimKanitlariDegerlendirme"
        title="Denetim Kanıtları Değerlendirme Belgesi"
      />
    </PageContainer>
  );
}
