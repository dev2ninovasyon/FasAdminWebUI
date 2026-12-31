import { apiFetch } from "@/api/apiBase";

export interface StandartCalismaKagidiRow {
  id: number;
  denetciId?: number | null;
  denetlenenId?: number | null;
  yil?: number | null;
  standartmi?: boolean | null;
  standartMi?: boolean | null;
  [key: string]: any;
}

export interface Tds2026KatalogFormField {
  alanKod?: string;
  gorunenKod?: string;
  bolum?: string;
  etiket?: string;
  tip?: string;
  secenekler?: string | string[];
  zorunlu?: string;
  kuralEngel?: string;
  standart?: string;
  ozel?: boolean;
  // Normalleştirilmiş olası eşadlar
  code?: string;
  section?: string;
  label?: string;
  type?: string;
  required?: string;
  options?: string[];
  defaultValue?: string;
}

export interface Tds2026KatalogProcedure {
  refNo?: string;
  gorunenRef?: string;
  soru?: string;
  kgkAciklama?: string;
  risk?: string;
  standartRef?: string;
  yonetimBeyani?: string;
  ozel?: boolean;
}

export interface Tds2026DogrulamaSatiri {
  refNo?: string;
  gorunenRef?: string;
  kalem?: string;
  c1Default?: string;
  c2Default?: string;
  notDefault?: string;
  sonucOverride?: string;
  kalemDuzenlenebilir?: boolean;
  ozel?: boolean;
}

export interface Tds2026DogrulamaTablosu {
  baslik?: string;
  kolonlar?: string[];
  satirlar?: Tds2026DogrulamaSatiri[];
  besinciSutun?: "fark" | "oran" | "elle" | "secim";
  besinciSutunSecenekleri?: string[];
  toplamSutunlari?: ("c1" | "c2" | "fark")[];
}

export interface Tds2026KatalogItem {
  moduleCode?: string;
  menu?: string;
  altMenuCode?: string;
  altMenu?: string;
  ref: string;
  masterRef?: string;
  name: string;
  std?: string;
  scope?: string;
  uploadType?: string;
  required?: string;
  role?: string;
  href?: string;
  existingHref?: string;
  relatedHref?: string;
  legacyRoutes?: { href?: string }[];
  fields?: Tds2026KatalogFormField[];
  formFields?: Tds2026KatalogFormField[];
  prosedurler?: Tds2026KatalogProcedure[];
  procedures?: Tds2026KatalogProcedure[];
  dogrulamaTablosu?: Tds2026DogrulamaTablosu | null;
  kgkRehberi?: string;
  amaciVeKgkRehberi?: string;
  sonucSablonu?: string;
}

export interface Tds2026StandartListeItem {
  id: number;
  referansNo: string;
  guncellemeTarihi?: string;
  hasContent?: boolean;
}

export interface Tds2026StandartFormDto {
  id?: number | null;
  referansNo: string;
  sablonJson?: string;
  formDataJson: string;
  denetciNotu: string;
  surum?: number;
  ozellestirildiMi?: boolean;
  guncellemeTarihi?: string | null;
}

export interface Tds2026StandartGecmisItem {
  id: number;
  referansNo: string;
  surum: number;
  ozellestirildiMi: boolean;
  islemTuru: string;
  kaynakSurum?: number | null;
  degisiklikNotu?: string | null;
  olusturanKullaniciAdi?: string | null;
  olusturmaTarihi: string;
  aktifMi: boolean;
}

export interface Tds2026StandartGecmisDetay {
  id: number;
  referansNo: string;
  surum: number;
  sablonJson: string;
  formDataJson: string;
  denetciNotu: string;
  ozellestirildiMi: boolean;
  islemTuru: string;
  kaynakSurum?: number | null;
  degisiklikNotu?: string | null;
  olusturanKullaniciAdi?: string | null;
  olusturmaTarihi: string;
}

const buildErrorMessage = async (res: Response, fallback: string) => {
  const txt = await res.text().catch(() => "");
  if (txt && txt.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(txt);
      return parsed?.message || parsed?.Message || fallback;
    } catch {
      return fallback;
    }
  }
  return txt?.trim() || `${fallback} (HTTP ${res.status})`;
};

