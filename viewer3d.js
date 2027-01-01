// Visualizador 3D da Apex 3D: sem bibliotecas, só WebGL2. Escolha de cor antes de adicionar ao carrinho.
(function () {
  const modal = document.querySelector("[data-v3d]");
  if (!modal) return;
  const $ = (s) => modal.querySelector(s);
  const canvas = $("[data-v3d-canvas]");
  const titulo = $("[data-v3d-title]"), preco = $("[data-v3d-price]"), lista = $("[data-v3d-colors]"), nomeCor = $("[data-v3d-colorname]"), aviso = $("[data-v3d-note]"), foto = $("[data-v3d-photo]"), adicionar = $("[data-v3d-add]");
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  let produto = null, cor = null, grupoAtivo = 0, escolhas = [], abas = null, modelo = null, raf = 0, ultimo = null, aberto = false;
  const cam = { yaw: 0, pitch: 0.12, dist: 1, min: 1, max: 1, alvo: [0, 0, 0], toque: false, t0: 0 };
  const reduzir = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- matrizes (coluna por coluna, como o WebGL espera) ---- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (f, asp, n, fa) => { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (fa + n) / (n - fa); o[11] = -1; o[14] = 2 * fa * n / (n - fa); return o; };
  const olhar = (e, c, up) => {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; const lz = Math.hypot(...z); z = z.map((v) => v / lz);
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const lx = Math.hypot(...x); x = x.map((v) => v / lx);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
  };

  /* ---- programa de desenho ---- */
  let prog = null, uVP, uM, uCor, uOlho;
  function iniciarGL() {
    if (prog || !gl) return !!prog;
    const vs = "#version 300 es\nin vec3 p;uniform mat4 uVP,uM;out vec3 w;void main(){vec4 q=uM*vec4(p,1.);w=q.xyz;gl_Position=uVP*q;}";
    const fs = "#version 300 es\nprecision highp float;in vec3 w;uniform vec3 uCor,uOlho;out vec4 o;void main(){" +
      "vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 v=normalize(uOlho-w);if(dot(n,v)<0.)n=-n;" +
      "vec3 l1=normalize(vec3(.4,.8,.7)),l2=normalize(vec3(-.7,.2,.4));" +
      "float d=max(dot(n,l1),0.)*.75+max(dot(n,l2),0.)*.3;float h=.5+.5*n.y;" +
      // Piso mínimo e luz de contorno: sem eles o preto vira uma silhueta sem relevo.
      "vec3 c=max(uCor,vec3(.07))*(.26+.16*h+d*.9);float s=pow(max(dot(n,normalize(l1+v)),0.),40.)*.22+pow(1.-abs(dot(n,v)),3.)*.14;" +
      "c+=vec3(s);o=vec4(pow(clamp(c,0.,1.),vec3(1./1.1)),1.);}";
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    try {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      prog = p; uVP = gl.getUniformLocation(p, "uVP"); uM = gl.getUniformLocation(p, "uM"); uCor = gl.getUniformLocation(p, "uCor"); uOlho = gl.getUniformLocation(p, "uOlho");
      gl.enable(gl.DEPTH_TEST); return true;
    } catch (e) { return false; }
  }

  const carregados = new Map();
  async function carregar(base) {
    if (carregados.has(base)) return carregados.get(base);
    const [info, buf] = await Promise.all([fetch(base + ".json").then((r) => { if (!r.ok) throw new Error(); return r.json(); }), fetch(base + ".bin").then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); })]);
    const meshes = new Map(), partes = [];
    for (const p of info.partes) {
      const k = p.v + ":" + p.i; let m = meshes.get(k);
      if (!m) {
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(buf, p.v, p.n * 3), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
        const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.w === 4 ? new Uint32Array(buf, p.i, p.t * 3) : new Uint16Array(buf, p.i, p.t * 3), gl.STATIC_DRAW);
        m = { vao, n: p.t * 3, tipo: p.w === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; meshes.set(k, m);
      }
      partes.push({ m, mat: new Float32Array(p.m), c: p.c ? hex2rgb(p.c) : null, g: p.g || 0 });
    }
    gl.bindVertexArray(null);
    const pronto = { partes, tam: info.tamanho }; carregados.set(base, pronto);
    return pronto;
  }

  function ajustarCamera(tam) {
    const r = Math.hypot(...tam) / 2;
    cam.alvo = [0, tam[1] / 2, 0]; cam.dist = r / Math.sin(0.5 / 2) * 1.08; cam.min = cam.dist * 0.5; cam.max = cam.dist * 2.2;
    cam.yaw = 0; cam.pitch = 0.12; cam.toque = false; cam.t0 = performance.now();
  }
  function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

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
    pintar(t);
  }
  function pintar(t) {
    if (!modelo || !prog) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const yaw = cam.yaw + (cam.toque || reduzir ? 0 : Math.sin((t - cam.t0) / 1400) * 0.42);
    const e = [cam.alvo[0] + cam.dist * Math.sin(yaw) * Math.cos(cam.pitch), cam.alvo[1] + cam.dist * Math.sin(cam.pitch), cam.alvo[2] + cam.dist * Math.cos(yaw) * Math.cos(cam.pitch)];
    const vp = mul(persp(0.5, w / h, cam.dist * 0.05, cam.dist * 6), olhar(e, cam.alvo, [0, 1, 0]));
    gl.useProgram(prog); gl.uniformMatrix4fv(uVP, false, vp); gl.uniform3f(uOlho, e[0], e[1], e[2]);
    for (const p of modelo.partes) { gl.uniform3fv(uCor, corDaParte(p)); gl.uniformMatrix4fv(uM, false, p.mat); gl.bindVertexArray(p.m.vao); gl.drawElements(gl.TRIANGLES, p.m.n, p.m.tipo, 0); }
    gl.bindVertexArray(null);
  }

  // Miniatura do 3D nas cores escolhidas, para o carrinho. Vazia quando não há 3D.
  function miniatura() {
    if (!modelo || canvas.hidden) return "";
    ajustarCamera(modelo.tam); cam.toque = true; cam.yaw = 0.3; cam.dist *= 0.85;
    pintar(0);
    const c = document.createElement("canvas"); c.width = c.height = 240;
    c.getContext("2d").drawImage(canvas, 0, 0, 240, 240); // na mesma tarefa do desenho, antes de o WebGL limpar o quadro
    return c.toDataURL();
  }

  /* ---- arrastar e zoom ---- */
  const dedos = new Map(); let dist0 = 0;
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); cam.toque = true; if (dedos.size === 2) { const [a, b] = [...dedos.values()]; dist0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  canvas.addEventListener("pointermove", (e) => {
    const a = dedos.get(e.pointerId); if (!a) return;
    if (dedos.size === 1) { cam.yaw -= (e.clientX - a[0]) * 0.008; cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + (e.clientY - a[1]) * 0.008)); }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist0) cam.dist = Math.max(cam.min, Math.min(cam.max, cam.dist * dist0 / d)); dist0 = d; }
  });
  const soltar = (e) => { dedos.delete(e.pointerId); dist0 = 0; };
  canvas.addEventListener("pointerup", soltar); canvas.addEventListener("pointercancel", soltar);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.toque = true; cam.dist = Math.max(cam.min, Math.min(cam.max, cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (!k) return;
    e.preventDefault(); cam.toque = true; cam.yaw += k[0]; cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + k[1]));
  });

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
    const comGL = produto.model && iniciarGL();
    canvas.hidden = !comGL; foto.hidden = !!comGL;
    if (comGL) {
      aviso.textContent = "Carregando o 3D...";
      cancelAnimationFrame(raf); raf = requestAnimationFrame(desenhar);
      try { const m = await carregar(pedido.model); if (produto !== pedido || !aberto) return; modelo = m; ajustarCamera(modelo.tam); aviso.textContent = "Arraste para girar. Use a rolagem ou dois dedos para aproximar. Pré-visualização: a cor real pode variar um pouco."; canvas.focus({ preventScroll: true }); }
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
