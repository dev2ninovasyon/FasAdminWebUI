import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function loadTsModule(relPath, customMocks = {}) {
  const fullPath = path.resolve(repoRoot, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (customMocks[spec]) return customMocks[spec];
    if (spec.startsWith(".")) {
      const candidate = path.resolve(path.dirname(fullPath), `${spec}.ts`);
      if (fs.existsSync(candidate)) {
        return loadTsModule(path.relative(repoRoot, candidate), customMocks);
      }
    }
    return require(spec);
  };
  const fn = new vm.Script(`(function(exports, require, module) { ${outputText}\n})`, {
    filename: fullPath,
  }).runInThisContext();
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

const {
  extractHileSlug,
  resolveStandartTargets,
  STANDART_CONTROLLER_SCHEMAS,
} = loadTsModule("src/data/standartCalismaKagitlariRegistry.ts");
const { flattenMethodologyTree } = loadTsModule("src/data/standartMetodolojiHelpers.ts");

test("klasik tekil, gruplu ve editor calisma kagitlarini standart duzenlenebilir cozer", () => {
  const cases = [
    ["IsletmeTanimaBelgesi", "/Musteri/IsletmeTanima", "İşletmeyi Tanıma Belgesi"],
    ["DenetimPlani", "/PlanVeProgram/DenetimPlani", "Genel Bağımsız Denetim Planı"],
    ["TeklifMektubu", "/Musteri/TeklifMektubu", "Bağımsız Denetim Hizmeti Teklif Mektubu"],
    ["DenetimSozlesmesi", "/Sozlesme/BagimsizDenetimSozlesmesi", "Bağımsız Denetim Sözleşmesi"],
    ["DenetimProgrami", "/PlanVeProgram/DenetimProgrami", "Denetim Programı"],
    ["FinansalTablolarDenetimRiskiBelirleme", "/PlanVeProgram/FinansalTablolarDenetimRiskiBelirleme", "FT Risk"],
    ["SurdurulebilirlikGenelBilgiler", "/Surdurulebilirlik/SurdurulebilirlikGenelBilgiler", "Genel Bilgiler"],
  ];

  for (const [kod, url, baslik] of cases) {
    const res = resolveStandartTargets(kod, url, baslik);
    assert.equal(res.editable, true, `${kod} düzenlenebilir olmalı`);
    assert.equal(res.targets.length, 1);
    assert.equal(res.targets[0].controller, kod);
    assert.ok(STANDART_CONTROLLER_SCHEMAS[kod]);
  }
});

test("tire ile ayrilan birlesik form kodlarini alt hedeflere ayirir", () => {
  const res = resolveStandartTargets(
    "IcKontrolDegerlemeUnsur-IcKontrolDegerlemeAnket-IcKontrolDegerlemeTeknik",
    "/PlanVeProgram/IcKontrolDegerlendirme",
    "İç Kontrol Değerlendirme"
  );
  assert.equal(res.editable, true);
  assert.deepEqual(
    res.targets.map((t) => t.controller),
    ["IcKontrolDegerlemeUnsur", "IcKontrolDegerlemeAnket", "IcKontrolDegerlemeTeknik"]
  );

  const satisRes = resolveStandartTargets(
    "SatisTahsilatKontrol-InvoiceYevmiyeMatch",
    "/DenetimKanitlari/DigerKanitlar/SatisTahsilatKontrol",
    "Satış Tahsilat Kontrol"
  );
  assert.equal(satisRes.editable, true);
  assert.deepEqual(satisRes.targets.map((t) => t.controller), ["SatisTahsilatKontrol"]);
});

test("hile ve maddi dogrulama yapraklarini filtreli standart hedeflere cozer", () => {
  const hileUrl = "/DenetimKanitlari/HileVeUsulsuzluk/MuhasebeHatalariVeHile/TicariAlacaklar";
  assert.equal(extractHileSlug(hileUrl), "TicariAlacaklar");
  const hileRes = resolveStandartTargets("05-01/07-01", hileUrl, "Ticari Alacaklar");
  assert.equal(hileRes.editable, true);
  assert.equal(hileRes.targets[0].controller, "HileCalismaKagitlari");
  assert.equal(hileRes.targets[0].clientFilterField, "formUrl");
  assert.equal(hileRes.targets[0].clientFilterValue, "TicariAlacaklar");
  assert.deepEqual(hileRes.targets[0].extraCreatePayload, { formUrl: "TicariAlacaklar" });

  const mdProc = resolveStandartTargets(null, null, "Uygulanan Denetim Prosedürleri", {
    parentName: "Ticari Alacaklar",
    denetimTuru: "Tfrs",
  });
  assert.equal(mdProc.editable, true);
  assert.equal(mdProc.targets[0].controller, "UygulananDenetimProsedurleri");
  assert.deepEqual(mdProc.targets[0].queryParams, {
    dipnotAdi: "Ticari Alacaklar",
    tfrsmi: true,
  });

  const mdTek = resolveStandartTargets(null, null, "Uygulanan Denetim Teknikleri");
  assert.equal(mdTek.editable, true);
  assert.equal(mdTek.targets[0].controller, "UygulananDenetimTeknikleri");
});

test("KYS belgelerini ve hesaplama ekranlarini dogru ayirir", () => {
  const kysPolitika = resolveStandartTargets(
    "KysEtikHukumlerPolitikasi",
    "/Kys/EtikHukumler/PolitikaBeyani",
    "Etik Hükümler Politikası"
  );
  assert.equal(kysPolitika.editable, true);
  assert.equal(kysPolitika.targets[0].controller, "KysBelgeler");
  assert.deepEqual(kysPolitika.targets[0].queryParams, {
    formKodu: "EtikHukumlerPolitikaBeyani",
  });

  const kysUc = resolveStandartTargets(
    "KysUzmanCalismalarininKullanilmasi",
    "/Kys/DenetiminYurutulmesi/UzmanCalismalarininKullanilmasi",
    "Uzman Çalışmalarının Kullanılması"
  );
  assert.equal(kysUc.editable, true);
  assert.equal(kysUc.targets[0].controller, "KysBelgeLerUcSutunlu");

  const kysEditor = resolveStandartTargets(
    "KysBilgiVeIletisimKulturDegerlendirmesi",
    "/Kys/BilgiVeIletisim/KulturDegerlendirmesi",
    "Kültür Değerlendirmesi"
  );
  assert.equal(kysEditor.editable, true);
  assert.equal(kysEditor.targets[0].controller, "KysBelgelerEditorText");

  const calc = resolveStandartTargets(
    "AmortismanHesaplanmis",
    "/Hesaplamalar/Amortisman",
    "Amortisman"
  );
  assert.equal(calc.editable, false);

  const arsivDoc = resolveStandartTargets("esassozlesme", "", "Esas Sözleşme");
  assert.equal(arsivDoc.editable, false);
});

test("flattenMethodologyTree yalniz denetimkanitlari degil tum modulleri listeler ve onlyEditable filtreler", () => {
  const tree = [
    {
      id: 1,
      name: "MÜŞTERİ TANIMA, TEKLİF VE SÖZLEŞME BELGELERİ",
      children: [
        { id: 2, name: "Şirket Yönetim Kadrosu", code: "SirketYonetimKadrosu" },
        { id: 3, name: "İşletmeyi Tanıma Belgesi", code: "IsletmeTanimaBelgesi" },
      ],
    },
    {
      id: 10,
      name: "DENETİM PLAN VE PROGRAMI BELGELERİ",
      children: [{ id: 11, name: "Denetim Programı", code: "DenetimProgrami" }],
    },
    {
      id: 20,
      name: "KALİTE YÖNETİM SİSTEMİ (KYS)",
      children: [
        {
          id: 21,
          name: "Belgelendirme Politikası Beyanı",
          code: "KysBelgelendirmePolitikasi",
          url: "/Kys/Belgelendirme/BelgelendirmePolitikasi",
        },
      ],
    },
  ];

  const all = flattenMethodologyTree(tree, "Tfrs", new Set(), "", "ALL", false);
  assert.equal(all.length, 7);
  assert.ok(all.some((r) => r.name === "İşletmeyi Tanıma Belgesi" && r.resolution.editable));
  assert.ok(all.some((r) => r.name === "Denetim Programı" && r.resolution.editable));
  assert.ok(all.some((r) => r.name === "Belgelendirme Politikası Beyanı" && r.resolution.editable));
  assert.ok(all.some((r) => r.name === "Şirket Yönetim Kadrosu" && !r.resolution.editable));

  const editableOnly = flattenMethodologyTree(tree, "Tfrs", new Set(), "", "ALL", true);
  assert.equal(editableOnly.some((r) => r.name === "Şirket Yönetim Kadrosu"), false);
  assert.equal(editableOnly.some((r) => r.name === "İşletmeyi Tanıma Belgesi"), true);
});

test("createStandartCalismaKagidiVerisi denetciId/denetlenenId/yil alanlarini her zaman null zorlar", async () => {
  const apiCalls = [];
  const standartApi = loadTsModule(
    "src/api/StandartCalismaKagitlari/StandartCalismaKagitlariApi.ts",
    {
      "@/api/apiBase": {
        apiFetch: async (pathUrl, opts) => {
          apiCalls.push({ pathUrl, opts });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        },
      },
    }
  );

  await standartApi.createStandartCalismaKagidiVerisi("DenetimPlani", {
    islem: "Test Standart Madde",
    denetciId: 99,
    denetlenenId: 43,
    yil: 2024,
  });

  assert.equal(apiCalls.length, 1);
  assert.equal(apiCalls[0].pathUrl, "/DenetimPlani");
  assert.equal(apiCalls[0].opts.method, "POST");
  const body = JSON.parse(apiCalls[0].opts.body);
  assert.equal(body.denetciId, null);
  assert.equal(body.denetlenenId, null);
  assert.equal(body.yil, null);
  assert.equal(body.standartmi, true);
  assert.equal(body.islem, "Test Standart Madde");
});
