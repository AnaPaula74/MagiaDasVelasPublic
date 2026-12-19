import { chromium } from "playwright";
import binary from "@sparticuz/chromium";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
assert.equal(process.env.NODE_ENV, "development");
assert(process.env.DEMO_PASSWORD);
const browser = await chromium.launch({
  executablePath: await binary.executablePath(),
  args: ["--disable-gpu", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({
  locale: "pt-BR",
  timezoneId: "America/Sao_Paulo",
});
page.setDefaultTimeout(6000);
page.on("console", (m) => {
  if (m.type() === "error") console.warn(m.text().slice(0, 90));
});
page.on("pageerror", (e) => console.warn(e.message));
page.on("response", (r) => {
  if (r.status() >= 400) console.warn(r.status(), new URL(r.url()).pathname);
});
page.on("dialog", (d) => d.accept());
const size = (width, height) => page.setViewportSize({ width, height });
const go = async (path) => {
  await page.goto("http://127.0.0.1:33881" + path, {
    waitUntil: "networkidle",
  });
};
const click = (name) => page.getByText(name, { exact: true }).first().click();
const fill = (selector, value) => page.locator(selector).first().fill(value);
const shot = async (name, fullPage = false) => {
  await page.mouse.move(1, 1);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(350);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((i) => i.getBoundingClientRect().top < innerHeight)
        .map((i) => i.decode()),
    );
  });
  const product = name.endsWith("pdp")
    ? page.locator("main > section.grid").first()
    : null;
  const body = product
    ? await product.innerText()
    : await page.innerText("body");
  assert(
    !/NaN|undefined|Não foi possível|Carregando/.test(body),
    body.slice(0, 150),
  );
  const path = "docs/images/" + name + ".png";
  await mkdir(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  if (product) await product.screenshot({ path, animations: "disabled" });
  else await page.screenshot({ path, fullPage, animations: "disabled" });
  console.log(name);
};
async function login(id) {
  await go("/login");
  await fill("input[type=email]", "tour." + id + "@example.com");
  await fill("input[type=password]", process.env.DEMO_PASSWORD);
  await page.locator("button[type=submit]").last().click();
  await page.waitForURL((u) => u.pathname != "/login");
  await page.waitForTimeout(4100);
}
const mode = process.argv[2];
try {
  await size(1600, 1000);
  if (mode === "pos") {
    await login("admin");
    await go("/admin/pos");
    if (await page.locator("#Pos-field-314").count()) {
      await shot("pos/closed");
      await fill("#Pos-field-314", "200");
      await shot("pos/opening");
      await click("Abrir caixa");
      await page.waitForTimeout(4000);
    }
    await shot("pos/open");
    await fill('[placeholder="Nome ou ID"]', "Botânica");
    await click("Buscar");
    await page.waitForTimeout(700);
    await shot("pos/search");
    await click("Adicionar");
    await shot("pos/first-item");
    await fill('[placeholder="Nome ou ID"]', "Vela");
    await click("Buscar");
    await page.waitForTimeout(600);
    for (const name of ["Jardim de Sálvia", "Âmbar e Baunilha"]) {
      await page
        .locator("article")
        .filter({ hasText: name })
        .getByText("Adicionar")
        .click();
    }
    await shot("pos/basket", true);
    await fill("#Pos-field-608", "5");
    await fill("#Pos-field-622", "Fidelidade");
    await shot("pos/discount", true);
    await fill("#Pos-field-608", "");
    await fill("#Pos-field-622", "");
    await fill("input[max]", "2");
    await fill("#Pos-field-638", "250");
    await page.evaluate(() => scrollTo(0, 0));
    await shot("pos/sale", true);
    const body = await page.innerText("body");
    assert(body.includes("204,60") && body.includes("45,40"));
    await page.locator("#Pos-field-638").scrollIntoViewIfNeeded();
    await shot("pos/change");
    for (const [label, key] of [
      ["Pix", "pix"],
      ["Cartão", "card"],
      ["Dinheiro", "cash"],
    ]) {
      await click(label);
      await page.evaluate(() => scrollTo(0, 0));
      if (key !== "cash") await shot("pos/" + key, true);
    }
    await fill("#Pos-field-638", "250");
    await click("Finalizar venda");
    await page.waitForURL(/sales\/\d+/);
    await page.waitForTimeout(4200);
    await shot("pos/receipt", true);
    await go("/admin/pos");
    await page.locator("#Pos-field-695").scrollIntoViewIfNeeded();
    await shot("pos/closing", true);
    await click("Fechar caixa");
    await page.waitForTimeout(4000);
    console.log((await page.innerText("body")).slice(0, 120));
  }
  if (mode === "shop") {
    await size(1440, 900);
    await go("/");
    await shot("storefront/home", true);
    const allProducts = page.locator(".catalog-bar > .catalog-all button");
    await allProducts.click();
    await shot("storefront/all-products");
    await page.keyboard.press("Escape");
    await fill("header input:visible", "Vela");
    await page.waitForTimeout(750);
    await shot("storefront/search");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(850);
    await shot("storefront/results");
    for (const [path, name] of [
      ["/?categoryId=2", "category"],
      ["/products", "catalog"],
      ["/products/1", "pdp"],
      ["/login", "login"],
      ["/register", "register"],
    ]) {
      await go(path);
      await shot("storefront/" + name, true);
    }
    await size(390, 844);
    await go("/");
    await shot("storefront/mobile");
    await page.locator("#menu-toggle").click();
    await page.locator(".catalog-mobile > .catalog-all button").click();
    await shot("storefront/menu");
    await go("/products");
    await shot("storefront/mobile-catalog");
    await go("/products/2");
    await shot("storefront/mobile-pdp");
    await size(1440, 900);
  }
  if (mode === "customer") {
    await size(1440, 900);
    await login(2);
    for (const path of ["profile", "addresses", "orders", "cart"]) {
      await go("/" + path);
      await shot("storefront/" + path, true);
    }
    await page.locator("input[type=radio]").last().check();
    await shot("storefront/delivery", true);
    await page.locator("input[type=radio]").first().check();
    await shot("storefront/checkout", true);
    await size(390, 844);
    await shot("storefront/mobile-cart", true);
    await size(1440, 900);
    await click("Finalizar pedido");
    await page.waitForURL(/payment\/\d+/);
    await page.waitForTimeout(4000);
    await shot("storefront/payment");
    await go("/orders/" + page.url().split("/").pop());
    await shot("storefront/confirmation", true);
  }
  if (mode === "extra") {
    await size(768, 1024);
    await go("/");
    await shot("storefront/tablet");
    await size(1440, 900);
    await login(2);
    await go("/products/1");
    await click("Adicionar ao carrinho");
    await page.getByText("Produto adicionado ao carrinho!").first().waitFor();
    await shot("storefront/added-pdp");
  }
  if (["admin", "reports", "dashboard"].includes(mode)) {
    await login("admin");
    for (const [route, name] of [
      ["", "admin/dashboard"],
      ["products", "admin/products"],
      ["categories", "admin/categories"],
      ["orders", "admin/orders"],
      ["orders/54", "admin/order-details"],
      ["physical-orders", "admin/custom"],
      ["content", "admin/content"],
      ["low-stock", "inventory/stock"],
      ["finance", "finance/overview"],
      ["reports", "finance/sales"],
      ["reports/profit", "finance/profit"],
      ["pricing", "finance/pricing"],
      ["pos/sales", "pos/history"],
    ]) {
      if (
        (mode === "reports") !==
        /^(low-stock|finance|reports|pricing|pos)/.test(route)
      )
        continue;
      await size(1600, 1000);
      await go("/admin" + (route ? "/" + route : ""));
      if (route === "pricing") {
        await click("Calcular preço");
        await page.waitForTimeout(800);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await shot(
        name,
        [
          "",
          "finance",
          "reports",
          "reports/profit",
          "pricing",
          "products",
          "physical-orders",
          "content",
          "orders/54",
        ].includes(route),
      );

      await size(390, 844);
      await page.evaluate(() => scrollTo(0, 0));
      await shot(name + "-mobile");
      await size(1600, 1000);
      if (mode === "dashboard") break;
      if (route === "low-stock") {
        await fill('[aria-label^="Novo estoque"]', "16");
        await fill(
          '[aria-label^="Motivo do ajuste"]',
          "Entrada de 12 unidades",
        );
        await shot("inventory/adjustment");
      }
      if (route === "products") {
        await click("Editar");
        await page.evaluate(() => scrollTo(0, 0));
        await shot("admin/edit", true);
      }
      if (route === "orders") {
        await page.locator("select").first().selectOption("pending");
        await shot("admin/pending");
      }
    }
  }
} catch (e) {
  console.error((await page.innerText("body")).slice(-600));
  throw e;
} finally {
  await browser.close();
}
