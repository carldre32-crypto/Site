// Leitura de arquivos do cadastro: zip, modelos 3D (STL e 3MF) e a planilha da Shopee. Sem bibliotecas.
const Arquivos = (() => {
  const utf8 = (bytes) => new TextDecoder().decode(bytes);
  const passar = async (bytes, tubo) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(tubo)).arrayBuffer());

  /* ---- zip ---- */
  async function lerZip(buf) {
    const d = new DataView(buf), fora = new Map();
    let f = buf.byteLength - 22;
    while (f >= 0 && d.getUint32(f, true) !== 0x06054b50) f--;
    if (f < 0) throw new Error("O arquivo está corrompido ou não é do tipo certo.");
    let n = d.getUint16(f + 10, true), p = d.getUint32(f + 16, true);
    if (p === 0xffffffff) { const z = Number(d.getBigUint64(f - 20 + 8, true)); n = Number(d.getBigUint64(z + 32, true)); p = Number(d.getBigUint64(z + 48, true)); }
    for (; n > 0; n--) {
      const metodo = d.getUint16(p + 10, true), ln = d.getUint16(p + 28, true), le = d.getUint16(p + 30, true), lc = d.getUint16(p + 32, true);
      let tam = d.getUint32(p + 20, true), pos = d.getUint32(p + 42, true);
      const nome = utf8(new Uint8Array(buf, p + 46, ln));
      // zip64: alguns programas 3D gravam os tamanhos num campo extra, mesmo em arquivo pequeno
      for (let x = p + 46 + ln, fim = x + le; x + 4 <= fim; x += 4 + d.getUint16(x + 2, true)) {
        if (d.getUint16(x, true) !== 1) continue;
        let y = x + 4;
        if (d.getUint32(p + 24, true) === 0xffffffff) y += 8;
        if (tam === 0xffffffff) { tam = Number(d.getBigUint64(y, true)); y += 8; }
        if (pos === 0xffffffff) pos = Number(d.getBigUint64(y, true));
      }
      const ini = pos + 30 + d.getUint16(pos + 26, true) + d.getUint16(pos + 28, true), cru = new Uint8Array(buf, ini, tam);
      fora.set(nome, () => metodo ? passar(cru, new DecompressionStream("deflate-raw")) : Promise.resolve(cru));
      p += 46 + ln + le + lc;
    }
    return fora;
  }

  const TABELA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc32 = (b) => { let c = ~0; for (let i = 0; i < b.length; i++) c = TABELA[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  async function escreverZip(arquivos) {
    const pedacos = [], indice = []; let pos = 0;
    for (const [nome, dados] of arquivos) {
      const nm = new TextEncoder().encode(nome), z = await passar(dados, new CompressionStream("deflate-raw"));
      const comum = new DataView(new ArrayBuffer(26));
      [[0, 20], [2, 0x800], [4, 8], [6, 0], [8, 0x21]].forEach(([o, v]) => comum.setUint16(o, v, true));
      comum.setUint32(10, crc32(dados), true); comum.setUint32(14, z.length, true); comum.setUint32(18, dados.length, true); comum.setUint16(22, nm.length, true);
      const c = new Uint8Array(comum.buffer), fim = new DataView(new ArrayBuffer(14)); fim.setUint32(10, pos, true);
      pedacos.push(new Uint8Array([0x50, 0x4b, 3, 4]), c, nm, z);
      indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), c, new Uint8Array(fim.buffer), nm);
      pos += 30 + nm.length + z.length;
    }
    const tam = indice.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, arquivos.size, true); e.setUint16(10, arquivos.size, true); e.setUint32(12, tam, true); e.setUint32(16, pos, true);
    return new Blob([...pedacos, ...indice, e.buffer]);
  }

  /* ---- modelos 3D ---- */
  const LIMITE = 120000; // triângulos: acima disso o celular do cliente sofre

  // Junta os pontos que caem no mesmo quadradinho. Com "passo" mínimo só remove repetidos; maior, simplifica.
  function agrupar(v, t, passo) {
    const min = [Infinity, Infinity, Infinity];
    for (let i = 0; i < v.length; i++) if (v[i] < min[i % 3]) min[i % 3] = v[i];
    const mapa = new Map(), de = new Uint32Array(v.length / 3), soma = [], qtd = [], N = 131072;
    for (let i = 0; i < de.length; i++) {
      const k = (Math.round((v[i * 3] - min[0]) / passo) * N + Math.round((v[i * 3 + 1] - min[1]) / passo)) * N + Math.round((v[i * 3 + 2] - min[2]) / passo);
      let j = mapa.get(k);
      if (j === undefined) { j = qtd.length; mapa.set(k, j); qtd.push(0); soma.push(0, 0, 0); }
      de[i] = j; qtd[j]++; for (let a = 0; a < 3; a++) soma[j * 3 + a] += v[i * 3 + a];
    }
    const nt = [];
    for (let i = 0; i < t.length; i += 3) { const a = de[t[i]], b = de[t[i + 1]], c = de[t[i + 2]]; if (a !== b && b !== c && a !== c) nt.push(a, b, c); }
    return { v: Float32Array.from(soma, (s, i) => s / qtd[Math.floor(i / 3)]), t: Uint32Array.from(nt) };
  }
  function medidas(v) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < v.length; i++) { const a = i % 3; if (v[i] < min[a]) min[a] = v[i]; if (v[i] > max[a]) max[a] = v[i]; }
    return { min, max, maior: Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) };
  }

  // Separa peças que não se encostam (ex.: cada letra), para dar para pintar uma a uma.
  function separar({ v, t }) {
    const pai = Uint32Array.from({ length: v.length / 3 }, (_, i) => i);
    const raiz = (i) => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
    for (let i = 0; i < t.length; i += 3) { const a = raiz(t[i]); pai[raiz(t[i + 1])] = a; pai[raiz(t[i + 2])] = a; }
    const grupos = new Map();
    for (let i = 0; i < t.length; i += 3) { const r = raiz(t[i]); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(t[i], t[i + 1], t[i + 2]); }
    if (grupos.size > 60) return [{ v, t }];
    return [...grupos.values()].map((g) => {
      const novo = new Map(), nv = [];
      const nt = g.map((i) => { if (!novo.has(i)) { novo.set(i, novo.size); nv.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); } return novo.get(i); });
      return { v: Float32Array.from(nv), t: Uint32Array.from(nt) };
    });
  }

  function lerSTL(buf) {
    const d = new DataView(buf), n = buf.byteLength > 84 ? d.getUint32(80, true) : 0;
    let v;
    if (n && buf.byteLength >= 84 + n * 50 && (buf.byteLength === 84 + n * 50 || !/^\s*solid/.test(utf8(new Uint8Array(buf, 0, 80))))) {
      v = new Float32Array(n * 9);
      for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) v[i * 9 + k] = d.getFloat32(84 + i * 50 + 12 + k * 4, true);
    } else {
      v = Float32Array.from([...utf8(new Uint8Array(buf)).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].flatMap((m) => [+m[1], +m[2], +m[3]]));
    }
    return [{ v, t: Uint32Array.from({ length: v.length / 3 }, (_, i) => i) }];
  }

  async function ler3MF(buf) {
    const zip = await lerZip(buf), lidos = new Map();
    const attr = (s, nome) => (s.match(new RegExp("(?:^|[\\s:])" + nome + '="([^"]*)"')) || [])[1];
    const matriz = (s) => s ? s.trim().split(/\s+/).map(Number) : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const vezes = (a, b) => { const o = []; for (let l = 0; l < 4; l++) for (let c = 0; c < 3; c++) o.push(a[l * 3] * b[c] + a[l * 3 + 1] * b[3 + c] + a[l * 3 + 2] * b[6 + c] + (l === 3 ? b[9 + c] : 0)); return o; };
    async function abrir(caminho) {
      caminho = caminho.replace(/^\//, "");
      if (!lidos.has(caminho)) {
        if (!zip.has(caminho)) throw new Error("Este 3MF está incompleto.");
        const xml = utf8(await zip.get(caminho)()), objetos = new Map();
        for (const m of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) objetos.set(attr(m[1], "id"), m[2]);
        lidos.set(caminho, { xml, objetos });
      }
      return lidos.get(caminho);
    }
    const malhas = [];
    async function juntar(caminho, id, mat, nivel = 0) {
      const corpo = (await abrir(caminho)).objetos.get(id);
      if (corpo === undefined || nivel > 20) return;
      const v = [];
      for (const m of corpo.matchAll(/<vertex\s+x="([^"]+)"\s+y="([^"]+)"\s+z="([^"]+)"/g)) {
        const x = +m[1], y = +m[2], z = +m[3];
        for (let c = 0; c < 3; c++) v.push(x * mat[c] + y * mat[3 + c] + z * mat[6 + c] + mat[9 + c]);
      }
      if (v.length) {
        const t = []; for (const m of corpo.matchAll(/<triangle\s+v1="(\d+)"\s+v2="(\d+)"\s+v3="(\d+)"/g)) t.push(+m[1], +m[2], +m[3]);
        malhas.push({ v: Float32Array.from(v), t: Uint32Array.from(t) });
      }
      for (const m of corpo.matchAll(/<component\b([^>]*)>/g)) await juntar(attr(m[1], "path") || caminho, attr(m[1], "objectid"), vezes(matriz(attr(m[1], "transform")), mat), nivel + 1);
    }
    const raiz = [...zip.keys()].find((n) => /^3D\/[^/]+\.model$/i.test(n));
    if (!raiz) throw new Error("Este 3MF não tem modelo 3D dentro (pode ser um arquivo só fatiado).");
    const { xml } = await abrir(raiz);
    for (const m of xml.matchAll(/<item\b([^>]*)>/g)) if (attr(m[1], "printable") !== "0") await juntar(attr(m[1], "path") || raiz, attr(m[1], "objectid"), matriz(attr(m[1], "transform")));
    return malhas;
  }

  // Devolve o formato usado pela loja: { info: {partes, tamanho}, buf }
  async function lerModelo(nome, buf) {
    const malhas = /\.3mf$/i.test(nome) ? await ler3MF(buf) : /\.stl$/i.test(nome) ? lerSTL(buf) : null;
    if (!malhas) throw new Error("Use um arquivo .stl ou .3mf.");
    if (!malhas.some((m) => m.t.length) || malhas.some((m) => m.v.some((x) => !Number.isFinite(x)))) throw new Error("Não encontrei uma peça 3D válida nesse arquivo.");
    let pecas = malhas.filter((m) => m.t.length).flatMap((m) => separar(agrupar(m.v, m.t, medidas(m.v).maior / 130000))).filter((p) => p.t.length);
    const total = (l) => l.reduce((s, p) => s + p.t.length / 3, 0);
    const maior = Math.max(...pecas.map((p) => medidas(p.v).maior));
    let leves = pecas;
    for (let passo = maior / 700; total(leves) > LIMITE; passo *= 1.25) leves = pecas.map((p) => { const a = agrupar(p.v, p.t, passo); return a.t.length ? a : p; });
    pecas = leves;

    const partes = []; let pos = 0; const blocos = [];
    for (const p of pecas) {
      const n = p.v.length / 3, ind = n > 65535 ? p.t : Uint16Array.from(p.t);
      partes.push({ m: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1], v: pos, n, i: pos + p.v.byteLength, t: p.t.length / 3, w: ind.BYTES_PER_ELEMENT, g: 0 });
      blocos.push([pos, p.v], [pos + p.v.byteLength, ind]); pos += p.v.byteLength + Math.ceil(ind.byteLength / 4) * 4;
    }
    const fora = new Uint8Array(pos);
    for (const [o, b] of blocos) fora.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), o);
    const modelo = { info: { partes, tamanho: [0, 0, 0] }, buf: fora.buffer };
    centralizar(modelo);
    return modelo;
  }

  // Apoia no chão e centraliza; "giro" opcional é uma matriz 3x3 (colunas) aplicada antes.
  function centralizar({ info, buf }, giro) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of info.partes) {
      if (giro) { const m = p.m, o = m.slice(); for (let c = 0; c < 4; c++) for (let l = 0; l < 3; l++) o[c * 4 + l] = giro[l] * m[c * 4] + giro[3 + l] * m[c * 4 + 1] + giro[6 + l] * m[c * 4 + 2]; p.m = o; }
      const v = new Float32Array(buf, p.v, p.n * 3), m = p.m;
      for (let i = 0; i < v.length; i += 3) for (let a = 0; a < 3; a++) { const x = v[i] * m[a] + v[i + 1] * m[4 + a] + v[i + 2] * m[8 + a] + m[12 + a]; if (x < min[a]) min[a] = x; if (x > max[a]) max[a] = x; }
    }
    const c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
    for (const p of info.partes) for (let a = 0; a < 3; a++) p.m[12 + a] = +(p.m[12 + a] - c[a]).toFixed(4);
    info.tamanho = max.map((x, a) => +(x - min[a]).toFixed(2));
  }

  /* ---- planilha da Shopee ---- */
  const semXml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  const paraXml = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const letra = (n) => { let s = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };

  async function lerPlanilhaShopee(buf) {
    const zip = await lerZip(buf), txt = async (n) => { if (!zip.has(n)) throw new Error("Essa não parece ser a planilha de criação em massa da Shopee."); return utf8(await zip.get(n)()); };
    const livro = await txt("xl/workbook.xml"), rels = await txt("xl/_rels/workbook.xml.rels"), frases = await txt("xl/sharedStrings.xml");
    const lista = [...frases.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => semXml([...(m[1] || "").matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join("")));
    const abas = new Map();
    for (const m of livro.matchAll(/<sheet\b([^>]*)>/g)) {
      const id = m[1].match(/r:id="([^"]+)"/)[1], rel = [...rels.matchAll(/<Relationship\b([^>]*)>/g)].find((r) => r[1].includes('Id="' + id + '"'));
      abas.set(semXml(m[1].match(/name="([^"]*)"/)[1]), "xl/" + rel[1].match(/Target="([^"]+)"/)[1].replace(/^\/?(xl\/)?/, ""));
    }
    const celulas = (xml) => { const o = {}; for (const m of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*)>(?:<f>[^<]*<\/f>)?<v>([^<]*)<\/v>/g)) o[m[1]] = /t="s"/.test(m[2]) ? lista[+m[3]] : semXml(m[3]); return o; };
    let modelo = null;
    for (const [nome, caminho] of abas) {
      const xml = await txt(caminho), cel = celulas(xml), colunas = {};
      for (const k in cel) if (/^[A-Z]+1$/.test(k)) colunas[cel[k].split("|")[0]] = k.slice(0, -1);
      if (nome === "Modelo" || (!modelo && colunas.ps_product_name && colunas.ps_item_cover_image)) modelo = { caminho, xml, colunas };
    }
    if (!modelo || !modelo.colunas.ps_product_name || !modelo.colunas.ps_price) throw new Error("Essa não parece ser a planilha de criação em massa da Shopee.");
    const opcoes = {}, oculta = abas.has("HiddenTax") ? celulas(await txt(abas.get("HiddenTax"))) : {};
    for (const [chave, col] of [["ps_invoice_csosn", "B"], ["ps_invoice_origin", "C"], ["ps_pis_cofins_cst_default", "D"], ["ps_invoice_measure_unit", "E"]]) opcoes[chave] = Object.keys(oculta).filter((k) => k.replace(/\d+/, "") === col && +k.slice(1) > 6 && oculta[k]).map((k) => oculta[k]);
    const abaCat = abas.get("Intervalo do PP para Encomenda"), cat = abaCat ? celulas(await txt(abaCat)) : {};
    const categorias = Object.keys(cat).filter((k) => /^A\d+$/.test(k) && /^\d+-/.test(cat[k])).map((k) => cat[k]).sort((a, b) => a.replace(/^\d+-/, "").localeCompare(b.replace(/^\d+-/, ""), "pt-BR"));
    return { zip, modelo, frases, total: lista.length, opcoes, categorias };
  }

  // linhas: [{ ps_product_name: "...", ... }], com os nomes de coluna da própria planilha
  async function preencherPlanilha(plan, linhas) {
    const { xml, colunas, caminho } = plan.modelo, novas = [];
    const estilo = {}; for (const m of xml.matchAll(/<col\b([^>]*)>/g)) { const a = (n) => (m[1].match(new RegExp("\\b" + n + '="(\\d+)"')) || [])[1]; for (let i = +a("min"); i <= Math.min(+a("max"), 200); i++) estilo[letra(i)] = a("style"); }
    const ordem = Object.entries(colunas).sort((a, b) => a[1].length - b[1].length || (a[1] < b[1] ? -1 : 1));
    const rows = linhas.map((l, i) => `<row r="${i + 7}">` + ordem.filter(([k]) => l[k] !== undefined && l[k] !== "").map(([k, c]) => {
      novas.push(`<si><t xml:space="preserve">${paraXml(l[k])}</t></si>`);
      return `<c r="${c}${i + 7}"${estilo[c] ? ` s="${estilo[c]}"` : ""} t="s"><v>${plan.total + novas.length - 1}</v></c>`;
    }).join("") + "</row>").join("");
    const base = xml.replace(/<row\b[^>]*\br="(\d+)"[^>]*(?:\/>|>[\s\S]*?<\/row>)/g, (tudo, r) => +r >= 7 ? "" : tudo);
    const total = plan.total + novas.length, arquivos = new Map(), cod = new TextEncoder();
    for (const [nome, ler] of plan.zip) arquivos.set(nome, await ler());
    arquivos.set(caminho, cod.encode(base.replace("</sheetData>", () => rows + "</sheetData>")));
    arquivos.set("xl/sharedStrings.xml", cod.encode(plan.frases.replace(/ (count|uniqueCount)="\d+"/g, (_, n) => ` ${n}="${total}"`).replace("</sst>", () => novas.join("") + "</sst>")));
    return escreverZip(arquivos);
  }

  // Um produto do site vira uma ou mais linhas. Devolve { linhas, erros, avisos }.
  function linhasShopee(p, dados, comuns, site) {
    const erros = [], avisos = [], num = (x) => { const n = Number(String(x ?? "").trim().replace(",", ".")); return String(x ?? "").trim() && Number.isFinite(n) ? n : null; };
    const preco = num(p.price), peso = num(dados.peso), med = ["comprimento", "largura", "altura"].map((k) => num(dados[k])), estoque = num(dados.estoque || comuns.estoque);
    if (preco === null || preco < 1) erros.push("preço de pelo menos R$ 1,00");
    if (peso === null || peso <= 0) erros.push("peso");
    if (med.some((m) => m === null || m <= 0) && ["comprimento", "largura", "altura"].some((k) => dados[k])) erros.push("as 3 medidas (ou nenhuma)");
    if (estoque === null || estoque < 0 || !Number.isInteger(estoque)) erros.push("estoque");
    if (p.name.length < 2 || p.name.length > 120) erros.push("nome entre 2 e 120 letras");
    let desc = p.description || ""; const cores = p.colors || [], grupos = p.grupos || [];
    const foto = new URL(p.image.replace(/\.webp$/, ".jpg"), site).href; // a Shopee só aceita JPG e PNG
    const base = { ...comuns.fiscal, ps_category: (dados.categoria || comuns.categoria || "").split("-")[0].trim(), ps_product_name: p.name, ps_sku_parent_short: p.id, ps_price: preco === null ? "" : preco.toFixed(2), ps_stock: estoque, ps_item_cover_image: foto, ps_weight: peso };
    if (med.every((m) => m)) [base.ps_length, base.ps_width, base.ps_height] = med.map(Math.ceil);
    const cod = (s) => s.normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/ +/g, "-").toLowerCase();
    let var_ = [{}];
    if (cores.length && grupos.length < 2) {
      if (cores.length > 20) avisos.push("a Shopee aceita 20 cores: só as 20 primeiras vão");
      var_ = cores.slice(0, 20).map((c) => ({ et_title_variation_1: "Cor", et_title_option_for_variation_1: c.name.slice(0, 30), ps_sku_short: p.id + "-" + cod(c.name) }));
    } else if (grupos.length === 2 && cores.length ** 2 <= 50) {
      var_ = cores.flatMap((a) => cores.map((b) => ({ et_title_variation_1: grupos[0].slice(0, 30), et_title_option_for_variation_1: a.name.slice(0, 30), et_title_variation_2: grupos[1].slice(0, 30), et_title_option_for_variation_2: b.name.slice(0, 30), ps_sku_short: p.id + "-" + cod(a.name) + "-" + cod(b.name) })));
    } else if (grupos.length) {
      avisos.push("combinações demais para a Shopee (máx. 50): vai sem variação, com as cores na descrição");
      desc += `\n\nEscolha a cor de cada parte (${grupos.join(", ")}) e informe pelo chat ao comprar.\nCores: ${cores.map((c) => c.name).join(", ")}.`;
    }
    if (desc.length < 10 || desc.length > 5000) erros.push("descrição entre 10 e 5000 letras");
    base.ps_product_description = desc;
    if (cores.length && var_.length > 1 || var_[0].et_title_variation_1) base.et_title_variation_integration_no = p.id.slice(0, 100);
    return { linhas: var_.map((v) => ({ ...base, ...v })), erros, avisos };
  }

  return { lerZip, escreverZip, lerModelo, centralizar, lerPlanilhaShopee, preencherPlanilha, linhasShopee };
})();
if (typeof module !== "undefined") module.exports = Arquivos;
