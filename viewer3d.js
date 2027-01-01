// Janela 3D da loja (o desenho fica em render3d.js). Escolha de cor antes de adicionar ao carrinho.
(function () {
  const modal = document.querySelector("[data-v3d]");
  if (!modal) return;
  const $ = (s) => modal.querySelector(s);
  const canvas = $("[data-v3d-canvas]");
  const titulo = $("[data-v3d-title]"), preco = $("[data-v3d-price]"), lista = $("[data-v3d-colors]"), nomeCor = $("[data-v3d-colorname]"), aviso = $("[data-v3d-note]"), foto = $("[data-v3d-photo]"), adicionar = $("[data-v3d-add]");
  const visor = criarVisor3D(canvas), cam = visor.cam;
  let produto = null, cor = null, grupoAtivo = 0, escolhas = [], abas = null, modelo = null, raf = 0, ultimo = null, aberto = false;

  // Tons neutros diferentes por grupo, para as peças não se confundirem antes da escolha.
  const NEUTROS = [[0.6, 0.6, 0.63], [0.95, 0.95, 0.95], [0.4, 0.4, 0.43]];
  function corDaParte(p) {
    if (p.c) return p.c;
    if (produto.grupos) { const c = escolhas[p.g]; return c ? hex2rgb(c.hex) : NEUTROS[p.g % NEUTROS.length]; }
    return hex2rgb((cor || produto.colors[0]).hex);
  }
  const corFinal = () => produto.grupos ? produto.grupos.map((n, i) => n + ": " + escolhas[i].name).join(", ") : (cor ? cor.name : "");

  function desenhar(t) {
    if (!aberto) return;
    raf = requestAnimationFrame(desenhar);
    visor.pintar(modelo, corDaParte, t);
  }
  // Miniatura do 3D nas cores escolhidas, para o carrinho. Vazia quando não há 3D.
  function miniatura() {
    if (!modelo || canvas.hidden) return "";
    visor.ajustarCamera(modelo.tam); cam.toque = true; cam.yaw = 0.3; cam.dist *= 0.85;
    visor.pintar(modelo, corDaParte, 0);
    const c = document.createElement("canvas"); c.width = c.height = 240;
    c.getContext("2d").drawImage(canvas, 0, 0, 240, 240); // na mesma tarefa do desenho, antes de o WebGL limpar o quadro
    return c.toDataURL();
  }

  /* ---- janela ---- */
  function resumo() {
    if (produto.grupos) return produto.grupos.map((n, i) => n + ": " + (escolhas[i] ? escolhas[i].name : "escolha")).join(" · ");
    return cor ? "Cor: " + cor.name : "Escolha uma cor";
  }
  function atualizar() {
    const atual = produto.grupos ? escolhas[grupoAtivo] : cor;
    lista.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(!!atual && b.dataset.nome === atual.name)));
    if (abas) abas.querySelectorAll("button").forEach((b, i) => { b.setAttribute("aria-pressed", String(i === grupoAtivo)); b.style.setProperty("--ponto", escolhas[i] ? escolhas[i].hex : "transparent"); });
    nomeCor.textContent = resumo();
    adicionar.disabled = produto.grupos ? produto.grupos.some((_, i) => !escolhas[i]) : (!!produto.colors && !cor);
  }
  function marcarCor(c) {
    if (produto.grupos) {
      escolhas[grupoAtivo] = c;
      const prox = produto.grupos.findIndex((_, i) => !escolhas[i] && i !== grupoAtivo);
      if (prox >= 0) grupoAtivo = prox;
    } else cor = c;
    atualizar();
  }
  async function abrir(id) {
    const pedido = products.find((p) => p.id === id); if (!pedido) return;
    produto = pedido;
    titulo.textContent = produto.name; preco.textContent = getProductPriceLabel(produto);
    foto.src = produto.image; foto.alt = produto.name;
    if (abas) abas.remove();
    abas = null; escolhas = []; grupoAtivo = 0;
    if (produto.grupos) {
      abas = document.createElement("div"); abas.className = "v3d-grupos"; abas.setAttribute("role", "group"); abas.setAttribute("aria-label", "Peça para colorir");
      produto.grupos.forEach((n, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => { grupoAtivo = i; atualizar(); }; abas.append(b); });
      lista.before(abas);
    }
    lista.hidden = !produto.colors;
    lista.replaceChildren(...(produto.colors || []).map((c) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.nome = c.name; b.title = c.name; b.setAttribute("aria-label", c.name); b.setAttribute("aria-pressed", "false");
      b.style.setProperty("--swatch", c.hex); b.onclick = () => marcarCor(c); return b;
    }));
    cor = null; modelo = null; aviso.textContent = ""; atualizar();
    if (!produto.colors) nomeCor.textContent = "Cores como na foto";
    modal.hidden = false; document.body.classList.add("is-v3d-open"); aberto = true;
    const comGL = produto.model && visor.iniciar();
    canvas.hidden = !comGL; foto.hidden = !!comGL;
    if (comGL) {
      aviso.textContent = "Carregando o 3D...";
      cancelAnimationFrame(raf); raf = requestAnimationFrame(desenhar);
      try { const m = await visor.carregar(pedido.model); if (produto !== pedido || !aberto) return; modelo = m; visor.ajustarCamera(modelo.tam); aviso.textContent = "Arraste para girar. Use a rolagem ou dois dedos para aproximar. Pré-visualização: a cor real pode variar um pouco."; canvas.focus({ preventScroll: true }); }
      catch (e) { if (produto !== pedido) return; canvas.hidden = true; foto.hidden = false; aviso.textContent = "Não foi possível mostrar o 3D agora. Você ainda pode escolher e adicionar."; }
    } else if (produto.model) aviso.textContent = "Seu navegador não mostra o 3D. Você ainda pode escolher e adicionar.";
    cancelAnimationFrame(raf); raf = requestAnimationFrame(desenhar);
    $("[data-v3d-close]").focus({ preventScroll: true });
  }
  function fechar() { aberto = false; cancelAnimationFrame(raf); modal.hidden = true; document.body.classList.remove("is-v3d-open"); }
  adicionar.addEventListener("click", () => { if (!produto || adicionar.disabled) return; addToCart(produto.id, corFinal(), miniatura()); fechar(); });
  modal.addEventListener("click", (e) => { if (e.target.closest("[data-v3d-close]")) fechar(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && aberto) fechar(); });
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-pick-color]"); if (b) abrir(b.dataset.pickColor); });
})();
