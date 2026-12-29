// Desenha a casa. Em cada imagem:
//   1. mapas de sombras do sol e dos candeeiros (só se alguma coisa mudou)
//   2. mapas de cubo dos reflexos (só se alguma coisa mudou)
//   3. cena em HDR
//   4. bloom e luz média
//   5. exposição, tone mapping e gama
//   6. filtros e segmentação

const estado = {
  escolhas: null,
  vista: 'exterior',
  mes: 12,
  dia: 21,
  hora: 11,
  nuvens: 0,
  luzes: 'auto',
  estores: 'mao', // 'mao' ou 'auto'
  gato: true,
  ev: 0,
  selecionado: null,
};

const cena = { objetos: [], texturas: {}, programas: {}, alvos: {}, mapasLuzes: {}, cubos: {}, mudou: true };

// cópia dos dados, para desfazer ao recomeçar o que se mudou à mão
const INICIAIS = JSON.parse(JSON.stringify({ MATERIAIS, MOVEIS, CANDEEIROS }));
function reporDados() {
  const copia = JSON.parse(JSON.stringify(INICIAIS));
  for (const m in MATERIAIS) Object.assign(MATERIAIS[m], copia.MATERIAIS[m]);
  MOVEIS.splice(0, MOVEIS.length, ...copia.MOVEIS);
  CANDEEIROS.splice(0, CANDEEIROS.length, ...copia.CANDEEIROS);
  for (const p of PAREDES) for (const v of p.vaos) v.descida = v.pedido = 0;
}

const LADO_MAPA_SOL = 2048,
  LADO_MAPA_LUZ = 1024;

// '#rrggbb' para RGB linear (os ecrãs usam sRGB; a conta da luz não)
const corLinear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function prepararCena() {
  const e = estado.escolhas,
    P = cena.programas;
  // textura branca para os materiais sem textura e normal virada para fora
  cena.branca = criarTextura(new Uint8Array([255, 255, 255, 255]), 1, 1);
  cena.normalLisa = criarTextura(new Uint8Array([128, 128, 255, 255]), 1, 1);
  if (e.texturas !== 'lisa' || e.relevo !== 'sem')
    for (const nome in TEXTURAS) cena.texturas[nome] = gerarTextura(nome, e.texturas === 'lisa' ? 'trilinear' : e.texturas);

  for (const m in MATERIAIS) MATERIAIS[m].linear = corLinear(MATERIAIS[m].cor);
  for (const o of cena.objetos) for (const p of o.pecas) p.vao = criarVAO(p.malha);

  P.cena = criarPrograma(shaderDeVertices(e), shaderDeFragmentos(e));
  P.sombra = criarPrograma(VS_POSICAO, FS_NADA);
  P.cor = criarPrograma(VS_POSICAO, FS_COR);
  P.ponto = criarPrograma(VS_PONTO, FS_PONTO);
  P.ceu = criarPrograma(VS_ECRA, FS_CEU);
  P.log = criarPrograma(VS_ECRA, FS_LOG);
  P.limiar = criarPrograma(VS_ECRA, CABECA_ECRA + FS_LIMIAR);
  P.gauss = criarPrograma(VS_ECRA, CABECA_ECRA + FS_GAUSS);
  P.final = criarPrograma(VS_ECRA, shaderFinal(e));
  P.copia = criarPrograma(VS_ECRA, FS_COPIA);
  P.espelho = criarPrograma(VS_POSICAO, FS_ESPELHO);
  P.sol = criarPrograma(VS_ECRA, FS_SOL);
  // filtro e segmentação: uma lista de passos sobre a imagem final
  const passos = [opcaoDe('filtro', e).glsl, ...opcaoDe('segmentacao', e).passos].filter(Boolean);
  cena.passos = passos.map((f) => criarPrograma(VS_ECRA, CABECA_ECRA + f));

  // retângulo do ecrã
  cena.ecra = gl.createVertexArray();
  gl.bindVertexArray(cena.ecra);
  cena.ecraVBO = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cena.ecraVBO);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  if (e.ambiente === 'oclusao') cena.ao = criarMapaDeOclusao(cena.objetos);
  prepararLuzes();
  if (e.sombras !== 'sem') {
    cena.mapaSol = criarMapaDeSombras(LADO_MAPA_SOL, LADO_MAPA_SOL);
    for (const s of SALAS) {
      desenharMapaDasLuzes(s);
    }
  }
  prepararReflexos();
  cena.gato = novoGato();
  cena.umPixel = criarAlvo(1, 1, gl.RGBA8);
  cena.umPonto = criarAlvo(1, 1, gl.RGBA32F);
  juntarProfundidade(cena.umPonto);
  cena.media = criarAlvo(64, 64, gl.RGBA16F, true);
  cena.pequena = criarAlvo(160, 90, gl.RGBA8);
  cena.mudou = true;
}

