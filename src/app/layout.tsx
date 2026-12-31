"use client";
import React, { useEffect } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeSettings } from "@/utils/theme/Theme";
import { useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import { Provider } from "react-redux";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import "@/app/api/index";
import "@/utils/i18n";
import { NextAppDirEmotionCacheProvider } from "@/utils/theme/EmotionCache";
import "@/app/fonts.css";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "@/store/storeConfig";
import { SnackbarProvider } from "notistack";
import RTL from "./components/Layout/Shared/Customizer/RTL";
import useAutoLogout from "@/utils/useAutoLogOut";
import { LoadingProvider } from "@/contexts/LoadingContext";
import { PageTitleProvider, usePageTitleContext } from "@/contexts/PageTitleContext";
import "@/utils/utf8Support"; // Initialize UTF-8 support
import AuthSessionBootstrap from "@/app/components/AuthSessionBootstrap";
import SistemGuncellemeUyarisi from "@/app/components/SistemGuncelleme/SistemGuncellemeUyarisi";
import { usePathname } from "next/navigation";

const ROUTE_TITLE_MAP: Record<string, string> = {
  BagimsizDenetimMetodolojisi: "Bağımsız Denetim Metodolojisi",
  StandartCalismaKagitlari: "Standart Çalışma Kağıtları",
  Duzenle: "Standart Çalışma Kağıdı Düzenle",
  DenetimDosyaBelgeleri: "Denetim Dosya Belgeleri",
  DenetciFirmaIslemleri: "Denetçi Firma İşlemleri",
  KullaniciIslemleri: "Kullanıcı İşlemleri",
  MenuIslemleri: "Menü İşlemleri",
  SistemLoglari: "Sistem Logları",
  AuditLoglari: "Sistem İşlem Logları",
  FinansalTabloYonetimi: "Finansal Tablo Yönetimi",
  GenelHesapPlani: "Genel Hesap Planı",
  HesapKodlari: "Hesap Kodları",
  DovizKurlari: "Döviz Kurları",
  Gorusler: "Görüşler",
  Surdurulebilirlik: "Sürdürülebilirlik",
  TemaAyarlari: "Tema Ayarları",
  HesapAyarlari: "Hesap Ayarları",
  EnflasyonLoglari: "Enflasyon Logları",
  DenetimKanitlari: "Denetim Kanıtları",
  PlanVeProgram: "Plan ve Program",
  YmmAiAsistan: "YMM Yerel AI Asistan",
  EmailSablonlari: "Email Şablonları",
};

const TitleUpdater = () => {
  const pathname = usePathname();
  const { pageTitle, unreadNotifications } = usePageTitleContext();

  useEffect(() => {
    let titleText = pageTitle.trim();
    if (!titleText) {
      const pathSegments = pathname
        .split("/")
        .filter(Boolean)
        .pop() || "Anasayfa";
      const cleanPath = pathSegments.replace(/\(.*?\)/g, "");
      titleText =
        ROUTE_TITLE_MAP[cleanPath] ||
        cleanPath
          .replace(/([A-Z])/g, " $1")
          .trim()
          .replace(/^./, (str) => str.toUpperCase());
    }

    let nextTitle = titleText ? `${titleText} - FAS Denetim` : "FAS Denetim";
    if (unreadNotifications > 0) {
      nextTitle = `(${unreadNotifications}) 🔔 ${nextTitle}`;
    }
    document.title = nextTitle;
  }, [pathname, pageTitle, unreadNotifications]);

  return null;
};

const MyApp = ({ children }: { children: React.ReactNode }) => {
  useAutoLogout(45 * 60 * 1000, 40 * 60 * 1000);

  const theme = ThemeSettings();
  const customizer = useSelector((state: AppState) => state.customizer);

  return (
    <>
      <NextAppDirEmotionCacheProvider options={{ key: "modernize" }}>
        <ThemeProvider theme={theme}>
          <RTL direction={customizer.activeDir}>
            <CssBaseline />
            <SistemGuncellemeUyarisi />
            <SnackbarProvider
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "right",
              }}
            >
              <LoadingProvider>
                <PageTitleProvider>
                  <TitleUpdater />
                  <AuthSessionBootstrap />
                  {children}
                </PageTitleProvider>
              </LoadingProvider>
            </SnackbarProvider>
          </RTL>
        </ThemeProvider>
      </NextAppDirEmotionCacheProvider>
    </>
  );
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [loading, setLoading] = React.useState(false);
  
  React.useEffect(() => {
    setTimeout(() => setLoading(true), 3000);
  }, []);

  return (
    <html suppressHydrationWarning lang="tr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />
        <meta httpEquiv="Accept-CH" content="DPR, Viewport-Width, Width" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, charset=utf-8" />
      </head>
      <body>
        <Provider store={store}>
          <PersistGate loading={null} persistor={persistor}>
            {loading ? (
              <MyApp>{children}</MyApp>
            ) : (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  width: "100%",
                  height: "100vh",
                }}
              >
                <CircularProgress />
              </Box>
            )}
          </PersistGate>
        </Provider>
      </body>
    </html>
  );
}
