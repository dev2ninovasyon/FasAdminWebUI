"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Card, CardContent, GlobalStyles, InputAdornment, Portal, Stack, TextField, Typography, useTheme } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ContentPasteIcon from "@mui/icons-material/ContentPaste";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import SaveIcon from "@mui/icons-material/Save";
import SearchIcon from "@mui/icons-material/Search";
import { Workbook } from "exceljs";
import { saveAs } from "file-saver";
import CustomHotTable from "@/components/HotTableWrapper";
import { registerTrTR } from "@/lib/handsontable-tr";
import type Handsontable from "handsontable";

registerTrTR();

function validateDate(value: unknown, done: (valid: boolean) => void) {
  if (value == null || value === "") return done(true);
  const text = String(value);
  const date = new Date(text + "T00:00:00.000Z");
  done(/^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text);
}

export interface KagitColumn {
  key: string;
  label: string;
  width: number;
}

export interface KagitCell {
  value: string;
  field?: string;
  options?: string[];
  type?: "date" | "checkbox";
}

export interface KagitRow {
  id: string;
  cells: Record<string, KagitCell>;
  removable?: boolean;
}

interface Props {
  title: string;
  label?: string;
  rows: KagitRow[];
  columns: KagitColumn[];
  saving?: boolean;
  dirty?: boolean;
  onChange?: (patch: Record<string, string>) => void;
  onSave?: () => void;
  onAdd?: () => void;
  onRemove?: (rowId: string) => void;
  onEdit?: (rowId: string) => void;
  toolbarRightAction?: ReactNode;
}

