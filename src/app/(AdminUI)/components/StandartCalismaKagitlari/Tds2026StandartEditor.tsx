"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import { useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import {
  getTds2026Katalog,
  getTds2026StandartForm,
  saveTds2026StandartForm,
  Tds2026KatalogFormField,
  Tds2026KatalogItem,
  Tds2026KatalogProcedure,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";

interface NormalizedField {
  code: string;
  section: string;
  label: string;
  type: string;
  required: string;
  options: string[];
  ruleNote: string;
  std: string;
}

const normalizeField = (f: Tds2026KatalogFormField): NormalizedField => {
  const rawOptions = f.options ?? f.secenekler;
  let options: string[] = [];
  if (Array.isArray(rawOptions)) {
    options = rawOptions.map((x) => String(x).trim()).filter(Boolean);
  } else if (typeof rawOptions === "string") {
    const trimmed = rawOptions.trim();
    if (trimmed === "Evet / Hayır") {
      options = ["Evet", "Hayır"];
    } else if (trimmed.includes("/") && !trimmed.includes("Zorunlu Metin") && !trimmed.includes("TL/USD/EUR")) {
      const split = trimmed.split("/").map((x) => x.trim()).filter(Boolean);
      if (split.length >= 2 && split.length <= 5 && split.every((s) => s.length <= 32)) {
        options = split;
      }
    }
  }
  return {
    code: f.code || f.alanKod || "",
    section: f.section || f.bolum || "",
    label: f.label || f.etiket || f.alanKod || "",
    type: f.type || f.tip || "Metin",
    required: f.required || f.zorunlu || "",
    options,
    ruleNote: f.kuralEngel || "",
    std: f.standart || "",
  };
};

