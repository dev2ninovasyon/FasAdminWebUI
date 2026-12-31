"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  Stack,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import HistoryIcon from "@mui/icons-material/History";
import RestoreIcon from "@mui/icons-material/Restore";
import {
  getTds2026StandartGecmis,
  getTds2026StandartGecmisDetay,
  restoreTds2026StandartSurum,
  type Tds2026KatalogFormField,
  type Tds2026KatalogItem,
  type Tds2026KatalogProcedure,
  type Tds2026StandartFormDto,
  type Tds2026StandartGecmisDetay,
  type Tds2026StandartGecmisItem,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";

interface Tds2026SurumGecmisDialogProps {
  open: boolean;
  onClose: () => void;
  referansNo: string;
  aktifSurum: number;
  aktifSablonJson: string;
  aktifFormDataJson: string;
  dirty: boolean;
  token?: string;
  onRestored: (restored: Tds2026StandartFormDto, hedefSurum: number) => void;
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatActionLabel(item: { islemTuru: string; kaynakSurum?: number | null }): string {
  switch (item.islemTuru) {
    case "Seed":
      return "İlk KGK Şablonu";
    case "Guncelleme":
      return "Güncelleme";
    case "KgkSifirlama":
      return "KGK Sıfırlama";
    case "SurumeDonus":
      return item.kaynakSurum ? `v${item.kaynakSurum}'ten Geri Yüklendi` : "Sürüme Geri Dönüş";
    default:
      return item.islemTuru;
  }
}

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? iso : dateFormat.format(parsed);
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function getFields(item: Partial<Tds2026KatalogItem>): Tds2026KatalogFormField[] {
  return item.fields ?? item.formFields ?? [];
}

function getProcedures(item: Partial<Tds2026KatalogItem>): Tds2026KatalogProcedure[] {
  return item.prosedurler ?? item.procedures ?? [];
}

interface DiffSummary {
  fieldCount: number;
  procedureCount: number;
  verificationCount: number;
  defaultValueCount: number;
  changes: string[];
}

function buildDiffSummary(
  selectedSablonJson: string,
  selectedFormDataJson: string,
  aktifSablonJson: string,
  aktifFormDataJson: string
): DiffSummary {
  const selTpl = safeParseJson<Partial<Tds2026KatalogItem>>(selectedSablonJson, {});
  const actTpl = safeParseJson<Partial<Tds2026KatalogItem>>(aktifSablonJson, {});
  const selForm = safeParseJson<Record<string, unknown>>(selectedFormDataJson, {});
  const actForm = safeParseJson<Record<string, unknown>>(aktifFormDataJson, {});

  const selFields = getFields(selTpl);
  const actFields = getFields(actTpl);
  const selProcs = getProcedures(selTpl);
  const actProcs = getProcedures(actTpl);
  const selVerif = selTpl.dogrulamaTablosu?.satirlar ?? [];
  const actVerif = actTpl.dogrulamaTablosu?.satirlar ?? [];

  const changes: string[] = [];

  const selFieldMap = new Map(selFields.map((f) => [f.alanKod || f.code || "", f]));
  const actFieldMap = new Map(actFields.map((f) => [f.alanKod || f.code || "", f]));
  for (const [key, sf] of selFieldMap) {
    if (!key) continue;
    const af = actFieldMap.get(key);
    const label = sf.etiket || sf.label || key;
    if (!af) changes.push(`Form alanı (bu sürümde var, aktifte yok): ${label}`);
    else if (
      (sf.etiket || sf.label || "") !== (af.etiket || af.label || "") ||
      (sf.bolum || sf.section || "") !== (af.bolum || af.section || "") ||
      (sf.zorunlu || sf.required || "") !== (af.zorunlu || af.required || "") ||
      (sf.kuralEngel || "") !== (af.kuralEngel || "") ||
      (sf.gorunenKod || "") !== (af.gorunenKod || "")
    ) {
      changes.push(`Form alanı farklı: ${label}`);
    }
  }
  for (const [key, af] of actFieldMap) {
    if (key && !selFieldMap.has(key)) {
      changes.push(`Form alanı (aktifte var, bu sürümde yok): ${af.etiket || af.label || key}`);
    }
  }

  const selProcMap = new Map(selProcs.map((p) => [p.refNo || "", p]));
  const actProcMap = new Map(actProcs.map((p) => [p.refNo || "", p]));
  for (const [key, sp] of selProcMap) {
    if (!key) continue;
    const ap = actProcMap.get(key);
    const title = sp.gorunenRef || key;
    if (!ap) changes.push(`Prosedür (bu sürümde var, aktifte yok): ${title}`);
    else if (
      (sp.soru || "") !== (ap.soru || "") ||
      (sp.kgkAciklama || "") !== (ap.kgkAciklama || "") ||
      (sp.risk || "") !== (ap.risk || "") ||
      (sp.standartRef || "") !== (ap.standartRef || "") ||
      (sp.yonetimBeyani || "") !== (ap.yonetimBeyani || "") ||
      (sp.gorunenRef || "") !== (ap.gorunenRef || "")
    ) {
      changes.push(`Prosedür farklı: ${title}`);
    }
  }
  for (const [key, ap] of actProcMap) {
    if (key && !selProcMap.has(key)) {
      changes.push(`Prosedür (aktifte var, bu sürümde yok): ${ap.gorunenRef || key}`);
    }
  }

  const selVerifMap = new Map(selVerif.map((v) => [v.refNo || "", v]));
  const actVerifMap = new Map(actVerif.map((v) => [v.refNo || "", v]));
  for (const [key, sv] of selVerifMap) {
    if (!key) continue;
    const av = actVerifMap.get(key);
    const title = sv.gorunenRef || key;
    if (!av) changes.push(`Doğrulama satırı (bu sürümde var, aktifte yok): ${title}`);
    else if (
      (sv.kalem || "") !== (av.kalem || "") ||
      (sv.gorunenRef || "") !== (av.gorunenRef || "") ||
      (sv.sonucOverride || "") !== (av.sonucOverride || "")
    ) {
      changes.push(`Doğrulama satırı farklı: ${title}`);
    }
  }
  for (const [key, av] of actVerifMap) {
    if (key && !selVerifMap.has(key)) {
      changes.push(`Doğrulama satırı (aktifte var, bu sürümde yok): ${av.gorunenRef || key}`);
    }
  }

  const formKeys = new Set([...Object.keys(selForm), ...Object.keys(actForm)]);
  let defaultDiffCount = 0;
  for (const key of formKeys) {
    if (String(selForm[key] ?? "") !== String(actForm[key] ?? "")) {
      defaultDiffCount += 1;
    }
  }
  if (defaultDiffCount > 0) {
    changes.push(`Varsayılan yanıt değeri farklı (${defaultDiffCount} alan)`);
  }

  return {
    fieldCount: selFields.length,
    procedureCount: selProcs.length,
    verificationCount: selVerif.length,
    defaultValueCount: Object.keys(selForm).length,
    changes,
  };
}

export default function Tds2026SurumGecmisDialog({
  open,
  onClose,
  referansNo,
  aktifSurum,
  aktifSablonJson,
  aktifFormDataJson,
  dirty,
  token,
  onRestored,
}: Tds2026SurumGecmisDialogProps) {
  const [history, setHistory] = useState<Tds2026StandartGecmisItem[]>([]);
  const [selectedSurum, setSelectedSurum] = useState<number | null>(null);
  const [detail, setDetail] = useState<Tds2026StandartGecmisDetay | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !token) return;
    let cancelled = false;
    setLoadingList(true);
    setError("");
    setHistory([]);
    setSelectedSurum(null);
    setDetail(null);

    getTds2026StandartGecmis(referansNo, token)
      .then((rows) => {
        if (cancelled) return;
        setHistory(rows);
        const initial = rows.find((r) => !r.aktifMi) ?? rows[0];
        if (initial) {
          setSelectedSurum(initial.surum);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Sürüm geçmişi yüklenemedi.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, referansNo, token]);

  useEffect(() => {
    if (!open || !token || selectedSurum == null) return;
    let cancelled = false;
    setLoadingDetail(true);
    setDetail(null);
    setError("");

    getTds2026StandartGecmisDetay(referansNo, selectedSurum, token)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Sürüm detayı yüklenemedi.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, referansNo, selectedSurum, token]);

  const selectedMeta = useMemo(
    () => history.find((item) => item.surum === selectedSurum) ?? null,
    [history, selectedSurum]
  );

  const summary = useMemo(() => {
    if (!detail) return null;
    return buildDiffSummary(
      detail.sablonJson,
      detail.formDataJson,
      aktifSablonJson,
      aktifFormDataJson
    );
  }, [detail, aktifSablonJson, aktifFormDataJson]);

  const handleConfirmRestore = async () => {
    if (!token || !selectedMeta || restoring) return;
    setConfirmOpen(false);
    setRestoring(true);
    setError("");
    try {
      const restored = await restoreTds2026StandartSurum(
        {
          referansNo,
          hedefSurum: selectedMeta.surum,
        },
        token
      );
      onRestored(restored, selectedMeta.surum);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Seçilen sürüme geri dönülemedi.");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <>
      <Drawer
        anchor="right"
        open={open}
        onClose={() => !restoring && onClose()}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 60 }}
        PaperProps={{
          role: "dialog",
          "aria-modal": true,
          "aria-labelledby": "surum-gecmisi-title",
          sx: {
            width: { xs: "100vw", sm: 460, md: 540 },
            maxWidth: "100vw",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <HistoryIcon fontSize="small" />
            <Typography id="surum-gecmisi-title" variant="subtitle1" fontWeight={700}>
              Sürüm Geçmişi — {referansNo}
            </Typography>
          </Stack>
          <IconButton size="small" aria-label="Kapat" onClick={onClose} disabled={restoring}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Divider />

        <Box sx={{ flex: 1, overflowY: "auto", p: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {loadingList ? (
            <Stack alignItems="center" justifyContent="center" py={6}>
              <CircularProgress size={28} aria-label="Sürüm geçmişi yükleniyor" />
            </Stack>
          ) : history.length === 0 ? (
            <Typography variant="body2" color="text.secondary" py={4} textAlign="center">
              Bu şablon için kayıtlı sürüm geçmişi bulunamadı.
            </Typography>
          ) : (
            <Stack spacing={2}>
              <Box sx={{ maxHeight: 260, overflowY: "auto" }}>
                <List dense disablePadding aria-label="Şablon sürümleri">
                  {history.map((row) => (
                    <ListItemButton
                      key={row.surum}
                      selected={row.surum === selectedSurum}
                      onClick={() => setSelectedSurum(row.surum)}
                      sx={{
                        borderRadius: 1,
                        mb: 0.5,
                        alignItems: "flex-start",
                        border: "1px solid",
                        borderColor: row.surum === selectedSurum ? "primary.main" : "divider",
                      }}
                    >
                      <Stack spacing={0.25} width="100%">
                        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                          <Typography variant="subtitle2" fontWeight={700}>
                            v{row.surum}
                          </Typography>
                          {row.aktifMi && <Chip size="small" color="primary" label="Aktif" />}
                        </Stack>
                        <Typography variant="caption" fontWeight={600} color="text.primary">
                          {formatActionLabel(row)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(row.olusturmaTarihi)} · {row.olusturanKullaniciAdi || "Sistem"}
                        </Typography>
                        {row.degisiklikNotu && (
                          <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>
                            {row.degisiklikNotu}
                          </Typography>
                        )}
                      </Stack>
                    </ListItemButton>
                  ))}
                </List>
              </Box>

              <Divider />

              <Box sx={{ minWidth: 0 }}>
                {loadingDetail ? (
                  <Stack alignItems="center" justifyContent="center" py={4}>
                    <CircularProgress size={24} aria-label="Sürüm detayı yükleniyor" />
                  </Stack>
                ) : selectedMeta && detail && summary ? (
                  <Stack spacing={2}>
                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" flexWrap="wrap">
                      <div>
                        <Typography variant="subtitle1" fontWeight={600}>
                          v{selectedMeta.surum} — {formatActionLabel(selectedMeta)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(selectedMeta.olusturmaTarihi)} ·{" "}
                          {selectedMeta.olusturanKullaniciAdi || "Sistem"}
                        </Typography>
                      </div>
                      {!selectedMeta.aktifMi && (
                        <Button
                          size="small"
                          variant="contained"
                          color="warning"
                          startIcon={<RestoreIcon />}
                          onClick={() => setConfirmOpen(true)}
                          disabled={restoring}
                        >
                          Bu Sürüme Dön
                        </Button>
                      )}
                    </Stack>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip size="small" variant="outlined" label={`Form Alanı: ${summary.fieldCount}`} />
                      <Chip size="small" variant="outlined" label={`Denetim Prosedürü: ${summary.procedureCount}`} />
                      <Chip size="small" variant="outlined" label={`Doğrulama Satırı: ${summary.verificationCount}`} />
                      <Chip size="small" variant="outlined" label={`Varsayılan Yanıt: ${summary.defaultValueCount}`} />
                    </Stack>

                    <Divider />

                    <Box>
                      <Typography variant="subtitle2" fontWeight={600} mb={1}>
                        Aktif sürümle (v{aktifSurum}) karşılaştırma
                      </Typography>
                      {summary.changes.length === 0 ? (
                        <Alert severity="info" variant="outlined">
                          Aktif sürümle aynı içeriğe sahip.
                        </Alert>
                      ) : (
                        <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.25 }}>
                          {summary.changes.map((line) => (
                            <Typography component="li" variant="body2" key={line}>
                              {line}
                            </Typography>
                          ))}
                        </Stack>
                      )}
                    </Box>
                  </Stack>
                ) : null}
              </Box>
            </Stack>
          )}
        </Box>

        <Divider />
        <Stack direction="row" justifyContent="flex-end" sx={{ px: 2, py: 1.25 }}>
          <Button onClick={onClose} disabled={restoring}>
            Kapat
          </Button>
        </Stack>
      </Drawer>

      <Dialog
        open={confirmOpen}
        onClose={() => !restoring && setConfirmOpen(false)}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="surume-don-title"
        aria-describedby="surume-don-desc"
        maxWidth="xs"
        fullWidth
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 70 }}
      >
        <DialogTitle id="surume-don-title">Sürüme Geri Dön</DialogTitle>
        <DialogContent>
          <DialogContentText id="surume-don-desc">
            {selectedMeta
              ? `v${selectedMeta.surum} içeriği geçmiş silinmeden v${aktifSurum + 1} olarak yeni aktif sürüm şeklinde geri yüklenecek.${dirty ? " Kaydedilmemiş yerel değişiklikleriniz kaybolacaktır." : ""} Daha önce şirketler için kaydedilmiş çalışma kağıtları etkilenmez.`
              : ""}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} disabled={restoring}>
            Vazgeç
          </Button>
          <Button
            color="warning"
            variant="contained"
            onClick={() => void handleConfirmRestore()}
            disabled={restoring}
          >
            {restoring ? "Yükleniyor…" : "Geri Yükle"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
