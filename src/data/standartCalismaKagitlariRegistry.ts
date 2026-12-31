export type StandartFieldType =
  | "text"
  | "multiline"
  | "richtext"
  | "date"
  | "select"
  | "boolean"
  | "number";

export interface StandartFieldDef {
  key: string;
  label: string;
  type: StandartFieldType;
  required?: boolean;
  requiredOnUpdate?: boolean;
  options?: string[];
  defaultValue?: string | number | boolean | null;
  includeInUpdate?: boolean;
  includeInCreate?: boolean;
  helperText?: string;
}

export type StandartEditorBackend =
  | "classic"
  | "kysBelgeler"
  | "kysUcSutunlu"
  | "kysEditorText"
  | "kysRiskMatrisi";

export interface StandartControllerSchema {
  controller: string;
  title: string;
  backend?: StandartEditorBackend;
  grouped?: boolean;
  groupHeaderFields?: StandartFieldDef[];
  fields: StandartFieldDef[];
  defaultsOnCreate?: Record<string, unknown>;
  preserveOnUpdate?: string[];
  /** Hile gibi alt-URL filtrelemesi yapan uçlarda satırları ayırmak için kullanılır. */
  filterBy?: {
    field: string;
    valueFrom?: "hileSlug" | "dipnotAdi";
  };
  queryParamsBuilder?: (opts: {
    formKodu?: string;
    formUrl?: string;
    title?: string;
    parentName?: string;
    denetimTuru?: string;
  }) => Record<string, string | number | boolean | undefined>;
  extraPayloadBuilder?: (opts: {
    formKodu?: string;
    formUrl?: string;
    title?: string;
    parentName?: string;
    denetimTuru?: string;
  }) => Record<string, unknown>;
  infoNote?: string;
}

export interface StandartTargetDescriptor {
  id: string;
  title: string;
  controller: string;
  schema: StandartControllerSchema;
  queryParams?: Record<string, string | number | boolean | undefined>;
  extraCreatePayload?: Record<string, unknown>;
  clientFilterField?: string;
  clientFilterValue?: string;
}

export interface StandartResolution {
  editable: boolean;
  reason?: string;
  targets: StandartTargetDescriptor[];
}

const DURUM_SECENEKLERI = ["Evet", "Hayır", "Uygulanabilir Değil"];
const RISK_DURUM_SECENEKLERI = ["Düşük", "Orta", "Yüksek", "Riskli", "Risksiz", "Evet", "Hayır"];
const ETKI_SECENEKLERI = ["Evet", "Hayır", "Uygulanabilir Değil", "Düşük", "Orta", "Yüksek"];

const CALISMA_KAGITLARI_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "İşlem", type: "multiline", required: true },
  { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
];

const CALISMA_KAGITLARI_GROUP_HEADER_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "Grup Başlığı (İşlem)", type: "text", required: true },
  { key: "tespit", label: "Açıklama", type: "multiline", includeInCreate: true, includeInUpdate: true },
];

const TEKLI_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "İşlem / Kontrol Maddesi", type: "multiline", required: true },
];

const TEKLI_GROUP_HEADER_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "Grup Başlığı (İşlem)", type: "text", required: true },
];

const EDITOR_FIELDS: StandartFieldDef[] = [
  { key: "metin", label: "Standart Belge Metni", type: "richtext", required: true },
];

const EDITOR_TARIHLI_FIELDS: StandartFieldDef[] = [
  { key: "sozlesmeTarihi", label: "Standart Tarih", type: "date" },
  { key: "metin", label: "Standart Belge Metni", type: "richtext", required: true },
];

const TARIHLI_FIELDS: StandartFieldDef[] = [
  { key: "calisma", label: "Çalışma / Aşama", type: "multiline", required: true },
  { key: "baslangicTarihi", label: "Başlangıç Tarihi", type: "date" },
  { key: "bitisTarihi", label: "Bitiş Tarihi", type: "date" },
];

const TEK_TARIHLI_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "İşlem", type: "multiline", required: true },
  { key: "tespit", label: "Tespit", type: "multiline" },
  { key: "tarih", label: "Tarih", type: "date" },
];

const SECIMLI_FIELDS: StandartFieldDef[] = [
  { key: "islem", label: "İşlem / Soru", type: "multiline", required: true },
  { key: "durum", label: "Durum", type: "select", options: DURUM_SECENEKLERI, defaultValue: "Evet" },
  { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
];

const UCLU_FIELDS: StandartFieldDef[] = [
  { key: "kontrolTesti", label: "Kontrol Testi", type: "multiline", required: true },
  { key: "kontrolAmaci", label: "Kontrol Amacı", type: "multiline" },
  { key: "testUygulamasi", label: "Test Uygulaması", type: "multiline" },
];

const KYS_BELGELER_FIELDS: StandartFieldDef[] = [
  { key: "belgeAdi", label: "Belge Adı", type: "text", includeInUpdate: false },
  { key: "islem", label: "Politika / Soru Maddesi (İşlem)", type: "multiline", required: true },
  { key: "tespit", label: "Varsayılan Tespit / Açıklama", type: "multiline" },
];

const KYS_UC_SUTUNLU_FIELDS: StandartFieldDef[] = [
  { key: "belgeAdi", label: "Belge Adı", type: "text", includeInUpdate: false },
  { key: "konu", label: "Konu", type: "multiline", required: true },
  { key: "yorum", label: "Ad / Görev (Yorum)", type: "text" },
  { key: "cozum", label: "İletişim Ayrıntıları / Açıklama", type: "multiline" },
];

const createCalismaSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: CALISMA_KAGITLARI_FIELDS,
});

const createGroupedCalismaSchema = (
  controller: string,
  title: string
): StandartControllerSchema => ({
  controller,
  title,
  grouped: true,
  groupHeaderFields: CALISMA_KAGITLARI_GROUP_HEADER_FIELDS,
  fields: CALISMA_KAGITLARI_FIELDS,
});

const createTekliSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: TEKLI_FIELDS,
});

