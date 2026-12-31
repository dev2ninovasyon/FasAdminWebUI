"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import { useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import {
  createKysBelgeAdmin,
  createKysUcSutunluAdmin,
  createStandartCalismaKagidiVerisi,
  deleteKysBelgeAdmin,
  deleteKysUcSutunluAdmin,
  deleteStandartCalismaKagidiVerisi,
  getKysBelgelerAdmin,
  getKysEditorTextAdmin,
  getKysRiskMatrisiStandartList,
  getKysUcSutunluAdmin,
  getStandartCalismaKagidiVerileri,
  saveKysEditorTextAdmin,
  StandartCalismaKagidiRow,
  updateKysBelgeAdmin,
  updateKysRiskMatrisiStandart,
  updateKysUcSutunluAdmin,
  updateStandartCalismaKagidiVerisi,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";
import {
  resolveStandartTargets,
  StandartFieldDef,
  StandartTargetDescriptor,
} from "@/data/standartCalismaKagitlariRegistry";
import StandartKagitGrid from "./StandartKagitGrid";
import StandartRiskMatrisi from "./StandartRiskMatrisi";
import KaydedilmemisDegisiklikGuard from "./KaydedilmemisDegisiklikGuard";

const LexicalEditor = dynamic(
  () => import("@/app/(AdminUI)/components/Editor/LexicalEditor"),
  { ssr: false }
);

interface StandartCalismaKagidiEditorProps {
  target?: StandartTargetDescriptor;
  formKodu?: string;
  formUrl?: string;
  title?: string;
  parentName?: string;
  denetimTuru?: string;
}

const getInitialFieldValue = (field: StandartFieldDef): any => {
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === "boolean") return false;
  if (field.type === "number") return 0;
  return "";
};

