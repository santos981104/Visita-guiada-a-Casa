// Funções para falar com o WebGL 2: programas, buffers, texturas e framebuffers.
// O WebGL 2 é o OpenGL dos browsers; as chamadas são as mesmas dos hands-on.

let gl = null;

function iniciarWebGL(canvas) {
  gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) throw new Error('Este browser não tem WebGL 2.');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('A placa gráfica não desenha em texturas com vírgula (HDR).');
  gl.getExtension('OES_texture_float_linear');
}

function compilar(tipo, codigo) {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, codigo);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + codigo);
  return s;
}

// Compila os dois shaders e guarda onde fica cada uniform
function criarPrograma(vertices, fragmentos) {
  const p = gl.createProgram();
  gl.attachShader(p, compilar(gl.VERTEX_SHADER, vertices));
  gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, fragmentos));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const u = gl.getActiveUniform(p, i),
      nome = u.name.replace('[0]', '');
    uniforms[nome] = { lugar: gl.getUniformLocation(p, u.name), tipo: u.type };
  }
  return { p, uniforms };
}

// Envia valores para os uniforms. Os que o shader não usa são ignorados.
function enviar(programa, valores) {
  for (const nome in valores) {
    const u = programa.uniforms[nome],
      v = valores[nome];
    if (!u) continue;
    switch (u.tipo) {
      case gl.FLOAT:
        gl.uniform1f(u.lugar, v);
        break;
      case gl.INT:
      case gl.SAMPLER_2D:
      case gl.SAMPLER_CUBE:
        gl.uniform1i(u.lugar, v);
        break;
      case gl.FLOAT_VEC2:
        gl.uniform2fv(u.lugar, v);
        break;
      case gl.FLOAT_VEC3:
        gl.uniform3fv(u.lugar, v);
        break;
      case gl.FLOAT_VEC4:
        gl.uniform4fv(u.lugar, v);
        break;
      case gl.FLOAT_MAT3:
        gl.uniformMatrix3fv(u.lugar, false, v);
        break;
      case gl.FLOAT_MAT4:
        gl.uniformMatrix4fv(u.lugar, false, v);
        break;
    }
  }
}

// Põe uma textura numa unidade e diz ao sampler qual é
function ligarTextura(programa, nome, unidade, textura, tipo = gl.TEXTURE_2D) {
  if (!programa.uniforms[nome]) return;
  gl.activeTexture(gl.TEXTURE0 + unidade);
  gl.bindTexture(tipo, textura);
  gl.uniform1i(programa.uniforms[nome].lugar, unidade);
}

// VAO e VBO de uma malha. atributos: [lugar, quantos números, posição no vértice]
function criarVAO(numeros) {
  const vao = gl.createVertexArray(),
    vbo = gl.createBuffer(),
    bytes = 4 * TAMANHO_VERTICE;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numeros), gl.STATIC_DRAW);
  for (const [lugar, n, inicio] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 2, 6],
    [3, 3, 8],
  ]) {
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, n, gl.FLOAT, false, bytes, 4 * inicio);
  }
  // índices das arestas, para desenhar a malha em linhas
  const n = numeros.length / TAMANHO_VERTICE,
    arestas = new Uint32Array(n * 2);
  for (let i = 0; i < n; i += 3) arestas.set([i, i + 1, i + 1, i + 2, i + 2, i], 2 * i);
  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, arestas, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, vbo, ebo, n };
}

function apagarVAO(v) {
  gl.deleteVertexArray(v.vao);
  gl.deleteBuffer(v.vbo);
  gl.deleteBuffer(v.ebo);
}

function criarTextura(rgba, largura, altura, { filtro = 'trilinear', repetir = true, sRGB = false } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, sRGB ? gl.SRGB8_ALPHA8 : gl.RGBA8, largura, altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  const perto = filtro === 'nearest' ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, perto);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro === 'trilinear' ? gl.LINEAR_MIPMAP_LINEAR : perto);
  if (filtro === 'trilinear') {
    gl.generateMipmap(gl.TEXTURE_2D);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameteri(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  const borda = repetir ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, borda);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, borda);
  return t;
}

// Framebuffer que desenha para uma textura (aula 10). formato: RGBA16F para HDR, RGBA8 para a imagem final.
function criarAlvo(largura, altura, formato, mipmaps = false) {
  const textura = gl.createTexture(),
    fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  gl.texStorage2D(gl.TEXTURE_2D, mipmaps ? Math.floor(Math.log2(Math.max(largura, altura))) + 1 : 1, formato, largura, altura);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
  return { fbo, textura, largura, altura };
}

// Mapa de cubo em HDR: uma textura com seis faces e um framebuffer para desenhar em cada uma, com profundidade
function criarCubo(lado) {
  const textura = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, textura);
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(lado) + 1, gl.RGBA16F, lado, lado);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const z = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, z);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, lado, lado);
  const fbos = [0, 1, 2, 3, 4, 5].map((i) => {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, textura, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    return fbo;
  });
  return { textura, fbos, z };
}

// Framebuffer da cena: cor HDR e profundidade, com 4 amostras por píxel para alisar os contornos
function criarAlvoDaCena(largura, altura) {
  const fbo = gl.createFramebuffer(),
    cor = gl.createRenderbuffer(),
    z = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER, cor);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA16F, largura, altura);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cor);
  gl.bindRenderbuffer(gl.RENDERBUFFER, z);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, largura, altura);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
  return { fbo, cor, z, largura, altura };
}

// Framebuffer só com profundidade, para os mapas de sombras
function criarMapaDeSombras(largura, altura) {
  const textura = gl.createTexture(),
    fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, largura, altura);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, textura, 0);
  gl.drawBuffers([gl.NONE]);
  return { fbo, textura, largura, altura };
}

function apagarAlvo(a) {
  if (!a) return;
  for (const f of a.fbos || [a.fbo]) gl.deleteFramebuffer(f);
  if (a.textura) gl.deleteTexture(a.textura);
  for (const r of [a.cor, a.z]) if (r) gl.deleteRenderbuffer(r);
}

function usarAlvo(alvo) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, alvo ? alvo.fbo : null);
  gl.viewport(0, 0, alvo ? alvo.largura : gl.canvas.width, alvo ? alvo.altura : gl.canvas.height);
}