export async function getStandartCalismaKagidiVerileri(
  controller: string,
  token?: string,
  queryParams?: Record<string, string | number | boolean | undefined>
): Promise<StandartCalismaKagidiRow[]> {
  const qs = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        qs.set(k, String(v));
      }
    });
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const response = await apiFetch(`/${controller}/Standart${suffix}`, {
    method: "GET",
    token,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(
        response,
        `${controller} standart kayıtları alınamadı`
      )
    );
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function createStandartCalismaKagidiVerisi(
  controller: string,
  payload: Record<string, any>,
  token?: string
): Promise<unknown> {
  // Admin standart şablonları yalnızca denetciId=null, denetlenenId=null, yil=null kapsamında kaydedilir.
  const body = {
    ...payload,
    denetciId: null,
    denetlenenId: null,
    yil: null,
    standartmi: true,
  };

  const response = await apiFetch(`/${controller}`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Standart kayıt eklenemedi")
    );
  }

  const text = await response.text().catch(() => "");
  if (!text) return { success: true };
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function updateStandartCalismaKagidiVerisi(
  controller: string,
  id: number,
  payload: Record<string, any>,
  token?: string
): Promise<unknown> {
  const response = await apiFetch(`/${controller}/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Standart kayıt güncellenemedi")
    );
  }

  const text = await response.text().catch(() => "");
  if (!text) return { success: true };
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function deleteStandartCalismaKagidiVerisi(
  controller: string,
  id: number,
  token?: string
): Promise<void> {
  const response = await apiFetch(`/${controller}/${id}`, {
    method: "DELETE",
    token,
  });

  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Standart kayıt silinemedi")
    );
  }
}

// ---------- KYS Standart API (Admin) ----------

export async function getKysBelgelerAdmin(
  formKodu: string,
  token?: string
): Promise<StandartCalismaKagidiRow[]> {
  const res = await apiFetch(
    `/KysBelgeler/GetByFormKoduAdmin?formKodu=${encodeURIComponent(formKodu)}`,
    { method: "GET", token, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart kayıtları alınamadı"));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function createKysBelgeAdmin(
  payload: { belgeAdi?: string; formKodu: string; islem: string; tespit: string },
  token?: string
): Promise<unknown> {
  const res = await apiFetch("/KysBelgeler", {
    method: "POST",
    token,
    body: JSON.stringify({
      belgeAdi: payload.belgeAdi || "",
      formKodu: payload.formKodu,
      islem: payload.islem,
      tespit: payload.tespit,
      denetlenenId: null,
      yil: 0,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart kaydı eklenemedi"));
  }
  return res.json().catch(() => true);
}

export async function updateKysBelgeAdmin(
  id: number,
  payload: { islem: string; tespit: string },
  token?: string
): Promise<unknown> {
  const res = await apiFetch(`/KysBelgeler/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify({
      islem: payload.islem,
      tespit: payload.tespit,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart kaydı güncellenemedi"));
  }
  return res.json().catch(() => true);
}

export async function deleteKysBelgeAdmin(
  id: number,
  token?: string
): Promise<void> {
  const res = await apiFetch(`/KysBelgeler/${id}`, {
    method: "DELETE",
    token,
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart kaydı silinemedi"));
  }
}

export async function getKysUcSutunluAdmin(
  formKodu: string,
  token?: string
): Promise<StandartCalismaKagidiRow[]> {
  const res = await apiFetch(
    `/KysBelgeLerUcSutunlu/GetByFormKoduAdmin?formKodu=${encodeURIComponent(formKodu)}&denetlenenId=0&yil=0`,
    { method: "GET", token, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS 3 sütunlu standart kayıtlar alınamadı"));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function createKysUcSutunluAdmin(
  payload: { belgeAdi?: string; formKodu: string; konu: string; yorum: string; cozum: string },
  token?: string
): Promise<unknown> {
  const res = await apiFetch("/KysBelgeLerUcSutunlu", {
    method: "POST",
    token,
    body: JSON.stringify({
      belgeAdi: payload.belgeAdi || "",
      formKodu: payload.formKodu,
      konu: payload.konu,
      yorum: payload.yorum,
      cozum: payload.cozum,
      denetlenenId: null,
      yil: 0,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS 3 sütunlu standart kaydı eklenemedi"));
  }
  return res.json().catch(() => true);
}

export async function updateKysUcSutunluAdmin(
  id: number,
  payload: { konu: string; yorum: string; cozum: string },
  token?: string
): Promise<unknown> {
  const res = await apiFetch(`/KysBelgeLerUcSutunlu/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify({
      konu: payload.konu,
      yorum: payload.yorum,
      cozum: payload.cozum,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS 3 sütunlu standart kaydı güncellenemedi"));
  }
  return res.json().catch(() => true);
}

export async function deleteKysUcSutunluAdmin(
  id: number,
  token?: string
): Promise<void> {
  const res = await apiFetch(`/KysBelgeLerUcSutunlu/${id}`, {
    method: "DELETE",
    token,
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS 3 sütunlu standart kaydı silinemedi"));
  }
}

export async function getKysEditorTextAdmin(
  formKodu: string,
  token?: string
): Promise<StandartCalismaKagidiRow | null> {
  const res = await apiFetch(
    `/KysBelgelerEditorText/GetByFormKoduAdmin?formKodu=${encodeURIComponent(formKodu)}&denetlenenId=0&yil=0`,
    { method: "GET", token, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart metin belgesi alınamadı"));
  }
  const data = await res.json().catch(() => null);
  return data && typeof data === "object" ? data : null;
}

export async function saveKysEditorTextAdmin(
  payload: { formKodu: string; metin: string; id?: number },
  token?: string
): Promise<unknown> {
  const res = await apiFetch("/KysBelgelerEditorText", {
    method: "POST",
    token,
    body: JSON.stringify({
      id: payload.id || 0,
      formKodu: payload.formKodu,
      metin: payload.metin,
      denetciId: null,
      denetlenenId: null,
      yil: null,
      standartmi: true,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS standart metni kaydedilemedi"));
  }
  return res.json().catch(() => true);
}

export async function getKysRiskMatrisiStandartList(
  token?: string
): Promise<StandartCalismaKagidiRow[]> {
  const res = await apiFetch("/KysRiskMatrisi", {
    method: "GET",
    token,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS risk matrisi standartları alınamadı"));
  }
  const data = await res.json();
  return Array.isArray(data)
    ? data.filter((x: any) => x?.standartMi === true || (x?.denetciId == null && x?.denetlenenId == null && x?.yil == null))
    : [];
}

export async function updateKysRiskMatrisiStandart(
  row: StandartCalismaKagidiRow,
  token?: string
): Promise<unknown> {
  const res = await apiFetch(`/KysRiskMatrisi/${row.id}`, {
    method: "PUT",
    token,
    body: JSON.stringify({
      ...row,
      denetciId: null,
      denetlenenId: null,
      yil: null,
      standartMi: true,
    }),
  });
  if (!res.ok) {
    throw new Error(await buildErrorMessage(res, "KYS risk matrisi güncellenemedi"));
  }
  return res.json().catch(() => true);
}

// ---------- TDS 2026 Standart API ----------

export async function getTds2026Katalog(
  token?: string
): Promise<Tds2026KatalogItem[]> {
  const response = await apiFetch("/Tds2026CalismaKagitlari/Admin/Katalog", {
    method: "GET",
    token,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "TDS 2026 kataloğu alınamadı")
    );
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function getTds2026StandartListe(
  token?: string
): Promise<Tds2026StandartListeItem[]> {
  const response = await apiFetch("/Tds2026CalismaKagitlari/StandartListe", {
    method: "GET",
    token,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await buildErrorMessage(response, "TDS 2026 standart şablonları alınamadı"));
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function getTds2026StandartForm(
  referansNo: string,
  token?: string
): Promise<Tds2026StandartFormDto> {
  const response = await apiFetch(
    `/Tds2026CalismaKagitlari/StandartForm?referansNo=${encodeURIComponent(referansNo)}`,
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "TDS 2026 standart formu alınamadı")
    );
  }
  return (await response.json()) as Tds2026StandartFormDto;
}

export async function saveTds2026StandartForm(
  payload: {
    referansNo: string;
    sablonJson?: string;
    formDataJson: string;
    denetciNotu: string;
    degisiklikNotu?: string;
  },
  token?: string
): Promise<Tds2026StandartFormDto> {
  const response = await apiFetch("/Tds2026CalismaKagitlari/StandartKaydet", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "TDS 2026 standart formu kaydedilemedi")
    );
  }
  return (await response.json()) as Tds2026StandartFormDto;
}

export async function resetTds2026StandartForm(
  referansNo: string,
  token?: string
): Promise<Tds2026StandartFormDto> {
  const response = await apiFetch("/Tds2026CalismaKagitlari/StandartSifirla", {
    method: "POST",
    token,
    body: JSON.stringify({ referansNo }),
  });
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "TDS 2026 şablonu ilk KGK haline sıfırlanamadı")
    );
  }
  return (await response.json()) as Tds2026StandartFormDto;
}

export async function getTds2026StandartGecmis(
  referansNo: string,
  token?: string
): Promise<Tds2026StandartGecmisItem[]> {
  const response = await apiFetch(
    `/Tds2026CalismaKagitlari/StandartGecmis?referansNo=${encodeURIComponent(referansNo)}`,
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Şablon sürüm geçmişi alınamadı")
    );
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function getTds2026StandartGecmisDetay(
  referansNo: string,
  surum: number,
  token?: string
): Promise<Tds2026StandartGecmisDetay> {
  const response = await apiFetch(
    `/Tds2026CalismaKagitlari/StandartGecmisDetay?referansNo=${encodeURIComponent(referansNo)}&surum=${encodeURIComponent(String(surum))}`,
    {
      method: "GET",
      token,
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Şablon sürüm detayı alınamadı")
    );
  }
  return (await response.json()) as Tds2026StandartGecmisDetay;
}

export async function restoreTds2026StandartSurum(
  payload: { referansNo: string; hedefSurum: number; degisiklikNotu?: string },
  token?: string
): Promise<Tds2026StandartFormDto> {
  const response = await apiFetch("/Tds2026CalismaKagitlari/StandartSurumeDon", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      await buildErrorMessage(response, "Seçilen şablon sürümüne geri dönülemedi")
    );
  }
  return (await response.json()) as Tds2026StandartFormDto;
}
