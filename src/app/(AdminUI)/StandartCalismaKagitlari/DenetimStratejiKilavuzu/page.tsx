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
    title: "Denetim Risk Tespit Kılavuzu",
  },
];

export default function Page() {
  return (
    <PageContainer title="Denetim Risk Tespit Kılavuzu" description="Standart Denetim Risk Tespit Kılavuzu">
      <Breadcrumb title="Denetim Risk Tespit Kılavuzu" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="DenetimStratejiKilavuzu"
        title="Denetim Risk Tespit Kılavuzu"
      />
    </PageContainer>
  );
}
