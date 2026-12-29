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
    title: "Genel Bağımsız Denetim Planı",
  },
];

export default function Page() {
  return (
    <PageContainer title="Genel Bağımsız Denetim Planı" description="Standart Genel Bağımsız Denetim Planı">
      <Breadcrumb title="Genel Bağımsız Denetim Planı" items={BCrumb} />
      <StandartCalismaKagidiEditor
        formKodu="DenetimPlani"
        title="Genel Bağımsız Denetim Planı"
      />
    </PageContainer>
  );
}
