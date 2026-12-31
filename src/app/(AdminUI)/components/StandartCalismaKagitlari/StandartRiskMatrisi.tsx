import { useState } from "react";
import { Alert, Button, Stack, Tab, TableCell, TableRow, Tabs, TextField, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import type { StandartCalismaKagidiRow } from "@/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi";
import StandartKagitTablosu from "./StandartKagitTablosu";

interface Action { id?: string; text?: string }
interface Risk { id?: string; text?: string; actions?: Action[] }
interface Objective {
  objective?: { letter?: string; title?: string; items?: string[] };
  risks?: Risk[];
  actions?: Action[];
}

const asText = (value: unknown) => typeof value === "string" ? value : "";

function readMatrix(value: unknown): { rows: Objective[] } | null {
  if (typeof value !== "string") return null;
  try {
    const matrix = JSON.parse(value);
    return Array.isArray(matrix?.rows) ? matrix : null;
  } catch {
    return null;
  }
}

function EditableText({ label, value, saving, onCommit }: {
  label: string;
  value: string;
  saving: boolean;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  if (text === null) return (
    <Typography
      variant="body2" tabIndex={0}
      title={saving ? undefined : "Düzenlemek için çift tıklayın"}
      sx={{
        whiteSpace: "pre-line",
        cursor: saving ? "default" : "text",
        minHeight: 24,
        px: 0.5,
        mx: -0.5,
        borderRadius: 0.5,
        "&:hover": saving ? undefined : { bgcolor: "action.hover" },
      }}
      onDoubleClick={() => { if (!saving) setText(value); }}
      onKeyDown={(event) => { if (!saving && event.key === "Enter") setText(value); }}
    >{value || "—"}</Typography>
  );
  return (
    <TextField
      autoFocus fullWidth multiline size="small" value={text}
      slotProps={{ htmlInput: { "aria-label": label } }}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        if (text !== value) onCommit(text);
        setText(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setText(null);
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          (event.target as HTMLElement).blur();
        }
      }}
    />
  );
}

export default function StandartRiskMatrisi({ records, selectedId, onSelect, onEdit, saving, dirty, onSave, onChange }: {
  records: StandartCalismaKagidiRow[];
  selectedId?: number;
  onSelect: (id: number) => void;
  onEdit: (row: StandartCalismaKagidiRow) => void;
  saving: boolean;
  dirty: boolean;
  onSave: () => void;
  onChange: (id: number, json: string) => void;
}) {
  const record = records.find((row) => row.id === selectedId) ?? records[0];
  if (!record) return <Alert severity="info">Standart risk matrisi bulunamadı.</Alert>;

  const title = String(record.baslik || record.kategoriKodu);
  const matrix = readMatrix(record.matrisJson);

  const update = (index: number, mutate: (row: Objective) => void) => {
    if (!matrix || saving) return;
    const next = structuredClone(matrix);
    mutate(next.rows[index]);
    onChange(record.id, JSON.stringify(next));
  };
  const riskAt = (row: Objective, index: number) => {
    const risks = row.risks ?? (row.risks = []);
    return risks[index] ?? (risks[index] = { id: crypto.randomUUID(), text: "" });
  };

  return (
    <Stack spacing={2}>
      <Tabs
        value={record.id}
        onChange={(_, value: number) => onSelect(value)}
        variant="scrollable"
        aria-label="Risk Matrisi Bölümleri"
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        {records.map((row) => (
          <Tab key={row.id} value={row.id} label={String(row.baslik || row.kategoriKodu)} />
        ))}
      </Tabs>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between" alignItems={{ sm: "center" }}>
        <Typography variant="subtitle1" component="h2" fontWeight={600}>{title}</Typography>
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => onEdit(record)} disabled={saving || dirty}>
            Matrisi Düzenle
          </Button>
          <Button size="small" variant="contained" onClick={onSave} disabled={saving || !dirty}>Kaydet</Button>
        </Stack>
      </Stack>
      {matrix === null ? (
        <Alert severity="warning">Risk matrisi tablo olarak gösterilemedi. Kayıt düzenleyicide açılabilir.</Alert>
      ) : (
        <StandartKagitTablosu label={title} columns={[
          { label: "Kalite Hedefleri", width: 280 },
          { label: "Kalite Riskleri", width: 300 },
          { label: "Risklere Karşı Yapılacak İşler", width: 320 },
        ]}>
          {matrix.rows.length === 0 && (
            <TableRow><TableCell colSpan={3}>Bu bölümde kalite hedefi bulunmuyor.</TableCell></TableRow>
          )}
          {matrix.rows.flatMap((entry, index) => {
            if (!entry || typeof entry !== "object") return [];
            const { objective, risks, actions } = entry;
            const entries = Array.isArray(risks) && risks.length ? risks : [null];
            return entries.map((risk, riskIndex) => {
              const legacyTasks = !risk?.actions && riskIndex === 0 && Array.isArray(actions);
              const tasks = legacyTasks ? actions : risk?.actions;
              return (
                <TableRow key={`${record.id}-${index}-${riskIndex}`} hover>
                  {riskIndex === 0 && (
                    <TableCell component="th" scope="row" rowSpan={entries.length} sx={{ whiteSpace: "pre-line" }}>
                      {asText(objective?.letter) && <Typography variant="caption">({objective?.letter})</Typography>}
                      <EditableText label="Kalite hedefi" value={asText(objective?.title)} saving={saving}
                        onCommit={(value) => update(index, (row) => { row.objective = { ...row.objective, title: value }; })} />
                      {Array.isArray(objective?.items) && objective.items.map((item, itemIndex) => (
                        <EditableText key={itemIndex} label={`Kalite hedefi maddesi ${itemIndex + 1}`} value={asText(item)} saving={saving}
                          onCommit={(value) => update(index, (row) => { if (row.objective?.items) row.objective.items[itemIndex] = value; })} />
                      ))}
                    </TableCell>
                  )}
                  <TableCell>
                    <EditableText label="Kalite riski" value={asText(risk?.text)} saving={saving}
                      onCommit={(value) => update(index, (row) => { riskAt(row, riskIndex).text = value; })} />
                  </TableCell>
                  <TableCell>
                    {(Array.isArray(tasks) && tasks.length ? tasks : [null]).map((task, taskIndex) => (
                      <EditableText key={taskIndex} label={`Riske karşı yapılacak iş ${taskIndex + 1}`} value={asText(task?.text)} saving={saving}
                        onCommit={(value) => update(index, (row) => {
                          const owner = legacyTasks ? row : riskAt(row, riskIndex);
                          const actions = owner.actions ?? (owner.actions = []);
                          actions[taskIndex] = { id: crypto.randomUUID(), ...actions[taskIndex], text: value };
                        })} />
                    ))}
                  </TableCell>
                </TableRow>
              );
            });
          })}
        </StandartKagitTablosu>
      )}
    </Stack>
  );
}
