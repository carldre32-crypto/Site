// Gera feed.csv (catálogo da Meta/Facebook) a partir dos produtos de script.js.
// Uso: node gerar-feed.js   (rode de novo sempre que mudar os produtos)
const fs = require("fs");
const SITE = "https://apex3d.art.br";
const src = fs.readFileSync(__dirname + "/script.js", "utf8");
const start = src.indexOf("const products = [");
const end = src.indexOf("\n];", start) + 3;
const products = new Function(src.slice(start, end).replace("const products =", "return") .replace(/;\s*$/, ""))();
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
const cols = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand", "product_type"];
const rows = products.filter((p) => !p.hiddenFromCatalog).map((p) => {
  const preco = p.variantOptions ? Math.min(...Object.values(p.variantOptions).flat().map((v) => v.price).filter(Number.isFinite), p.price || Infinity) : p.price;
  return [
    p.id, p.name, p.description || p.name, "in stock", "new",
    `${Number(preco).toFixed(2)} BRL`,
    `${SITE}/?produto=${encodeURIComponent(p.id)}#catalogo`,
    `${SITE}/${encodeURI(p.image)}`,
    "Apex 3D", p.category
  ].map(esc).join(",");
});
fs.writeFileSync(__dirname + "/feed.csv", [cols.join(","), ...rows].join("\n") + "\n");
console.log(`feed.csv: ${rows.length} produtos`);
