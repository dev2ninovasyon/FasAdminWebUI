"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SaveIcon from "@mui/icons-material/Save";
import { useSelector } from "@/store/hooks";
import {
  getTds2026Katalog,
  getTds2026StandartForm,
  resetTds2026StandartForm,
  saveTds2026StandartForm,
  type Tds2026DogrulamaSatiri,
  type Tds2026KatalogFormField,
  type Tds2026KatalogItem,
  type Tds2026KatalogProcedure,
  type Tds2026StandartFormDto,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";
import StandartKagitGrid, { type KagitCell, type KagitRow } from "./StandartKagitGrid";

const PROCEDURE_STATUSES = ["Evet", "Hayır", "Eksik / Takip", "Uygulanmaz"];
const numberFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TEMPLATE_PREFIX = "__TPL__:";
type Section = "form" | "procedure" | "verification";

function verificationAmount(value: string) {
  const normalized = value.includes(",") ? value.replaceAll(".", "").replace(",", ".") : value;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
}

function PaperSection({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" gap={1} justifyContent="space-between" alignItems="center" flexWrap="wrap" mb={1.5}>
          <Typography variant="subtitle1" component="h2" fontWeight={600}>{title}</Typography>
          {actions}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

function fieldOptions(field: Tds2026KatalogFormField, type: string) {
  if (type.includes("evet") && type.includes("hayır")) return ["Evet", "Hayır"];
  const raw = field.options ?? field.secenekler;
  if (Array.isArray(raw)) return raw;
  return raw && type.includes("tekli seçim") ? raw.split(";").map((option) => option.trim()).filter(Boolean) : [];
}

const cell = (value: unknown, field?: string, options?: string[], type?: KagitCell["type"]): KagitCell =>
  ({ value: String(value ?? ""), field, options, type });
const tplField = (section: Section, id: string, property: string) =>
  `${TEMPLATE_PREFIX}${section}:${encodeURIComponent(id)}:${property}`;

function readJsonObject(json: string, errorMessage: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Eski veya geçersiz veriyi boş bir şablonla üzerine yazmaya izin verme.
  }
  throw new Error(errorMessage);
}

function getFields(template: Tds2026KatalogItem): Tds2026KatalogFormField[] {
  return template.fields ?? template.formFields ?? [];
}

function getProcedures(template: Tds2026KatalogItem): Tds2026KatalogProcedure[] {
  return template.prosedurler ?? template.procedures ?? [];
}

export default function Tds2026StandartEditor({ referansNo }: { referansNo: string }) {
  const token = useSelector((state) => state.userReducer.token);
  const requestId = useRef(0);
  const [item, setItem] = useState<Tds2026KatalogItem | null>(null);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [denetciNotu, setDenetciNotu] = useState("");
  const [ozellestirildiMi, setOzellestirildiMi] = useState(false);
  const [surum, setSurum] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const applyForm = (form: Tds2026StandartFormDto, fallbackCatalog?: Tds2026KatalogItem) => {
    setFormValues(readJsonObject(form.formDataJson, "Kayıtlı şablon geçerli bir form nesnesi içermiyor."));
    if (form.sablonJson) {
      const parsedTemplate = readJsonObject(
        form.sablonJson,
        "Kayıtlı şablon tanımı geçerli bir JSON nesnesi içermiyor."
      ) as unknown as Tds2026KatalogItem;
      setItem({ ...parsedTemplate, ref: parsedTemplate.ref || form.referansNo });
    } else if (fallbackCatalog) {
      setItem(fallbackCatalog);
    }
    setDenetciNotu(form.denetciNotu ?? "");
    setOzellestirildiMi(Boolean(form.ozellestirildiMi));
    setSurum(form.surum);
    setDirty(false);
  };

  const loadData = useCallback(async () => {
    if (!token) return;
    const id = ++requestId.current;
    setLoading(true);
    setItem(null);
    setError("");
    setSuccessMsg("");
    try {
      const form = await getTds2026StandartForm(referansNo, token);
      let fallbackCatalog: Tds2026KatalogItem | undefined;
      if (!form.sablonJson) {
        const catalog = await getTds2026Katalog(token);
        fallbackCatalog = catalog.find((entry) => entry.ref.toLowerCase() === referansNo.trim().toLowerCase());
        if (!fallbackCatalog) throw new Error("Bu referansa ait TDS 2026 çalışma kağıdı bulunamadı.");
      }
      if (id !== requestId.current) return;
      applyForm(form, fallbackCatalog);
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err.message : "Standart şablon yüklenemedi.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [referansNo, token]);

  useEffect(() => {
    void loadData();
    return () => { requestId.current += 1; };
  }, [loadData]);

  const changeValues = (patch: Record<string, string>) => {
    const valuePatch: Record<string, string> = {};
    const templateEdits: Array<{ section: Section; id: string; property: string; value: string }> = [];

    for (const [key, value] of Object.entries(patch)) {
      if (key.startsWith(TEMPLATE_PREFIX)) {
        const rest = key.slice(TEMPLATE_PREFIX.length);
        const firstSep = rest.indexOf(":");
        const lastSep = rest.lastIndexOf(":");
        if (firstSep > 0 && lastSep > firstSep) {
          const section = rest.slice(0, firstSep) as Section;
          const id = decodeURIComponent(rest.slice(firstSep + 1, lastSep));
          const property = rest.slice(lastSep + 1);
          templateEdits.push({ section, id, property, value });
          if (section === "verification" && property === "kalem") {
            valuePatch[`TBL:${id}:KALEM`] = value;
          }
          continue;
        }
      }
      valuePatch[key] = value;
    }

    if (templateEdits.length > 0) {
      setItem((current) => {
        if (!current) return current;
        const next: Tds2026KatalogItem = { ...current };
        for (const edit of templateEdits) {
          if (edit.section === "form") {
            const list = [...getFields(next)];
            const idx = list.findIndex((f) => (f.alanKod || f.code) === edit.id);
            if (idx >= 0) {
              const target = { ...list[idx] };
              if (edit.property === "bolum") target.bolum = edit.value;
              else if (edit.property === "kod") target.gorunenKod = edit.value;
              else if (edit.property === "etiket") target.etiket = edit.value;
              else if (edit.property === "zorunlu") target.zorunlu = edit.value;
              else if (edit.property === "kural") target.kuralEngel = edit.value;
              list[idx] = target;
              next.fields = list;
            }
          } else if (edit.section === "procedure") {
            const list = [...getProcedures(next)];
            const idx = list.findIndex((p) => p.refNo === edit.id);
            if (idx >= 0) {
              const target = { ...list[idx] };
              if (edit.property === "ref") target.gorunenRef = edit.value;
              else if (edit.property === "risk") target.risk = edit.value;
              else if (edit.property === "standartRef") target.standartRef = edit.value;
              else if (edit.property === "beyan") target.yonetimBeyani = edit.value;
              else if (edit.property === "soru") {
                target.soru = edit.value;
                target.kgkAciklama = "";
              }
              list[idx] = target;
              next.prosedurler = list;
            }
          } else if (edit.section === "verification" && next.dogrulamaTablosu) {
            const rows = [...(next.dogrulamaTablosu.satirlar ?? [])];
            const idx = rows.findIndex((r) => r.refNo === edit.id);
            if (idx >= 0) {
              const target: Tds2026DogrulamaSatiri = { ...rows[idx] };
              if (edit.property === "ref") target.gorunenRef = edit.value;
              else if (edit.property === "kalem") target.kalem = edit.value;
              else if (edit.property === "sonuc") target.sonucOverride = edit.value;
              rows[idx] = target;
              next.dogrulamaTablosu = { ...next.dogrulamaTablosu, satirlar: rows };
            }
          }
        }
        return next;
      });
    }

    if (Object.keys(valuePatch).length > 0) {
      setFormValues((current) => ({ ...current, ...valuePatch }));
    }
    setDirty(true);
    setSuccessMsg("");
  };

  const addCustomRow = (section: Section) => {
    setItem((current) => {
      if (!current) return current;
      const next: Tds2026KatalogItem = { ...current };
      if (section === "form") {
        const list = [...getFields(next)];
        const used = new Set(list.map((f) => f.alanKod || f.code));
        let seq = 1;
        while (used.has(`${next.ref}-EK-${seq}`)) seq += 1;
        const alanKod = `${next.ref}-EK-${seq}`;
        list.push({
          alanKod,
          bolum: "Ek Alanlar",
          etiket: "",
          tip: "Metin",
          zorunlu: "Opsiyonel",
          kuralEngel: "",
          ozel: true,
        });
        next.fields = list;
      } else if (section === "procedure") {
        const list = [...getProcedures(next)];
        const used = new Set(list.map((p) => p.refNo));
        let seq = 1;
        while (used.has(`EK-P${seq}`)) seq += 1;
        list.push({
          refNo: `EK-P${seq}`,
          risk: "Orta",
          standartRef: "",
          yonetimBeyani: "",
          soru: "",
          kgkAciklama: "",
          ozel: true,
        });
        next.prosedurler = list;
      } else if (section === "verification" && next.dogrulamaTablosu) {
        const list = [...(next.dogrulamaTablosu.satirlar ?? [])];
        const used = new Set(list.map((r) => r.refNo));
        let seq = 1;
        while (used.has(`EK-${seq}`)) seq += 1;
        list.push({
          refNo: `EK-${seq}`,
          kalem: "",
          c1Default: "",
          c2Default: "",
          notDefault: "",
          kalemDuzenlenebilir: true,
          ozel: true,
        });
        next.dogrulamaTablosu = { ...next.dogrulamaTablosu, satirlar: list };
      }
      return next;
    });
    setDirty(true);
    setSuccessMsg("");
  };

  const removeCustomRow = (section: Section, removeId: string) => {
    setItem((current) => {
      if (!current) return current;
      const next: Tds2026KatalogItem = { ...current };
      if (section === "form") {
        next.fields = getFields(next).filter((f) => (f.alanKod || f.code) !== removeId);
      } else if (section === "procedure") {
        next.prosedurler = getProcedures(next).filter((p) => p.refNo !== removeId);
      } else if (section === "verification" && next.dogrulamaTablosu) {
        next.dogrulamaTablosu = {
          ...next.dogrulamaTablosu,
          satirlar: (next.dogrulamaTablosu.satirlar ?? []).filter((r) => r.refNo !== removeId),
        };
      }
      return next;
    });
    setFormValues((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) {
        if (section === "form" && key === removeId) delete next[key];
        if (section === "procedure" && key.startsWith(`PROC:${removeId}:`)) delete next[key];
        if (section === "verification" && key.startsWith(`TBL:${removeId}:`)) delete next[key];
      }
      return next;
    });
    setDirty(true);
    setSuccessMsg("");
  };

  const valueFor = (key: string, fallback = "") => String(formValues[key] ?? fallback);

  const handleSave = async () => {
    if (!item || !token || saving || !dirty) return;
    const id = requestId.current;
    setSaving(true);
    setSuccessMsg("");
    setError("");
    try {
      const form = await saveTds2026StandartForm({
        referansNo: item.ref,
        sablonJson: JSON.stringify(item),
        formDataJson: JSON.stringify(formValues),
        denetciNotu,
      }, token);
      if (id !== requestId.current) return;
      applyForm(form, item);
      setSuccessMsg("Standart şablon veritabanına kaydedildi.");
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err.message : "Standart şablon kaydedilemedi.");
      }
    } finally {
      if (id === requestId.current) setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!item || !token || saving) return;
    const id = requestId.current;
    setResetDialogOpen(false);
    setSaving(true);
    setSuccessMsg("");
    setError("");
    try {
      const form = await resetTds2026StandartForm(item.ref, token);
      if (id !== requestId.current) return;
      applyForm(form, item);
      setSuccessMsg("İlk KGK şablonuna sıfırlandı.");
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err.message : "Şablon sıfırlanamadı.");
      }
    } finally {
      if (id === requestId.current) setSaving(false);
    }
  };

  if (loading) {
    return <Stack alignItems="center" py={4}><CircularProgress size={24} aria-label="Standart şablon yükleniyor" /></Stack>;
  }

  if (!item) {
    return (
      <Stack spacing={2} alignItems="flex-start">
        <Alert severity="error">{error}</Alert>
        <Button variant="outlined" onClick={() => void loadData()}>Yeniden Dene</Button>
      </Stack>
    );
  }

  const fields = getFields(item);
  const procedures = getProcedures(item);
  const verification = item.dogrulamaTablosu;
  const columns = verification?.kolonlar ?? [];
  const fifth = verification?.besinciSutun ?? "fark";
  const editableFifth = fifth === "elle" || fifth === "secim";
  const gridProps = { saving, dirty, onChange: changeValues, onSave: () => void handleSave() };

  const formRows: KagitRow[] = fields.flatMap((field) => {
    const id = field.alanKod || field.code;
    if (!id) return [];
    const type = (field.tip || field.type || "").toLocaleLowerCase("tr");
    return [{
      id,
      removable: Boolean(field.ozel),
      cells: {
        bolum: cell(field.bolum ?? field.section ?? "Genel Değerlendirme", tplField("form", id, "bolum")),
        kod: cell(field.gorunenKod ?? id, tplField("form", id, "kod")),
        etiket: cell(field.etiket ?? field.label ?? "", tplField("form", id, "etiket")),
        deger: cell(valueFor(id, field.defaultValue), id, fieldOptions(field, type), type === "tarih" ? "date" : undefined),
        zorunlu: cell(field.zorunlu ?? field.required ?? "Opsiyonel", tplField("form", id, "zorunlu"), ["Opsiyonel", "Zorunlu"]),
        kural: cell(field.kuralEngel ?? "—", tplField("form", id, "kural")),
      },
    }];
  });

  const verificationRows: KagitRow[] = [];
  const totals = { c1: 0, c2: 0, fark: 0 };
  for (const row of verification?.satirlar ?? []) {
    if (!row.refNo) continue;
    const id = row.refNo;
    const key = `TBL:${id}:`;
    const first = valueFor(key + "C1", row.c1Default);
    const second = valueFor(key + "C2", row.c2Default);
    const c1 = verificationAmount(first);
    const c2 = verificationAmount(second);
    const difference = Number((c1 - c2).toFixed(2));
    totals.c1 += c1;
    totals.c2 += c2;
    totals.fark += difference;
    const calculated = fifth === "oran"
      ? (c1 ? numberFormat.format(c2 / c1 * 100) : "")
      : (first || second ? numberFormat.format(difference) : "");
    verificationRows.push({
      id,
      removable: Boolean(row.ozel),
      cells: {
        ref: cell(row.gorunenRef ?? id, tplField("verification", id, "ref")),
        kalem: cell(valueFor(key + "KALEM", row.kalem), tplField("verification", id, "kalem")),
        c1: cell(first, key + "C1"),
        c2: cell(second, key + "C2"),
        fark: editableFifth
          ? cell(valueFor(key + "FARK"), key + "FARK", verification?.besinciSutunSecenekleri)
          : cell(row.sonucOverride || calculated, tplField("verification", id, "sonuc")),
        not: cell(valueFor(key + "NOT", row.notDefault), key + "NOT"),
      },
    });
  }
  const totalColumns: readonly ("c1" | "c2" | "fark")[] =
    verification?.toplamSutunlari ?? (fifth === "fark" ? ["c1", "c2", "fark"] : ["c1", "c2"]);
  if (verificationRows.length && totalColumns.length) {
    verificationRows.push({
      id: "__toplam__",
      cells: {
        ref: cell("Toplam"),
        ...Object.fromEntries(totalColumns.map((key) => [key, cell(numberFormat.format(totals[key]))])),
      },
    });
  }

  const procedureRows: KagitRow[] = [];
  for (const row of procedures) {
    if (!row.refNo) continue;
    const id = row.refNo;
    procedureRows.push({
      id,
      removable: Boolean(row.ozel),
      cells: {
        ref: cell(row.gorunenRef ?? id, tplField("procedure", id, "ref")),
        risk: cell(row.risk ?? "", tplField("procedure", id, "risk"), ["Kritik", "Yüksek", "Orta", "Düşük"]),
        standart: cell(row.standartRef ?? "", tplField("procedure", id, "standartRef")),
        beyan: cell(row.yonetimBeyani ?? "", tplField("procedure", id, "beyan")),
        soru: cell([row.soru, row.kgkAciklama].filter(Boolean).join("\n"), tplField("procedure", id, "soru")),
        durum: cell(valueFor(`PROC:${id}:DURUM`), `PROC:${id}:DURUM`, PROCEDURE_STATUSES),
        tespit: cell(valueFor(`PROC:${id}:TESPIT`), `PROC:${id}:TESPIT`),
      },
    });
  }

  const hasAnyGrid = Boolean(verification || formRows.length > 0 || procedureRows.length > 0);
  const resetButton = (
    <Button
      size="small"
      variant="outlined"
      color="warning"
      startIcon={<RestartAltIcon />}
      onClick={() => setResetDialogOpen(true)}
      disabled={saving}
    >
      İlk KGK Şablonuna Sıfırla
    </Button>
  );

  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      <Card variant="outlined" sx={{ p: 0 }}>
        <CardContent sx={{ px: 2, py: 1.25, "&:last-child": { pb: 1.25 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={1}>
            <div>
              <Typography variant="caption" color="text.secondary" display="block">{[item.ref, item.std, item.menu, item.altMenu].filter(Boolean).join(" · ")}</Typography>
              <Typography variant="subtitle1" fontWeight={600} lineHeight={1.3}>{item.name}</Typography>
            </div>
            <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap" justifyContent={{ sm: "flex-end" }} flexShrink={0}>
              {surum !== undefined && <Chip size="small" variant="outlined" label={`Sürüm ${surum}`} />}
              <Chip
                size="small"
                variant="outlined"
                color={ozellestirildiMi ? "primary" : "default"}
                label={ozellestirildiMi ? "Özelleştirilmiş Şablon" : "KGK Varsayılan Şablon"}
              />
              {!hasAnyGrid && resetButton}
            </Stack>
          </Stack>
          {(item.kgkRehberi || item.amaciVeKgkRehberi) && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>{item.kgkRehberi || item.amaciVeKgkRehberi}</Typography>
          )}
        </CardContent>
      </Card>
      {error && <Alert severity="error">{error}</Alert>}
      {successMsg && <Alert severity="success">{successMsg}</Alert>}
      <Stack spacing={2} sx={{ minWidth: 0 }}>
        {verification && (
          <StandartKagitGrid
            {...gridProps}
            title={verification.baslik || "Doğrulama Tablosu"}
            rows={verificationRows}
            columns={[
              { key: "ref", label: columns[0] || "Ref No", width: 105 },
              { key: "kalem", label: columns[1] || "Kalem", width: 250 },
              { key: "c1", label: columns[2] || "Birinci Değer", width: 150 },
              { key: "c2", label: columns[3] || "İkinci Değer", width: 150 },
              { key: "fark", label: columns[4] || "Fark", width: 165 },
              { key: "not", label: columns[5] || "Not", width: 280 },
            ]}
            onAdd={() => addCustomRow("verification")}
            onRemove={(id) => removeCustomRow("verification", id)}
            toolbarRightAction={resetButton}
          />
        )}
        {formRows.length > 0 && (
          <StandartKagitGrid
            {...gridProps}
            title="Çalışma Kağıdı Form Tablosu"
            rows={formRows}
            columns={[
              { key: "bolum", label: "Bölüm", width: 175 },
              { key: "kod", label: "Alan Kodu", width: 120 },
              { key: "etiket", label: "Alan / Kontrol Kalemi", width: 310 },
              { key: "deger", label: "Değer / Yanıt", width: 350 },
              { key: "zorunlu", label: "Zorunluluk", width: 95 },
              { key: "kural", label: "Kural / Kontrol Notu", width: 220 },
            ]}
            onAdd={() => addCustomRow("form")}
            onRemove={(id) => removeCustomRow("form", id)}
            toolbarRightAction={!verification ? resetButton : undefined}
          />
        )}
        {procedureRows.length > 0 && (
          <StandartKagitGrid
            {...gridProps}
            title={`Detaylı Denetim Prosedürleri, Kontrol Soruları ve KGK Standart Açıklamaları (${procedureRows.length})`}
            label="Denetim Prosedürleri"
            rows={procedureRows}
            columns={[
              { key: "ref", label: "Ref No", width: 105 },
              { key: "risk", label: "Risk", width: 90 },
              { key: "standart", label: "Standart Ref", width: 120 },
              { key: "beyan", label: "Yönetim Beyanı", width: 150 },
              { key: "soru", label: "Denetim Prosedürü / KGK Standart Açıklaması ve Beklenen Kanıt", width: 420 },
              { key: "durum", label: "Durum", width: 145 },
              { key: "tespit", label: "Tespit, Referans Belge ve Denetçi Açıklaması", width: 340 },
            ]}
            onAdd={() => addCustomRow("procedure")}
            onRemove={(id) => removeCustomRow("procedure", id)}
            toolbarRightAction={!verification && formRows.length === 0 ? resetButton : undefined}
          />
        )}

        <PaperSection title="Denetçi Sonuç ve Değerlendirme Notu" actions={item.sonucSablonu && (
          <Button size="small" variant="outlined" disabled={saving} onClick={() => {
            setDenetciNotu((current) => [current.trim(), item.sonucSablonu].filter(Boolean).join("\n\n"));
            setDirty(true);
            setSuccessMsg("");
          }}>KGK Sonuç Şablonunu Ekle</Button>
        )}>
          <TextField
            fullWidth multiline minRows={3}
            disabled={saving}
            label="Standart Sonuç / Denetçi Notu"
            placeholder={item.sonucSablonu}
            value={denetciNotu}
            onChange={(event) => { setDenetciNotu(event.target.value); setDirty(true); setSuccessMsg(""); }}
          />
        </PaperSection>
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="flex-end">
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => void loadData()} disabled={saving}>
          {dirty ? "Değişiklikleri Geri Al" : "Yenile"}
        </Button>
        <Button onClick={() => void handleSave()} variant="contained" startIcon={<SaveIcon />} disabled={saving || !dirty}>
          {saving ? "Kaydediliyor…" : "Standart Şablonu Kaydet"}
        </Button>
      </Stack>

      <Dialog
        open={resetDialogOpen}
        onClose={() => !saving && setResetDialogOpen(false)}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="kgk-sifirla-title"
        aria-describedby="kgk-sifirla-desc"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="kgk-sifirla-title">İlk KGK Şablonuna Sıfırla</DialogTitle>
        <DialogContent>
          <DialogContentText id="kgk-sifirla-desc">
            Bu çalışma kağıdının tüm soruları, varsayılan yanıtları ve denetçi notu ilk KGK
            şablonuna geri döndürülecek. Daha önce şirketler için kaydedilmiş çalışma kağıtları
            bu işlemden etkilenmez.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetDialogOpen(false)} disabled={saving}>Vazgeç</Button>
          <Button color="warning" variant="contained" onClick={() => void handleConfirmReset()} disabled={saving}>
            Sıfırla
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
