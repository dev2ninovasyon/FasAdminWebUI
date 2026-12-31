"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import { getDenetimDosya } from "@/api/DenetimDosya";
import {
  getTds2026Katalog,
  getTds2026StandartListe,
  Tds2026KatalogItem,
  Tds2026StandartListeItem,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";
import {
  resolveStandartTargets,
} from "@/data/standartCalismaKagitlariRegistry";
import {
  type DenetimDosyaNode,
  type FlattenedMethodologyRow,
  flattenMethodologyTree,
  normalizeTr,
} from "@/data/standartMetodolojiHelpers";

export type { DenetimDosyaNode, FlattenedMethodologyRow };
export { flattenMethodologyTree };

const buildEditHref = (row: FlattenedMethodologyRow, denetimTuru: string): string => {
  const qs = new URLSearchParams();
  if (row.code) qs.set("kod", row.code);
  if (row.url) qs.set("url", row.url);
  if (row.name) qs.set("baslik", row.name);
  if (row.parentName) qs.set("parentName", row.parentName);
  if (denetimTuru) qs.set("denetimTuru", denetimTuru);
  return `/StandartCalismaKagitlari/Duzenle?${qs.toString()}`;
};

const BagimsizDenetimMetodolojisiTable: React.FC = () => {
  const user = useSelector((state: AppState) => state.userReducer);
  const token = user?.token || "";

  const [activeTab, setActiveTab] = useState<number>(0);

  // Klasik Denetim Metodolojisi (tüm modüller)
  const [denetimTuru, setDenetimTuru] = useState<"Tfrs" | "Bobi">("Tfrs");
  const [treeNodes, setTreeNodes] = useState<DenetimDosyaNode[]>([]);
  const [classicLoading, setClassicLoading] = useState(false);
  const [classicError, setClassicError] = useState<string | null>(null);
  const [classicSearch, setClassicSearch] = useState("");
  const [selectedModule, setSelectedModule] = useState("ALL");
  const [onlyEditable, setOnlyEditable] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());

  // TDS 2026 Kataloğu
  const [tdsItems, setTdsItems] = useState<Tds2026KatalogItem[]>([]);
  const [tdsCustomized, setTdsCustomized] = useState<Record<string, Tds2026StandartListeItem>>({});
  const [tdsLoading, setTdsLoading] = useState(false);
  const [tdsError, setTdsError] = useState<string | null>(null);
  const [tdsSearch, setTdsSearch] = useState("");
  const [tdsModuleFilter, setTdsModuleFilter] = useState("ALL");
  const [onlyCustomizedTds, setOnlyCustomizedTds] = useState(false);

  const loadClassicTree = useCallback(async () => {
    setClassicLoading(true);
    setClassicError(null);
    try {
      const data = await getDenetimDosya(denetimTuru, token);
      setTreeNodes(Array.isArray(data) ? data : []);
      setSelectedModule("ALL");
      setCollapsedIds(new Set());
    } catch (err: any) {
      setClassicError(err?.message || "Denetim metodolojisi ağacı alınamadı.");
    } finally {
      setClassicLoading(false);
    }
  }, [denetimTuru, token]);

  const loadTdsCatalog = useCallback(async () => {
    setTdsLoading(true);
    setTdsError(null);
    try {
      const [katalog, stdList] = await Promise.all([
        getTds2026Katalog(token),
        getTds2026StandartListe(token),
      ]);
      setTdsItems(katalog);
      const map: Record<string, Tds2026StandartListeItem> = {};
      for (const s of stdList) {
        map[s.referansNo.toLowerCase()] = s;
      }
      setTdsCustomized(map);
    } catch (err: any) {
      setTdsError(err?.message || "TDS 2026 kataloğu alınamadı.");
    } finally {
      setTdsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    void loadClassicTree();
  }, [loadClassicTree, token]);

  useEffect(() => {
    if (!token) return;
    void loadTdsCatalog();
  }, [loadTdsCatalog, token]);

  const toggleCollapse = (id: number) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const moduleOptions = useMemo(
    () => treeNodes.map((n) => n.name).filter(Boolean),
    [treeNodes]
  );

  const visibleClassicRows = useMemo(
    () =>
      flattenMethodologyTree(
        treeNodes,
        denetimTuru,
        collapsedIds,
        classicSearch,
        selectedModule,
        onlyEditable
      ),
    [classicSearch, collapsedIds, denetimTuru, onlyEditable, selectedModule, treeNodes]
  );

  const editableCount = useMemo(
    () => visibleClassicRows.filter((r) => r.resolution.editable).length,
    [visibleClassicRows]
  );

  const tdsModules = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of tdsItems) {
      if (item.moduleCode) {
        map.set(item.moduleCode, `${item.moduleCode} — ${item.menu || ""}`);
      }
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [tdsItems]);

  const visibleTdsItems = useMemo(() => {
    const q = normalizeTr(tdsSearch);
    return tdsItems.filter((item) => {
      if (tdsModuleFilter !== "ALL" && item.moduleCode !== tdsModuleFilter) {
        return false;
      }
      const isCustom = Boolean(tdsCustomized[item.ref.toLowerCase()]?.hasContent);
      if (onlyCustomizedTds && !isCustom) return false;
      if (!q) return true;
      return (
        normalizeTr(item.ref).includes(q) ||
        normalizeTr(item.name).includes(q) ||
        normalizeTr(item.menu).includes(q) ||
        normalizeTr(item.altMenu).includes(q) ||
        normalizeTr(item.std).includes(q)
      );
    });
  }, [onlyCustomizedTds, tdsCustomized, tdsItems, tdsModuleFilter, tdsSearch]);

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
            <Typography variant="h5">
              Standart Çalışma Kağıtları Yönetimi
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tüm modüllerdeki düzenlenebilir standart çalışma kağıtlarını şirket ve yıl kapsamı
              olmadan merkezi olarak düzenleyebilirsiniz.
            </Typography>
          </Box>
          <Chip
            size="small"
            color="primary"
            variant="outlined"
            label="Standart Kapsam (DenetciId / DenetlenenId / Yıl = null)"
          />
        </Stack>

        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}
        >
          <Tab label="Klasik Denetim Metodolojisi (Tüm Modüller + KYS)" />
          <Tab label={`TDS 2026 Standartları (${tdsItems.length || 103} Kağıt)`} />
        </Tabs>

        {activeTab === 0 && (
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", lg: "center" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Button
                  size="small"
                  variant={denetimTuru === "Tfrs" ? "contained" : "outlined"}
                  onClick={() => setDenetimTuru("Tfrs")}
                >
                  TFRS
                </Button>
                <Button
                  size="small"
                  variant={denetimTuru === "Bobi" ? "contained" : "outlined"}
                  onClick={() => setDenetimTuru("Bobi")}
                >
                  BOBİ
                </Button>
                <FormControl size="small" sx={{ minWidth: 230 }}>
                  <InputLabel>Modül Filtresi</InputLabel>
                  <Select
                    label="Modül Filtresi"
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value)}
                  >
                    <MenuItem value="ALL">Tüm Modüller ({treeNodes.length})</MenuItem>
                    {moduleOptions.map((mod) => (
                      <MenuItem key={mod} value={mod}>
                        {mod}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                <TextField
                  size="small"
                  placeholder="Kağıt adı, form kodu veya BDS ara..."
                  value={classicSearch}
                  onChange={(e) => setClassicSearch(e.target.value)}
                  sx={{ minWidth: 250 }}
                />
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={onlyEditable}
                      onChange={(e) => setOnlyEditable(e.target.checked)}
                    />
                  }
                  label="Yalnız Düzenlenebilir Standartlar"
                />
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={() => void loadClassicTree()}
                  disabled={classicLoading}
                >
                  Yenile
                </Button>
              </Stack>
            </Stack>

            <Typography variant="caption" color="text.secondary">
              Görüntülenen satır: {visibleClassicRows.length} • Standart düzenlenebilir:{" "}
              {editableCount}
            </Typography>

            {classicError && <Alert severity="error">{classicError}</Alert>}

            {classicLoading ? (
              <Stack direction="row" spacing={1.5} py={4} justifyContent="center" alignItems="center">
                <CircularProgress size={22} />
                <Typography variant="body2" color="text.secondary">
                  Metodoloji ağacı yükleniyor...
                </Typography>
              </Stack>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Çalışma Kağıdı / Klasör</TableCell>
                      <TableCell sx={{ width: 140 }}>BDS / Standart</TableCell>
                      <TableCell sx={{ width: 220 }}>Form Kodu</TableCell>
                      <TableCell sx={{ width: 240 }}>Standart Durumu</TableCell>
                      <TableCell align="right" sx={{ width: 170 }}>
                        İşlem
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleClassicRows.map((row) => (
                      <TableRow
                        key={`${row.id}-${row.parentName}`}
                        hover
                        sx={{
                          bgcolor:
                            row.level === 0
                              ? "action.hover"
                              : undefined,
                        }}
                      >
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            sx={{ pl: row.level * 2.5 }}
                          >
                            {row.hasChildren ? (
                              <IconButton
                                size="small"
                                onClick={() => toggleCollapse(row.id)}
                                aria-label={
                                  collapsedIds.has(row.id) ? "Genişlet" : "Daralt"
                                }
                              >
                                {collapsedIds.has(row.id) ? (
                                  <ChevronRightIcon fontSize="small" />
                                ) : (
                                  <ExpandMoreIcon fontSize="small" />
                                )}
                              </IconButton>
                            ) : (
                              <Box sx={{ width: 28 }} />
                            )}
                            <Box>
                              <Typography
                                variant="body2"
                                fontWeight={row.level === 0 || row.hasChildren ? 600 : 400}
                              >
                                {row.name}
                              </Typography>
                              {row.reference ? (
                                <Typography variant="caption" color="text.secondary">
                                  Ref: {row.reference}
                                </Typography>
                              ) : null}
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption">{row.bds || "—"}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ wordBreak: "break-word" }}>
                            {row.code || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {row.resolution.editable ? (
                            <Stack direction="row" spacing={0.5} flexWrap="wrap">
                              <Chip
                                size="small"
                                color="primary"
                                variant="outlined"
                                label="Standart Düzenlenebilir"
                              />
                              {row.resolution.targets.length > 1 && (
                                <Chip
                                  size="small"
                                  label={`${row.resolution.targets.length} alt tablo`}
                                  variant="outlined"
                                />
                              )}
                            </Stack>
                          ) : (
                            <Chip
                              size="small"
                              variant="outlined"
                              label={row.resolution.reason || "Standart Yok"}
                            />
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {row.resolution.editable ? (
                            <Button
                              component={Link}
                              href={buildEditHref(row, denetimTuru)}
                              size="small"
                              variant="outlined"
                              startIcon={<EditOutlinedIcon />}
                            >
                              Standart Düzenle
                            </Button>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        )}

        {activeTab === 1 && (
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", lg: "center" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                <FormControl size="small" sx={{ minWidth: 260 }}>
                  <InputLabel>TDS Modülü</InputLabel>
                  <Select
                    label="TDS Modülü"
                    value={tdsModuleFilter}
                    onChange={(e) => setTdsModuleFilter(e.target.value)}
                  >
                    <MenuItem value="ALL">Tüm TDS 2026 Kağıtları ({tdsItems.length})</MenuItem>
                    {tdsModules.map((m) => (
                      <MenuItem key={m.code} value={m.code}>
                        {m.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={onlyCustomizedTds}
                      onChange={(e) => setOnlyCustomizedTds(e.target.checked)}
                    />
                  }
                  label="Yalnız Özelleştirilmiş Standartlar"
                />
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  placeholder="Referans, başlık veya standart ara..."
                  value={tdsSearch}
                  onChange={(e) => setTdsSearch(e.target.value)}
                  sx={{ minWidth: 260 }}
                />
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={() => void loadTdsCatalog()}
                  disabled={tdsLoading}
                >
                  Yenile
                </Button>
              </Stack>
            </Stack>

            {tdsError && <Alert severity="error">{tdsError}</Alert>}

            {tdsLoading ? (
              <Stack direction="row" spacing={1.5} py={4} justifyContent="center" alignItems="center">
                <CircularProgress size={22} />
                <Typography variant="body2" color="text.secondary">
                  TDS 2026 kataloğu yükleniyor...
                </Typography>
              </Stack>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ width: 110 }}>Ref</TableCell>
                      <TableCell>Çalışma Kağıdı</TableCell>
                      <TableCell sx={{ width: 220 }}>Modül / Alt Bölüm</TableCell>
                      <TableCell sx={{ width: 130 }}>Standart</TableCell>
                      <TableCell sx={{ width: 120 }}>İçerik</TableCell>
                      <TableCell sx={{ width: 150 }}>Şablon Durumu</TableCell>
                      <TableCell align="right" sx={{ width: 170 }}>
                        İşlem
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleTdsItems.map((item) => {
                      const fieldCount = (item.fields ?? item.formFields ?? []).length;
                      const procCount = (item.prosedurler ?? item.procedures ?? []).length;
                      const stdMeta = tdsCustomized[item.ref.toLowerCase()];
                      const hasCustom = Boolean(stdMeta?.hasContent);
                      return (
                        <TableRow key={item.ref} hover>
                          <TableCell>
                            <Chip size="small" label={item.ref} variant="outlined" />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={500}>
                              {item.name}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" display="block">
                              {item.menu || "—"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item.altMenu || ""}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">{item.std || "—"}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">
                              {fieldCount} alan / {procCount} prosedür
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              color={hasCustom ? "primary" : "default"}
                              variant="outlined"
                              label={hasCustom ? "Özelleştirildi" : "Katalog Varsayılanı"}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Button
                              component={Link}
                              href={`/StandartCalismaKagitlari/Duzenle?tdsRef=${encodeURIComponent(item.ref)}`}
                              size="small"
                              variant="outlined"
                              startIcon={<EditOutlinedIcon />}
                            >
                              Standart Düzenle
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};

export default BagimsizDenetimMetodolojisiTable;