// Candeeiros de cada divisão, com o de teto em primeiro (o shader aceita 6)
function prepararLuzes() {
  cena.luzesDaSala = {};
  for (const s of SALAS)
    cena.luzesDaSala[s.id] = CANDEEIROS.filter((c) => c.sala === s.id)
      .map(luzDoCandeeiro)
      .slice(0, 6);
}

// Apaga tudo o que está na placa gráfica, para começar de novo
function limparCena() {
  for (const o of cena.objetos) for (const p of o.pecas) if (p.vao) apagarVAO(p.vao);
  for (const n in cena.programas) gl.deleteProgram(cena.programas[n].p);
  for (const p of cena.passos || []) gl.deleteProgram(p.p);
  for (const n in cena.texturas) {
    gl.deleteTexture(cena.texturas[n].cor);
    gl.deleteTexture(cena.texturas[n].normal);
  }
  for (const t of [cena.branca, cena.normalLisa, cena.ao]) if (t) gl.deleteTexture(t);
  for (const a of [
    cena.mapaSol,
    cena.media,
    cena.pequena,
    cena.umPixel,
    cena.umPonto,
    ...Object.values(cena.cubos),
    ...Object.values(cena.alvos),
    ...Object.values(cena.mapasLuzes),
  ])
    apagarAlvo(a);
  Object.assign(cena, {
    objetos: [],
    texturas: {},
    programas: {},
    passos: [],
    alvos: {},
    mapasLuzes: {},
    cubos: {},
    mapaSol: null,
    pega: null,
    ao: null,
    salaDoGato: null,
    centros: null,
  });
}

// ---- mapas de sombras ----

function desenharProfundidade(viewProjection, objetos) {
  gl.enable(gl.DEPTH_TEST);
  const p = cena.programas.sombra;
  gl.useProgram(p.p);
  enviar(p, { viewProjection });
  for (const o of objetos)
    for (const q of o.pecas)
      if (!MATERIAIS[q.material].alfa) {
        // o vidro não faz sombra
        enviar(p, { model: q.M || o.M });
        gl.bindVertexArray(q.vao.vao);
        gl.drawArrays(gl.TRIANGLES, 0, q.vao.n);
      }
}

