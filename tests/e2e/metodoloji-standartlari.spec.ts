import { expect, test, type Locator, type Page } from "@playwright/test";

const methodologyPath = "/StandartCalismaKagitlari/BagimsizDenetimMetodolojisi";
const editorPath = "/StandartCalismaKagitlari/Duzenle";
const reference = "03.03--01";
const gridCell = (grid: Locator, row: number, column: number) =>
  grid.locator(".ht_master .htCore > tbody[role=rowgroup] tr").nth(row).locator("td").nth(column);

async function editGridCell(page: Page, grid: Locator, row: number, column: number, value: string) {
  const cell = gridCell(grid, row, column);
  await cell.scrollIntoViewIfNeeded();
  await cell.dblclick();
  const editor = page.locator("textarea.handsontableInput:focus");
  const isDropdown = (await editor.getAttribute("role")) === "combobox";
  if (isDropdown) {
    await editor.fill("");
    await editor.pressSequentially(value);
  } else {
    await editor.fill(value);
  }
  await editor.press("Enter");
  await expect(cell).toContainText(value);
}
const catalog = [{
  ref: reference,
  name: "İç Kontrol Eksiklikleri",
  moduleCode: "03", menu: "Denetim Kanıtları", altMenuCode: "03.03", altMenu: "İç Kontrol",
  legacyRoutes: [{ href: "/PlanVeProgram/DenetimProgrami" }],
  fields: [
    { alanKod: "SEC", etiket: "Raporlama Çerçevesi", tip: "Tekli Seçim (Liste)", secenekler: "TFRS; BOBİ FRS" },
    { alanKod: "DATE", etiket: "Rapor Tarihi", tip: "Tarih" },
    { alanKod: "FILE", etiket: "Destekleyici Dosya", tip: "Dosya Yükleme" },
  ],
  prosedurler: [{
    refNo: "P01", soru: "Kontrol eksikliklerini değerlendir.", risk: "Yüksek",
    standartRef: "BDS 265", yonetimBeyani: "Tamlık", kgkAciklama: "Belgelendirme kontrolü",
  }],
  dogrulamaTablosu: {
    kolonlar: ["Ref", "Kalem", "Tutar", "Sıklık", "Değerlendirme", "Açıklama"],
    besinciSutun: "secim",
    besinciSutunSecenekleri: ["Önemli Eksiklik", "Diğer Eksiklik"],
    satirlar: [{ refNo: "D01", kalem: "Satışlar", kalemDuzenlenebilir: true, notDefault: "Katalog notu" }],
  },
}];

const admin = {
  token: "metodoloji-test-token", userId: 1, yetki: "FasAdmin",
  claims: ["FasAdmin"], rol: ["FasAdmin"], kullaniciAdi: "Test Admin",
  kurulumTamamlandi: true, turTamamlandi: true,
};

async function login(page: Page) {
  await page.goto("/");
  await page.getByLabel("Email").fill("admin@local.test");
  await page.getByLabel("Şifre").fill("test-password");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL("**/Anasayfa");
}