const createGroupedTekliSchema = (
  controller: string,
  title: string
): StandartControllerSchema => ({
  controller,
  title,
  grouped: true,
  groupHeaderFields: TEKLI_GROUP_HEADER_FIELDS,
  fields: TEKLI_FIELDS,
});

const createEditorSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: EDITOR_FIELDS,
});

const createEditorTarihliSchema = (
  controller: string,
  title: string
): StandartControllerSchema => ({
  controller,
  title,
  fields: EDITOR_TARIHLI_FIELDS,
});

const createTarihliSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: TARIHLI_FIELDS,
});

const createSecimliSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: SECIMLI_FIELDS,
});

const createUcluSchema = (controller: string, title: string): StandartControllerSchema => ({
  controller,
  title,
  fields: UCLU_FIELDS,
});

export const STANDART_CONTROLLER_SCHEMAS: Record<string, StandartControllerSchema> = {
  // --------- Müşteri Tanıma, Teklif ve Sözleşme (CD-01) ---------
  IsletmeTanimaBelgesi: createCalismaSchema("IsletmeTanimaBelgesi", "İşletmeyi Tanıma Belgesi"),
  IsletmeFaaliyetveCevreTanima: createGroupedCalismaSchema(
    "IsletmeFaaliyetveCevreTanima",
    "Müşteri İşletme Faaliyet ve Çevresi Tanıma Belgesi"
  ),
  TeklifBelgesi: {
    controller: "TeklifBelgesi",
    title: "Teklif Hesaplama Belgesi",
    fields: TEK_TARIHLI_FIELDS,
  },
  TeklifMektubu: createEditorSchema("TeklifMektubu", "Bağımsız Denetim Hizmeti Teklif Mektubu"),
  KendiYetkinliginiDegerlendirmeBelgesi: createCalismaSchema(
    "KendiYetkinliginiDegerlendirmeBelgesi",
    "Denetim Kuruluşunun Kendi Yetkinliğini Değerlendirme Belgesi"
  ),
  MusteriDurustlugunuDegerlendirme: createCalismaSchema(
    "MusteriDurustlugunuDegerlendirme",
    "Müşterinin Dürüstlüğünün Değerlendirmesi Belgesi"
  ),
  SozlesmeKabul: createCalismaSchema("SozlesmeKabul", "Sözleşme Kabul Belgesi"),
  DenetimSozlesmesi: createEditorTarihliSchema("DenetimSozlesmesi", "Bağımsız Denetim Sözleşmesi"),
  YillikTaahhutname: createEditorSchema("YillikTaahhutname", "Denetçi Yıllık Taahhütnamesi"),

  // --------- Plan ve Program (CD-04) ---------
  DenetimProgrami: {
    controller: "DenetimProgrami",
    title: "Denetim Programı",
    defaultsOnCreate: { gorevliId: 0 },
    preserveOnUpdate: ["gorevliId"],
    fields: [
      { key: "denetimProgram", label: "Denetim Programı", type: "multiline", required: true },
      { key: "calismaSuresi", label: "Çalışma Süresi", type: "text", defaultValue: "0" },
      { key: "calismaTakvimi", label: "Çalışma Takvimi", type: "date", required: true },
      { key: "ilgiliFormKodlari", label: "İlgili Form Kodları", type: "text", defaultValue: "" },
    ],
  },
  DenetimTakvimi: createTarihliSchema("DenetimTakvimi", "Denetim Takvimi"),
  DenetimPlani: createTekliSchema("DenetimPlani", "Genel Bağımsız Denetim Planı"),
  GorevTebligi: createEditorSchema("GorevTebligi", "Denetim Ekibi Görev Tebliği"),
  BagimsizlikSorumlulukBeyani: createEditorSchema(
    "BagimsizlikSorumlulukBeyani",
    "Denetçi Bağımsızlık ve Sorumluluk Beyanına İlişkin Taahhütnameleri"
  ),
  EtikGerekliliklereIliskinBildirim: createCalismaSchema(
    "EtikGerekliliklereIliskinBildirim",
    "Etik Gerekliliklere İlişkin Bildirim ve Değerlendirme"
  ),
  MeslekiEtik: createGroupedCalismaSchema(
    "MeslekiEtik",
    "Mesleki Etik İlkelere Uyum Bağımsızlık Değerlendirme ve Kontrol Belgesi"
  ),
  DenetimZamaniBildirme: createTarihliSchema("DenetimZamaniBildirme", "Denetim Zamanını Bildirim Belgesi"),
  MeslekiDeneyimYeterlilik: createEditorSchema(
    "MeslekiDeneyimYeterlilik",
    "Müşteri İşletmeye Sorumlu Denetçi Kimlik ve Deneyim Bildirim Belgesi"
  ),
  SorumlulukBildirimi: createEditorSchema(
    "SorumlulukBildirimi",
    "Görevlendirilen Sorumlu Denetçi Sorumlulukları Bildirim Belgesi"
  ),
  DenetlenenIsletmeninTabiOlduguMevzuataIliskinDegerlendirme: createCalismaSchema(
    "DenetlenenIsletmeninTabiOlduguMevzuataIliskinDegerlendirme",
    "Denetlenen İşletmenin Tabi Olduğu Mevzuata İlişkin Değerlendirme Belgeleri"
  ),
  DenetimStratejiKilavuzu: createTekliSchema("DenetimStratejiKilavuzu", "Denetim Risk Tespit Kılavuzu"),
  FaaliyetRiskBelirleme: {
    controller: "FaaliyetRiskBelirleme",
    title: "Müşteri Faaliyetlerine İlişkin Risk Belirleme Belgesi",
    grouped: true,
    groupHeaderFields: [
      { key: "konu", label: "Konu", type: "text" },
      { key: "islem", label: "Grup Başlığı (İşlem)", type: "text", required: true },
      { key: "tespit", label: "Açıklama", type: "multiline" },
    ],
    fields: [
      { key: "konu", label: "Konu", type: "text" },
      { key: "islem", label: "İşlem / Risk Unsuru", type: "multiline", required: true },
      { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
    ],
  },
  TespitEdilenRiskler: {
    controller: "TespitEdilenRiskler",
    title: "Beyan ve Soruşturma Sonucu Tespit Edilen Riskler Belgesi",
    fields: [
      { key: "islem", label: "Risk / İşlem", type: "multiline", required: true },
      { key: "tespit", label: "Tespit", type: "multiline" },
      { key: "gerceklik", label: "Gerçeklik", type: "boolean" },
      { key: "tamOlma", label: "Tam Olma", type: "boolean" },
      { key: "varOlma", label: "Var Olma", type: "boolean" },
      { key: "dogrulukDonemsellik", label: "Doğruluk / Dönemsellik", type: "boolean" },
      { key: "degerleme", label: "Değerleme", type: "boolean" },
      { key: "siniflama", label: "Sınıflama", type: "boolean" },
      { key: "uygulananDenetimTeknikleri", label: "Uygulanan Denetim Teknikleri", type: "multiline" },
      { key: "ilgiliBdsStandart", label: "İlgili BDS Standardı", type: "text" },
    ],
  },
  DenetimRiskBelirleme: {
    controller: "DenetimRiskBelirleme",
    title: "İşletmeye İlişkin Denetim Riski Belirleme Belgesi",
    fields: [
      { key: "konu", label: "Konu / Bölüm", type: "text" },
      { key: "islem", label: "İşlem", type: "multiline", required: true },
      { key: "tespit", label: "Tespit", type: "multiline" },
    ],
  },
  FinansalTablolarDenetimRiskiBelirleme: {
    controller: "FinansalTablolarDenetimRiskiBelirleme",
    title: "Finansal Tablolar Denetim Riski Belirleme Belgesi",
    fields: [
      { key: "siraNo", label: "Sıra No", type: "number" },
      { key: "kebirKodu", label: "Kebir Kodu", type: "number" },
      { key: "hesapAdi", label: "Hesap Adı", type: "text", required: true },
      { key: "kalemRiski", label: "Kalem Riski", type: "text" },
      { key: "denetciKanaati", label: "Denetçi Kanaati", type: "text" },
      { key: "tamlik", label: "Tamlık", type: "text" },
      { key: "dogruluk", label: "Doğruluk", type: "text" },
      { key: "varOlma", label: "Var Olma", type: "text" },
      { key: "degerleme", label: "Değerleme", type: "text" },
      { key: "donemsellik", label: "Dönemsellik", type: "text" },
      { key: "gecerlilik", label: "Geçerlilik", type: "text" },
      { key: "sunum", label: "Sunum", type: "text" },
      { key: "hileRiski", label: "Hile Riski", type: "text" },
      { key: "nicelOnemlilik", label: "Nicel Önemlilik", type: "text" },
      { key: "kontrolTesti", label: "Kontrol Testi", type: "text" },
      { key: "analitik", label: "Analitik", type: "text" },
      { key: "detay", label: "Detay", type: "text" },
      { key: "bdsReferans", label: "BDS Referansı", type: "text" },
      { key: "oncelikliTeknikler", label: "Öncelikli Teknikler", type: "multiline" },
      { key: "notRiskAciklamasi", label: "Risk Açıklaması", type: "multiline" },
      { key: "raporlamaStandardi", label: "Raporlama Standardı", type: "text" },
      { key: "riskSeviyeKodu", label: "Risk Seviye Kodu", type: "number" },
    ],
  },
  DogalRisk: {
    controller: "DogalRisk",
    title: "Bulgu Riski — Doğal Risk",
    grouped: true,
    groupHeaderFields: [
      { key: "islem", label: "Grup Başlığı (İşlem)", type: "text", required: true },
      { key: "durum", label: "Durum", type: "select", options: RISK_DURUM_SECENEKLERI, defaultValue: "Risksiz" },
      { key: "tespit", label: "Açıklama", type: "multiline" },
    ],
    fields: [
      { key: "islem", label: "İşlem / Risk Sorusu", type: "multiline", required: true },
      { key: "durum", label: "Durum", type: "select", options: RISK_DURUM_SECENEKLERI, defaultValue: "Risksiz" },
      { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
    ],
  },
  KontrolRiski: {
    controller: "KontrolRiski",
    title: "Bulgu Riski — Kontrol Riski",
    grouped: true,
    groupHeaderFields: [
      { key: "konu", label: "Konu", type: "text" },
      { key: "islem", label: "Grup Başlığı (İşlem)", type: "text", required: true },
      { key: "durum", label: "Durum", type: "select", options: RISK_DURUM_SECENEKLERI, defaultValue: "Risksiz" },
      { key: "tespit", label: "Açıklama", type: "multiline" },
    ],
    fields: [
      { key: "konu", label: "Konu", type: "text" },
      { key: "islem", label: "İşlem / Kontrol Sorusu", type: "multiline", required: true },
      { key: "durum", label: "Durum", type: "select", options: RISK_DURUM_SECENEKLERI, defaultValue: "Risksiz" },
      { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
    ],
  },
  DenetimRiskDegerlendirme: createCalismaSchema(
    "DenetimRiskDegerlendirme",
    "Denetim Risk Değerlendirme Belgesi"
  ),
  BilgiIslemMuhasebe: createSecimliSchema(
    "BilgiIslemMuhasebe",
    "Bilgi İşlem ve Muhasebe Sistemine İlişkin Değerlendirme Belgesi"
  ),
  IsletmeyeIliskinIcKontrolTespit: {
    controller: "IsletmeyeIliskinIcKontrolTespit",
    title: "İşletmeye İlişkin İç Kontrol Tespit Belgesi",
    fields: [
      { key: "konu", label: "Konu / Bölüm", type: "text" },
      { key: "islem", label: "İşlem / Soru", type: "multiline", required: true },
      { key: "durum", label: "Durum", type: "select", options: ETKI_SECENEKLERI, defaultValue: "Evet" },
      { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
    ],
  },
  HesaplaraIliskinIcKontrolTespit: {
    controller: "HesaplaraIliskinIcKontrolTespit",
    title: "Hesaplara İlişkin İç Kontrol Tespit Belgesi",
    fields: [
      { key: "konu", label: "Konu", type: "text", includeInUpdate: false },
      { key: "hesapAdi", label: "Hesap Adı", type: "text", required: true },
      { key: "islem", label: "İşlem / Soru", type: "multiline", required: true },
      { key: "durum", label: "Durum", type: "select", options: ETKI_SECENEKLERI, defaultValue: "Evet" },
      { key: "tespit", label: "Tespit", type: "multiline" },
    ],
  },
  IsletmeyeIliskinIcKontrolSistemiOzetDegerlendirme: createCalismaSchema(
    "IsletmeyeIliskinIcKontrolSistemiOzetDegerlendirme",
    "İşletmeye İlişkin İç Kontrol Sistemi Özet Değerlendirme Belgesi"
  ),
  IcKontrolDegerlemeUnsur: {
    controller: "IcKontrolDegerlemeUnsur",
    title: "İç Kontrol Değerleme Unsurları",
    fields: [
      { key: "tur", label: "Tür / Grup", type: "text" },
      { key: "soru", label: "Soru", type: "multiline", required: true },
      { key: "aciklama", label: "Açıklama", type: "multiline" },
      { key: "iyi", label: "İyi", type: "boolean" },
      { key: "orta", label: "Orta", type: "boolean" },
      { key: "kotu", label: "Kötü", type: "boolean" },
    ],
  },
  IcKontrolDegerlemeAnket: {
    controller: "IcKontrolDegerlemeAnket",
    title: "İç Kontrol Değerleme Anketi",
    fields: [
      { key: "aciklama", label: "Açıklama", type: "multiline", required: true },
      { key: "banka", label: "Banka", type: "text" },
      { key: "borc", label: "Borç", type: "text" },
      { key: "alacak", label: "Alacak", type: "text" },
      { key: "tapu", label: "Tapu", type: "text" },
      { key: "avukat", label: "Avukat", type: "text" },
      { key: "diger", label: "Diğer", type: "text" },
    ],
  },
  IcKontrolDegerlemeTeknik: {
    controller: "IcKontrolDegerlemeTeknik",
    title: "İç Kontrol Değerleme Teknikleri",
    fields: [
      { key: "aciklama", label: "Açıklama", type: "multiline", required: true },
      { key: "deger1", label: "Değer 1", type: "text" },
      { key: "deger2", label: "Değer 2", type: "text" },
      { key: "deger3", label: "Değer 3", type: "text" },
      { key: "deger4", label: "Değer 4", type: "text" },
      { key: "deger5", label: "Değer 5", type: "text" },
    ],
  },
  HileUsulsuzlukToplantiBilgileri: {
    controller: "HileUsulsuzlukToplantiBilgileri",
    title: "Hile ve Usulsüzlük Toplantı Bilgileri",
    fields: [
      { key: "toplantiTarihi", label: "Toplantı Tarihi", type: "date", requiredOnUpdate: true },
      { key: "toplantiSaati", label: "Toplantı Saati", type: "text" },
      { key: "toplantiYeri", label: "Toplantı Yeri", type: "text" },
      { key: "toplantiAmaci", label: "Toplantı Amacı", type: "multiline", required: true },
    ],
  },
  HileUsulsuzlukToplantidaGorusulenHususlar: createCalismaSchema(
    "HileUsulsuzlukToplantidaGorusulenHususlar",
    "Toplantıda Görüşülen Hususlar (Hile ve Usulsüzlük)"
  ),
  HileUsulsuzlukBelirleme: {
    controller: "HileUsulsuzlukBelirleme",
    title: "Hile Usulsüzlük ve Risk Faktörleri Belirleme Belgesi",
    fields: [
      { key: "konu", label: "Konu", type: "text", required: true },
      { key: "islem", label: "İşlem / Risk Faktörü", type: "multiline", required: true },
      { key: "durum", label: "Durum", type: "select", options: RISK_DURUM_SECENEKLERI, defaultValue: "Hayır" },
      { key: "tespit", label: "Tespit", type: "multiline" },
    ],
  },
  HileUsulsuzlukDegerlendirme: createCalismaSchema(
    "HileUsulsuzlukDegerlendirme",
    "Hile Usulsüzlük ve Risk Faktörleri Değerlendirme Belgesi"
  ),
  IsletmeVarliklarininKorunmasinaIliskinDegerlendirme: createCalismaSchema(
    "IsletmeVarliklarininKorunmasinaIliskinDegerlendirme",
    "İşletme Varlıklarının Korunmasına İlişkin Değerlendirme Belgesi"
  ),
  DenetimTuruBelirlemeBelgesi: createSecimliSchema(
    "DenetimTuruBelirlemeBelgesi",
    "Denetim Türü (TMS-TFRS / BOBİ-FRS) Belirleme Belgesi"
  ),

  // --------- Denetim Kanıtları (CD-05) ---------
  DenetimStratejisiBelirleme: createTekliSchema(
    "DenetimStratejisiBelirleme",
    "Denetim Stratejisi Belirleme Belgesi"
  ),
  UzmanYeterliligiDegerlendirme: createCalismaSchema(
    "UzmanYeterliligiDegerlendirme",
    "Uzman Yeterliliği Değerlendirme Belgesi"
  ),
  DenetimKontrolTestleri: createCalismaSchema(
    "DenetimKontrolTestleri",
    "Denetim Kontrol Testleri Belgesi"
  ),
  OnemliSureclerinIzlenmesiVeRiskBelirleme: createCalismaSchema(
    "OnemliSureclerinIzlenmesiVeRiskBelirleme",
    "Önemli Süreçlerin İzlenmesi ve Risk Belirleme Belgesi"
  ),
  KullanilanAnalitikTekniklereIliskinBelgeler: createCalismaSchema(
    "KullanilanAnalitikTekniklereIliskinBelgeler",
    "Kullanılan Analitik Tekniklere İlişkin Belgeler"
  ),
  IsletmeninSurekliligineIliskinDegerlendirme: createCalismaSchema(
    "IsletmeninSurekliligineIliskinDegerlendirme",
    "İşletmenin Sürekliliğine İlişkin Değerlendirme Belgesi"
  ),
  OnemlilikSeviyesiBelirlemeKilavuzu: createEditorSchema(
    "OnemlilikSeviyesiBelirlemeKilavuzu",
    "Önemlilik Seviyesi Belirleme Kılavuzu"
  ),
  DogrulamaMektuplarinaAlinanYanitlar: {
    controller: "DogrulamaMektuplarinaAlinanYanitlar",
    title: "Doğrulama Mektuplarına Alınan Yanıtlar Değerlendirme Belgesi",
    fields: [
      { key: "islem", label: "İşlem / Kalem", type: "multiline", required: true },
      { key: "tespit", label: "Tespit / Açıklama", type: "multiline" },
      { key: "gonderilenMutabakat", label: "Gönderilen Mutabakat", type: "number", defaultValue: 0 },
      { key: "alinanYanit", label: "Alınan Yanıt", type: "number", defaultValue: 0 },
    ],
  },
  BilancoTarihindenSonraOrtayaCikanOlaylariDegerlendirme: createCalismaSchema(
    "BilancoTarihindenSonraOrtayaCikanOlaylariDegerlendirme",
    "Bilanço Tarihinden Sonra Ortaya Çıkan Olaylar Değerlendirme Belgesi"
  ),
  MusteriIsletmeYonetimiIleYapilanGorusme: createGroupedCalismaSchema(
    "MusteriIsletmeYonetimiIleYapilanGorusme",
    "Müşteri İşletme Yönetimi ile Yapılan Görüşme Belgesi"
  ),
  MusteriIsletmePersoneliIleYapilanGorusme: createCalismaSchema(
    "MusteriIsletmePersoneliIleYapilanGorusme",
    "Müşteri İşletme Personeli ile Yapılan Görüşme Belgesi"
  ),
  UygulananMuhasebePolitikalarininTespiti: createUcluSchema(
    "UygulananMuhasebePolitikalarininTespiti",
    "Uygulanan Muhasebe Politikalarının Tespiti"
  ),
  IliskiliTarafInceleme: createCalismaSchema(
    "IliskiliTarafInceleme",
    "İlişkili Taraf İncelemeleri Kontrol Belgesi"
  ),
  KullanilanTahminlereIliskinDegerlendirme: createCalismaSchema(
    "KullanilanTahminlereIliskinDegerlendirme",
    "Kullanılan Tahminlere İlişkin Değerlendirme Belgesi"
  ),
  SatisTahsilatKontrol: createUcluSchema("SatisTahsilatKontrol", "Satış Tahsilat Kontrol"),
  SatinAlmaOdemeKontrol: createUcluSchema("SatinAlmaOdemeKontrol", "Satın Alma ve Ödemeler Kontrol"),
  TransferFiyatlamasiOrtuluKazanc: createGroupedCalismaSchema(
    "TransferFiyatlamasiOrtuluKazanc",
    "Transfer Fiyatlaması Ve Örtülü Kazanç Kontrol Belgesi"
  ),
  SayimVeTespitDegerlendirme: {
    controller: "SayimVeTespitDegerlendirme",
    title: "Sayım ve Tespit Değerlendirme Belgesi",
    fields: [
      { key: "detayKodu", label: "Detay Kodu / Konu", type: "text" },
      { key: "islem", label: "İşlem", type: "multiline", required: true },
      { key: "tespit", label: "Tespit", type: "multiline" },
    ],
  },
  IhmalEdilenDuzeltme: createUcluSchema(
    "IhmalEdilenDuzeltme",
    "İhmal Edilen Düzeltmeler Değerlendirme Belgesi"
  ),
  GercegeUygunDegerHesaplamalariDegerlendirme: createCalismaSchema(
    "GercegeUygunDegerHesaplamalariDegerlendirme",
    "Gerçeğe Uygun Değer Hesaplamaları Değerlendirme Belgesi"
  ),
  HabersizIsletmeZiyareti: createTekliSchema(
    "HabersizIsletmeZiyareti",
    "Habersiz İşletme Ziyareti Denetim Belgesi"
  ),
  RisklereKarsiUygulananDenetimProsedurleri: createCalismaSchema(
    "RisklereKarsiUygulananDenetimProsedurleri",
    "Risklere Karşı Uygulanan Denetim Prosedürleri"
  ),
  MuhasebeHatalariVeHileKanitlariDegerlendirme: createCalismaSchema(
    "MuhasebeHatalariVeHileKanitlariDegerlendirme",
    "Muhasebe Hataları ve Hile Kanıtları Değerlendirme Belgesi"
  ),
  DenetimKanitlariDegerlendirme: createGroupedTekliSchema(
    "DenetimKanitlariDegerlendirme",
    "Denetim Kanıtları Değerlendirme Belgesi"
  ),
  TespitEdilenHususlarinYonetimeBildirimi: createTekliSchema(
    "TespitEdilenHususlarinYonetimeBildirimi",
    "Tespit Edilen Hususların Yönetime Bildirim Belgesi"
  ),
  YonetimKuruluFaaliyetRaporuDegerlendirme: createCalismaSchema(
    "YonetimKuruluFaaliyetRaporuDegerlendirme",
    "Yönetim Kurulu Faaliyet Raporu Değerlendirme Belgesi"
  ),
  YevmiyeKayitlariKontrol: createCalismaSchema(
    "YevmiyeKayitlariKontrol",
    "Yevmiye Kayıtları Kontrol Belgesi"
  ),
  YonetimTavsiyeMektubu: createEditorSchema("YonetimTavsiyeMektubu", "Yönetim Tavsiye Mektubu"),

  HileCalismaKagitlari: {
    controller: "HileCalismaKagitlari",
    title: "Muhasebe Hataları ve Hileye İlişkin Örneklem Çalışma Kağıdı",
    filterBy: { field: "formUrl", valueFrom: "hileSlug" },
    extraPayloadBuilder: (opts) => ({
      formUrl: extractHileSlug(opts.formUrl),
    }),
    fields: [
      { key: "formUrl", label: "Form URL Anahtarı", type: "text", includeInUpdate: false },
      { key: "islem", label: "İşlem / Prosedür Maddesi", type: "multiline", required: true },
    ],
  },

  // --------- Maddi Doğrulama (CD-06) ---------
  UygulananDenetimProsedurleri: {
    controller: "UygulananDenetimProsedurleri",
    title: "Maddi Doğrulama — Uygulanan Denetim Prosedürleri",
    queryParamsBuilder: (opts) => ({
      dipnotAdi: opts.parentName || undefined,
      tfrsmi: opts.denetimTuru ? opts.denetimTuru === "Tfrs" : undefined,
    }),
    extraPayloadBuilder: (opts) => ({
      dipnotAdi: opts.parentName || "",
      tfrsmi: opts.denetimTuru !== "Bobi",
    }),
    fields: [
      { key: "kategori", label: "Kategori", type: "text" },
      { key: "konu", label: "Konu / Prosedür", type: "multiline", required: true },
      { key: "aciklama", label: "Açıklama", type: "multiline" },
    ],
  },
  UygulananDenetimTeknikleri: {
    controller: "UygulananDenetimTeknikleri",
    title: "Maddi Doğrulama — Uygulanan Denetim Teknikleri",
    fields: [
      { key: "dipnotNo", label: "Dipnot No", type: "text", required: true },
      { key: "baslik", label: "Uygulanan Teknik Başlığı", type: "multiline", required: true },
    ],
  },

  // --------- Rapor, Genel Kurul ve İzleme (CD-07, CD-08, CD-09) ---------
  FaaliyetRaporunaIliskinBagimsizDenetciRaporu: createEditorTarihliSchema(
    "FaaliyetRaporunaIliskinBagimsizDenetciRaporu",
    "Faaliyet Raporuna İlişkin Bağımsız Denetçi Raporu"
  ),
  GorevlendirmeBelgesi: createEditorSchema(
    "GorevlendirmeBelgesi",
    "Denetim Raporunun Görüşüldüğü Müşteri Genel Kurul Toplantısı Görevlendirme Belgesi"
  ),
  GenelKurulToplantiBilgileri: {
    controller: "GenelKurulToplantiBilgileri",
    preserveOnUpdate: ["gorevlendirilenSorumluDenetciId"],
    title: "Genel Kurul Toplantı Bilgileri",
    defaultsOnCreate: { gorevlendirilenSorumluDenetciId: 0 },
    fields: [
      { key: "toplantiTarihi", label: "Toplantı Tarihi", type: "date", requiredOnUpdate: true },
      { key: "toplantiSaati", label: "Toplantı Saati", type: "text" },
      { key: "toplantiYeri", label: "Toplantı Yeri", type: "text" },
      { key: "toplantiAmaci", label: "Toplantı Amacı", type: "multiline", required: true },
    ],
  },
  GenelKurulToplantidaGorusulenHususlar: {
    controller: "GenelKurulToplantidaGorusulenHususlar",
    title: "Genel Kurul Toplantısında Görüşülen Hususlar",
    fields: [
      { key: "aciklamaIstenenHususlar", label: "Açıklama İstenen Hususlar", type: "multiline", required: true },
      { key: "aciklamaTalepEdenler", label: "Açıklama Talep Edenler", type: "text" },
      { key: "aciklamalar", label: "Açıklamalar", type: "multiline" },
    ],
  },
  DenetimCalismasiIzleme: createCalismaSchema(
    "DenetimCalismasiIzleme",
    "Denetim Dosyası İzleme Raporu"
  ),
  DenetimCalismasiIzlemeSonuc: createEditorSchema(
    "DenetimCalismasiIzlemeSonuc",
    "Denetim Dosyası İzleme Sonuç Bildirimi"
  ),

  // --------- Sürdürülebilirlik (CD-12) ---------
  SurdurulebilirlikGenelBilgiler: createCalismaSchema(
    "SurdurulebilirlikGenelBilgiler",
    "Sürdürülebilirlik — Genel Bilgiler"
  ),
  SurdurulebilirlikCevreselEtkiler: createCalismaSchema(
    "SurdurulebilirlikCevreselEtkiler",
    "Sürdürülebilirlik — Çevresel Etkiler"
  ),
  SurdurulebilirlikSosyalSorumluluk: createCalismaSchema(
    "SurdurulebilirlikSosyalSorumluluk",
    "Sürdürülebilirlik — Sosyal Sorumluluk"
  ),
  SurdurulebilirlikKurumsalYonetisim: createCalismaSchema(
    "SurdurulebilirlikKurumsalYonetisim",
    "Sürdürülebilirlik — Kurumsal Yönetişim"
  ),
  SurdurulebilirlikEkBilgiler: createCalismaSchema(
    "SurdurulebilirlikEkBilgiler",
    "Sürdürülebilirlik — Ek Bilgiler"
  ),

  // --------- KYS Standart Şablonları (CD-13) ---------
  KysBelgeler: {
    controller: "KysBelgeler",
    title: "KYS Standart Belgesi",
    backend: "kysBelgeler",
    fields: KYS_BELGELER_FIELDS,
  },
  KysBelgeLerUcSutunlu: {
    controller: "KysBelgeLerUcSutunlu",
    title: "KYS 3 Sütunlu Standart Belge",
    backend: "kysUcSutunlu",
    fields: KYS_UC_SUTUNLU_FIELDS,
  },
  KysBelgelerEditorText: {
    controller: "KysBelgelerEditorText",
    title: "KYS Standart Editör Metni",
    backend: "kysEditorText",
    fields: EDITOR_FIELDS,
  },
  KysRiskMatrisi: {
    controller: "KysRiskMatrisi",
    title: "KYS Standart Risk Matrisi",
    backend: "kysRiskMatrisi",
    fields: [
      { key: "kategoriKodu", label: "Kategori Kodu", type: "text", includeInUpdate: false },
      { key: "baslik", label: "Başlık", type: "text", required: true },
      { key: "matrisJson", label: "Matris JSON", type: "multiline", required: true },
    ],
  },
};

const KYS_UC_SUTUNLU_FORM_KODLARI = new Set([
  "KysDenetimKaliteGozdenGecirme",
  "KysUzmanCalismalarininKullanilmasi",
]);

const KYS_EDITOR_TEXT_FORM_KODLARI = new Set([
  "KysBilgiVeIletisimKulturDegerlendirmesi",
  "KysDisUzmanKontrolListesi",
  "KysGorusFarkliliklarininCozumu",
  "KysBulgularKaydi",
  "KysDenetiminGozdenGecirilmesiFormu",
  "KysEksiklikDegerlendirme",
  "KysIzlemeVeDuzeltmeSureciRehberi",
  "KysSistemDegerlendirmesi",
  "KysAdayGorusmeKontrolListesi",
  "KysEgitimVeGelisimKayitlari",
  "KysIdariCalisanPerformansi",
  "KysIsTanimlari",
  "KysProfesyonelCalisanPerformansi",
  "KysTeknolojiSatinAlmaTalepFormu",
  "KysYeniCalisanOryantasyonKontrolListesi",
  "KysYeniHizmetSaglayiciTalepFormu",
  "KysMusteriBirakmaFormu",
  "KysMusteriBirakmaMektubu",
  "KysMusteriSikayetKaydi",
]);

const KYS_BELGELER_ALIAS_MAP: Record<string, string> = {
  KysEtikHukumlerPolitikasi: "EtikHukumlerPolitikaBeyani",
  KysYillikBagimsizlikTaahhudu: "YillikBagimsizlikTaahhudu",
};

const COMPANY_OR_CALC_REASON_MAP: Record<string, string> = {
  SirketYonetimKadrosu: "Şirket bilgisi ekranı (standart şablon içermez)",
  Subeler: "Şirket bilgisi ekranı (standart şablon içermez)",
  Hissedarlar: "Şirket bilgisi ekranı (standart şablon içermez)",
  IliskiliTaraflar: "Şirket bilgisi ekranı (standart şablon içermez)",
  MusteriTanimaStatikBilgiler: "Şirket bazlı dinamik bilgi ekranı",
  MusteriTanimaSayisalBilgiler: "Şirket bazlı dinamik bilgi ekranı",
  TeklifHesaplama: "Teklif hesaplama ekranı",
  MaddiDogrulukGorevAtamalari: "Denetim ekibi atamasına bağlı şirket ekranı",
  FinansalTabloKalemlerindeDegisim: "Finansal tablo verisinden otomatik hesaplanır",
  OnemlilikVeOrneklem: "Mizan verisinden hesaplanır",
  OnemlilikSeviyesiKayitlari: "Mizan verisinden hesaplanır",
  FisIslemSayilari: "Yevmiye/e-defter verisinden hesaplanır",
  FisBuyukluguAnalizi: "Yevmiye/e-defter verisinden hesaplanır",
  Orneklem: "Yevmiye verisinden hesaplanır",
  DonusumMizan: "Dönüşüm mizanından hesaplanır",
  OzetDonusumMizan: "Dönüşüm mizanından hesaplanır",
  VukMizanDonusumMizanKarsilastirmasi: "Mizan karşılaştırmasından üretilir",
  FinansalTabloKayitlari: "Mizan verisinden üretilir",
  FinansalTabloOzkaynakKayitlari: "Mizan verisinden üretilir",
  GecmisDonemDonusumDuzeltmeBelgesi: "Fiş verisinden üretilir",
  OncekiDonemDonusumDuzeltmeBelgesi: "Fiş verisinden üretilir",
  CariDonemDonusumDuzeltmeBelgesi: "Fiş verisinden üretilir",
  KarsilastirmaliAnaliz: "Finansal tablolardan hesaplanır",
  DikeyAnaliz: "Finansal tablolardan hesaplanır",
  OranAnaliziTespitBelgesi: "Finansal tablolardan hesaplanır",
  BilancoDegerlendirmeBelgesi: "Finansal tablolardan hesaplanır",
  GelirDegerlendirmeBelgesi: "Finansal tablolardan hesaplanır",
  MutabakatKontrolKayitlari: "Şirket mizan/mutabakat kayıtlarından üretilir",
  AmortismanHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  CekSenetReeskontHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  DavaKarsiliklariHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  KidemTazminatiBobiHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  KidemTazminatiTfrsHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  KrediHesaplanmis: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  Yaslandirma: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  BeklenenKrediZarari: "Yeniden hesaplama ekranı (şirket verisi gerektirir)",
  MaddiVeMaddiOlmayanVarliklarEnflasyonDuzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  StoklarEnflasyonDuzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  DigerVarlikVeKaynaklarEnflasyonDuzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  ProjeInsaatEnflasyonDuzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  GelirGiderEnflasyonDüzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  EnflasyonDuzeltmesi: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  ReelOlmayanFinansmanMaliyeti: "Enflasyon düzeltmesi (şirket verisi gerektirir)",
  mbVukEnflasyonIptalFisleri: "VUK enflasyon iptal fişi ekranı",
  BagimsizDenetciRaporu: "Şirket bağımsız denetçi raporu oluşturucu",
  KysYeniMusteriFormu: "Müşteri bazlı KYS yeni müşteri formu",
  InvoiceYevmiyeMatch: "Fatura / yevmiye eşleştirme verisi",
};

export function extractHileSlug(formUrl?: string | null): string {
  if (!formUrl) return "";
  const cleaned = String(formUrl).trim().replace(/\/+$/, "");
  const segments = cleaned.split("/").filter(Boolean);
  return segments[segments.length - 1] || "";
}

function normalizeTr(value?: string | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveStandartTargets(
  formKodu?: string | null,
  formUrl?: string | null,
  title?: string | null,
  options?: { parentName?: string; denetimTuru?: string }
): StandartResolution {
  const kod = (formKodu || "").trim();
  const url = (formUrl || "").trim();
  const belgeAdi = (title || "").trim();

  // 1. Maddi Doğrulama yaprakları (FormKodu ve FormUrl boş olabilir)
  const normTitle = normalizeTr(belgeAdi);
  if (normTitle === "uygulanan denetim prosedurleri") {
    const schema = STANDART_CONTROLLER_SCHEMAS.UygulananDenetimProsedurleri;
    const ctxOpts = { ...options, formKodu: kod, formUrl: url, title: belgeAdi };
    return {
      editable: true,
      targets: [
        {
          id: "UygulananDenetimProsedurleri",
          title: options?.parentName
            ? `${schema.title} (${options.parentName})`
            : schema.title,
          controller: schema.controller,
          schema,
          queryParams: schema.queryParamsBuilder?.(ctxOpts),
          extraCreatePayload: schema.extraPayloadBuilder?.(ctxOpts),
        },
      ],
    };
  }
  if (normTitle === "uygulanan denetim teknikleri") {
    const schema = STANDART_CONTROLLER_SCHEMAS.UygulananDenetimTeknikleri;
    return {
      editable: true,
      targets: [
        {
          id: "UygulananDenetimTeknikleri",
          title: options?.parentName
            ? `${schema.title} (${options.parentName})`
            : schema.title,
          controller: schema.controller,
          schema,
        },
      ],
    };
  }

  // 2. Hile ve Usulsüzlük örneklem sayfaları
  if (url.startsWith("/DenetimKanitlari/HileVeUsulsuzluk/MuhasebeHatalariVeHile/")) {
    const slug = extractHileSlug(url);
    const schema = STANDART_CONTROLLER_SCHEMAS.HileCalismaKagitlari;
    return {
      editable: true,
      targets: [
        {
          id: `HileCalismaKagitlari:${slug}`,
          title: belgeAdi || schema.title,
          controller: schema.controller,
          schema,
          extraCreatePayload: { formUrl: slug },
          clientFilterField: "formUrl",
          clientFilterValue: slug,
        },
      ],
    };
  }

  // 3. KYS belgeleri
  if (url.startsWith("/Kys") || kod.startsWith("Kys")) {
    if (kod === "KysRiskMatrisi") {
      const schema = STANDART_CONTROLLER_SCHEMAS.KysRiskMatrisi;
      return {
        editable: true,
        targets: [
          {
            id: "KysRiskMatrisi",
            title: belgeAdi || schema.title,
            controller: schema.controller,
            schema,
          },
        ],
      };
    }

    if (kod === "KysYeniMusteriFormu") {
      return {
        editable: false,
        reason: COMPANY_OR_CALC_REASON_MAP[kod],
        targets: [],
      };
    }

    const mappedKod = KYS_BELGELER_ALIAS_MAP[kod] || kod;
    if (KYS_UC_SUTUNLU_FORM_KODLARI.has(kod) || KYS_UC_SUTUNLU_FORM_KODLARI.has(mappedKod)) {
      const schema = STANDART_CONTROLLER_SCHEMAS.KysBelgeLerUcSutunlu;
      return {
        editable: true,
        targets: [
          {
            id: `KysBelgeLerUcSutunlu:${kod}`,
            title: belgeAdi || schema.title,
            controller: schema.controller,
            schema,
            queryParams: { formKodu: kod },
            extraCreatePayload: { formKodu: kod, belgeAdi },
          },
        ],
      };
    }

    if (KYS_EDITOR_TEXT_FORM_KODLARI.has(kod)) {
      const schema = STANDART_CONTROLLER_SCHEMAS.KysBelgelerEditorText;
      return {
        editable: true,
        targets: [
          {
            id: `KysBelgelerEditorText:${kod}`,
            title: belgeAdi || schema.title,
            controller: schema.controller,
            schema,
            queryParams: { formKodu: kod },
            extraCreatePayload: { formKodu: kod },
          },
        ],
      };
    }

    if (kod) {
      const schema = STANDART_CONTROLLER_SCHEMAS.KysBelgeler;
      return {
        editable: true,
        targets: [
          {
            id: `KysBelgeler:${mappedKod}`,
            title: belgeAdi || schema.title,
            controller: schema.controller,
            schema,
            queryParams: { formKodu: mappedKod },
            extraCreatePayload: { formKodu: mappedKod, belgeAdi },
          },
        ],
      };
    }
  }

  // 4. Tekil veya tire ile ayrılmış çoklu Çalışma Kağıdı FormKodları
  if (kod) {
    const parts = kod
      .split("-")
      .map((x) => x.trim())
      .filter(Boolean);

    const editableTargets: StandartTargetDescriptor[] = [];
    const nonEditableReasons: string[] = [];

    for (const part of parts) {
      const schema = STANDART_CONTROLLER_SCHEMAS[part];
      if (schema) {
        const ctxOpts = { ...options, formKodu: kod, formUrl: url, title: belgeAdi };
        editableTargets.push({
          id: part,
          title: schema.title,
          controller: schema.controller,
          schema,
          queryParams: schema.queryParamsBuilder?.(ctxOpts),
          extraCreatePayload: schema.extraPayloadBuilder?.(ctxOpts),
        });
      } else if (COMPANY_OR_CALC_REASON_MAP[part]) {
        nonEditableReasons.push(COMPANY_OR_CALC_REASON_MAP[part]);
      }
    }

    if (editableTargets.length > 0) {
      return { editable: true, targets: editableTargets };
    }

    if (nonEditableReasons.length > 0) {
      return {
        editable: false,
        reason: nonEditableReasons[0],
        targets: [],
      };
    }

    // Sürekli Dosya (SD-01) ve Müşteri Belgeleri (CD-02) gibi küçük harf slug yükleme belgeleri
    if (!url && /^[a-z0-9]+$/.test(kod)) {
      return {
        editable: false,
        reason: "Arşiv / müşteri dosya yükleme belgesi (standart şablon yok)",
        targets: [],
      };
    }
  }

  if (url === "/Sozlesme/DenetimKadrosuAtama") {
    return {
      editable: false,
      reason: "Şirket denetim ekibi atama ekranı",
      targets: [],
    };
  }

  return {
    editable: false,
    reason: kod || url
      ? "Standart şablonu bulunmayan özel veya hesaplama ekranı"
      : "Klasör / grup başlığı",
    targets: [],
  };
}
