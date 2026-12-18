import type { Product } from "../types/product";
import { getAssetUrl } from "../utils/assets";

export function StructuredData({ product }: { product?: Product }) {
  const origin = window.location.origin;
  const url = origin + "/products/" + product?.id;
  const store = {
    "@type": "Store",
    "@id": origin + "/#loja",
    name: "Magia das Velas",
    url: origin + "/",
    telephone: "+5522981542972",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Av. Nilo Peçanha, 468, Alto da Boa Vista",
      addressLocality: "Araruama",
      addressRegion: "RJ",
      postalCode: "28970-000",
      addressCountry: "BR",
    },
  };
  const graph: object[] = [store];
  if (product) {
    graph.push(
      {
        "@type": "Product",
        name: product.name,
        description: product.description,
        url,
        image: product.image_url
          ? new URL(getAssetUrl(product.image_url), origin).href
          : undefined,
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "BRL",
          price: Number(product.price).toFixed(2),
          availability:
            "https://schema.org/" +
            (product.stock > 0 ? "InStock" : "OutOfStock"),
          seller: { "@id": store["@id"] },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          ["Início", origin + "/"],
          ["Produtos", origin + "/products"],
          [product.name, url],
        ].map(([name, item], index) => ({
          "@type": "ListItem",
          position: index + 1,
          name,
          item,
        })),
      },
    );
  }
  return (
    <script type="application/ld+json">
      {JSON.stringify({
        "@context": "https://schema.org",
        "@graph": graph,
      }).replace(/</g, "\\u003c")}
    </script>
  );
}
