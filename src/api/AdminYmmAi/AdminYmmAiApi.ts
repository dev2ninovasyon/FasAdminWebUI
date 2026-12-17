import { apiFetch } from "@/api/apiBase";

export interface YmmAiModelBilgi {
  ad: string;
  boyutGb: number;
}

export interface YmmAiSirketYil {
  yil: number;
  satirSayisi: number;
}

export interface YmmAiSirket {
  id: number;
  firmaAdi: string;
  vergiNo?: string | null;
  yillar: YmmAiSirketYil[];
}

export interface YmmAiDurumYanit {
  ollamaHazir: boolean;
  varsayilanModel: string;
  modeller: YmmAiModelBilgi[];
  hata?: string | null;
  sirketler: YmmAiSirket[];
}

export interface YmmAiOzetGrup {
  kategori: string;
  satirSayisi: number;
  toplamTutar: number;
  tahminiKkeg: number;
}

export interface YmmAiKanitSatiri {
  tarih: string;
  yevmiyeNo: number;
  hesapKodu: string;
  hesapAdi: string;
  aciklama: string;
  borc: number;
  alacak: number;
  kategori: string;
  mevzuat: string;
  tahminiKkeg: number;
}

export interface YmmAiSoruYanit {
  kullanilanModel: string;
  sureMs: number;
  tarananSatir: number;
  eslesenSatir: number;
  toplamTahminiKkeg: number;
  yanit: string;
  ozetGruplar: YmmAiOzetGrup[];
  kanitSatirlari: YmmAiKanitSatiri[];
}

export async function getYmmAiDurum(token: string): Promise<YmmAiDurumYanit> {
  const resp = await apiFetch("/admin/ymm-ai/durum", {
    method: "GET",
    token,
    timeout: 15000,
  });
  if (!resp.ok) {
    throw new Error(`Durum alınamadı (HTTP ${resp.status})`);
  }
  return resp.json();
}

export async function sorYmmAi(
  token: string,
  payload: {
    denetlenenId: number;
    yil: number;
    soru: string;
    model?: string;
  }
): Promise<YmmAiSoruYanit> {
  const resp = await apiFetch("/admin/ymm-ai/sor", {
    method: "POST",
    token,
    timeout: 60000,
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(errText || `Analiz başarısız (HTTP ${resp.status})`);
  }
  return resp.json();
}