// O sol está muito longe: raios paralelos, projeção ortográfica
function desenharMapaDoSol(luz) {
  const R = 14,
    centro = [1.4, -0.1, 1],
    olho = somar(centro, vezes(luz.direcao, 40)),
    cima = Math.abs(luz.direcao[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1];
  cena.luzSol = multiplicar(ortografica(-R, R, -R, R, 5, 80), olharPara(olho, centro, cima));
  usarAlvo(cena.mapaSol);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  desenharProfundidade(
    cena.luzSol,
    cena.objetos.filter((o) => !o.exterior && !(o.gato && !estado.gato)),
  );
}

// Os candeeiros estão perto: projeção em perspetiva, um quadrado do mapa para cada um
function desenharMapaDasLuzes(sala) {
  const candeeiros = CANDEEIROS.filter((c) => c.sala === sala.id).slice(0, 6);
  let mapa = cena.mapasLuzes[sala.id];
  if (!mapa || mapa.quantos !== candeeiros.length) {
    apagarAlvo(mapa);
    mapa = cena.mapasLuzes[sala.id] = criarMapaDeSombras(LADO_MAPA_LUZ * Math.max(1, candeeiros.length), LADO_MAPA_LUZ);
    mapa.quantos = candeeiros.length;
  }
  usarAlvo(mapa);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  mapa.luzes = candeeiros.map((c, i) => {
    const doTeto = c.tipo === 'teto',
      olho = doTeto ? [c.pos[0], c.pos[1], 2.5] : c.pos,
      alvo = doTeto ? [c.pos[0], c.pos[1], 0] : c.alvo,
      deitado = Math.hypot(alvo[0] - olho[0], alvo[1] - olho[1]) > 0.1;
    const VP = multiplicar(
      perspetiva(doTeto ? 150 : Math.min(150, 2 * c.angulo + 6), 1, 0.08, 12),
      olharPara(olho, alvo, deitado ? [0, 0, 1] : [0, 1, 0]),
    );
    gl.viewport(i * LADO_MAPA_LUZ, 0, LADO_MAPA_LUZ, LADO_MAPA_LUZ);
    // o próprio candeeiro não tapa a sua luz
    desenharProfundidade(
      VP,
      cena.objetos.filter((o) => o.sala === sala.id && !o.cobre && o.candeeiro !== c && !(o.gato && !estado.gato)),
    );
    return VP;
  });
}

// O gato mexe-se: à noite refaz-se em cada imagem o mapa da divisão onde está e, quando sai, o da que deixou
function sombraDoGato(luz) {
  if (!cena.mapaSol || !luzesAcesas(luz)) return;
  const aqui = estado.gato ? cena.objetos.find((o) => o.gato).sala : null;
  for (const s of SALAS) if (s.id === aqui || s.id === cena.salaDoGato) desenharMapaDasLuzes(s);
  cena.salaDoGato = aqui;
}

// Há sol no chão à volta de (x, y)? Pergunta-se ao mapa de sombras em 12 pontos e lê-se a resposta num píxel.
function temSolNoChao(x, y, luz) {
  const e = estado.escolhas;
  if (luz.corSol[1] < 8 || e.reflexao === 'ambiente' || e.shading === 'arame') return false; // noite, nuvens ou métodos sem sol
  if (!cena.mapaSol) return true; // sem sombras o sol chega a todo o lado
  if (!cena.luzSol) return false;
  usarAlvo(cena.umPixel);
  gl.useProgram(cena.programas.sol.p);
  ligarTextura(cena.programas.sol, 'mapaSol', 3, cena.mapaSol.textura);
  desenharEcra(cena.programas.sol, null, { luzSol: cena.luzSol, centro: [x, y] });
  const cor = new Uint8Array(4);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, cor);
  return cor[0] > 150;
}

// ---- cena ----

const visivelNaVista = (o) => !(estado.vista === 'semTeto' && o.cobre) && !(o.gato && !estado.gato);
const luzesAcesas = (luz) => (estado.luzes === 'auto' ? luz.sol.altura < 1 : estado.luzes === 'sim');

// Uniforms que dependem da divisão onde está a peça
function uniformsDaSala(p, id, luz, acesas) {
  const s = SALAS.find((q) => q.id === id),
    L = s && acesas ? cena.luzesDaSala[id] : [];
  const encher = (f, n) => {
    const v = L.flatMap(f);
    while (v.length < 6 * n) v.push(0);
    return v;
  };
  enviar(p, {
    ambientLight: s ? cena.ambientes[id] : luz.corCeu,
    sala: s ? s.ret : [0, 0, 0, 0],
    lightCount: L.length,
    lightPosition: encher((l) => l.pos, 3),
    lightColor: encher((l) => l.cor, 3),
    lightCone: encher((l) => l.cone, 4),
  });
  const mapa = cena.mapasLuzes[id];
  ligarTextura(p, 'mapaLuzes', 4, mapa ? mapa.textura : cena.branca);
  if (mapa && L.length) enviar(p, { luzCandeeiro: encher((l, i) => mapa.luzes[i], 16) });
}

function uniformsDoMaterial(p, m, acesa, luz) {
  const t = cena.texturas[m.textura],
    janelasAcesas = m.textura === 'fachada' && luz.sol.altura < 0 && estado.escolhas.texturas !== 'lisa';
  enviar(p, {
    'material.diffuse': m.linear,
    'material.specular': [m.ks, m.ks, m.ks],
    'material.shininess': m.n,
    'material.roughness': m.rug,
    'material.metallic': m.metal,
    alpha: m.alfa || 1,
    texScale: t ? t.metros : 1,
    windows: m.textura === 'fachada' ? 1 : 0,
    // as janelas dos prédios só acendem se houver textura, que é quem diz onde elas estão
    emission: janelasAcesas ? [0.03, 0.0225, 0.0126] : acesa ? [0.35, 0.28, 0.18] : [0, 0, 0],
  });
  ligarTextura(p, 'diffuseMap', 0, t ? t.cor : cena.branca);
  ligarTextura(p, 'normalMap', 1, t ? t.normal : cena.normalLisa);
}

