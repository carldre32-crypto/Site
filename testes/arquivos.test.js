// Rodar: node testes/arquivos.test.js [planilha-da-shopee.xlsx]
const assert = require("assert"), fs = require("fs"), A = require("../arquivos.js");
const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), enc = (s) => new TextEncoder().encode(s);
const V = [[0, 0, 0], [10, 0, 0], [0, 20, 0], [0, 0, 30]], T = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
const dx = (d) => V.map(([x, y, z]) => [x + d, y, z]);
const stl = (...ms) => { const f = ms.flatMap((m) => T.map((t) => t.map((i) => m[i]))), b = Buffer.alloc(84 + f.length * 50); b.writeUInt32LE(f.length, 80); f.forEach((t, i) => t.flat().forEach((x, k) => b.writeFloatLE(x, 84 + i * 50 + 12 + k * 4))); return buf(b); };
const malha = `<mesh><vertices>${V.map((v) => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join("")}</vertices><triangles>${T.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join("")}</triangles></mesh>`;

(async () => {
  // STL: pontos repetidos somem, peças separadas viram partes, Z da impressora vira altura
  const a = await A.lerModelo("x.STL", stl(V, dx(50)));
  assert.equal(a.info.partes.length, 2); assert.equal(a.info.partes[0].n, 4); assert.deepEqual(a.info.tamanho, [60, 30, 20]);
  const ascii = "solid x\n" + T.map((t) => "facet\n" + t.map((i) => "vertex " + V[i].join(" ")).join("\n")).join("\n");
  assert.deepEqual((await A.lerModelo("x.stl", buf(Buffer.from(ascii)))).info.tamanho, [10, 30, 20]);
  await assert.rejects(A.lerModelo("x.stl", buf(Buffer.from("lixo"))));
  // girar 90 graus troca altura e profundidade, e mantém no chão
  A.centralizar(a, [1, 0, 0, 0, 0, 1, 0, -1, 0]); assert.deepEqual(a.info.tamanho, [60, 20, 30]);

  // 3MF no estilo Bambu: componente em outro arquivo, com deslocamento em dois níveis
  const z = await A.escreverZip(new Map([
    ["3D/3dmodel.model", enc(`<model><resources><object id="9" type="model"><components><component p:path="/3D/Objects/o.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/><component p:path="/3D/Objects/o.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 90 0 0"/></components></object></resources><build><item objectid="9" transform="2 0 0 0 2 0 0 0 2 5 5 5"/></build></model>`)],
    ["3D/Objects/o.model", enc(`<model><resources><object id="1">${malha}</object></resources></model>`)]]));
  const m = await A.lerModelo("x.3mf", await z.arrayBuffer());
  assert.equal(m.info.partes.length, 2); assert.deepEqual(m.info.tamanho, [200, 60, 40]);

  // peça pesada é simplificada sem mudar de tamanho
  const g = 400, grade = Buffer.alloc(84 + g * g * 2 * 50); grade.writeUInt32LE(g * g * 2, 80); let k = 0;
  const h = (x, y) => [x / 4, y / 4, Math.sin(x / 20) * 5];
  for (let x = 0; x < g; x++) for (let y = 0; y < g; y++) for (const t of [[h(x, y), h(x + 1, y), h(x, y + 1)], [h(x + 1, y), h(x + 1, y + 1), h(x, y + 1)]]) { t.flat().forEach((v, i) => grade.writeFloatLE(v, 84 + k * 50 + 12 + i * 4)); k++; }
  const p = await A.lerModelo("g.stl", buf(grade));
  assert(p.info.partes.reduce((s, q) => s + q.t, 0) <= 120000); assert(Math.abs(p.info.tamanho[0] - 100) < 1);

  // linhas da Shopee
  const cores = (n) => Array.from({ length: n }, (_, i) => ({ name: "Cor " + i, hex: "#000000" })), prod = { id: "peca", name: "Peça & <teste>", price: 12.5, description: "Descrição longa o bastante", image: "Fotos/natal/a b.webp" };
  const L = (extra, dados) => A.linhasShopee({ ...prod, ...extra }, { peso: "0,2", ...dados }, { estoque: "10", categoria: "101165-Casa", fiscal: {} }, "https://apex3d.art.br/");
  let r = L({}); assert.equal(r.linhas.length, 1); assert.equal(r.linhas[0].ps_price, "12.50"); assert.equal(r.linhas[0].ps_weight, 0.2); assert.equal(r.linhas[0].ps_category, "101165"); assert.equal(r.linhas[0].ps_item_cover_image, "https://apex3d.art.br/Fotos/natal/a%20b.jpg"); assert.equal(r.linhas[0].et_title_variation_integration_no, undefined);
  r = L({ colors: cores(9) }); assert.equal(r.linhas.length, 9); assert.equal(r.linhas[0].et_title_variation_integration_no, "peca");
  assert.equal(L({ colors: cores(25) }).linhas.length, 20);
  assert.equal(L({ colors: cores(7), grupos: ["A", "B"] }).linhas.length, 49);
  r = L({ colors: cores(9), grupos: ["A", "B"] }); assert.equal(r.linhas.length, 1); assert.match(r.linhas[0].ps_product_description, /Cores: Cor 0/); assert.equal(r.avisos.length, 1);
  assert.deepEqual(L({}, { peso: "", largura: "3" }).erros, ["peso", "as 3 medidas (ou nenhuma)"]);

  if (process.argv[2]) {
    const pl = await A.lerPlanilhaShopee(buf(fs.readFileSync(process.argv[2])));
    assert(pl.categorias.length > 100); assert(pl.opcoes.ps_invoice_origin.length > 5);
    const s = await A.preencherPlanilha(pl, L({ colors: cores(3) }).linhas);
    if (process.argv[3]) fs.writeFileSync(process.argv[3], Buffer.from(await s.arrayBuffer()));
    const volta = await A.lerPlanilhaShopee(await s.arrayBuffer());
    assert.equal(volta.total, pl.total + 3 * Object.values(L({ colors: cores(3) }).linhas[0]).length);
  }
  console.log("ok");
})().catch((e) => { console.error(e); process.exit(1); });