export const Tds2026StandartEditor: React.FC<{ referansNo: string }> = ({
  referansNo,
}) => {
  const user = useSelector((state: AppState) => state.userReducer);
  const token = user?.token;

  const [item, setItem] = useState<Tds2026KatalogItem | null>(null);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [denetciNotu, setDenetciNotu] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const normalizedFields = useMemo<NormalizedField[]>(() => {
    const raw = item?.fields ?? item?.formFields ?? [];
    return raw.map(normalizeField).filter((f) => Boolean(f.code));
  }, [item]);

  const procedures = useMemo<Tds2026KatalogProcedure[]>(() => {
    return item?.prosedurler ?? item?.procedures ?? [];
  }, [item]);

  const loadData = useCallback(async () => {
    if (!referansNo) return;
    setLoading(true);
    setError(null);
    try {
      const [katalog, formDto] = await Promise.all([
        getTds2026Katalog(token),
        getTds2026StandartForm(referansNo, token),
      ]);
      const matched =
        katalog.find((k) => k.ref.toLowerCase() === referansNo.trim().toLowerCase()) ||
        null;
      setItem(matched);

      let parsed: Record<string, any> = {};
      if (formDto?.formDataJson) {
        try {
          const obj = JSON.parse(formDto.formDataJson);
          if (obj && typeof obj === "object" && !Array.isArray(obj)) {
            parsed = obj;
          }
        } catch {
          parsed = {};
        }
      }
      setFormValues(parsed);
      setDenetciNotu(formDto?.denetciNotu ?? matched?.sonucSablonu ?? "");
    } catch (err: any) {
      setError(err?.message || "TDS 2026 standart şablonu yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [referansNo, token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await saveTds2026StandartForm(
        {
          referansNo,
          formDataJson: JSON.stringify(formValues),
          denetciNotu,
        },
        token
      );
      setSuccessMsg("TDS 2026 standart şablonu kaydedildi (DenetciId/DenetlenenId/Yıl = 0).");
      await loadData();
    } catch (err: any) {
      setError(err?.message || "TDS 2026 standart şablonu kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Stack direction="row" spacing={1.5} alignItems="center" py={4} justifyContent="center">
        <CircularProgress size={22} />
        <Typography variant="body2" color="text.secondary">
          TDS 2026 standart formu yükleniyor...
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={2.5}>
      <Card variant="outlined">
        <CardContent>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={1.5}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Chip size="small" label={referansNo} color="primary" />
                {item?.std ? <Chip size="small" label={item.std} variant="outlined" /> : null}
                {item?.required ? (
                  <Chip size="small" label={item.required} variant="outlined" />
                ) : null}
                <Chip
                  size="small"
                  variant="outlined"
                  label="TDS 2026 Standart Şablon (0 / 0 / 0)"
                />
              </Stack>
              <Typography variant="h6" mt={1}>
                {item?.name || `TDS 2026 Kağıdı — ${referansNo}`}
              </Typography>
              {item?.menu ? (
                <Typography variant="caption" color="text.secondary">
                  {item.menu} {item.altMenu ? `> ${item.altMenu}` : ""}
                </Typography>
              ) : null}
            </Box>

            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={() => void loadData()}
                disabled={saving}
              >
                Yenile
              </Button>
              <Button
                size="small"
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={() => void handleSave()}
                disabled={saving}
              >
                {saving ? "Kaydediliyor..." : "Standart Şablonu Kaydet"}
              </Button>
            </Stack>
          </Stack>

          {(item?.kgkRehberi || item?.amaciVeKgkRehberi) && (
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                {item?.kgkRehberi || item?.amaciVeKgkRehberi}
              </Typography>
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
          {successMsg && (
            <Alert severity="success" sx={{ mt: 2 }} onClose={() => setSuccessMsg(null)}>
              {successMsg}
            </Alert>
          )}
        </CardContent>
      </Card>

      {normalizedFields.length > 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Varsayılan Form Alanı Değerleri ({normalizedFields.length} alan)
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Stack spacing={2}>
              {normalizedFields.map((field) => {
                const value = formValues[field.code] ?? "";
                const isSelect = field.options.length > 0;
                const isLong =
                  field.type.toLowerCase().includes("uzun") ||
                  field.type.toLowerCase().includes("açıklama");
                return (
                  <Box
                    key={field.code}
                    sx={{
                      p: 1.5,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 1,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" mb={1} flexWrap="wrap">
                      <Chip size="small" label={field.code} variant="outlined" />
                      {field.section ? (
                        <Typography variant="caption" color="text.secondary">
                          {field.section}
                        </Typography>
                      ) : null}
                      {field.required ? (
                        <Chip size="small" label={field.required} variant="outlined" />
                      ) : null}
                    </Stack>
                    <Typography variant="body2" fontWeight={500} mb={1}>
                      {field.label}
                    </Typography>
                    {isSelect ? (
                      <FormControl size="small" fullWidth>
                        <InputLabel>Varsayılan Değer</InputLabel>
                        <Select
                          label="Varsayılan Değer"
                          value={String(value)}
                          onChange={(e) =>
                            setFormValues((prev) => ({
                              ...prev,
                              [field.code]: e.target.value,
                            }))
                          }
                        >
                          <MenuItem value="">(Boş)</MenuItem>
                          {field.options.map((opt) => (
                            <MenuItem key={opt} value={opt}>
                              {opt}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    ) : (
                      <TextField
                        size="small"
                        fullWidth
                        multiline={isLong}
                        minRows={isLong ? 2 : undefined}
                        label="Varsayılan Değer"
                        value={String(value)}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            [field.code]: e.target.value,
                          }))
                        }
                      />
                    )}
                    {field.ruleNote ? (
                      <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                        {field.ruleNote}
                      </Typography>
                    ) : null}
                  </Box>
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      )}

      {procedures.length > 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Prosedür Maddeleri ({procedures.length} prosedür)
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 95 }}>Ref No</TableCell>
                    <TableCell>Prosedür Sorusu</TableCell>
                    <TableCell sx={{ width: 120 }}>Standart</TableCell>
                    <TableCell sx={{ width: 90 }}>Risk</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {procedures.map((proc, idx) => (
                    <TableRow key={proc.refNo || idx}>
                      <TableCell>{proc.refNo || "—"}</TableCell>
                      <TableCell>{proc.soru || proc.kgkAciklama || "—"}</TableCell>
                      <TableCell>{proc.standartRef || "—"}</TableCell>
                      <TableCell>{proc.risk || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Varsayılan Sonuç / Denetçi Notu Şablonu
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Standart Sonuç / Denetçi Notu"
            value={denetciNotu}
            onChange={(e) => setDenetciNotu(e.target.value)}
          />
        </CardContent>
      </Card>
    </Stack>
  );
};

export default Tds2026StandartEditor;
