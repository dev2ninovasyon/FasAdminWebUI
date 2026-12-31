"use client";

import React, { Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert, Button, Stack } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PageContainer from "@/app/components/Container/PageContainer";
import Breadcrumb from "@/app/components/Layout/Shared/Breadcrumb/Breadcrumb";
import { usePageTitle } from "@/hooks/usePageTitle";
import StandartCalismaKagidiEditor from "@/app/(AdminUI)/components/StandartCalismaKagitlari/StandartCalismaKagidiEditor";
import Tds2026StandartEditor from "@/app/(AdminUI)/components/StandartCalismaKagitlari/Tds2026StandartEditor";

const StandartDuzenleContent = () => {
  const searchParams = useSearchParams();
  const kod = searchParams.get("kod") || "";
  const url = searchParams.get("url") || "";
  const baslik = searchParams.get("baslik") || "";
  const parentName = searchParams.get("parentName") || "";
  const denetimTuru = searchParams.get("denetimTuru") || "Tfrs";
  const tdsRef = searchParams.get("tdsRef") || "";

  const pageTitle = baslik || tdsRef || kod || "Standart Çalışma Kağıdı Düzenle";
  usePageTitle(pageTitle);
  const listHref = `/StandartCalismaKagitlari/BagimsizDenetimMetodolojisi?${
    new URLSearchParams({ denetimTuru })
  }`;

  const bCrumb = useMemo(
    () => [
      {
        to: listHref,
        title: "Bağımsız Denetim Metodolojisi",
      },
      {
        title: pageTitle,
      },
    ],
    [listHref, pageTitle]
  );

  return (
    <PageContainer
      title={pageTitle}
      description="Standart çalışma kağıdı şablon düzenleme ekranı"
    >
      <Breadcrumb title={pageTitle} items={bCrumb} />
      <Stack spacing={2} sx={{ minWidth: 0 }}>
        <Button
          component={Link}
          href={listHref}
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
          sx={{ alignSelf: "flex-start" }}
        >
          Metodoloji Listesine Dön
        </Button>
        {tdsRef ? (
          <Tds2026StandartEditor key={tdsRef} referansNo={tdsRef} />
        ) : kod || url || baslik ? (
          <StandartCalismaKagidiEditor
            formKodu={kod}
            formUrl={url}
            title={baslik}
            parentName={parentName}
            denetimTuru={denetimTuru}
          />
        ) : (
          <Alert severity="warning">
            Düzenlenecek standart çalışma kağıdı parametresi bulunamadı. Lütfen metodoloji
            tablosundan bir çalışma kağıdı seçin.
          </Alert>
        )}
      </Stack>
    </PageContainer>
  );
};

export default function StandartDuzenlePage() {
  return (
    <Suspense fallback={null}>
      <StandartDuzenleContent />
    </Suspense>
  );
}