export default function StandartKagitGrid({
  title, label = title, rows, columns, saving, dirty, onChange, onSave, onAdd, onRemove, onEdit, toolbarRightAction,
}: Props) {
  const theme = useTheme();
  const grid = useRef<Handsontable.Core | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const gridRegion = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [search, setSearch] = useState("");
  const [toolError, setToolError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenHeight, setFullscreenHeight] = useState(640);
  const visibleRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return query ? rows.filter((row) => Object.values(row.cells).some((cell) =>
      cell.value.toLocaleLowerCase("tr").includes(query)
    )) : rows;
  }, [rows, search]);
  const data = useMemo(() => visibleRows.map((row) =>
    Object.fromEntries(columns.map(({ key }) => {
      const cell = row.cells[key];
      return [key, cell?.type === "checkbox" ? cell.value === "true" : cell?.value ?? ""];
    }))
  ), [visibleRows, columns]);
  const visibleRowsRef = useRef(visibleRows);
  visibleRowsRef.current = visibleRows;
  const columnsRef = useRef(columns);
  columnsRef.current = columns;
  const savingRef = useRef(saving);
  savingRef.current = saving;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const columnsSignature = columns.map((column) => `${column.key}|${column.label}|${column.width}`).join("||");
  const hotColumns = useMemo(
    () => columnsRef.current.map(({ key, width }) => ({ data: key, width })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnsSignature]
  );
  const hotColumnsRef = useRef(hotColumns);
  hotColumnsRef.current = hotColumns;
  const headers = useMemo(
    () => columnsRef.current.map((column) => column.label),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnsSignature]
  );

  const cellsCallback = useCallback((physicalRow: number, physicalColumn: number) => {
    const cell = visibleRowsRef.current[physicalRow]?.cells[columnsRef.current[physicalColumn]?.key];
    if (savingRef.current || !onChangeRef.current || !cell?.field) return { readOnly: true };
    if (cell.options?.length) return { type: "dropdown", source: [...new Set(["", ...cell.options, cell.value])], strict: true };
    if (cell.type === "date") return { type: "text", validator: validateDate, allowInvalid: false };
    return { type: cell.type ?? "text" };
  }, []);

  const handleAfterSelectionEnd = useCallback((rowIndex: number) => {
    const index = grid.current?.toPhysicalRow(rowIndex) ?? rowIndex;
    const nextId = visibleRowsRef.current[index]?.id;
    setSelectedId((prev) => (prev === nextId ? prev : nextId));
  }, []);

  const handleAfterChange = useCallback((changes: any[] | null, source: string) => {
    if (!changes || source === "loadData" || source === "updateData" || savingRef.current || !onChangeRef.current) return;
    const patch: Record<string, string> = {};
    for (const [index, property, previous, next] of changes) {
      const row = visibleRowsRef.current[grid.current?.toPhysicalRow(index) ?? index];
      const cell = row?.cells[String(property)];
      if (cell?.field && previous !== next) patch[cell.field] = String(next ?? "");
    }
    if (Object.keys(patch).length) onChangeRef.current(patch);
  }, []);

  const selected = visibleRows.find((row) => row.id === selectedId);
  const normalHeight = Math.min(560, Math.max(240, visibleRows.length * 72 + 62));
  const targetHeight = isFullscreen ? fullscreenHeight : normalHeight;

  useEffect(() => {
    if (!isFullscreen) return;
    const updateFullscreenHeight = () => {
      setFullscreenHeight(Math.max(320, window.innerHeight - 170));
    };
    updateFullscreenHeight();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (grid.current?.getActiveEditor()?.isOpened()) return;
      setIsFullscreen(false);
    };
    window.addEventListener("resize", updateFullscreenHeight);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("resize", updateFullscreenHeight);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let observerRaf = 0;

    const resetDimensions = () => {
      const instance = grid.current;
      if (!instance || instance.isDestroyed) return;
      const root = instance.rootElement;
      if (root) {
        root.style.width = "";
        root.querySelectorAll<HTMLElement>(".wtHolder, .wtHider").forEach((el) => {
          el.style.width = "";
        });
      }
      instance.updateSettings({
        width: "100%",
        height: targetHeight,
        columns: hotColumnsRef.current,
        stretchH: "last",
      });
      instance.refreshDimensions();
      instance.render();
    };

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(resetDimensions);
    });

    const regionEl = gridRegion.current;
    const observer = typeof ResizeObserver !== "undefined" && regionEl
      ? new ResizeObserver(() => {
          if (observerRaf) window.cancelAnimationFrame(observerRaf);
          observerRaf = window.requestAnimationFrame(() => {
            const instance = grid.current;
            if (!instance || instance.isDestroyed) return;
            instance.refreshDimensions();
          });
        })
      : null;
    if (observer && regionEl) observer.observe(regionEl);

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (observerRaf) window.cancelAnimationFrame(observerRaf);
      observer?.disconnect();
    };
  }, [isFullscreen, targetHeight]);

  const runTool = async (operation: () => Promise<unknown>, message: string) => {
    setToolError("");
    try { await operation(); } catch { setToolError(message); }
  };

  return (
    <>
      {isFullscreen && (
        <GlobalStyles
          styles={{
            ".htDropdownMenu, .htContextMenu, .handsontableEditor, .htFiltersConditionsMenu": {
              zIndex: `${theme.zIndex.drawer + 100} !important`,
            },
          }}
        />
      )}
      <Portal disablePortal={!isFullscreen}>
        <Card
          variant="outlined"
          ref={container}
          sx={
            isFullscreen
              ? {
                  position: "fixed",
                  inset: 0,
                  zIndex: theme.zIndex.drawer + 50,
                  m: 0,
                  p: 0,
                  borderRadius: 0,
                  width: "100vw",
                  height: "100vh",
                  display: "flex",
                  flexDirection: "column",
                  overflow: "auto",
                  bgcolor: "background.paper",
                }
              : { width: "100%", maxWidth: "100%", minWidth: 0, p: 0 }
          }
        >
      <CardContent
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          px: 2,
          py: 1.5,
          "&:last-child": { pb: 1.5 },
          ...(isFullscreen ? { flex: 1, display: "flex", flexDirection: "column", minHeight: 0 } : {}),
        }}
      >
        <Stack
          spacing={1}
          sx={{
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            ...(isFullscreen ? { flex: 1, minHeight: 0 } : {}),
          }}
        >
          <Typography variant="subtitle1" component="h2" fontWeight={600}>{title}</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
            <TextField
              size="small"
              placeholder="Tabloda ara..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              slotProps={{
                htmlInput: { "aria-label": `${label} içinde ara` },
                input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> },
              }}
              sx={{ minWidth: { xs: "100%", sm: 220 } }}
            />
            {onAdd && <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={onAdd} disabled={saving}>Satır Ekle</Button>}
            {onEdit && <Button size="small" disabled={!selected || saving} onClick={() => selected && onEdit(selected.id)}>Düzenle</Button>}
            {onRemove && (
              <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} disabled={!selected?.removable || saving}
                onClick={() => selected && onRemove(selected.id)}>Satırı Sil</Button>
            )}
            <Button size="small" startIcon={<ContentCopyIcon />} onClick={() => void runTool(async () => {
              const instance = grid.current;
              const range = instance?.getSelectedLast();
              if (instance && range) {
                await navigator.clipboard.writeText(instance.getCopyableText(
                  Math.min(range[0], range[2]), Math.min(range[1], range[3]),
                  Math.max(range[0], range[2]), Math.max(range[1], range[3]),
                ));
              } else {
                await navigator.clipboard.writeText([headers, ...data.map((row) => columns.map(({ key }) => row[key]))]
                  .map((row) => row.join("\t")).join("\r\n"));
              }
            }, "Tablo panoya kopyalanamadı.")}>Kopyala</Button>
            {onChange && <Button size="small" startIcon={<ContentPasteIcon />} disabled={!selected || saving}
              onClick={() => void runTool(async () => {
                const text = await navigator.clipboard.readText();
                grid.current?.getPlugin("copyPaste").paste(text);
              }, "Pano okunamadı. Seçili hücreye Ctrl+V ile yapıştırabilirsiniz.")}>Yapıştır</Button>}
            <Button size="small" startIcon={<FileDownloadIcon />} onClick={() => void runTool(async () => {
              const workbook = new Workbook();
              const sheet = workbook.addWorksheet("Çalışma Kağıdı");
              sheet.addRow(headers).font = { bold: true };
              sheet.addRows(data.map((row) => columns.map(({ key }) => row[key])));
              const buffer = await workbook.xlsx.writeBuffer();
              saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${label.replace(/[\\/:*?"<>|]/g, "-")}.xlsx`);
            }, "Excel dosyası oluşturulamadı.")}>Excel&apos;e Aktar</Button>
            <Button
              size="small"
              startIcon={isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
              onClick={() => setIsFullscreen((prev) => !prev)}
            >
              {isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
            </Button>
            {(toolbarRightAction || onSave) && (
              <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap" sx={{ ml: "auto" }}>
                {toolbarRightAction}
                {onSave && (
                  <Button size="small" variant="contained" startIcon={<SaveIcon />} onClick={onSave} disabled={saving || !dirty}>
                    Kaydet
                  </Button>
                )}
              </Stack>
            )}
          </Stack>
          {toolError && <Typography role="alert" color="error">{toolError}</Typography>}
          <Stack
            ref={gridRegion}
            role="region"
            aria-label={label}
            sx={{
              width: "100%",
              maxWidth: "100%",
              minWidth: 0,
              overflowX: "clip",
              overflowY: "visible",
              ...(isFullscreen ? { flex: 1, minHeight: 0 } : {}),
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              "& .handsontable": { maxWidth: "100%" },
              "& .handsontable .wtHolder": { maxWidth: "100%" },
              "& .handsontable td": { whiteSpace: "pre-wrap", overflowWrap: "anywhere", verticalAlign: "top" },
              "& .handsontable th": { whiteSpace: "normal", fontWeight: 600 },
              "& .handsontable td.htDimmed": { color: "text.secondary" },
            }}
          >
            <CustomHotTable
              ref={(wrapper: { hotInstance?: Handsontable.Core } | null) => { grid.current = wrapper?.hotInstance ?? null; }}
              themeName={theme.palette.mode === "dark" ? "ht-theme-horizon-dark" : "ht-theme-horizon"}
              language="tr-TR"
              data={data}
              columns={hotColumns}
              colHeaders={headers}
              rowHeaders
              rowHeights={72}
              columnHeaderHeight={52}
              width="100%"
              height={targetHeight}
              stretchH="last"
              manualColumnResize
              dropdownMenu
              filters
              columnSorting
              viewportColumnRenderingOffset={8}
              copyPaste
              undo
              autoWrapRow={false}
              autoWrapCol={false}
              outsideClickDeselects={false}
              licenseKey="non-commercial-and-evaluation"
              readOnly={saving || !onChange}
              cells={cellsCallback}
              afterSelectionEnd={handleAfterSelectionEnd}
              afterChange={handleAfterChange}
            />
          </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Portal>
    </>
  );
}