function desenharPecas(p, luz, acesas, vidros, { espelho, entra, olho }) {
  let sala, material, cubo; // só se enviam uniforms quando mudam
  const arame = estado.escolhas.shading === 'arame';
  for (const o of cena.objetos) {
    if (!visivelNaVista(o) || (entra && !entra(o))) continue;
    for (const q of o.pecas) {
      if (!!MATERIAIS[q.material].alfa !== vidros) continue;
      if (o === espelho && q.material === 'espelho') continue; // desenhado à parte
      if (q.sala !== sala) {
        sala = q.sala;
        uniformsDaSala(p, sala, luz, acesas);
      }
      if (p.uniforms.cubo && cuboDaPeca(o, q, olho) !== cubo) {
        cubo = cuboDaPeca(o, q, olho);
        uniformsDoReflexo(p, cubo, luz);
      }
      const acesa = acesas && q.material === 'abajur',
        chave = q.material + acesa;
      if (chave !== material) {
        material = chave;
        uniformsDoMaterial(p, MATERIAIS[q.material], acesa, luz);
      }
      const M = q.M || o.M;
      enviar(p, { model: M, normalMatrix: matrizNormais(M) });
      gl.bindVertexArray(q.vao.vao);
      if (arame) gl.drawElements(gl.LINES, 2 * q.vao.n, gl.UNSIGNED_INT, 0);
      else gl.drawArrays(gl.TRIANGLES, 0, q.vao.n);
    }
  }
}

// destino: textura onde fica a imagem. O resto é opcional:
//   plano     na imagem de um espelho, corta o que está atrás dele
//   espelho   o que está à vista, para lhe colar a imagem
//   origem, programa, entra   nos mapas de cubo: desenha-se logo no destino, com que shader e que objetos entram
function desenharCena(
  cam,
  luz,
  destino,
  { plano, espelho, origem = cena.alvos.cena, programa: p = cena.programas.cena, entra } = {},
) {
  const arame = estado.escolhas.shading === 'arame',
    opcoes = { espelho, entra, olho: cam.olho };
  usarAlvo(origem);
  if (arame)
    gl.clearColor(0.02, 0.02, 0.02, 1); // na malha, linhas claras em fundo escuro
  else gl.clearColor(0.7, 0.7, 0.68, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (!arame) {
    // céu, atrás de tudo
    gl.disable(gl.DEPTH_TEST);
    desenharEcra(cena.programas.ceu, null, {
      direita: cam.direita,
      cima: cam.cima,
      frente: cam.frente,
      sunDirection: luz.direcao,
      sunColor: luz.corSol,
      skyColor: luz.corCeu,
      quente: luz.quente,
      nuvens: estado.nuvens,
      noite: luz.deNoite ? 1 : 0,
      hora: estado.hora,
      disco: entra ? 0 : 1, // nos reflexos o sol já entra pela parte especular
    });
  }

  const acesas = luzesAcesas(luz);
  cena.ambientes = {};
  for (const s of SALAS) cena.ambientes[s.id] = ambienteDaSala(s, luz, acesas, estado);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(p.p);
  enviar(p, {
    view: cam.view,
    projection: cam.projection,
    viewerPosition: cam.olho,
    sunDirection: luz.direcao,
    sunColor: luz.corSol,
    plano: plano ? [...plano.N, -plano.d] : [0, 0, 0, 1],
  });
  if (cena.mapaSol) {
    enviar(p, { luzSol: cena.luzSol });
    ligarTextura(p, 'mapaSol', 3, cena.mapaSol.textura);
  }
  if (cena.ao) ligarTextura(p, 'aoMap', 2, cena.ao);
  enviar(p, { gato: estado.gato ? pontasDoGato(cena.gato) : [99, 99, 99, 99] });
  desenharPecas(p, luz, acesas, false, opcoes);
  if (espelho) {
    desenharVidroDoEspelho(espelho, cam);
    gl.useProgram(p.p);
  }

  // vidros no fim, misturados com o que está atrás (alpha blending, aula 9)
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  desenharPecas(p, luz, acesas, true, opcoes);
  gl.depthMask(true);
  gl.disable(gl.BLEND);

  // junta as 4 amostras de cada píxel e passa para uma textura
  if (origem === destino) return;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, origem.fbo);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, destino.fbo);
  const { largura: L, altura: H } = destino;
  gl.blitFramebuffer(0, 0, L, H, 0, 0, L, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
}

