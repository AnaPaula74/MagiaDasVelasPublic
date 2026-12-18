export function getAssetUrl(path?: string | null) {
  if (!path) {
    return "";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  if (path.startsWith("/uploads")) {
    const legacyProduct = path.toLowerCase();
    const bundledProduct = legacyProduct.includes("incenso")
      ? "/products/product-ai-ceramic.png"
      : legacyProduct.includes("sabonete")
        ? "/products/product-ai-pillar.png"
        : legacyProduct.includes("vela-") || legacyProduct.includes("kit-")
          ? "/products/product-ai-amber.png"
          : null;

    if (bundledProduct) {
      return bundledProduct;
    }

    const apiBase = new URL(import.meta.env.VITE_API_URL || "/",window.location.origin).origin;
    return `${apiBase}${path}`;
  }

  return path;
}