const toDateInputValue = (val: any): string => {
  if (!val) return "";
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

const normalizeTargetRow = (
  row: StandartCalismaKagidiRow,
  fields: StandartFieldDef[]
): Record<string, any> => {
  const draft: Record<string, any> = {};
  for (const field of fields) {
    const raw = row[field.key];
    if (field.type === "date") {
      draft[field.key] = toDateInputValue(raw);
    } else if (field.type === "boolean") {
      draft[field.key] = Boolean(raw);
    } else if (field.type === "number") {
      draft[field.key] = raw === null || raw === undefined ? 0 : Number(raw);
    } else {
      draft[field.key] = raw ?? field.defaultValue ?? "";
    }
  }
  return draft;
};

const SingleTargetEditor: React.FC<{ target: StandartTargetDescriptor }> = ({ target }) => {
  const user = useSelector((state: AppState) => state.userReducer);
  const customizer = useSelector((state: AppState) => state.customizer);
  const token = user?.token;
  const schema = target.schema;
  const backend = schema.backend || "classic";
  const isSingleRichEditor =
    backend === "kysEditorText" ||
    (backend === "classic" &&
      !schema.grouped &&
      schema.fields.some((f) => f.type === "richtext"));

  const [rows, setRows] = useState<StandartCalismaKagidiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<number, boolean>>({});
  const [selectedMatrixId, setSelectedMatrixId] = useState<number>();
  const [inlineChanges, setInlineChanges] = useState<Record<number, Record<string, string>>>({});
  const hasInlineChanges = Object.keys(inlineChanges).length > 0;

  // Rich-text tek belge modu state
  const [richDraft, setRichDraft] = useState<Record<string, any>>({});
  const [richRecordId, setRichRecordId] = useState<number | null>(null);

  // Drawer düzenleme / ekleme state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<StandartCalismaKagidiRow | null>(null);
  const [isGroupHeaderMode, setIsGroupHeaderMode] = useState(false);
  const [targetGroupId, setTargetGroupId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});

  // AlertDialog silme onayı state
  const [deleteCandidate, setDeleteCandidate] = useState<StandartCalismaKagidiRow | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoaded(false);
    setError(null);
    try {
      if (backend === "kysBelgeler") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        const list = await getKysBelgelerAdmin(fk, token);
        setRows(list);
      } else if (backend === "kysUcSutunlu") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        const list = await getKysUcSutunluAdmin(fk, token);
        setRows(list);
      } else if (backend === "kysEditorText") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        const item = await getKysEditorTextAdmin(fk, token);
        setRows(item && item.id ? [item] : []);
        setRichRecordId(item?.id || null);
        setRichDraft({ metin: item?.metin ?? "" });
      } else if (backend === "kysRiskMatrisi") {
        const list = await getKysRiskMatrisiStandartList(token);
        setRows(list);
      } else {
        let list = await getStandartCalismaKagidiVerileri(
          target.controller,
          token,
          target.queryParams
        );
        if (target.clientFilterField && target.clientFilterValue !== undefined) {
          const expected = target.clientFilterValue.toLowerCase();
          list = list.filter(
            (r) => String(r[target.clientFilterField!] ?? "").trim().toLowerCase() === expected
          );
        }
        setRows(list);
        if (isSingleRichEditor) {
          const first = list[0] || null;
          setRichRecordId(first?.id ?? null);
          setRichDraft(
            first
              ? normalizeTargetRow(first, schema.fields)
              : schema.fields.reduce<Record<string, any>>((acc, f) => {
                  acc[f.key] = getInitialFieldValue(f);
                  return acc;
                }, {})
          );
        }
      }
      setLoaded(true);
    } catch (err: any) {
      setError(err?.message || "Standart kayıtlar yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [backend, isSingleRichEditor, schema.fields, target, token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeDrawerFields = useMemo(
    () => (isGroupHeaderMode && schema.groupHeaderFields ? schema.groupHeaderFields : schema.fields),
    [isGroupHeaderMode, schema.fields, schema.groupHeaderFields]
  );

  const openCreateDrawer = (asGroupHeader = false, parentGroupId: number | null = null) => {
    setError(null);
    const fields =
      asGroupHeader && schema.groupHeaderFields ? schema.groupHeaderFields : schema.fields;
    const initial: Record<string, any> = {};
    for (const f of fields) {
      initial[f.key] = getInitialFieldValue(f);
    }
    if (target.extraCreatePayload) {
      for (const [k, v] of Object.entries(target.extraCreatePayload)) {
        if (initial[k] === "" || initial[k] === undefined) {
          initial[k] = v;
        }
      }
    }
    setEditingRow(null);
    setIsGroupHeaderMode(asGroupHeader);
    setTargetGroupId(parentGroupId);
    setDraft(initial);
    setDrawerOpen(true);
  };

  const openEditDrawer = (row: StandartCalismaKagidiRow) => {
    setError(null);
    const isHeader = Boolean(schema.grouped && !row.baslikId);
    const fields = isHeader && schema.groupHeaderFields ? schema.groupHeaderFields : schema.fields;
    setEditingRow(row);
    setIsGroupHeaderMode(isHeader);
    setTargetGroupId(row.baslikId ?? null);
    setDraft(normalizeTargetRow(row, fields));
    setDrawerOpen(true);
  };

  const buildPayload = (
    fields: StandartFieldDef[],
    values: Record<string, any>,
    mode: "create" | "update",
    existing?: StandartCalismaKagidiRow | null,
    parentGroupId?: number | null
  ): Record<string, any> => {
    const out: Record<string, any> = {};
    if (mode === "update" && existing) {
      out.id = existing.id;
      for (const key of schema.preserveOnUpdate ?? []) {
        out[key] = existing[key] ?? 0;
      }
    }
    if (mode === "create" && schema.defaultsOnCreate) {
      Object.assign(out, schema.defaultsOnCreate);
    }
    if (mode === "create" && target.extraCreatePayload) {
      Object.assign(out, target.extraCreatePayload);
    }
    if (mode === "create" && schema.grouped) {
      out.baslikId = parentGroupId ?? null;
    }
    for (const f of fields) {
      if (mode === "create" && f.includeInCreate === false) continue;
      if (mode === "update" && f.includeInUpdate === false) continue;
      let val = values[f.key];
      if (f.type === "number") {
        val = val === "" || val === null || val === undefined ? null : Number(val);
      } else if (f.type === "date") {
        val = val ? val : null;
      } else if (f.type === "boolean") {
        val = val === true || val === "true";
      } else {
        val = val ?? "";
      }
      out[f.key] = val;
    }
    return out;
  };

  const persistRow = async (row: StandartCalismaKagidiRow, fields: StandartFieldDef[], values: Record<string, unknown>) => {
    if (backend === "kysBelgeler") {
      await updateKysBelgeAdmin(row.id, {
        islem: String(values.islem ?? ""), tespit: String(values.tespit ?? ""),
      }, token);
    } else if (backend === "kysUcSutunlu") {
      await updateKysUcSutunluAdmin(row.id, {
        konu: String(values.konu ?? ""), yorum: String(values.yorum ?? ""), cozum: String(values.cozum ?? ""),
      }, token);
    } else if (backend === "kysRiskMatrisi") {
      await updateKysRiskMatrisiStandart({
        ...row, baslik: String(values.baslik ?? row.baslik ?? ""),
        matrisJson: String(values.matrisJson ?? row.matrisJson ?? ""),
      }, token);
    } else {
      await updateStandartCalismaKagidiVerisi(
        target.controller, row.id, buildPayload(fields, values, "update", row), token
      );
    }
  };

  const stageCells = (changes: Record<string, string>) => {
    setInlineChanges((current) => {
      const next = { ...current };
      for (const [key, value] of Object.entries(changes)) {
        const [id, field] = key.split(":");
        const rowId = Number(id);
        next[rowId] = { ...next[rowId], [field]: value };
      }
      return next;
    });
    setError(null);
    setSuccessMsg(null);
  };

  const saveInlineChanges = async (): Promise<boolean> => {
    if (!loaded || saving || !hasInlineChanges) return false;
    const updates = rows.filter((row) => inlineChanges[row.id]).map((row) => {
      const fields = schema.grouped && !row.baslikId ? schema.groupHeaderFields ?? schema.fields : schema.fields;
      const values = Object.fromEntries(fields.map((field) => [
        field.key, field.type === "date" ? toDateInputValue(row[field.key]) : row[field.key],
      ]));
      return { row, fields, values: { ...values, ...inlineChanges[row.id] } };
    });
    for (const { fields, values } of updates) {
      const invalid = fields.find((field) =>
        field.includeInUpdate !== false && (field.required || field.requiredOnUpdate) && !String(values[field.key] ?? "").trim()
      );
      if (invalid) {
        setError(`"${invalid.label}" alanı zorunludur.`);
        return false;
      }
      const invalidNumber = fields.find((field) => field.type === "number" && values[field.key] != null &&
        String(values[field.key]).trim() !== "" && !Number.isFinite(Number(values[field.key])));
      if (invalidNumber) {
        setError(`"${invalidNumber.label}" alanı sayı olmalıdır.`);
        return false;
      }
    }

    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      for (const { row, fields, values } of updates) {
        await persistRow(row, fields, values);
        setInlineChanges((current) => {
          const next = { ...current };
          delete next[row.id];
          return next;
        });
        setRows((current) => current.map((entry) => entry.id === row.id
          ? { ...entry, ...buildPayload(fields, values, "update", row) } : entry));
      }
      setSuccessMsg("Standart kayıt güncellendi.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Standart kayıt kaydedilemedi.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRichEditor = async () => {
    if (!loaded || saving) return;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (backend === "kysEditorText") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        await saveKysEditorTextAdmin(
          { id: richRecordId || 0, formKodu: fk, metin: String(richDraft.metin ?? "") },
          token
        );
      } else if (richRecordId) {
        const payload = buildPayload(schema.fields, richDraft, "update", { id: richRecordId });
        await updateStandartCalismaKagidiVerisi(target.controller, richRecordId, payload, token);
      } else {
        const payload = buildPayload(schema.fields, richDraft, "create");
        await createStandartCalismaKagidiVerisi(target.controller, payload, token);
      }
      setSuccessMsg("Standart çalışma kağıdı metni kaydedildi.");
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Standart metin kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDrawer = async () => {
    if (!loaded || saving) return;
    for (const f of activeDrawerFields) {
      if ((f.required || (editingRow && f.requiredOnUpdate)) && !String(draft[f.key] ?? "").trim()) {
        setError(`"${f.label}" alanı zorunludur.`);
        return;
      }
    }
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (editingRow) {
        await persistRow(editingRow, activeDrawerFields, draft);
      } else if (backend === "kysBelgeler") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        await createKysBelgeAdmin({
          belgeAdi: String(draft.belgeAdi || target.title || ""),
          formKodu: fk,
          islem: String(draft.islem ?? ""),
          tespit: String(draft.tespit ?? ""),
        }, token);
      } else if (backend === "kysUcSutunlu") {
        const fk = String(target.queryParams?.formKodu || target.extraCreatePayload?.formKodu || "");
        await createKysUcSutunluAdmin({
          belgeAdi: String(draft.belgeAdi || target.title || ""),
          formKodu: fk,
          konu: String(draft.konu ?? ""),
          yorum: String(draft.yorum ?? ""),
          cozum: String(draft.cozum ?? ""),
        }, token);
      } else {
        const payload = buildPayload(
          activeDrawerFields,
          draft,
          "create",
          null,
          isGroupHeaderMode ? null : targetGroupId
        );
        await createStandartCalismaKagidiVerisi(target.controller, payload, token);
      }
      setDrawerOpen(false);
      setSuccessMsg(editingRow ? "Standart kayıt güncellendi." : "Yeni standart kayıt eklendi.");
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Standart kayıt kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (backend === "kysBelgeler") {
        await deleteKysBelgeAdmin(deleteCandidate.id, token);
      } else if (backend === "kysUcSutunlu") {
        await deleteKysUcSutunluAdmin(deleteCandidate.id, token);
      } else {
        await deleteStandartCalismaKagidiVerisi(target.controller, deleteCandidate.id, token);
      }
      setDeleteCandidate(null);
      setSuccessMsg("Standart kayıt silindi.");
      await loadData();
    } catch (err: any) {
      setError(err?.message || "Standart kayıt silinemedi.");
    } finally {
      setSaving(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      schema.fields.some((f) => String(r[f.key] ?? "").toLowerCase().includes(q))
    );
  }, [rows, search, schema.fields]);

  const groupHeaders = useMemo(
    () => (schema.grouped ? rows.filter((r) => !r.baslikId) : []),
    [rows, schema.grouped]
  );

  const renderRows = (
    label: string, records: StandartCalismaKagidiRow[], emptyText: string,
    columns = schema.fields.filter((field) => field.includeInUpdate !== false)
  ) => (
    records.length ? (
      <StandartKagitGrid
        title={label}
        saving={saving}
        columns={columns.map((field) => ({
          key: field.key,
          label: field.label,
          width: field.type === "multiline" || field.type === "richtext" ? 285 : 150,
        }))}
        rows={records.map((row) => ({
          id: String(row.id),
          removable: backend !== "kysRiskMatrisi",
          cells: Object.fromEntries(columns.map((field) => {
            const raw = inlineChanges[row.id]?.[field.key] ?? row[field.key];
            return [field.key, {
              value: field.type === "date" ? toDateInputValue(raw) : String(raw ?? ""),
              field: `${row.id}:${field.key}`,
              type: field.type === "date" ? "date" as const : field.type === "boolean" ? "checkbox" as const : undefined,
              options: field.options,
            }];
          })),
        }))}
        onChange={stageCells}
        dirty={hasInlineChanges}
        onSave={() => void saveInlineChanges()}
        onEdit={hasInlineChanges ? undefined : (id) => {
          const row = records.find((entry) => String(entry.id) === id);
          if (row) openEditDrawer(row);
        }}
        onRemove={backend !== "kysRiskMatrisi" && !hasInlineChanges ? (id) => {
          const row = records.find((entry) => String(entry.id) === id);
          if (row) setDeleteCandidate(row);
        } : undefined}
      />
    ) : <Alert severity="info">{emptyText}</Alert>
  );

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={1.5}
          mb={2}
        >
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="h6">{target.title}</Typography>
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                label="Standart Şablon"
              />
            </Stack>
            {target.clientFilterValue ? (
              <Typography variant="caption" color="text.secondary">
                Filtre anahtarı: {target.clientFilterValue}
              </Typography>
            ) : null}
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            {!isSingleRichEditor && (schema.grouped || backend === "kysRiskMatrisi") && (
              <TextField
                size="small"
                placeholder="Kayıtlarda ara..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ minWidth: 220 }}
              />
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => void loadData()}
              disabled={loading || saving || hasInlineChanges}
            >
              Yenile
            </Button>
            {hasInlineChanges && (
              <Button size="small" onClick={() => setInlineChanges({})} disabled={saving}>Hücre Değişikliklerini Geri Al</Button>
            )}
            {isSingleRichEditor ? (
              <Button
                size="small"
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={() => void handleSaveRichEditor()}
                disabled={!loaded || loading || saving}
              >
                {saving ? "Kaydediliyor..." : "Standart Metni Kaydet"}
              </Button>
            ) : (
              <>
                {schema.grouped && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={() => openCreateDrawer(true, null)}
                    disabled={!loaded || loading || saving || hasInlineChanges}
                  >
                    Yeni Grup Başlığı
                  </Button>
                )}
                {backend !== "kysRiskMatrisi" && (
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() =>
                      openCreateDrawer(false, groupHeaders[0]?.id ?? null)
                    }
                    disabled={!loaded || loading || saving || hasInlineChanges || (schema.grouped && !groupHeaders.length)}
                  >
                    Yeni Standart Satır
                  </Button>
                )}
              </>
            )}
          </Stack>
        </Stack>

        {error && !drawerOpen && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg(null)}>
            {successMsg}
          </Alert>
        )}

        {loading ? (
          <Stack direction="row" spacing={1.5} alignItems="center" py={4} justifyContent="center">
            <CircularProgress size={22} />
            <Typography variant="body2" color="text.secondary">
              Standart veriler yükleniyor...
            </Typography>
          </Stack>
        ) : !loaded ? null : isSingleRichEditor ? (
          <Stack spacing={2}>
            {schema.fields
              .filter((f) => f.type !== "richtext")
              .map((f) => (
                <TextField
                  key={f.key}
                  label={f.label}
                  type={f.type === "date" ? "date" : "text"}
                  size="small"
                  value={richDraft[f.key] ?? ""}
                  onChange={(e) => setRichDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  InputLabelProps={f.type === "date" ? { shrink: true } : undefined}
                  sx={{ maxWidth: 280 }}
                />
              ))}
            <Box
              className="lexical-editor-container"
              data-mode={customizer?.activeMode === "dark" ? "dark" : "light"}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                p: 1,
                minHeight: 360,
              }}
            >
              <LexicalEditor
                initialValue={String(richDraft.metin ?? "")}
                onChange={(html) => setRichDraft((prev) => ({ ...prev, metin: html }))}
                mode={customizer?.activeMode === "dark" ? "dark" : "light"}
                placeholder="Standart çalışma kağıdı şablon metnini düzenleyin..."
              />
            </Box>
          </Stack>
        ) : backend === "kysRiskMatrisi" ? (
          <StandartRiskMatrisi
            records={filteredRows.map((row) => ({ ...row, ...inlineChanges[row.id] }))}
            selectedId={selectedMatrixId}
            onSelect={setSelectedMatrixId}
            onEdit={openEditDrawer}
            saving={saving}
            dirty={hasInlineChanges}
            onSave={() => void saveInlineChanges()}
            onChange={(id, json) => stageCells({ [`${id}:matrisJson`]: json })}
          />
        ) : schema.grouped ? (
          <Stack spacing={1.5}>
            {groupHeaders.length === 0 ? (
              <Alert severity="info">
                Bu standart çalışma kağıdı için henüz grup başlığı tanımlanmamış.
              </Alert>
            ) : (
              groupHeaders.map((header) => {
                const isCollapsed = Boolean(collapsedGroups[header.id]);
                const children = filteredRows.filter((r) => r.baslikId === header.id);
                return (
                  <Paper key={header.id} variant="outlined">
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      px={2}
                      py={1}
                      sx={{ bgcolor: "action.hover" }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        sx={{ cursor: "pointer" }}
                        onClick={() =>
                          setCollapsedGroups((prev) => ({
                            ...prev,
                            [header.id]: !isCollapsed,
                          }))
                        }
                      >
                        <IconButton size="small">
                          {isCollapsed ? <ExpandMoreIcon /> : <ExpandLessIcon />}
                        </IconButton>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {header.islem || header.konu || `Grup #${header.id}`}
                        </Typography>
                        <Chip size="small" label={`${children.length} madde`} />
                      </Stack>
                      <Stack direction="row" spacing={0.5}>
                        <Button
                          size="small"
                          startIcon={<AddIcon />}
                          onClick={() => openCreateDrawer(false, header.id)}
                          disabled={saving || hasInlineChanges}
                        >
                          Madde Ekle
                        </Button>
                        <IconButton size="small" onClick={() => openEditDrawer(header)} disabled={saving || hasInlineChanges}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteCandidate(header)}
                          disabled={saving || hasInlineChanges}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>
                    <Collapse in={!isCollapsed}>
                      {!!schema.groupHeaderFields?.length && renderRows("Grup Başlığı", [header], "", schema.groupHeaderFields)}
                      {renderRows(
                        String(header.islem || header.konu || "Grup Maddeleri"),
                        children,
                        "Bu grupta standart madde yok."
                      )}
                    </Collapse>
                  </Paper>
                );
              })
            )}
          </Stack>
        ) : (
          renderRows(target.title, filteredRows, "Standart şablon satırı bulunamadı.")
        )}
      </CardContent>

      {/* Sağ Yan Çekmece: Standart Satır Ekleme / Düzenleme */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => !saving && setDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: "100%", sm: 520 }, p: 3 } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">
            {editingRow
              ? isGroupHeaderMode
                ? "Standart Grup Başlığını Düzenle"
                : "Standart Kaydı Düzenle"
              : isGroupHeaderMode
                ? "Yeni Standart Grup Başlığı"
                : "Yeni Standart Kayıt Ekle"}
          </Typography>
          <IconButton onClick={() => !saving && setDrawerOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 2 }} />

        <Stack spacing={2} sx={{ flex: 1, overflowY: "auto" }}>
          {!editingRow && schema.grouped && !isGroupHeaderMode && (
            <FormControl size="small" fullWidth>
              <InputLabel id="grup-secimi-label">Bağlı Grup Başlığı</InputLabel>
              <Select
                labelId="grup-secimi-label"
                label="Bağlı Grup Başlığı"
                value={targetGroupId ?? ""}
                onChange={(e) => setTargetGroupId(Number(e.target.value) || null)}
              >
                {groupHeaders.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.islem || g.konu || `Grup #${g.id}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {activeDrawerFields
            .filter((f) => (editingRow ? f.includeInUpdate !== false : f.includeInCreate !== false))
            .map((field) => {
              const val = draft[field.key];
              if (field.type === "boolean") {
                return (
                  <FormControlLabel
                    key={field.key}
                    control={
                      <Switch
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, [field.key]: e.target.checked }))
                        }
                      />
                    }
                    label={field.label}
                  />
                );
              }
              if (field.type === "select" && field.options?.length) {
                const value = String(val ?? "");
                const options = value && !field.options.includes(value)
                  ? [...field.options, value]
                  : field.options;
                return (
                    <TextField
                      select
                      key={field.key}
                      size="small"
                      fullWidth
                      label={field.label}
                      value={value}
                      slotProps={{ inputLabel: { shrink: true } }}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    >
                      <MenuItem value="">Boş</MenuItem>
                      {options.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </TextField>
                );
              }
              if (field.type === "richtext") {
                return (
                  <Box key={field.key}>
                    <Typography variant="subtitle2" gutterBottom>
                      {field.label}
                    </Typography>
                    <LexicalEditor
                      initialValue={String(val ?? "")}
                      onChange={(html) => setDraft((prev) => ({ ...prev, [field.key]: html }))}
                      mode={customizer?.activeMode === "dark" ? "dark" : "light"}
                    />
                  </Box>
                );
              }
              return (
                <TextField
                  key={field.key}
                  label={field.label}
                  required={field.required || Boolean(editingRow && field.requiredOnUpdate)}
                  size="small"
                  fullWidth
                  type={
                    field.type === "number"
                      ? "number"
                      : field.type === "date"
                        ? "date"
                        : "text"
                  }
                  multiline={field.type === "multiline"}
                  minRows={field.type === "multiline" ? 3 : undefined}
                  InputLabelProps={field.type === "date" ? { shrink: true } : undefined}
                  value={val ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                />
              );
            })}
        </Stack>

        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Divider sx={{ my: 2 }} />
        <Stack direction="row" spacing={1.5} justifyContent="flex-end">
          <Button
            variant="outlined"
            onClick={() => setDrawerOpen(false)}
            disabled={saving}
          >
            Vazgeç
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={() => void handleSaveDrawer()}
            disabled={saving}
          >
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </Stack>
      </Drawer>

      {/* Silme Onayı AlertDialog */}
      <Dialog
        open={Boolean(deleteCandidate)}
        onClose={() => !saving && setDeleteCandidate(null)}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="standart-sil-onay-title"
        aria-describedby="standart-sil-onay-desc"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="standart-sil-onay-title">
          Standart Kaydı Sil
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="standart-sil-onay-desc">
            Bu standart şablon kaydını silmek istediğinizden emin misiniz? Bu işlem standart
            kapsamdaki şablonu kaldırır ve yeni açılan çalışma kağıtlarını etkiler.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteCandidate(null)} disabled={saving}>
            Vazgeç
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => void handleConfirmDelete()}
            disabled={saving}
          >
            {saving ? "Siliniyor..." : "Sil"}
          </Button>
        </DialogActions>
      </Dialog>
      <KaydedilmemisDegisiklikGuard dirty={hasInlineChanges} saving={saving} onSave={saveInlineChanges} />
    </Card>
  );
};

export const StandartCalismaKagidiEditor: React.FC<StandartCalismaKagidiEditorProps> = ({
  target,
  formKodu,
  formUrl,
  title,
  parentName,
  denetimTuru,
}) => {
  const resolution = useMemo(() => {
    if (target) {
      return { editable: true, targets: [target] };
    }
    return resolveStandartTargets(formKodu, formUrl, title, {
      parentName,
      denetimTuru,
    });
  }, [denetimTuru, formKodu, formUrl, parentName, target, title]);

  if (!resolution.editable || resolution.targets.length === 0) {
    return (
      <Alert severity="info">
        <Typography variant="subtitle2" gutterBottom>
          {title || formKodu || "Çalışma Kağıdı"}
        </Typography>
        {resolution.reason ||
          "Bu ekran standart şablon içermeyen şirket veya hesaplama ekranıdır."}
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      {resolution.targets.map((resolvedTarget) => (
        <SingleTargetEditor key={resolvedTarget.id} target={resolvedTarget} />
      ))}
    </Stack>
  );
};

export default StandartCalismaKagidiEditor;
