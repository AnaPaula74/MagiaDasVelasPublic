// node --test tests/store.test.mjs em Node 24
import { test } from "node:test";
import assert from "node:assert/strict";
import { storeToday, storeDate, calendarDate } from "../src/utils/storeDate.ts";
import { whatsapp, money } from "../src/utils/store.ts";
import sitemap from "../api/sitemap.js";

test("data da loja muda à meia-noite de Araruama", () => {
  assert.equal(storeToday(new Date("2026-01-02T02:59:59Z")), "2026-01-01");
  assert.equal(storeToday(new Date("2026-01-02T03:00:00Z")), "2026-01-02");
  assert.equal(storeDate("2026-01-02T03:20:00Z", true), "02/01/2026, 00:20:00");
  assert.equal(calendarDate("2026-01-02T00:00:00Z"), "02/01/2026");
  assert.equal(storeDate("2026-01-02"), "02/01/2026");
});

test("WhatsApp abre cotação com o texto informado e preserva acentos", () => {
  const text = "Consultar entrega & horário #1";
  const url = new URL(whatsapp(text));
  assert.equal(url.host, "wa.me");
  assert.equal(url.pathname, "/5522981542972");
  assert.equal(url.searchParams.get("text"), text);
  assert.match(money(12.5), /12,50$/);
});

test("sitemap cobre a página seguinte e não publica dados parciais se a API falhar", async t => {
  process.env.VITE_SITE_URL = "https://loja.invalid";
  process.env.VITE_API_URL = "https://api.invalid";
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    end(body) { this.body = body; },
  };
  const mock = t.mock.method(globalThis, "fetch", async url => {
    const data = url.endsWith("categories") ? [{id:7}] : url.includes("page=1&")
      ? Array.from({length:100}, (_,i)=>({id:i+1})) : [{id:101}];
    return Response.json({data});
  });
  await sitemap({},res);
  assert.equal(res.code,200);
  assert.match(res.body,/categoryId=7</);
  assert.match(res.body,/products\/101</);
  assert.doesNotMatch(res.body,/admin|payment|profile/);
  mock.mock.mockImplementation(async()=>new Response(null,{status:503}));
  await sitemap({},res);
  assert.equal(res.code,503);
  assert.equal(res.body,undefined);
});
