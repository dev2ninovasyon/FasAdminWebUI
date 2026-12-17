"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import {
  IconCpu,
  IconSend,
  IconShieldLock,
  IconSparkles,
} from "@tabler/icons-react";
import { useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import {
  getYmmAiDurum,
  sorYmmAi,
  type YmmAiDurumYanit,
  type YmmAiKanitSatiri,
  type YmmAiOzetGrup,
} from "@/api/AdminYmmAi/AdminYmmAiApi";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  meta?: string;
  ozetGruplar?: YmmAiOzetGrup[];
  kanitSatirlari?: YmmAiKanitSatiri[];
  toplamTahminiKkeg?: number;
}

const HIZLI_SORULAR = [
  "Tüm KKEG adaylarını kategori ve mevzuat dayanaklarıyla özetle",
  "Binek otomobil akaryakıt, bakım ve kira giderlerini analiz et",
  "Trafik, vergi ve SGK cezaları ile gecikme zamlarını listele",
  "Dönem içinde 254 taşıtlar hesabına yeni giren araçları incele",
  "Kıdem, dava, şüpheli alacak karşılıkları ve belgesiz giderleri bul",
];

const formatTL = (val: number) =>
  `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(val) ? val : 0)} ₺`;

export default function YmmAiAsistanPage() {
  const user = useSelector((state: AppState) => state.userReducer);
  const token = user?.token || "";

  const [durum, setDurum] = useState<YmmAiDurumYanit | null>(null);
  const [loadingDurum, setLoadingDurum] = useState(true);
  const [durumHata, setDurumHata] = useState<string | null>(null);

  const [selectedSirketId, setSelectedSirketId] = useState<number>(0);
  const [selectedYil, setSelectedYil] = useState<number>(2025);
  const [selectedModel, setSelectedModel] = useState<string>("qwen2.5:3b");

  const [soru, setSoru] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoadingDurum(true);
    getYmmAiDurum(token)
      .then((res) => {
        if (!active) return;
        setDurum(res);
        setSelectedModel(res.varsayilanModel || "qwen2.5:3b");
        const firstWithData =
          res.sirketler.find((s) => s.yillar.length > 0) || res.sirketler[0];
        if (firstWithData) {
          setSelectedSirketId(firstWithData.id);
          if (firstWithData.yillar.length > 0) {
            setSelectedYil(firstWithData.yillar[0].yil);
          }
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setDurumHata(err?.message || "Yerel AI durumu alınamadı.");
      })
      .finally(() => {
        if (active) setLoadingDurum(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const activeSirket = useMemo(
    () => durum?.sirketler.find((s) => s.id === selectedSirketId) || null,
    [durum, selectedSirketId]
  );

  const availableYillar = useMemo(() => {
    if (activeSirket?.yillar?.length) {
      return activeSirket.yillar;
    }
    return [
      { yil: 2026, satirSayisi: 0 },
      { yil: 2025, satirSayisi: 0 },
      { yil: 2024, satirSayisi: 0 },
    ];
  }, [activeSirket]);

  const handleSend = async (customText?: string) => {
    const promptText = (customText ?? soru).trim();
    if (!promptText || sending || !token || !selectedSirketId) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: promptText,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setSoru("");
    setSending(true);

    try {
      const res = await sorYmmAi(token, {
        denetlenenId: selectedSirketId,
        yil: selectedYil,
        soru: promptText,
        model: selectedModel,
      });

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: res.yanit,
        meta: `${res.kullanilanModel} • ${(res.sureMs / 1000).toFixed(2)} sn • ${res.tarananSatir.toLocaleString("tr-TR")} satır tarandı • ${res.eslesenSatir} eşleşme`,
        ozetGruplar: res.ozetGruplar,
        kanitSatirlari: res.kanitSatirlari,
        toplamTahminiKkeg: res.toplamTahminiKkeg,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: `Hata: ${err?.message || "Sorgu işlenemedi."}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        spacing={2}
        mb={2.5}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconSparkles size={24} />
            <Typography variant="h4" fontWeight={700}>
              YMM Yerel AI Asistan (KKEG & Defter Analizi)
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            Tüm analizler sunucu üzerindeki yerel Ollama ({selectedModel}) ve SQL veritabanında çalışır; dışarı veri çıkmaz.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            icon={<IconShieldLock size={16} />}
            label="Sadece FasAdmin • Yerel Ağ"
            color="primary"
            variant="outlined"
            size="small"
          />
          {loadingDurum ? (
            <Chip label="Ollama kontrol ediliyor..." size="small" />
          ) : durum?.ollamaHazir ? (
            <Chip
              icon={<IconCpu size={16} />}
              label={`Ollama Çevrimiçi (${durum.varsayilanModel})`}
              color="success"
              size="small"
            />
          ) : (
            <Chip
              label={`Ollama Çevrimdışı${durum?.hata ? `: ${durum.hata}` : ""}`}
              color="warning"
              size="small"
            />
          )}
        </Stack>
      </Stack>

      {durumHata && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {durumHata}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <FormControl size="small" sx={{ minWidth: 280, flex: 2 }}>
              <InputLabel>Şirket</InputLabel>
              <Select
                label="Şirket"
                value={selectedSirketId || ""}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedSirketId(id);
                  const found = durum?.sirketler.find((s) => s.id === id);
                  if (found?.yillar?.length) {
                    setSelectedYil(found.yillar[0].yil);
                  }
                }}
              >
                {(durum?.sirketler || []).map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.firmaAdi}{" "}
                    {s.yillar.length > 0
                      ? `(${s.yillar.map((y) => `${y.yil}: ${y.satirSayisi}`).join(", ")})`
                      : "(e-Defter yok)"}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Yıl</InputLabel>
              <Select
                label="Yıl"
                value={selectedYil}
                onChange={(e) => setSelectedYil(Number(e.target.value))}
              >
                {availableYillar.map((y) => (
                  <MenuItem key={y.yil} value={y.yil}>
                    {y.yil} ({y.satirSayisi} satır)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Yerel Model</InputLabel>
              <Select
                label="Yerel Model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(String(e.target.value))}
              >
                {(durum?.modeller?.length
                  ? durum.modeller
                  : [{ ad: "qwen2.5:3b", boyutGb: 1.8 }]
                ).map((m) => (
                  <MenuItem key={m.ad} value={m.ad}>
                    {m.ad} ({m.boyutGb} GB)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mt={2}>
            {HIZLI_SORULAR.map((q) => (
              <Button
                key={q}
                size="small"
                variant="outlined"
                disabled={sending || !selectedSirketId}
                onClick={() => handleSend(q)}
              >
                {q}
              </Button>
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Paper
        variant="outlined"
        sx={{
          p: 2,
          minHeight: 360,
          maxHeight: 620,
          overflowY: "auto",
          mb: 2,
          bgcolor: "background.default",
        }}
      >
        {messages.length === 0 ? (
          <Box sx={{ py: 8, textAlign: "center", color: "text.secondary" }}>
            <Typography variant="body1" fontWeight={500}>
              Yukarıdan şirket ve yıl seçin, ardından hızlı butonlardan birine tıklayın veya kendi sorunuzu yazın.
            </Typography>
            <Typography variant="caption" display="block" mt={1}>
              Önce SQL veritabanında deterministik KKEG/Taşıt/Ceza taraması yapılır, ardından yerel Qwen modeli özetler.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            {messages.map((m) => (
              <Box
                key={m.id}
                sx={{
                  alignSelf: m.role === "user" ? "flex-end" : "stretch",
                  maxWidth: m.role === "user" ? "75%" : "100%",
                }}
              >
                <Paper
                  elevation={0}
                  variant="outlined"
                  sx={{
                    p: 2,
                    bgcolor:
                      m.role === "user" ? "primary.main" : "background.paper",
                    color:
                      m.role === "user"
                        ? "primary.contrastText"
                        : "text.primary",
                    borderRadius: 2,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
                  >
                    {m.text}
                  </Typography>

                  {m.meta && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                      mt={1}
                    >
                      {m.meta}
                    </Typography>
                  )}

                  {m.ozetGruplar && m.ozetGruplar.length > 0 && (
                    <>
                      <Divider sx={{ my: 1.5 }} />
                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                        alignItems="center"
                      >
                        <Chip
                          label={`Toplam Tahmini KKEG: ${formatTL(m.toplamTahminiKkeg || 0)}`}
                          color="error"
                          size="small"
                        />
                        {m.ozetGruplar.map((g) => (
                          <Chip
                            key={g.kategori}
                            label={`${g.kategori}: ${g.satirSayisi} satır • KKEG ${formatTL(g.tahminiKkeg)}`}
                            size="small"
                            variant="outlined"
                          />
                        ))}
                      </Stack>
                    </>
                  )}

                  {m.kanitSatirlari && m.kanitSatirlari.length > 0 && (
                    <TableContainer sx={{ mt: 1.5, maxHeight: 280 }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell>Tarih</TableCell>
                            <TableCell>Yev. No</TableCell>
                            <TableCell>Hesap</TableCell>
                            <TableCell>Açıklama</TableCell>
                            <TableCell>Kategori</TableCell>
                            <TableCell align="right">Tutar</TableCell>
                            <TableCell align="right">Tahmini KKEG</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {m.kanitSatirlari.map((row, idx) => (
                            <TableRow key={`${row.yevmiyeNo}-${row.hesapKodu}-${idx}`}>
                              <TableCell sx={{ whiteSpace: "nowrap" }}>
                                {row.tarih}
                              </TableCell>
                              <TableCell>{row.yevmiyeNo}</TableCell>
                              <TableCell sx={{ whiteSpace: "nowrap" }}>
                                {row.hesapKodu}
                              </TableCell>
                              <TableCell>{row.aciklama}</TableCell>
                              <TableCell>{row.kategori}</TableCell>
                              <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                                {formatTL(row.borc)}
                              </TableCell>
                              <TableCell
                                align="right"
                                sx={{
                                  whiteSpace: "nowrap",
                                  fontWeight: 600,
                                  color:
                                    row.tahminiKkeg > 0
                                      ? "error.main"
                                      : "text.secondary",
                                }}
                              >
                                {formatTL(row.tahminiKkeg)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>
              </Box>
            ))}

            {sending && (
              <Stack direction="row" spacing={1.5} alignItems="center" p={1}>
                <CircularProgress size={18} />
                <Typography variant="body2" color="text.secondary">
                  SQL defter taraması ve yerel Qwen ({selectedModel}) analizi çalışıyor...
                </Typography>
              </Stack>
            )}
          </Stack>
        )}
      </Paper>

      <Stack direction="row" spacing={1.5}>
        <TextField
          fullWidth
          size="small"
          placeholder="Örn: Binek oto yakıtlarını ayır, trafik cezalarını ve 254 yeni araçları listele..."
          value={soru}
          disabled={sending}
          onChange={(e) => setSoru(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <Button
          variant="contained"
          endIcon={<IconSend size={18} />}
          disabled={sending || !soru.trim() || !selectedSirketId}
          onClick={() => handleSend()}
          sx={{ minWidth: 130 }}
        >
          Sor
        </Button>
      </Stack>
    </Box>
  );
}