test("TDS standardını form, prosedür ve doğrulama değerleriyle kaydeder", async ({ page }) => {
  const initialTemplate = catalog[0];
  let stored = {
    id: 9,
    referansNo: reference,
    sablonJson: JSON.stringify(initialTemplate),
    formDataJson: '{"__eskiAlan__":"koru"}',
    denetciNotu: "",
    surum: 1,
    ozellestirildiMi: false,
  };
  let writeCount = 0;
  let resetCount = 0;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (path.endsWith("/Admin/Katalog")) return route.fulfill({ json: catalog });
    if (path.endsWith("/StandartListe")) {
      return route.fulfill({ json: [{ referansNo: reference, id: 9, surum: stored.surum, hasContent: stored.ozellestirildiMi }] });
    }
    if (path.endsWith("/StandartForm")) return route.fulfill({ json: stored });
    if (path.endsWith("/StandartKaydet")) {
      writeCount += 1;
      stored = { ...request.postDataJSON(), id: 9, surum: stored.surum + 1, ozellestirildiMi: true };
      return route.fulfill({ json: stored });
    }
    if (path.endsWith("/StandartSifirla")) {
      resetCount += 1;
      stored = {
        id: 9,
        referansNo: reference,
        sablonJson: JSON.stringify(initialTemplate),
        formDataJson: "{}",
        denetciNotu: "",
        surum: stored.surum + 1,
        ozellestirildiMi: false,
      };
      return route.fulfill({ json: stored });
    }
    return route.fulfill({ json: [] });
  });

  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(methodologyPath);
  await expect(page).toHaveTitle("Bağımsız Denetim Metodolojisi - FAS Denetim");
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Denetim Kanıtları/ })).toBeVisible();
  const initialRow = page.getByRole("row", { name: /İç Kontrol Eksiklikleri/ });
  await expect(page.getByRole("columnheader", { name: "Standart Durumu" })).toHaveCount(0);
  await expect(initialRow).toBeVisible();
  await page.getByRole("button", { name: "Tümünü Daralt" }).click();
  await expect(page.getByRole("row", { name: /İç Kontrol Eksiklikleri/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Tümünü Aç" }).click();
  await expect(page.getByRole("row", { name: /İç Kontrol Eksiklikleri/ })).toBeVisible();
  await page.getByRole("row", { name: /İç Kontrol Eksiklikleri/ }).getByRole("link", { name: "Düzenle", exact: true }).click();
  await page.waitForURL(`**${editorPath}?tdsRef=**`, { timeout: 45_000 });
  await expect(page).toHaveTitle("İç Kontrol Eksiklikleri - FAS Denetim");

  const formGrid = page.getByRole("region", { name: "Çalışma Kağıdı Form Tablosu" });
  const procedureGrid = page.getByRole("region", { name: "Denetim Prosedürleri" });
  const verificationGrid = page.getByRole("region", { name: "Doğrulama Tablosu" });
  await expect(formGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Destekleyici Dosya");
  await expect(procedureGrid.locator(".ht_master thead")).toContainText("Yönetim Beyanı");
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("BDS 265");
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Belgelendirme kontrolü");
  await expect(page.locator("[role=region] .ht_master")).toHaveCount(3);
  for (const width of [390, 850, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(formGrid).toBeVisible();
    if (width < 1024) {
      const holder = formGrid.locator(".ht_master .wtHolder");
      expect(await holder.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    }
  }
  const formTools = page.getByRole("heading", { name: "Çalışma Kağıdı Form Tablosu" }).locator("..");
  const formCard = formTools.locator("xpath=ancestor::div[contains(@class,'MuiCard-root')][1]");
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const beforeCardWidth = await formCard.evaluate((el) => el.getBoundingClientRect().width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await formTools.getByRole("button", { name: "Tam Ekran", exact: true }).click();
  await expect(formTools.getByRole("button", { name: "Tam Ekrandan Çık", exact: true })).toBeVisible();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const fsRect = await formCard.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(40, 200);
    return { width: r.width, left: r.left, coversSidebar: Boolean(hit && el.contains(hit)) };
  });
  expect(fsRect.width).toBeGreaterThanOrEqual(1400);
  expect(fsRect.left).toBeLessThanOrEqual(1);
  expect(fsRect.coversSidebar).toBe(true);

  await formTools.getByRole("button", { name: "Tam Ekrandan Çık", exact: true }).click();
  await expect(formTools.getByRole("button", { name: "Tam Ekran", exact: true })).toBeVisible();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const exitState = await formCard.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(40, 200);
    return { width: r.width, coversSidebar: Boolean(hit && el.contains(hit)) };
  });
  expect(Math.abs(exitState.width - beforeCardWidth)).toBeLessThanOrEqual(4);
  expect(exitState.coversSidebar).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await formTools.getByRole("button", { name: "Tam Ekran", exact: true }).click();
  await expect(formTools.getByRole("button", { name: "Tam Ekrandan Çık", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(formTools.getByRole("button", { name: "Tam Ekran", exact: true })).toBeVisible();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Standart Şablonu Kaydet" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "İlk KGK Şablonuna Sıfırla", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Yenile", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeDisabled();
  await editGridCell(page, formGrid, 0, 3, "BOBİ FRS");
  await editGridCell(page, formGrid, 1, 3, "2026-12-15");
  await editGridCell(page, formGrid, 0, 0, "Raporlama");
  await editGridCell(page, formGrid, 0, 1, "GK-01");
  await editGridCell(page, formGrid, 0, 2, "Uygulanan çerçeve");
  await editGridCell(page, formGrid, 0, 4, "Zorunlu");
  await editGridCell(page, formGrid, 0, 5, "Çerçeveyi doğrula");
  await formTools.getByRole("button", { name: "Satır Ekle" }).click();
  await editGridCell(page, formGrid, 3, 2, "Geçici özel alan");
  await gridCell(formGrid, 3, 2).click();
  await formTools.getByRole("button", { name: "Satırı Sil" }).click();
  await expect(formGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).not.toContainText("Geçici özel alan");
  await editGridCell(page, verificationGrid, 0, 1, "Satış kontrolleri");
  await editGridCell(page, verificationGrid, 0, 2, "1250,50");
  await expect(verificationGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("1.250,50");
  await editGridCell(page, verificationGrid, 0, 4, "Önemli Eksiklik");
  await expect(verificationGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Katalog notu");
  await editGridCell(page, verificationGrid, 0, 0, "D-01A");
  await editGridCell(page, verificationGrid, 0, 3, "2");
  await editGridCell(page, verificationGrid, 0, 5, "Standart doğrulama notu");
  await editGridCell(page, procedureGrid, 0, 0, "P-01A");
  await editGridCell(page, procedureGrid, 0, 1, "Orta");
  await editGridCell(page, procedureGrid, 0, 2, "BDS 330");
  await editGridCell(page, procedureGrid, 0, 3, "Doğruluk");
  await editGridCell(page, procedureGrid, 0, 4, "Güncel prosedür sorusu");
  await editGridCell(page, procedureGrid, 0, 5, "Eksik / Takip");
  await editGridCell(page, procedureGrid, 0, 6, "Ek kanıt iste");
  const procedureTools = page.getByRole("heading", { name: /^Detaylı Denetim Prosedürleri/ }).locator("..");
  await procedureTools.getByRole("button", { name: "Satır Ekle" }).click();
  await editGridCell(page, procedureGrid, 1, 4, "Ek prosedür sorusu");
  await expect(page.getByText("Denetçi Sonuç ve Değerlendirme Notu")).toHaveCount(0);

  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Standart şablon veritabanına kaydedildi.")).toBeVisible();
  expect(writeCount).toBe(1);
  expect(stored.referansNo).toBe(reference);
  expect(stored.denetciNotu).toBe("");
  expect(JSON.parse(stored.formDataJson)).toEqual({
    __eskiAlan__: "koru",
    SEC: "BOBİ FRS",
    DATE: "2026-12-15",
    "TBL:D01:KALEM": "Satış kontrolleri",
    "TBL:D01:C1": "1250,50",
    "TBL:D01:C2": "2",
    "TBL:D01:NOT": "Standart doğrulama notu",
    "TBL:D01:FARK": "Önemli Eksiklik",
    "PROC:P01:DURUM": "Eksik / Takip",
    "PROC:P01:TESPIT": "Ek kanıt iste",
  });
  const savedTemplate = JSON.parse(stored.sablonJson);
  expect(savedTemplate.fields[0]).toMatchObject({
    alanKod: "SEC",
    gorunenKod: "GK-01",
    bolum: "Raporlama",
    etiket: "Uygulanan çerçeve",
    zorunlu: "Zorunlu",
    kuralEngel: "Çerçeveyi doğrula",
  });
  expect(savedTemplate.dogrulamaTablosu.satirlar[0]).toMatchObject({
    refNo: "D01",
    gorunenRef: "D-01A",
    kalem: "Satış kontrolleri",
  });
  expect(savedTemplate.prosedurler[0]).toMatchObject({
    refNo: "P01",
    gorunenRef: "P-01A",
    risk: "Orta",
    standartRef: "BDS 330",
    yonetimBeyani: "Doğruluk",
    soru: "Güncel prosedür sorusu",
  });
  expect(savedTemplate.prosedurler[1]).toMatchObject({
    refNo: "EK-P1",
    soru: "Ek prosedür sorusu",
    ozel: true,
  });

  await page.reload();
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Ek kanıt iste");
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Ek prosedür sorusu");

  await page.getByRole("button", { name: "İlk KGK Şablonuna Sıfırla" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Vazgeç" }).click();
  await expect(dialog).toHaveCount(0);
  expect(resetCount).toBe(0);
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Ek prosedür sorusu");

  await page.getByRole("button", { name: "İlk KGK Şablonuna Sıfırla" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.getByText("İlk KGK şablonuna sıfırlandı.")).toBeVisible();
  expect(resetCount).toBe(1);
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Kontrol eksikliklerini değerlendir.");
  await expect(procedureGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).not.toContainText("Ek prosedür sorusu");

  await page.getByRole("link", { name: "Metodoloji Listesine Dön" }).click();
  const resetRow = page.getByRole("row", { name: /İç Kontrol Eksiklikleri/ });
  await expect(resetRow).toBeVisible();
});

test("klasik BOBİ standardını açar, kaydeder ve listeye döner", async ({ page }) => {
  let program = { id: 7, denetimProgram: "Planlama", calismaTakvimi: "2026-12-15", calismaSuresi: "1", gorevliId: 8 };
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (url.pathname.endsWith("/Admin/DenetimDosyaListe")) {
      const name = url.searchParams.get("bobimi") === "true" ? "BOBİ Denetim Programı" : "TFRS Denetim Programı";
      return route.fulfill({ json: [{ id: 1, name: "Plan ve Program", children: [
        { id: 2, name, code: "DenetimProgrami", url: "/PlanVeProgram/DenetimProgrami" },
        { id: 3, name: "Fiş Sayıları", code: "FisIslemSayilari" },
      ] }] });
    }
    if (url.pathname.endsWith("/DenetimProgrami/Standart")) return route.fulfill({ json: [program] });
    if (url.pathname.endsWith("/DenetimProgrami/7") && request.method() === "PUT") {
      program = { ...program, ...request.postDataJSON() };
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: [] });
  });

  await login(page);
  await page.goto(methodologyPath);
  await page.getByRole("button", { name: "BOBİ", exact: true }).click();
  await expect(page.getByText("Fiş Sayıları", { exact: true })).toHaveCount(0);
  await page.getByRole("row", { name: /BOBİ Denetim Programı/ }).getByRole("link", { name: "Düzenle", exact: true }).click();
  const programGrid = page.getByRole("region", { name: "Denetim Programı" });
  await expect(programGrid.locator(".ht_master thead")).toContainText("Çalışma Takvimi");
  await editGridCell(page, programGrid, 0, 0, "Güncel planlama");
  await editGridCell(page, programGrid, 0, 1, "2");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Standart kayıt güncellendi.")).toBeVisible();
  expect(program.denetimProgram).toBe("Güncel planlama");
  expect(program.calismaSuresi).toBe("2");
  expect(program.gorevliId).toBe(8);
  await page.getByRole("link", { name: "Metodoloji Listesine Dön" }).click();
  await expect(page.getByRole("row", { name: /BOBİ Denetim Programı/ })).toBeVisible();
});

test("hatalı kayıt yüklenirse TDS standart şablonunu kaydetmeye izin vermez", async ({ page }) => {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (path.endsWith("/Admin/Katalog")) return route.fulfill({ json: catalog });
    if (path.endsWith("/StandartForm")) {
      return route.fulfill({ json: { id: 5, referansNo: reference, formDataJson: "[]", denetciNotu: "" } });
    }
    return route.fulfill({ json: [] });
  });
  await login(page);
  await page.goto(`${editorPath}?tdsRef=${reference}`);
  await expect(page.getByText("Kayıtlı şablon geçerli bir form nesnesi içermiyor.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toHaveCount(0);
});

test("KYS şablonu bölümler ve üç sütunlu risk tablosuyla görüntülenir", async ({ page }) => {
  const matrix = (title: string, risk: string, action: string) => JSON.stringify({ rows: [{
    objective: { letter: "a", title },
    risks: [{ text: risk, actions: [{ text: action }] }],
  }] });
  const records = [
    { id: 11, baslik: "Üst Yönetim", standartMi: true, matrisJson: matrix("Kaliteye bağlılık", "Sorumluluk belirsizliği", "Rolleri tanımla") },
    { id: 12, baslik: "Etik Hükümler", standartMi: true, matrisJson: matrix("Bağımsızlık", "Çıkar çatışması", "Beyanları güncelle") },
  ];
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (path.endsWith("/KysRiskMatrisi")) return route.fulfill({ json: records });
    if (path.endsWith("/KysRiskMatrisi/12") && request.method() === "PUT") {
      Object.assign(records[1], request.postDataJSON());
      return route.fulfill({ json: records[1] });
    }
    return route.fulfill({ json: [] });
  });

  await login(page);
  await page.goto(`${editorPath}?kod=KysRiskMatrisi`);
  const first = page.getByRole("table", { name: "Üst Yönetim" });
  await expect(first.getByRole("columnheader")).toHaveText([
    "Kalite Hedefleri", "Kalite Riskleri", "Risklere Karşı Yapılacak İşler",
  ]);
  await expect(first.getByRole("row", { name: /Kaliteye bağlılık/ })).toContainText("Rolleri tanımla");
  await page.getByRole("tab", { name: "Etik Hükümler" }).click();
  await page.getByRole("table", { name: "Etik Hükümler" }).getByText("Beyanları güncelle", { exact: true }).dblclick();
  const action = page.getByRole("textbox", { name: "Riske karşı yapılacak iş 1" });
  await action.fill("Beyanları her yıl güncelle");
  await action.press("Enter");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("table", { name: "Etik Hükümler" })).toContainText("Beyanları her yıl güncelle");
});

test("kaydedilmemiş değişiklikle sayfadan ayrılırken uyarı verir", async ({ page }) => {
  let stored = {
    id: 9,
    referansNo: reference,
    sablonJson: JSON.stringify(catalog[0]),
    formDataJson: "{}",
    denetciNotu: "",
    surum: 1,
    ozellestirildiMi: false,
  };
  let writeCount = 0;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (path.endsWith("/Admin/Katalog")) return route.fulfill({ json: catalog });
    if (path.endsWith("/StandartListe")) {
      return route.fulfill({ json: [{ referansNo: reference, id: 9, surum: stored.surum, hasContent: stored.ozellestirildiMi }] });
    }
    if (path.endsWith("/StandartForm")) return route.fulfill({ json: stored });
    if (path.endsWith("/StandartKaydet")) {
      writeCount += 1;
      stored = { ...request.postDataJSON(), id: 9, surum: stored.surum + 1, ozellestirildiMi: true };
      return route.fulfill({ json: stored });
    }
    return route.fulfill({ json: [] });
  });

  await login(page);
  await page.goto(`${editorPath}?tdsRef=${reference}`);
  const formGrid = page.getByRole("region", { name: "Çalışma Kağıdı Form Tablosu" });
  await expect(formGrid).toBeVisible();

  await editGridCell(page, formGrid, 0, 2, "Değişen etiket");
  await page.getByRole("link", { name: "Metodoloji Listesine Dön" }).click();

  const dialog = page.getByRole("alertdialog").filter({ hasText: "Kaydedilmemiş Değişiklikler" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${editorPath}\\?tdsRef=${reference}`));

  await dialog.getByRole("button", { name: "Vazgeç" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`${editorPath}\\?tdsRef=${reference}`));
  await expect(formGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("Değişen etiket");

  await page.getByRole("link", { name: "Metodoloji Listesine Dön" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Kaydetmeden Çık" }).click();
  await page.waitForURL(`**${methodologyPath}**`);
  expect(writeCount).toBe(0);

  await page.goto(`${editorPath}?tdsRef=${reference}`);
  await expect(formGrid).toBeVisible();
  await editGridCell(page, formGrid, 0, 2, "Kaydedilip çıkılan etiket");
  await page.getByRole("link", { name: "Metodoloji Listesine Dön" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Kaydet ve Çık" }).click();
  await page.waitForURL(`**${methodologyPath}**`);
  expect(writeCount).toBe(1);
  expect(JSON.parse(stored.sablonJson).fields[0].etiket).toBe("Kaydedilip çıkılan etiket");
});

test("sürüm geçmişini görüntüler ve eski sürüme geri döner", async ({ page }) => {
  const v1Template = catalog[0];
  const v2Template = {
    ...catalog[0],
    fields: [
      { ...catalog[0].fields[0], etiket: "V2 Çerçeve Etiketi" },
      ...catalog[0].fields.slice(1),
    ],
  };
  const v3Template = {
    ...catalog[0],
    fields: [
      { ...catalog[0].fields[0], etiket: "V3 Güncel Etiketi" },
      ...catalog[0].fields.slice(1),
    ],
  };

  let stored = {
    id: 9,
    referansNo: reference,
    sablonJson: JSON.stringify(v3Template),
    formDataJson: "{}",
    denetciNotu: "",
    surum: 3,
    ozellestirildiMi: true,
  };

  const versions = [
    {
      id: 3,
      referansNo: reference,
      surum: 3,
      sablonJson: JSON.stringify(v3Template),
      formDataJson: "{}",
      denetciNotu: "",
      ozellestirildiMi: true,
      islemTuru: "Guncelleme",
      olusturanKullaniciAdi: "Admin B",
      olusturmaTarihi: "2026-12-31T12:00:00Z",
    },
    {
      id: 2,
      referansNo: reference,
      surum: 2,
      sablonJson: JSON.stringify(v2Template),
      formDataJson: '{"SEC":"TFRS"}',
      denetciNotu: "",
      ozellestirildiMi: true,
      islemTuru: "Guncelleme",
      degisiklikNotu: "V2 düzenlemesi",
      olusturanKullaniciAdi: "Admin A",
      olusturmaTarihi: "2026-12-30T10:00:00Z",
    },
    {
      id: 1,
      referansNo: reference,
      surum: 1,
      sablonJson: JSON.stringify(v1Template),
      formDataJson: "{}",
      denetciNotu: "",
      ozellestirildiMi: false,
      islemTuru: "Seed",
      olusturanKullaniciAdi: "KGK Varsayılan",
      olusturmaTarihi: "2026-12-29T08:00:00Z",
    },
  ];

  let restorePayload: Record<string, unknown> | null = null;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path.endsWith("/Auth/AdminLogin")) return route.fulfill({ json: admin });
    if (path.endsWith("/Admin/Katalog")) return route.fulfill({ json: catalog });
    if (path.endsWith("/StandartListe")) {
      return route.fulfill({ json: [{ referansNo: reference, id: 9, surum: stored.surum, hasContent: stored.ozellestirildiMi }] });
    }
    if (path.endsWith("/StandartForm")) return route.fulfill({ json: stored });
    if (path.endsWith("/StandartGecmis")) {
      return route.fulfill({
        json: versions.map(({ sablonJson: _s, formDataJson: _f, denetciNotu: _n, ...meta }) => ({
          ...meta,
          aktifMi: meta.surum === stored.surum,
        })),
      });
    }
    if (path.endsWith("/StandartGecmisDetay")) {
      const target = Number(url.searchParams.get("surum"));
      const found = versions.find((v) => v.surum === target);
      return found ? route.fulfill({ json: found }) : route.fulfill({ status: 404, json: { message: "Yok" } });
    }
    if (path.endsWith("/StandartSurumeDon")) {
      restorePayload = request.postDataJSON();
      const target = versions.find((v) => v.surum === restorePayload?.hedefSurum);
      stored = {
        id: 9,
        referansNo: reference,
        sablonJson: target!.sablonJson,
        formDataJson: target!.formDataJson,
        denetciNotu: target!.denetciNotu,
        surum: 4,
        ozellestirildiMi: target!.ozellestirildiMi,
      };
      return route.fulfill({ json: stored });
    }
    return route.fulfill({ json: [] });
  });

  await login(page);
  await page.goto(`${editorPath}?tdsRef=${reference}`);
  const formGrid = page.getByRole("region", { name: "Çalışma Kağıdı Form Tablosu" });
  await expect(formGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("V3 Güncel Etiketi");

  await page.getByRole("button", { name: "Sürüm Geçmişi" }).click();
  const dialog = page.getByRole("dialog", { name: new RegExp(`Sürüm Geçmişi — ${reference}`) });
  await expect(dialog).toBeVisible();
  const list = dialog.getByRole("list", { name: "Şablon sürümleri" });
  await expect(list).toContainText("v3");
  await expect(list).toContainText("Aktif");
  await expect(list).toContainText("v2");
  await expect(list).toContainText("v1");

  await list.getByRole("button", { name: /v2/ }).click();
  await expect(dialog).toContainText("Form alanı farklı: V2 Çerçeve Etiketi");
  await expect(dialog).toContainText("Varsayılan yanıt değeri farklı");

  await dialog.getByRole("button", { name: "Bu Sürüme Dön" }).click();
  const confirmDialog = page.getByRole("alertdialog").filter({ hasText: "Sürüme Geri Dön" });
  await expect(confirmDialog).toContainText("v2 içeriği geçmiş silinmeden v4 olarak");
  await confirmDialog.getByRole("button", { name: "Geri Yükle" }).click();

  await expect(page.getByText("v2 içeriği v4 olarak geri yüklendi.")).toBeVisible();
  expect(restorePayload).toEqual({ referansNo: reference, hedefSurum: 2 });
  await expect(formGrid.locator(".ht_master .htCore > tbody[role=rowgroup]")).toContainText("V2 Çerçeve Etiketi");
});
