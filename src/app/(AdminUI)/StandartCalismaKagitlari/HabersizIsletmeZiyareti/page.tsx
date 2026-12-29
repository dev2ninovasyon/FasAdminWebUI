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
    title: "Habersiz İşletme Ziyareti Denetim Belgesi",
  },
];

export default function Page() {
  return (
    <PageContainer title="Habersiz İşletme Ziyareti Denetim Belgesi" description="Standart Habersiz İşletme Ziyareti Denetim Belgesi">
      <Breadcrumb title="Habersiz İşletme Ziyareti Denetim Belgesi" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="HabersizIsletmeZiyareti"
        title="Habersiz İşletme Ziyareti Denetim Belgesi"
      />
    </PageContainer>
  );
}
