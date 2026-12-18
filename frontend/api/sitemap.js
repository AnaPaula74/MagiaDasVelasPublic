// Endpoint de leitura para o domínio público configurado na hospedagem.
export default async function sitemap(_request, response) {
  const host =
    process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL);
  const api = process.env.VITE_API_URL;
  if (!host || !api) return response.status(503).end();
  try {
    const origin = new URL(host).origin;
    const paths = new Set(["/", "/contact", "/about", "/products"]);
    const signal = AbortSignal.timeout(8000);
    async function list(path) {
      const result = await fetch(api.replace(/\/$/, "") + path, { signal });
      if (!result.ok) throw new Error("Catálogo indisponível");
      const { data } = await result.json();
      if (!Array.isArray(data)) throw new Error("Resposta inesperada");
      return { data, next: result.headers.get("x-has-next-page") };
    }
    for (const { id } of (await list("/categories")).data) {
      if (Number.isSafeInteger(id) && id > 0) paths.add("/?categoryId=" + id);
    }
    for (let page = 1; ; page++) {
      const before = paths.size;
      const { data, next } = await list(
        "/products?page=" + page + "&limit=100",
      );
      for (const { id } of data) {
        if (Number.isSafeInteger(id) && id > 0) paths.add("/products/" + id);
      }
      if (next === "false" || data.length < 100) break;
      if (paths.size === before || paths.size >= 50000)
        throw new Error("Paginação inválida");
    }
    response.setHeader("Content-Type", "application/xml; charset=utf-8");
    response.setHeader(
      "Cache-Control",
      "public, s-maxage=900, stale-while-revalidate=3600",
    );
    response
      .status(200)
      .end(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          Array.from(
            paths,
            (path) => "<url><loc>" + origin + path + "</loc></url>",
          ).join("") +
          "</urlset>",
      );
  } catch {
    response.status(503).end();
  }
}