// ---- pós-processamento ----

function desenharEcra(p, textura, uniforms = {}) {
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(p.p);
  if (textura) ligarTextura(p, 'screenTexture', 0, textura);
  enviar(p, uniforms);
  gl.bindVertexArray(cena.ecra);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

function posProcessar(luz) {
  const P = cena.programas,
    A = cena.alvos,
    e = estado.escolhas;
  if (e.exposicao === 'automatica') {
    usarAlvo(cena.media);
    desenharEcra(P.log, A.hdr.textura);
    gl.bindTexture(gl.TEXTURE_2D, cena.media.textura);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  if (opcaoDe('efeitos', e).bloom) {
    usarAlvo(A.meia1);
    desenharEcra(P.limiar, A.hdr.textura, { limiar: 2.5 * Math.max(luz.ceu, luzesAcesas(luz) ? 0.15 : 0.002) });
    for (let i = 0; i < 4; i++) {
      // vai e vem entre duas texturas
      usarAlvo(A.meia2);
      desenharEcra(P.gauss, A.meia1.textura, { direcao: [i + 1, 0] });
      usarAlvo(A.meia1);
      desenharEcra(P.gauss, A.meia2.textura, { direcao: [0, i + 1] });
    }
  }

  let destino = cena.passos.length ? A.ldr1 : null;
  usarAlvo(destino);
  gl.useProgram(P.final.p);
  if (A.meia1) ligarTextura(P.final, 'bloomTexture', 1, A.meia1.textura);
  ligarTextura(P.final, 'mediaLog', 2, cena.media.textura);
  desenharEcra(P.final, A.hdr.textura, { ev: estado.ev });

  if (e.segmentacao !== 'nenhuma') analisarImagem(A.ldr1.textura, e.segmentacao);
  cena.passos.forEach((p, i) => {
    const origem = destino;
    destino = i === cena.passos.length - 1 ? null : origem === A.ldr1 ? A.ldr2 : A.ldr1;
    usarAlvo(destino);
    desenharEcra(p, origem.textura, {
      limiarOtsu: cena.limiar,
      centros: cena.centros ? cena.centros.flat().map((v) => v / 255) : [],
    });
  });
}

// Lê uma cópia pequena da imagem para calcular o limiar ou os centros
function analisarImagem(textura, metodo) {
  usarAlvo(cena.pequena);
  desenharEcra(cena.programas.copia, textura);
  const rgba = new Uint8Array(160 * 90 * 4);
  gl.readPixels(0, 0, 160, 90, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  if (metodo === 'kmeans') cena.centros = centrosKMeans(rgba, cena.centros, cena.centros ? 1 : 10);
  else cena.limiar = limiarDeOtsu(rgba);
}

// ---- escolher um objeto com o rato ----

// O que está debaixo do píxel (x, y)? Desenha-se a cena só para esse píxel: antes da projeção acrescenta-se
// uma escala e uma translação que o esticam até encher uma imagem de 1x1. Cada fragmento escreve
// onde está no mundo e o número do objeto. exceto: objeto que não conta (o que se leva na mão).
function lerPonto(x, y, exceto) {
  const p = cena.programas.ponto,
    cam = cena.camara,
    { width: L, height: A } = gl.canvas;
  const lupa = multiplicar(escala(L, A, 1), translacao(1 - (2 * x + 1) / L, 1 - (2 * y + 1) / A, 0));
  usarAlvo(cena.umPonto);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(p.p);
  enviar(p, { viewProjection: multiplicar(lupa, multiplicar(cam.projection, cam.view)), olho: cam.olho });
  for (const o of cena.objetos)
    if (o !== exceto && visivelNaVista(o)) {
      enviar(p, { numero: o.id });
      for (const q of o.pecas) {
        enviar(p, { model: q.M || o.M });
        gl.bindVertexArray(q.vao.vao);
        gl.drawArrays(gl.TRIANGLES, 0, q.vao.n);
      }
    }
  const r = new Float32Array(4);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, r);
  const numero = Math.floor(r[3] / 8),
    face = r[3] % 8,
    N = [0, 0, 0];
  if (!numero) return null;
  N[face >> 1] = face & 1 ? 1 : -1;
  return { o: cena.objetos.find((o) => o.id === numero), p: [r[0], r[1], r[2]], N };
}
function objetoEm(x, y) {
  const ponto = lerPonto(x, y);
  return ponto ? ponto.o : null;
}
function juntarProfundidade(alvo) {
  alvo.z = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER, alvo.z);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, alvo.largura, alvo.altura);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, alvo.z);
}

