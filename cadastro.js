// Página de cadastro: grava direto no repositório do site. Quem protege é a chave do GitHub,
// guardada só neste aparelho e criptografada com o login e a senha.
(function () {
  const REPO = "carldre32-crypto/site", RAMO = "main", SITE = "https://apex3d.art.br/", COFRE = "apex-cofre", SHOPEE = "apex-shopee", PLANILHA = "apex-shopee-planilha";
  const TONS = ["#9999a1", "#f2f2f2", "#5c5c64", "#c9b27a", "#7a9cc9", "#c97a8f"];
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  let chave = "", produtos = [], cores = [], abas = [], versao = "";

  const avisar = (onde, texto, erro = false) => { onde.textContent = texto; onde.classList.toggle("erro", erro); };
  const msg = (texto, erro) => { avisar($("#msg"), texto, erro); if (texto) $("#msg").scrollIntoView({ block: "center" }); };
  const b64 = (dados) => new Promise((ok, nao) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1] || ""); r.onerror = nao; r.readAsDataURL(new Blob([dados])); });
  const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  /* ---- login ---- */
  async function segredo(usuario, senha, sal) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(usuario.trim().toLowerCase() + "\n" + senha), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: 600000 }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function trancar(usuario, senha, texto) {
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await segredo(usuario, senha, sal), new TextEncoder().encode(texto));
    localStorage.setItem(COFRE, JSON.stringify({ sal: await b64(sal), iv: await b64(iv), c: await b64(c) }));
  }
  async function destrancar(usuario, senha) {
    const o = JSON.parse(localStorage.getItem(COFRE));
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(o.iv) }, await segredo(usuario, senha, deB64(o.sal)), deB64(o.c)));
  }
  function tela(nome) { for (const t of ["login", "config", "painel"]) $("#tela-" + t).hidden = t !== nome; }

  // Roda uma ação com o botão travado e mostra o erro em português.
  async function comBotao(botao, onde, acao) {
    botao.disabled = true;
    try { await acao(); } catch (e) { console.error(e); avisar(onde, e.message, true); onde.scrollIntoView({ block: "center" }); } finally { botao.disabled = false; }
  }
  $("#form-login").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, m = f.querySelector(".cad-msg");
    comBotao(e.submitter || f.querySelector(".submit-order"), m, async () => {
      avisar(m, "Entrando...");
      try { chave = await destrancar(f.usuario.value, f.senha.value); } catch { throw new Error("Login ou senha incorretos."); }
      f.senha.value = ""; await abrirPainel(); avisar(m, "");
    });
  });
  $("#form-config").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, m = f.querySelector(".cad-msg");
    comBotao(e.submitter || f.querySelector(".submit-order"), m, async () => {
      if (f.senha.value !== f.senha2.value) throw new Error("As duas senhas estão diferentes.");
      avisar(m, "Conferindo a chave..."); chave = f.chave.value.trim();
      await api(""); await abrirPainel();
      await trancar(f.usuario.value, f.senha.value, chave); f.reset(); avisar(m, "");
    });
  });
  $("#esqueci").addEventListener("click", () => {
    if (!confirm("Para criar outra senha você vai precisar de uma chave do GitHub nova. Continuar?")) return;
    localStorage.removeItem(COFRE); tela("config");
  });
  $("#sair").addEventListener("click", () => { mudou = false; location.reload(); });

  /* ---- GitHub ---- */
  async function api(caminho, corpo, metodo) {
    let r;
    try { r = await fetch(`https://api.github.com/repos/${REPO}${caminho}`, { method: metodo || (corpo ? "POST" : "GET"), cache: "no-store", headers: { Authorization: "Bearer " + chave, Accept: "application/vnd.github+json" }, body: corpo && JSON.stringify(corpo) }); }
    catch { throw new Error("Sem conexão com o GitHub. Confira a internet e tente de novo."); }
    if (r.ok) return r.json();
    const e = new Error({ 401: "A chave do GitHub venceu ou está errada. Saia e use \"Esqueci a senha\" para cadastrar outra.", 403: "A chave não tem permissão para alterar o site. Ao criar, marque Contents: Read and write.", 404: "A chave não dá acesso ao repositório do site. Ao criar, escolha o repositório site." }[r.status] || `O GitHub recusou (erro ${r.status}). Tente de novo.`);
    e.status = r.status; throw e;
  }
  const doSite = (caminho) => `https://raw.githubusercontent.com/${REPO}/${versao}/${caminho.split("/").map(encodeURIComponent).join("/")}`;
  async function lerProdutos() {
    versao = (await api("/git/ref/heads/" + RAMO)).object.sha;
    const arq = await api("/contents/produtos.js?ref=" + versao), texto = new TextDecoder().decode(deB64(arq.content.replace(/\s/g, "")));
    [produtos, cores, abas] = texto.split(/\nconst \w+ = /).map((t) => JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)));
  }
  // Um único commit com a lista e os arquivos. "mudar" recebe sempre a lista mais recente do site.
  async function publicar(mudar, titulo, arquivos = []) {
    const novos = [];
    for (const [path, dados] of arquivos) novos.push({ path, mode: "100644", type: "blob", sha: (await api("/git/blobs", { content: await b64(dados), encoding: "base64" })).sha });
    for (let tentativa = 1; ; tentativa++) {
      await lerProdutos(); mudar(produtos);
      const pai = await api("/git/commits/" + versao);
      const arvore = await api("/git/trees", { base_tree: pai.tree.sha, tree: [...novos, { path: "produtos.js", mode: "100644", type: "blob", content: "const products = " + JSON.stringify(produtos, null, 2) + ";\nconst coresDaLoja = " + JSON.stringify(cores, null, 2) + ";\nconst abasDaLoja = " + JSON.stringify(abas, null, 2) + ";\n" }] });
      const c = await api("/git/commits", { message: titulo, tree: arvore.sha, parents: [versao] });
      try { await api("/git/refs/heads/" + RAMO, { sha: c.sha, force: false }, "PATCH"); versao = c.sha; break; }
      catch (e) { if (e.status !== 422 || tentativa === 3) throw e; } // alguém publicou no meio: refaz sobre a versão nova
    }
    listar(); listarShopee();
  }

  /* ---- painel ---- */
  let mudou = false;
  window.addEventListener("beforeunload", (e) => { if (mudou) e.preventDefault(); });
  function aba(nome) {
    for (const n of ["lista", "form", "cores", "abas", "shopee"]) $("#aba-" + n).hidden = n !== nome;
    document.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aba === nome)));
  }
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => {
    const nome = b.dataset.aba; if (!$("#aba-" + nome).hidden) return;
    if (mudou && !confirm("Sair sem publicar o que você mudou?")) return;
    msg(""); mudou = false; if (nome === "form") preencher(null); if (nome === "cores") abrirCores(); if (nome === "abas") abrirAbas(); aba(nome);
  }));
  async function abrirPainel() { await lerProdutos(); tela("painel"); aba("lista"); listar(); await abrirShopee(); }
  const reais = (n) => typeof n === "number" ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "Sob consulta";
  const todasAbas = () => [...new Set([...abas, ...produtos.map((p) => p.category)])];
  function listar() {
    $("#categorias").replaceChildren(...todasAbas().map((c) => el("option", { value: c })));
    $("#aba-lista").replaceChildren(...produtos.map((p) => {
      const botao = (texto, acao, classe = "") => { const b = el("button", { type: "button", className: "cad-botao " + classe, textContent: texto }); b.onclick = () => acao(b); return b; };
      const mudarItem = (b, f, titulo, feito) => comBotao(b, $("#msg"), async () => { msg("Publicando..."); await publicar(f, titulo); msg(feito + " Aparece no site em 1 a 10 minutos."); });
      const cor = p.grupos ? "cor por parte" : p.colors ? "cliente escolhe a cor" : "cor fixa";
      return el("article", { className: "cad-item" }, el("img", { src: doSite(p.image), alt: "", loading: "lazy" }),
        el("div", {}, el("strong", { textContent: p.name }), el("small", { textContent: [reais(p.price), p.category, cor, p.model ? "com 3D" : "sem 3D", p.hiddenFromCatalog ? "ESCONDIDO" : ""].filter(Boolean).join(" · ") })),
        el("div", { className: "cad-acoes" },
          botao("Editar", () => { msg(""); preencher(p); aba("form"); }),
          botao(p.hiddenFromCatalog ? "Mostrar" : "Esconder", (b) => mudarItem(b, (l) => { const x = achar(l, p.id); if (p.hiddenFromCatalog) delete x.hiddenFromCatalog; else x.hiddenFromCatalog = true; }, "Mostra ou esconde " + p.name, "Pronto.")),
          botao("Excluir", (b) => { if (confirm(`Excluir "${p.name}" do site?`)) mudarItem(b, (l) => l.splice(l.indexOf(achar(l, p.id)), 1), "Exclui " + p.name, "Produto excluído."); }, "perigo")));
    }));
  }
  function achar(lista, id) { const p = lista.find((x) => x.id === id); if (!p) throw new Error("Este produto não existe mais no site. Atualize a página."); return p; }

  /* ---- formulário ---- */
  const form = $("#aba-form"), canvas = $("#previa-3d"), visor = criarVisor3D(canvas);
  let editando = null, fotoNova = null, paleta = [], escolhidas = new Set(), m3d = null, desenho = null, original = "", pincel = 0, modeloPath = "", pedido3d = 0;
  form.addEventListener("input", () => { mudou = true; });
  const modo = () => form.modo.value;
  const partes = () => modo() === "partes" ? form.partes.value.split(",").map(limpar).filter(Boolean) : [];
  // A loja monta os cartões com HTML: tira o que quebraria a página.
  const limpar = (s) => s.replace(/[<>]/g, "").replace(/"/g, "”").trim();

  function preencher(p) {
    editando = p; form.reset(); fotoNova = null; mudou = false;
    $("#form-titulo").textContent = p ? "Editar produto" : "Novo produto";
    $("#foto-previa").hidden = !p; if (p) $("#foto-previa").src = doSite(p.image);
    paleta = cores.map(({ name, hex }) => ({ name, hex }));
    for (const c of produtos.flatMap((x) => x.colors || [])) if (!paleta.some((x) => x.name === c.name)) paleta.push(c);
    if (p && p.colors) paleta = paleta.map((c) => p.colors.find((x) => x.name === c.name) || c);
    escolhidas = new Set((p && p.colors || cores).map((c) => c.name));
    if (p) { form.nome.value = p.name; form.categoria.value = p.category; form.preco.value = typeof p.price === "number" ? String(p.price).replace(".", ",") : ""; form.descricao.value = p.description; form.escondido.checked = !!p.hiddenFromCatalog; form.modo.value = p.grupos ? "partes" : p.colors ? "unica" : "fixa"; form.partes.value = (p.grupos || []).join(", "); }
    usar3D(null); modeloPath = p && p.model || ""; pincel = 0; atualizarCores();
    if (modeloPath) { const n = pedido3d; baixarModelo(doSite(modeloPath)).then(([info, buf]) => { if (n === pedido3d) usar3D({ info, buf }, true); }).catch(() => { if (n === pedido3d) msg("Não consegui abrir o 3D deste produto agora. Se publicar, ele continua como está.", true); }); }
  }

  function atualizarCores() {
    $("#campo-partes").hidden = modo() !== "partes"; $("#campo-cores").hidden = modo() === "fixa";
    $("#cores").replaceChildren(...paleta.map((c) => { const b = el("button", { type: "button", textContent: c.name + (acabou(c) ? " (acabou)" : "") }); b.style.setProperty("--swatch", c.hex); b.setAttribute("aria-pressed", String(escolhidas.has(c.name))); b.onclick = () => { mudou = true; if (!escolhidas.delete(c.name)) escolhidas.add(c.name); atualizarCores(); }; return b; }));
    // pincéis: as partes que o cliente colore e, depois, as cores fixas
    const livres = modo() === "partes" ? partes() : modo() === "unica" ? ["Cor que o cliente escolher"] : [];
    const lista = [...livres.map((nome, g) => ({ nome, g, hex: TONS[g % TONS.length] })), ...paleta.map((c) => ({ nome: (livres.length ? "Sempre " : "") + c.name, c: c.hex, hex: c.hex }))];
    pincel = Math.min(pincel, lista.length - 1); atualizarCores.lista = lista;
    $("#pinceis").replaceChildren(...lista.map((t, i) => { const b = el("button", { type: "button", textContent: t.nome }); b.style.setProperty("--swatch", t.hex); b.setAttribute("aria-pressed", String(i === pincel)); b.onclick = () => { pincel = i; atualizarCores(); }; return b; }));
    if (m3d) $("#dica-3d").textContent = (m3d.info.partes.length > 1 ? `Este modelo tem ${m3d.info.partes.length} peças. Escolha uma opção abaixo e toque na peça para pintar.` : "Este modelo é uma peça só: uma cor para tudo.") + " Use os botões embaixo se ele estiver deitado.";
  }
  form.querySelectorAll("[name=modo]").forEach((r) => r.addEventListener("change", () => { pincel = 0; atualizarCores(); }));
  form.partes.addEventListener("input", atualizarCores);
  $("#nova-cor").addEventListener("click", () => {
    const campo = $("#nova-cor-nome"), name = limpar(campo.value), hex = $("#nova-cor-hex").value; if (!name) return campo.focus();
    const i = paleta.findIndex((c) => c.name.toLowerCase() === name.toLowerCase());
    if (i >= 0) paleta[i] = { name: paleta[i].name, hex }; else paleta.push({ name, hex });
    escolhidas.add(i >= 0 ? paleta[i].name : name); campo.value = ""; mudou = true; atualizarCores();
  });

  form.foto.addEventListener("change", async () => {
    const arq = form.foto.files[0]; if (!arq) return;
    try {
      const img = await createImageBitmap(arq), f = Math.min(1, 1280 / Math.max(img.width, img.height)), c = el("canvas", { width: Math.round(img.width * f), height: Math.round(img.height * f) }), x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      fotoNova = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86)); // JPG porque a Shopee não aceita WebP
      $("#foto-previa").src = URL.createObjectURL(fotoNova); $("#foto-previa").hidden = false; msg("");
    } catch { fotoNova = null; form.foto.value = ""; msg("Não consegui abrir essa foto. Use JPG ou PNG.", true); }
  });

  /* ---- 3D do formulário ---- */
  const retrato = () => JSON.stringify([m3d.info.partes.map((p) => [p.m, p.g || 0, p.c || ""])]);
  function usar3D(m, doSiteJa = false) {
    pedido3d++; m3d = m; desenho = null; $("#bloco-3d").hidden = !m; original = "";
    if (!m) return;
    if (!visor.iniciar()) { $("#dica-3d").textContent = "Este navegador não mostra 3D."; return; }
    desenho = visor.criarModelo(m.info, m.buf); visor.ajustarCamera(m.info.tamanho);
    if (doSiteJa) original = retrato();
    atualizarCores();
  }
  function corPeca(_, i) {
    const p = m3d.info.partes[i]; if (p.c) return hex2rgb(p.c);
    if (modo() === "fixa") return hex2rgb("#8a8585");
    if (modo() === "unica") return hex2rgb((paleta.find((c) => escolhidas.has(c.name)) || { hex: "#8a8585" }).hex);
    return hex2rgb(TONS[(p.g || 0) % TONS.length]);
  }
  (function quadro(t) { requestAnimationFrame(quadro); if (desenho && canvas.clientWidth) visor.pintar(desenho, corPeca, t || 0); })(0);
  function pintarPeca(i) { const t = atualizarCores.lista[pincel], p = m3d.info.partes[i]; if (t.c) p.c = t.c; else { delete p.c; p.g = t.g; } mudou = true; }
  let inicio = [0, 0];
  canvas.addEventListener("pointerdown", (e) => { inicio = [e.clientX, e.clientY]; });
  canvas.addEventListener("click", (e) => { if (!desenho || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 6) return; const i = visor.pecaEm(desenho, e.clientX, e.clientY, performance.now()); if (i >= 0) pintarPeca(i); });
  $("#pintar-tudo").addEventListener("click", () => { if (m3d) m3d.info.partes.forEach((_, i) => pintarPeca(i)); });
  $("#tirar-3d").addEventListener("click", () => { usar3D(null); modeloPath = ""; form.modelo.value = ""; mudou = true; });
  const GIROS = { x: [1, 0, 0, 0, 0, 1, 0, -1, 0], y: [0, 0, -1, 0, 1, 0, 1, 0, 0], z: [0, 1, 0, -1, 0, 0, 0, 0, 1] };
  document.querySelectorAll("[data-giro]").forEach((b) => b.addEventListener("click", () => {
    if (!desenho) return; Arquivos.centralizar(m3d, GIROS[b.dataset.giro]);
    desenho.partes.forEach((p, i) => { p.mat = new Float32Array(m3d.info.partes[i].m); }); desenho.tam = m3d.info.tamanho; visor.ajustarCamera(desenho.tam); mudou = true;
  }));
  form.modelo.addEventListener("change", async () => {
    const arq = form.modelo.files[0]; if (!arq) return;
    msg("Abrindo o modelo 3D... arquivos grandes demoram um pouco."); await new Promise((ok) => setTimeout(ok, 50));
    const n = ++pedido3d;
    try { const m = await Arquivos.lerModelo(arq.name, await arq.arrayBuffer()); if (n !== pedido3d) return; pincel = 0; usar3D(m); msg(""); }
    catch (e) { console.error(e); form.modelo.value = ""; msg(e.message || "Não consegui abrir esse modelo.", true); }
  });

  $("#cancelar").addEventListener("click", () => { if (mudou && !confirm("Descartar o que você preencheu?")) return; mudou = false; msg(""); aba("lista"); });
  form.addEventListener("submit", (e) => { e.preventDefault(); comBotao($("#publicar"), $("#msg"), salvar); });
  async function salvar() {
    const falta = (texto) => { throw new Error(texto); };
    const nome = limpar(form.nome.value), escrita = limpar(form.categoria.value), categoria = todasAbas().find((a) => a.toLowerCase() === escrita.toLowerCase()) || escrita, descricao = limpar(form.descricao.value), bruto = form.preco.value.replace(/[R$\s]/g, "");
    const preco = Number(bruto.includes(",") ? bruto.replace(/\./g, "").replace(",", ".") : bruto), coresItem = modo() === "fixa" ? [] : paleta.filter((c) => escolhidas.has(c.name)), grupos = partes();
    if (!nome) falta("Escreva o nome do produto."); if (!categoria) falta("Escolha a categoria."); if (categoria.toLowerCase() === "todos") falta("\"Todos\" já é o nome da aba com tudo. Use outro na categoria.");
    if (!bruto || !(preco > 0)) falta("Escreva o preço, por exemplo 12,50."); if (!descricao) falta("Escreva a descrição.");
    if (!editando && !fotoNova) falta("Escolha uma foto.");
    if (modo() !== "fixa" && !coresItem.length) falta("Marque pelo menos uma cor."); if (modo() === "partes" && grupos.length < 2) falta("Escreva o nome de pelo menos duas partes, separados por vírgula.");
    if (new Set(grupos).size !== grupos.length) falta("Há duas partes com o mesmo nome.");
    if (m3d) {
      for (const p of m3d.info.partes) { if (modo() === "fixa") p.c = p.c || "#8a8585"; if ((p.g || 0) >= Math.max(1, grupos.length)) p.g = 0; }
      const vazia = grupos.find((_, g) => !m3d.info.partes.some((p) => !p.c && (p.g || 0) === g));
      if (vazia) falta(`No 3D, escolha "${vazia}" e toque nas peças que são dela.`);
    }
    const marca = Date.now().toString(36), slug = nome.normalize("NFD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_-]+/g, "-").slice(0, 50) || "produto", id = editando ? editando.id : slug + "-" + marca, arquivos = [];
    // nome novo a cada troca: assim o cliente nunca vê a foto ou o 3D antigo guardado no navegador
    let image = editando && editando.image, model = modeloPath;
    if (fotoNova) { image = `Fotos/produtos/${slug}-${marca}.jpg`; arquivos.push([image, fotoNova]); }
    if (m3d && (!original || retrato() !== original)) { model = `modelos/${slug}-${marca}`; arquivos.push([model + ".json", JSON.stringify(m3d.info)], [model + ".bin", m3d.buf]); }
    msg("Publicando... não feche a página.");
    const novo = { ...(editando || {}), id, name: nome, category: categoria, price: preco, description: descricao, image, model, grupos, colors: coresItem, hiddenFromCatalog: form.escondido.checked };
    for (const k of ["model", "hiddenFromCatalog"]) if (!novo[k]) delete novo[k]; for (const k of ["grupos", "colors"]) if (!novo[k].length) delete novo[k];
    const era = editando;
    await publicar((l) => { if (era) l[l.indexOf(achar(l, id))] = novo; else l.unshift(novo); if (!abas.includes(categoria)) abas.push(categoria); for (const c of coresItem) if (!cores.some((x) => x.name === c.name)) cores.push(c); }, (era ? "Edita " : "Cadastra ") + nome, arquivos);
    mudou = false; aba("lista"); msg(`"${nome}" publicado! Aparece no site em 1 a 10 minutos.`);
  }

  /* ---- cores ---- */
  const acabou = (c) => cores.some((x) => x.name === c.name && x.acabou);
  let rascunho = [], tonsNovos = new Set(), emTodos = new Set();
  function abrirCores() { rascunho = cores.map((c) => ({ ...c })); tonsNovos = new Set(); emTodos = new Set(); $("#cor-todos").checked = false; listarCores(); }
  function listarCores() {
    $("#cores-lista").replaceChildren(...rascunho.map((c) => {
      const caixa = el("input", { type: "checkbox", checked: !c.acabou }), bola = el("span", { className: "cad-bola" }), usos = produtos.filter((p) => (p.colors || []).some((x) => x.name === c.name)).length, tirar = el("button", { type: "button", className: "cad-botao perigo", textContent: "Excluir" }), estado = el("small"), linha = el("div", { className: "cad-cor" }, el("label", { className: "cad-op" }, caixa, bola, el("span", {}, c.name, estado)), tirar);
      const ver = () => { linha.classList.toggle("acabou", !!c.acabou); estado.textContent = (c.acabou ? "Acabou" : "Tenho") + (emTodos.has(c.name) ? " · entra em todos ao publicar" : ` · em ${usos} produto(s)`); };
      bola.style.setProperty("--swatch", c.hex); tirar.setAttribute("aria-label", "Excluir " + c.name);
      caixa.onchange = () => { mudou = true; if (caixa.checked) delete c.acabou; else c.acabou = true; ver(); };
      tirar.onclick = () => { if (usos) return msg(`${c.name} está em ${usos} produto(s). Desmarque como acabada ou tire de cada produto antes de excluir.`, true); mudou = true; rascunho.splice(rascunho.indexOf(c), 1); emTodos.delete(c.name); msg(""); listarCores(); };
      ver(); return linha;
    }));
  }
  $("#form-cor").addEventListener("submit", (e) => {
    e.preventDefault(); const campo = $("#cor-nome"), name = limpar(campo.value), hex = $("#cor-hex").value; if (!name) return campo.focus();
    const igual = rascunho.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (igual) { igual.hex = hex; tonsNovos.add(igual.name); } else rascunho.push({ name, hex });
    if ($("#cor-todos").checked) emTodos.add(igual ? igual.name : name);
    campo.value = ""; mudou = true; msg(""); listarCores();
  });
  $("#salvar-cores").addEventListener("click", (e) => comBotao(e.target, $("#msg"), async () => {
    if ($("#cor-nome").value.trim()) throw new Error("Você escreveu uma cor e não clicou em Adicionar.");
    msg("Publicando... não feche a página.");
    await publicar((l) => {
      cores = rascunho.map((c) => ({ ...c }));
      for (const p of l) for (const c of p.colors ? rascunho : []) {
        const x = p.colors.find((y) => y.name === c.name);
        if (x && tonsNovos.has(c.name)) x.hex = c.hex; else if (!x && emTodos.has(c.name)) p.colors.push({ name: c.name, hex: c.hex });
      }
    }, "Atualiza as cores");
    mudou = false; abrirCores(); msg("Cores publicadas! Aparecem no site em 1 a 10 minutos.");
  }));

  /* ---- abas da loja ---- */
  let rascAbas = [];
  function abrirAbas() { rascAbas = todasAbas().map((nome) => ({ de: nome, nome })); listarAbas(); }
  function listarAbas() {
    $("#abas-lista").replaceChildren(...rascAbas.map((a, i) => {
      const usos = produtos.filter((p) => p.category === a.de).length, campo = el("input", { value: a.nome, maxLength: 30 });
      campo.setAttribute("aria-label", "Nome da aba " + (i + 1)); campo.oninput = () => { a.nome = campo.value; mudou = true; };
      const botao = (texto, rotulo, acao, parado, classe = "") => { const b = el("button", { type: "button", className: "cad-botao " + classe, textContent: texto, disabled: !!parado, onclick: acao }); b.setAttribute("aria-label", rotulo + " " + (a.nome || "aba nova")); return b; };
      const mover = (d) => { rascAbas.splice(i, 1); rascAbas.splice(i + d, 0, a); mudou = true; listarAbas(); const b = $("#abas-lista").children[i + d].querySelectorAll("button"); (b[d < 0 ? 0 : 1].disabled ? b[d < 0 ? 1 : 0] : b[d < 0 ? 0 : 1]).focus(); };
      const tirar = () => { if (usos) return msg(`"${a.de}" tem ${usos} produto(s). Mude a categoria deles antes de excluir a aba.`, true); rascAbas.splice(i, 1); mudou = true; msg(""); listarAbas(); };
      return el("div", { className: "cad-aba" }, el("label", {}, el("small", { textContent: usos ? usos + " produto(s)" : "Sem produtos: não aparece" }), campo), el("div", { className: "cad-acoes" }, botao("↑", "Subir", () => mover(-1), i === 0), botao("↓", "Descer", () => mover(1), i === rascAbas.length - 1), botao("Excluir", "Excluir", tirar, false, "perigo")));
    }));
  }
  $("#aba-nova").addEventListener("click", () => { rascAbas.push({ de: "", nome: "" }); mudou = true; listarAbas(); $("#abas-lista").lastElementChild.querySelector("input").focus(); });
  $("#salvar-abas").addEventListener("click", (e) => comBotao(e.target, $("#msg"), async () => {
    const novas = rascAbas.map((a) => ({ de: a.de, nome: limpar(a.nome) })), nomes = novas.map((a) => a.nome);
    if (nomes.some((n) => !n)) throw new Error("Há uma aba sem nome.");
    if (new Set(["todos", ...nomes.map((n) => n.toLowerCase())]).size !== nomes.length + 1) throw new Error("Há abas com nome repetido. \"Todos\" já existe no site.");
    msg("Publicando... não feche a página.");
    await publicar((l) => { abas = nomes; for (const p of l) { const a = novas.find((x) => x.de === p.category); if (a) p.category = a.nome; } }, "Organiza as abas da loja");
    mudou = false; abrirAbas(); msg("Abas publicadas! Aparecem no site em 1 a 10 minutos.");
  }));

  /* ---- Shopee ---- */
  // Cor que acabou não vai para a planilha.
  function linhasDe(p) {
    const colors = (p.colors || []).filter((c) => !acabou(c)), semCor = p.colors && !colors.length;
    const r = Arquivos.linhasShopee(semCor || !p.colors ? { ...p, colors: undefined, grupos: undefined } : { ...p, colors }, sh.itens[p.id] || {}, sh.comuns, SITE);
    if (semCor) r.erros.push("ter alguma cor disponível");
    return r;
  }
  // shortcut: peso, medidas e estoque ficam só neste aparelho; passar para produtos.js se for exportar de vários.
  let plan = null, sh = { comuns: { fiscal: {} }, itens: {} }; const marcados = new Set();
  try { sh = { ...sh, ...JSON.parse(localStorage.getItem(SHOPEE) || "{}") }; } catch { /* começa do zero */ }
  const guardar = () => localStorage.setItem(SHOPEE, JSON.stringify(sh));
  const FISCAIS = [["ps_product_pre_order_dts", "Prazo de postagem, em dias (sob encomenda)"], ["ps_invoice_ncm", "NCM"], ["ps_invoice_cfop_same", "CFOP (mesmo estado)"], ["ps_invoice_cfop_diff", "CFOP (outro estado)"], ["ps_invoice_origin", "Origem"], ["ps_invoice_csosn", "CSOSN"], ["ps_invoice_cest", "CEST"], ["ps_invoice_measure_unit", "Unidade de medida"], ["ps_pis_cofins_cst_default", "CST PIS/Cofins"], ["ps_federal_state_taxes_default", "% total de tributos"], ["ps_operation_type_default", "Tipo de operação", ["1 - Revendedor", "2 - Fabricante"]]];
  async function abrirShopee() {
    const s = localStorage.getItem(PLANILHA); if (s && !plan) try { plan = await Arquivos.lerPlanilhaShopee(deB64(s).buffer); } catch { localStorage.removeItem(PLANILHA); }
    listarShopee();
  }
  $("#sh-arquivo").addEventListener("change", async (e) => {
    const arq = e.target.files[0]; if (!arq) return;
    try { const buf = await arq.arrayBuffer(); plan = await Arquivos.lerPlanilhaShopee(buf); try { localStorage.setItem(PLANILHA, await b64(buf)); } catch { /* sem espaço: vale só agora */ } msg(""); listarShopee(); }
    catch (x) { console.error(x); msg(x.message, true); }
  });
  function campo(rotulo, objeto, nome, extra = {}, opcoes) {
    const i = opcoes && opcoes.length ? el("select", {}, el("option", { value: "", textContent: "Não preencher" }), ...opcoes.map((o) => el("option", { value: o, textContent: o }))) : el("input", extra);
    if (extra.lista) i.setAttribute("list", extra.lista);
    i.value = objeto[nome] || ""; i.addEventListener("input", () => { objeto[nome] = i.value.trim(); guardar(); conferir(); });
    return el("label", {}, rotulo, i);
  }
  let conferir = () => {};
  function listarShopee() {
    $("#sh-corpo").hidden = !plan; if (!plan) return;
    $("#sh-estado").textContent = "Planilha carregada. Para trocar por uma mais nova, escolha o arquivo de novo.";
    $("#sh-categorias").replaceChildren(...plan.categorias.map((c) => el("option", { value: c })));
    $("#sh-comuns").replaceChildren(campo("Estoque", sh.comuns, "estoque", { inputMode: "numeric" }), campo("Categoria da Shopee", sh.comuns, "categoria", { lista: "sh-categorias", placeholder: "Digite para buscar" }), ...FISCAIS.filter(([k]) => plan.modelo.colunas[k]).map(([k, r, o]) => campo(r, sh.comuns.fiscal, k, {}, o || plan.opcoes[k])));
    for (const id of [...marcados]) if (!produtos.some((p) => p.id === id)) marcados.delete(id);
    const checagens = [];
    $("#sh-lista").replaceChildren(...produtos.map((p) => {
      const d = sh.itens[p.id] = sh.itens[p.id] || {}, c = el("input", { type: "checkbox", checked: marcados.has(p.id) }), aviso = el("p", {}), campos = el("div", { className: "sh-campos" }, campo("Peso (kg)", d, "peso", { inputMode: "decimal", placeholder: "0,15" }), campo("Compr. (cm)", d, "comprimento", { inputMode: "decimal" }), campo("Largura (cm)", d, "largura", { inputMode: "decimal" }), campo("Altura (cm)", d, "altura", { inputMode: "decimal" }), campo("Estoque", d, "estoque", { inputMode: "numeric", placeholder: "igual ao geral" }), campo("Categoria", d, "categoria", { lista: "sh-categorias", placeholder: "igual à geral" }));
      const item = el("div", { className: "sh-item" }, el("label", { className: "cad-op" }, c, el("img", { src: doSite(p.image), alt: "", loading: "lazy" }), `${p.name} (${reais(p.price)})`), campos, aviso);
      const ver = () => { const on = marcados.has(p.id), r = linhasDe(p); c.checked = on; campos.hidden = aviso.hidden = !on; item.classList.toggle("marcado", on); aviso.className = "sh-aviso" + (r.erros.length ? " falta" : ""); aviso.textContent = r.erros.length ? "Falta: " + r.erros.join(", ") + "." : [r.linhas.length > 1 ? r.linhas.length + " variações" : "Pronto", ...r.avisos].join(" · "); };
      c.onchange = () => { if (c.checked) marcados.add(p.id); else marcados.delete(p.id); conferir(); };
      checagens.push(ver); return item;
    }));
    conferir = () => { checagens.forEach((f) => f()); $("#sh-todos").checked = produtos.length > 0 && marcados.size === produtos.length; $("#sh-baixar").textContent = `Baixar planilha preenchida (${marcados.size})`; $("#sh-baixar").disabled = !marcados.size; };
    conferir();
  }
  $("#sh-todos").addEventListener("change", (e) => { marcados.clear(); if (e.target.checked) produtos.forEach((p) => marcados.add(p.id)); conferir(); });
  $("#sh-baixar").addEventListener("click", (e) => comBotao(e.target, $("#sh-msg"), async () => {
    const feitos = produtos.filter((p) => marcados.has(p.id)).map((p) => [p, linhasDe(p)]), ruins = feitos.filter(([, r]) => r.erros.length);
    if (ruins.length) throw new Error("Complete antes de baixar:\n" + ruins.map(([p, r]) => `${p.name}: falta ${r.erros.join(", ")}`).join("\n"));
    const envio = Object.fromEntries(Object.keys(plan.modelo.colunas).filter((k) => k.startsWith("channel_id.")).map((k) => [k, "Ligado"])); // a Shopee exige um canal de envio
    const linhas = feitos.flatMap(([, r]) => r.linhas.map((l) => ({ ...envio, ...l }))), url = URL.createObjectURL(await Arquivos.preencherPlanilha(plan, linhas));
    const a = el("a", { href: url, download: `shopee-apex3d-${new Date().toISOString().slice(0, 10)}.xlsx` }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    avisar($("#sh-msg"), `Planilha com ${feitos.length} produto(s) e ${linhas.length} linha(s). Envie na Central do Vendedor, em Criação em massa.`);
  }));

  tela(localStorage.getItem(COFRE) ? "login" : "config");
})();
