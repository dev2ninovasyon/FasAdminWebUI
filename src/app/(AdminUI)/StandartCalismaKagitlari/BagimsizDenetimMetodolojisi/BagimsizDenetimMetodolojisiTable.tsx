"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, FormControlLabel,
  IconButton, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useSelector } from "@/store/hooks";
import { getDenetimDosya } from "@/api/DenetimDosya";
import {
  getTds2026Katalog, getTds2026StandartListe, type Tds2026KatalogItem, type Tds2026StandartListeItem,
} from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";
import { resolveStandartTargets } from "@/data/standartCalismaKagitlariRegistry";
import { normalizeTr, type DenetimDosyaNode } from "@/data/standartMetodolojiHelpers";

type DenetimTuru = "Tfrs" | "Bobi";

interface MethodologyNode {
  id: string;
  name: string;
  code?: string;
  reference?: string;
  standard?: string;
  href?: string;
  state?: string;
  children?: MethodologyNode[];
}

const editor = (params: Record<string, string>) =>
  `/StandartCalismaKagitlari/Duzenle?${new URLSearchParams(params)}`;

function routeKey(url?: string | null) {
  const clean = (url ?? "").split(/[?#]/)[0].replace(/\/+$/, "").trim().toLowerCase();
  if (!clean) return "";
  return clean.startsWith("/") ? clean : `/${clean}`;
}

function buildMethodology(
  catalog: Tds2026KatalogItem[],
  tree: DenetimDosyaNode[],
  type: DenetimTuru,
  customized: Set<string>
): MethodologyNode[] {
  const legacyByPath = new Map<string, MethodologyNode[]>();
  const classicNodes = (nodes: DenetimDosyaNode[], parentName = ""): MethodologyNode[] =>
    nodes.map((node) => {
      const target = resolveStandartTargets(node.code, node.url, node.name, { parentName, denetimTuru: type });
      const entry: MethodologyNode = {
        id: `classic-${node.id}`,
        name: node.name, code: node.code ?? undefined, reference: node.reference ?? undefined,
        standard: node.bds ?? undefined,
        href: target.editable ? editor({
          kod: node.code || "", url: node.url || "", baslik: node.name, parentName, denetimTuru: type,
        }) : undefined,
        state: target.editable ? "Klasik şablon" : target.reason,
        children: classicNodes(node.children ?? [], node.name),
      };
      const path = routeKey(node.url);
      if (path && !entry.children?.length) {
        legacyByPath.set(path, [...(legacyByPath.get(path) ?? []), entry]);
      }
      return entry;
    });

  const classic = classicNodes(tree);
  const assigned = new Set<string>();
  const modules = new Map<string, MethodologyNode>();
  const groups = new Map<string, MethodologyNode>();
  for (const paper of catalog) {
    const moduleCode = paper.moduleCode || paper.ref.slice(0, 2);
    const phaseTitle = paper.menu || "TDS 2026 Çalışma Kağıtları";
    const moduleId = `phase-${moduleCode}`;
    let phase = modules.get(moduleId);
    if (!phase) {
      phase = { id: moduleId, name: phaseTitle, code: moduleCode, children: [] };
      modules.set(moduleId, phase);
    }
    const groupId = `${moduleId}-${paper.altMenuCode ?? paper.altMenu ?? ""}`;
    let group = groups.get(groupId);
    if (!group) {
      group = { id: groupId, name: paper.altMenu || phaseTitle, code: paper.altMenuCode, children: [] };
      groups.set(groupId, group);
      phase.children?.push(group);
    }
    const related = [paper.existingHref, paper.relatedHref, ...(paper.legacyRoutes ?? []).map((route) => route.href)];
    const children: MethodologyNode[] = [];
    for (const path of new Set(related.map(routeKey).filter(Boolean))) {
      for (const row of legacyByPath.get(path) ?? []) {
        if (assigned.has(row.id)) continue;
        assigned.add(row.id);
        children.push(row);
      }
    }
    group.children?.push({
      id: `tds-${paper.ref}`, name: paper.name, code: paper.ref, standard: paper.std,
      href: editor({ tdsRef: paper.ref, baslik: paper.name, denetimTuru: type }),
      state: customized.has(paper.ref.toLowerCase()) ? "Özelleştirilmiş şablon" : "TDS 2026 şablonu",
      children,
    });
  }
  const remaining = (nodes: MethodologyNode[]): MethodologyNode[] =>
    nodes.flatMap((node) => {
      const children = remaining(node.children ?? []);
      return assigned.has(node.id) || (node.children?.length && !children.length && !node.href)
        ? [] : [{ ...node, children }];
    });
  return [...modules.values(), ...remaining(classic)];
}

function collectExpandableIds(nodes: MethodologyNode[]): string[] {
  return nodes.flatMap((node) =>
    node.children?.length ? [node.id, ...collectExpandableIds(node.children)] : []
  );
}

function filterTree(nodes: MethodologyNode[], query: string, editableOnly: boolean): MethodologyNode[] {
  return nodes.flatMap((node) => {
    const matches = !query || [node.name, node.code, node.reference, node.standard].some((value) =>
      normalizeTr(value).includes(query)
    );
    const children = filterTree(node.children ?? [], matches ? "" : query, editableOnly);
    return children.length || (matches && (!editableOnly || node.href)) ? [{ ...node, children }] : [];
  });
}

export default function BagimsizDenetimMetodolojisiTable() {
  const token = useSelector((state) => state.userReducer.token);
  const params = useSearchParams();
  const [type, setType] = useState<DenetimTuru>(params.get("denetimTuru") === "Bobi" ? "Bobi" : "Tfrs");
  const [classic, setClassic] = useState<DenetimDosyaNode[]>([]);
  const [catalog, setCatalog] = useState<Tds2026KatalogItem[]>([]);
  const [standards, setStandards] = useState<Tds2026StandartListeItem[]>([]);
  const [classicError, setClassicError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [classicLoading, setClassicLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [editableOnly, setEditableOnly] = useState(true);
  const [collapsed, setCollapsed] = useState(() => new Set<string>());

  useEffect(() => {
    if (!token) return;
    let active = true;
    setClassicLoading(true);
    setClassic([]);
    setClassicError("");
    getDenetimDosya(type, token).then((data) => {
      if (!Array.isArray(data)) throw new Error("Denetim metodolojisi ağacı alınamadı.");
      if (active) setClassic(data);
    }).catch((error: unknown) => {
      if (active) setClassicError(error instanceof Error ? error.message : "Denetim metodolojisi ağacı alınamadı.");
    }).finally(() => { if (active) setClassicLoading(false); });
    return () => { active = false; };
  }, [token, type, reload]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setCatalogLoading(true);
    setCatalogError("");
    Promise.allSettled([getTds2026Katalog(token), getTds2026StandartListe(token)]).then(([papers, saved]) => {
      if (!active) return;
      if (papers.status === "fulfilled") setCatalog(papers.value);
      if (saved.status === "fulfilled") setStandards(saved.value);
      const failure = papers.status === "rejected" ? papers : saved.status === "rejected" ? saved : undefined;
      if (failure) setCatalogError(failure.reason instanceof Error ? failure.reason.message : "TDS 2026 standartları alınamadı.");
      setCatalogLoading(false);
    });
    return () => { active = false; };
  }, [token, reload]);

  const query = normalizeTr(search);
  const rows = useMemo(() => filterTree(
    buildMethodology(catalog, classic, type, new Set(standards.filter((item) => item.hasContent).map((item) => item.referansNo.toLowerCase()))),
    query, editableOnly
  ), [catalog, classic, type, standards, query, editableOnly]);

  const renderRows = (nodes: MethodologyNode[], level = 0) => nodes.map((row) => {
    const expandable = Boolean(row.children?.length);
    const isOpen = Boolean(query) || !collapsed.has(row.id);
    return (
      <Fragment key={row.id}>
        <TableRow hover sx={level === 0 ? { bgcolor: "action.hover" } : undefined}>
          <TableCell>
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ pl: level * 2, minWidth: 220 }}>
              {expandable ? (
                <IconButton size="small" aria-expanded={isOpen} aria-label={`${row.name} ${isOpen ? "daralt" : "genişlet"}`} onClick={() => {
                  setCollapsed((current) => {
                    const next = new Set(current);
                    if (next.has(row.id)) next.delete(row.id); else next.add(row.id);
                    return next;
                  });
                }}>
                  {isOpen ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
                </IconButton>
              ) : <Box sx={{ width: 28, flexShrink: 0 }} />}
              <Typography variant="body2" fontWeight={expandable ? 600 : 400}>{row.name}</Typography>
            </Stack>
          </TableCell>
          <TableCell>{row.code || row.reference}</TableCell>
          <TableCell>{row.standard}</TableCell>
          <TableCell>{row.state && <Chip size="small" variant="outlined" color={row.href ? "primary" : "default"} label={row.state} />}</TableCell>
          <TableCell align="right">
            {row.href && (
              <Button component={Link} href={row.href} prefetch={false} variant="outlined" size="small" startIcon={<EditOutlinedIcon />}>
                Düzenle
              </Button>
            )}
          </TableCell>
        </TableRow>
        {expandable && isOpen && renderRows(row.children ?? [], level + 1)}
      </Fragment>
    );
  });

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems={{ md: "center" }}>
            <TextField size="small" label="Çalışma kağıdı, kod veya BDS ara" value={search} onChange={(event) => setSearch(event.target.value)} />
            {(["Tfrs", "Bobi"] as const).map((value) => (
              <Button key={value} size="small" variant={type === value ? "contained" : "outlined"} onClick={() => setType(value)}>
                {value === "Tfrs" ? "TFRS" : "BOBİ"}
              </Button>
            ))}
            <FormControlLabel label="Yalnız Düzenlenebilir Standartlar" control={<Switch checked={editableOnly} onChange={(event) => setEditableOnly(event.target.checked)} />} />
            <Button size="small" variant="outlined" color="inherit" onClick={() => setCollapsed(new Set())} disabled={classicLoading || catalogLoading || rows.length === 0}>Tümünü Aç</Button>
            <Button size="small" variant="outlined" color="inherit" onClick={() => setCollapsed(new Set(collectExpandableIds(rows)))} disabled={classicLoading || catalogLoading || rows.length === 0}>Tümünü Daralt</Button>
            <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={() => setReload((n) => n + 1)} disabled={classicLoading || catalogLoading}>Yenile</Button>
          </Stack>
          {classicError && <Alert severity="error">{classicError}</Alert>}
          {catalogError && <Alert severity="error">{catalogError}</Alert>}
          {classicLoading || catalogLoading ? (
            <Stack alignItems="center" py={3}><CircularProgress size={24} aria-label="Metodoloji yükleniyor" /></Stack>
          ) : rows.length === 0 ? <Alert severity="info">Aramaya uygun çalışma kağıdı bulunamadı.</Alert> : (
            <TableContainer component={Paper} variant="outlined" tabIndex={0} role="region" aria-label="Bağımsız Denetim Metodolojisi">
              <Table size="small" sx={{ minWidth: 850 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Çalışma Kağıdı / Bölüm</TableCell>
                    <TableCell sx={{ width: 150 }}>Kod / Referans</TableCell>
                    <TableCell sx={{ width: 160 }}>BDS / Standart</TableCell>
                    <TableCell sx={{ width: 215 }}>Standart Durumu</TableCell>
                    <TableCell align="right" sx={{ width: 175 }}>İşlem</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>{renderRows(rows)}</TableBody>
              </Table>
            </TableContainer>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
