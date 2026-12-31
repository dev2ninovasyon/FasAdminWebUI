"use client";

import { Suspense } from "react";
import { Grid } from "@mui/material";
import PageContainer from "@/app/components/Container/PageContainer";
import Breadcrumb from "@/app/components/Layout/Shared/Breadcrumb/Breadcrumb";
import { usePageTitle } from "@/hooks/usePageTitle";
import BagimsizDenetimMetodolojisiTable from "./BagimsizDenetimMetodolojisiTable";

const BCrumb = [
    {
        to: "/StandartCalismaKagitlari",
        title: "Standart Çalışma Kağıtları",
    },
    {
        to: "/StandartCalismaKagitlari/BagimsizDenetimMetodolojisi",
        title: "Bağımsız Denetim Metodolojisi",
    },
];

const Page = () => {
    usePageTitle("Bağımsız Denetim Metodolojisi");
    return (
        <PageContainer
            title="Bağımsız Denetim Metodolojisi"
            description="Standart çalışma kağıtlarının düzenlendiği metodoloji listesi"
        >
            <Breadcrumb title="Bağımsız Denetim Metodolojisi" items={BCrumb} />
            <Grid container>
                <Grid
                    mb={3}
                    size={{
                        xs: 12,
                        lg: 12
                    }}>
                    <Suspense>
                        <BagimsizDenetimMetodolojisiTable />
                    </Suspense>
                </Grid>
            </Grid>
        </PageContainer>
    );
};

export default Page;