// Malha do objeto escolhido, em linhas verdes por cima da imagem
function desenharSelecao() {
  const o = estado.selecionado,
    p = cena.programas.cor;
  if (!o || !visivelNaVista(o)) return;
  const linhas = o.pecas.reduce((s, q) => s + q.vao.n, 0); // com muitos triângulos, linhas mais transparentes
  usarAlvo(null);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(p.p);
  enviar(p, {
    viewProjection: multiplicar(cena.camara.projection, cena.camara.view),
    cor: [0.32, 0.71, 0, limitar(500 / linhas, 0.04, 0.4)],
  });
  for (const q of o.pecas) {
    enviar(p, { model: q.M || o.M });
    gl.bindVertexArray(q.vao.vao);
    gl.drawElements(gl.LINES, 2 * q.vao.n, gl.UNSIGNED_INT, 0);
  }
  gl.disable(gl.BLEND);
}

// ---- uma imagem ----

function ajustarTamanho() {
  const c = gl.canvas,
    k = Math.min(window.devicePixelRatio || 1, 1.5),
    L = Math.max(2, Math.round(c.clientWidth * k)),
    A = Math.max(2, Math.round(c.clientHeight * k));
  if (cena.alvos.cena && c.width === L && c.height === A) return;
  c.width = L;
  c.height = A;
  for (const n in cena.alvos) apagarAlvo(cena.alvos[n]);
  const meia = [Math.ceil(L / 2), Math.ceil(A / 2), gl.RGBA16F];
  cena.alvos = {
    cena: criarAlvoDaCena(L, A),
    hdr: criarAlvo(L, A, gl.RGBA16F),
    reflexo: criarAlvo(L, A, gl.RGBA16F),
    meia1: criarAlvo(...meia),
    meia2: criarAlvo(...meia),
    ldr1: criarAlvo(L, A, gl.RGBA8),
    ldr2: criarAlvo(L, A, gl.RGBA8),
  };
}

function desenhar(segundos) {
  ajustarTamanho();
  const luz = luzDoDia(estado);
  if (estado.gato) {
    const o = cena.objetos.find((q) => q.gato),
      g = cena.gato;
    if (!cena.pega || cena.pega.o !== o) passearGato(g, segundos, (x, y) => temSolNoChao(x, y, luz));
    poseDoGato(o, g);
    const sala = salaEm(g.x, g.y); // recebe a luz da divisão onde está
    if (sala) for (const p of [o, ...o.pecas]) p.sala = sala;
  }
  moverEstores(segundos, luz);
  if (cena.pega && cena.pega.corpo) levarNaMao(cena.pega, segundos);
  moverCorpos(segundos);
  if (cena.mapaSol && (cena.mudou || estado.gato)) desenharMapaDoSol(luz);
  sombraDoGato(luz);
  atualizarReflexos(luz);
  cena.mudou = false;
  cena.camara = matrizesDaCamara(gl.canvas.width / gl.canvas.height, opcaoDe('projecao', estado.escolhas));
  const espelho = espelhoAVista(cena.camara);
  if (espelho) {
    const plano = planoDoEspelho(espelho);
    desenharCena(camaraRefletida(cena.camara, plano), luz, cena.alvos.reflexo, { plano });
    gl.flush(); // as duas passagens usam o mesmo framebuffer: garante que a primeira acaba antes de se limpar
  }
  desenharCena(cena.camara, luz, cena.alvos.hdr, { espelho });
  posProcessar(luz);
  desenharSelecao();
}
