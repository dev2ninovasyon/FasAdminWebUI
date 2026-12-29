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
    title: "Denetim Stratejisi Belirleme Belgesi",
  },
];

export default function Page() {
  return (
    <PageContainer title="Denetim Stratejisi Belirleme Belgesi" description="Standart Denetim Stratejisi Belirleme Belgesi">
      <Breadcrumb title="Denetim Stratejisi Belirleme Belgesi" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="DenetimStratejisiBelirleme"
        title="Denetim Stratejisi Belirleme Belgesi"
      />
    </PageContainer>
  );
}
