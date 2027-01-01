// Motor 3D da Apex 3D: sem bibliotecas, só WebGL2. Usado pela loja (viewer3d.js) e pelo cadastro (cadastro.js).
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

function criarVisor3D(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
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
  let prog = null, uVP, uM, uCor, uOlho, uPlano;
  function iniciar() {
    if (prog || !gl) return !!prog;
    const vs = "#version 300 es\nin vec3 p;uniform mat4 uVP,uM;out vec3 w;void main(){vec4 q=uM*vec4(p,1.);w=q.xyz;gl_Position=uVP*q;}";
    const fs = "#version 300 es\nprecision highp float;in vec3 w;uniform vec3 uCor,uOlho;uniform bool uPlano;out vec4 o;void main(){" +
      "if(uPlano){o=vec4(uCor,1.);return;}" +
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
      prog = p; uVP = gl.getUniformLocation(p, "uVP"); uM = gl.getUniformLocation(p, "uM"); uCor = gl.getUniformLocation(p, "uCor"); uOlho = gl.getUniformLocation(p, "uOlho"); uPlano = gl.getUniformLocation(p, "uPlano");
      gl.enable(gl.DEPTH_TEST); return true;
    } catch (e) { return false; }
  }

  function criarModelo(info, buf) {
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
    return { partes, tam: info.tamanho };
  }
  const baixados = new Map();
  async function carregar(base) {
    if (baixados.has(base)) return baixados.get(base);
    const [info, buf] = await baixarModelo(base);
    const modelo = criarModelo(info, buf); baixados.set(base, modelo);
    return modelo;
  }

  function ajustarCamera(tam) {
    const r = Math.hypot(...tam) / 2;
    cam.alvo = [0, tam[1] / 2, 0]; cam.dist = r / Math.sin(0.5 / 2) * 1.08; cam.min = cam.dist * 0.5; cam.max = cam.dist * 2.2;
    cam.yaw = 0; cam.pitch = 0.12; cam.toque = false; cam.t0 = performance.now();
  }

  function pintar(modelo, corDaParte, t, plano = false) {
    if (!modelo || !prog) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const yaw = cam.yaw + (cam.toque || reduzir ? 0 : Math.sin((t - cam.t0) / 1400) * 0.42);
    const e = [cam.alvo[0] + cam.dist * Math.sin(yaw) * Math.cos(cam.pitch), cam.alvo[1] + cam.dist * Math.sin(cam.pitch), cam.alvo[2] + cam.dist * Math.cos(yaw) * Math.cos(cam.pitch)];
    const vp = mul(persp(0.5, w / h, cam.dist * 0.05, cam.dist * 6), olhar(e, cam.alvo, [0, 1, 0]));
    gl.useProgram(prog); gl.uniformMatrix4fv(uVP, false, vp); gl.uniform3f(uOlho, e[0], e[1], e[2]); gl.uniform1i(uPlano, plano ? 1 : 0);
    modelo.partes.forEach((p, i) => { gl.uniform3fv(uCor, corDaParte(p, i)); gl.uniformMatrix4fv(uM, false, p.mat); gl.bindVertexArray(p.m.vao); gl.drawElements(gl.TRIANGLES, p.m.n, p.m.tipo, 0); });
    gl.bindVertexArray(null);
  }

  // Índice da peça sob o ponto da tela (ou -1): pinta cada peça com um número no lugar da cor e lê o pixel.
  function pecaEm(modelo, clientX, clientY, t) {
    pintar(modelo, (_, i) => [((i + 1) & 255) / 255, ((i + 1) >> 8) / 255, 0], t, true);
    const q = canvas.getBoundingClientRect(), px = new Uint8Array(4);
    gl.readPixels(Math.floor((clientX - q.left) / q.width * canvas.width), Math.floor((q.bottom - clientY) / q.height * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const i = px[0] + px[1] * 256 - 1;
    return px[3] === 255 && i < modelo.partes.length ? i : -1;
  }

  /* ---- arrastar e zoom ---- */
  const dedos = new Map(); let dist0 = 0;
  const zoom = (f) => { cam.dist = Math.max(cam.min, Math.min(cam.max, cam.dist * f)); };
  const inclinar = (d) => { cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + d)); };
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); cam.toque = true; if (dedos.size === 2) { const [a, b] = [...dedos.values()]; dist0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  canvas.addEventListener("pointermove", (e) => {
    const a = dedos.get(e.pointerId); if (!a) return;
    if (dedos.size === 1) { cam.yaw -= (e.clientX - a[0]) * 0.008; inclinar((e.clientY - a[1]) * 0.008); }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist0) zoom(dist0 / d); dist0 = d; }
  });
  const soltar = (e) => { dedos.delete(e.pointerId); dist0 = 0; };
  canvas.addEventListener("pointerup", soltar); canvas.addEventListener("pointercancel", soltar);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.toque = true; zoom(1 + Math.sign(e.deltaY) * 0.1); }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (!k) return;
    e.preventDefault(); cam.toque = true; cam.yaw += k[0]; inclinar(k[1]);
  });

  return { cam, iniciar, criarModelo, carregar, ajustarCamera, pintar, pecaEm };
}

async function baixarModelo(base) {
  const pegar = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error("Modelo 3D não encontrado."); return r; };
  const [info, buf] = await Promise.all([pegar(base + ".json"), pegar(base + ".bin")]);
  return [await info.json(), await buf.arrayBuffer()];
}
