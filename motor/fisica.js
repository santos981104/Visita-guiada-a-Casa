// Física dos objetos soltos: caem, batem, rodam e, se forem de vidro, partem-se.
//
// Um corpo é uma caixa com um centro (pos), uma rotação R, uma velocidade v e uma velocidade angular w.
// A casa é um conjunto de caixas alinhadas com os eixos. Há choque quando um dos pontos do corpo entra numa caixa.

const GRAVIDADE = 9.8; // m/s²
const PASSO_MAXIMO = 0.008; // m que um corpo anda, no máximo, entre duas verificações
const ATRITO = 0.45;
const VELOCIDADE_QUE_PARTE = 2.4; // m/s: a de uma queda de 30 cm
const VIDROS = ['cristal', 'espelho', 'ecra'];

const rodaR = (R, r) => aplicar(R, r, 0);

// Rotação de um ângulo (em radianos) à volta de um eixo qualquer (fórmula de Rodrigues)
function rotacaoEixo([x, y, z], angulo) {
  const c = Math.cos(angulo),
    s = Math.sin(angulo),
    k = 1 - c;
  return [
    ...[c + x * x * k, y * x * k + z * s, z * x * k - y * s, 0],
    ...[x * y * k - z * s, c + y * y * k, z * y * k + x * s, 0],
    ...[x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0],
    ...[0, 0, 0, 1],
  ];
}

// ---- caixas ----

// Caixa que envolve uma malha: [mínimos, máximos]
function caixaDaMalha(malha) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < malha.length; i += TAMANHO_VERTICE)
    for (let e = 0; e < 3; e++) {
      min[e] = Math.min(min[e], malha[i + e]);
      max[e] = Math.max(max[e], malha[i + e]);
    }
  return [min, max];
}
const cantos = ([a, b]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]);

// As caixas das peças de um objeto, no sítio onde ele está. Só se refazem quando a matriz muda.
function caixasNoMundo(o) {
  if (o.caixasDe === o.M) return o.caixasMundo;
  o.caixasDe = o.M;
  o.caixasMundo = o.caixas.map((c) => {
    const p = cantos(c).map((q) => aplicar(o.M, q));
    const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((e) => f(...p.map((q) => q[e]))));
    for (let e = 0; e < 3; e++)
      if (max[e] - min[e] < 0.02) {
        const meio = (min[e] + max[e]) / 2; // as placas finas engrossam, para nada as atravessar
        [min[e], max[e]] = [meio - 0.01, meio + 0.01];
      }
    return [min, max];
  });
  return o.caixasMundo;
}

const tocam = ([a, b], [c, d]) => a[0] < d[0] && b[0] > c[0] && a[1] < d[1] && b[1] > c[1] && a[2] < d[2] && b[2] > c[2];

// Caixas da casa que tocam numa zona. Cada uma traz o objeto a que pertence.
function caixasPerto(zona, exceto) {
  const perto = [];
  for (const o of cena.objetos) {
    if (o === exceto || o.exterior || o.gato || o.estore || o.caco || !o.caixas || (o.cobre && estado.vista === 'semTeto'))
      continue;
    for (const c of caixasNoMundo(o)) if (tocam(c, zona)) perto.push({ caixa: c, o });
  }
  return perto;
}

// Altura do chão: dentro de casa é 0, fora é a do terreno
function chaoEm(x, y) {
  if (x > PLANTA.x0 && x < PLANTA.x1 && y > PLANTA.y0 && y < PLANTA.y1) return 0;
  const [e, n] = aplicar(rotacaoZ(LOCAL.rotacao), [x, y, 0]);
  return altura(e + LOCAL.este, n + LOCAL.norte) - alturaDoLote() - 0.2;
}

// ---- corpos ----

function criarCorpo(o, redondo) {
  const juntar = (f, i) => [0, 1, 2].map((e) => f(...o.caixas.map((c) => c[i][e])));
  const min = juntar(Math.min, 0),
    max = juntar(Math.max, 1);
  const centro = vezes(somar(min, max), 0.5),
    meias = vezes(subtrair(max, min), 0.5);
  // pontos de contacto: os cantos das peças ou, se for uma peça só, uma grelha 3x3x3 à volta da caixa
  let pontos = [];
  if (o.caixas.length > 1 && o.caixas.length < 15) pontos = o.caixas.flatMap(cantos).map((p) => subtrair(p, centro));
  else
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1])
        for (const k of [-1, 0, 1]) {
          const r = redondo && i && j ? 0.707 : 1; // nos objetos redondos os cantos vêm para dentro
          if (i || j || k) pontos.push([i * r * meias[0], j * r * meias[1], k * meias[2]]);
        }
  return {
    centro,
    meias,
    pontos,
    pos: aplicar(o.M, centro),
    R: [...o.M.slice(0, 12), 0, 0, 0, 1],
    v: [0, 0, 0],
    w: [0, 0, 0],
    inercia: interno(meias, meias) / 3, // por quilo, igual em todos os eixos (aproximação)
    vidro: o.pecas.some((p) => VIDROS.includes(p.material)),
    dorme: true, // parado: não se fazem contas
    parado: 0,
  };
}

// M = T(pos) · R · T(-centro). A luz de um candeeiro e a divisão acompanham o objeto.
function aplicarCorpo(o) {
  const c = o.corpo;
  o.M = multiplicar(translacao(...c.pos), multiplicar(c.R, translacao(...vezes(c.centro, -1))));
  const sala = salaEm(c.pos[0], c.pos[1]);
  for (const p of [o, ...o.pecas]) p.sala = sala;
  if (o.movel) Object.assign(o.movel, { x: c.pos[0], y: c.pos[1], sala, noAr: baseDe(o) > 0.1 });
  if (o.candeeiro) {
    o.candeeiro.pos = aplicar(o.M, o.lampada.pos);
    o.candeeiro.alvo = aplicar(o.M, o.lampada.alvo);
    o.candeeiro.sala = sala;
  }
  cena.mudou = true;
}
const baseDe = (o) => Math.min(...caixasNoMundo(o).map((c) => c[0][2]));

function acordar(o) {
  Object.assign(o.corpo, { dorme: false, preso: false, parado: 0, vigia: 0.6, ponta: null });
}
// Acorda o que está encostado a um objeto (por exemplo, o que estava em cima dele)
function acordarVizinhos(o) {
  const zonas = caixasNoMundo(o).map(([a, b]) => [a.map((v) => v - 0.03), b.map((v) => v + 0.03)]);
  for (const q of cena.objetos)
    if (q !== o && q.corpo && q.corpo.dorme && !q.corpo.preso && caixasNoMundo(q).some((c) => zonas.some((z) => tocam(c, z))))
      acordar(q);
}

// ---- movimento ----

function moverCorpos(segundos) {
  const acordados = cena.objetos.filter((o) => o.corpo && !o.corpo.dorme && !(cena.pega && cena.pega.o === o));
  if (!acordados.length) return;
  const partidos = new Set(),
    salas = [];
  for (const o of acordados) {
    salas.push(o.sala);
    moverCorpo(o, segundos, partidos);
    aplicarCorpo(o);
    salas.push(o.sala);
  }
  for (const o of partidos) estilhacar(o);
  atualizarLuzes(salas);
  if (acordados.every((o) => o.corpo.dorme)) arrumarNoFim();
}

function moverCorpo(o, segundos, partidos) {
  const c = o.corpo,
    alcance = comprimento(c.meias) + comprimento(c.v) * segundos + 0.05;
  const perto = caixasPerto([c.pos.map((p) => p - alcance), c.pos.map((p) => p + alcance)], o);
  const passos = Math.ceil(Math.max((comprimento(c.v) * segundos) / PASSO_MAXIMO, segundos / 0.004)),
    dt = segundos / passos;
  for (let i = 0; i < passos && !c.dorme; i++) {
    c.v[2] -= GRAVIDADE * dt;
    c.pos = somar(c.pos, vezes(c.v, dt));
    const giro = comprimento(c.w);
    if (giro > 1e-4) c.R = multiplicar(rotacaoEixo(vezes(c.w, 1 / giro), giro * dt), c.R);

    const pancada = resolverContactos(o, perto, partidos);
    if (c.vidro && pancada.forca > VELOCIDADE_QUE_PARTE) partidos.add(o);
    if (pancada.apoios) c.w = vezes(c.w, 1 - 3 * dt);
    // adormece com três apoios e quase sem energia, ou se em 0,6 s não saiu do sítio
    const energia = interno(c.v, c.v) + interno(c.w, c.w) * c.inercia;
    c.parado = energia < 0.012 && pancada.apoios > 2 ? c.parado + dt : 0;
    c.vigia -= dt;
    let imovel = false;
    if (c.vigia < 0) {
      const ponta = somar(c.pos, rodaR(c.R, c.meias));
      imovel = pancada.apoios && c.ponta && comprimento(subtrair(ponta, c.ponta)) < 0.012;
      Object.assign(c, { vigia: 0.6, ponta });
    }
    if (c.parado > 0.25 || imovel || c.pos[2] < -20) Object.assign(c, { dorme: true, v: [0, 0, 0], w: [0, 0, 0] });
  }
}

// Procura os pontos do corpo que estão dentro de uma caixa ou do chão e empurra-os para fora
function resolverContactos(o, perto, partidos) {
  const c = o.corpo,
    pontos = c.pontos.map((p) => somar(c.pos, rodaR(c.R, p)));
  let forca = 0,
    apoios = 0;
  const empurrar = (contactos, outro) => {
    // contactos: [ponto, normal, quanto entrou]
    if (!contactos.length) return;
    const fundo = contactos.reduce((a, b) => (b[2] > a[2] ? b : a));
    // Todos os pontos respondem ao mesmo tempo e cada um dá a sua parte. Repete-se para o conjunto acertar.
    for (let vez = 0; vez < 5; vez++) {
      let v = c.v,
        w = c.w;
      for (const [p, n] of contactos) {
        const choque = chocar(c, subtrair(p, c.pos), n);
        if (!choque) continue;
        forca = Math.max(forca, choque.forca);
        v = somar(v, vezes(choque.v, 1 / contactos.length));
        w = somar(w, vezes(choque.w, 1 / contactos.length));
        if (!vez && outro && outro.corpo && choque.forca > 0.6) baterNoOutro(outro, choque.forca, vezes(n, 1 / contactos.length));
      }
      Object.assign(c, { v, w });
    }
    apoios += contactos.length;
    c.pos = somar(c.pos, vezes(fundo[1], Math.max(0, fundo[2] - 0.0005)));
  };

  // o outro objeto também sente a pancada
  const baterNoOutro = (outro, forca, n) => {
    if (outro.corpo.vidro && forca > VELOCIDADE_QUE_PARTE) partidos.add(outro);
    else if (!outro.corpo.preso) {
      acordar(outro);
      outro.corpo.v = somar(outro.corpo.v, vezes(n, -0.6 * forca));
    }
  };

  const noChao = [];
  for (const p of pontos) {
    const z = chaoEm(p[0], p[1]);
    if (p[2] < z) noChao.push([p, [0, 0, 1], z - p[2]]);
  }
  empurrar(noChao);
  for (const { caixa, o: outro } of perto) {
    const dentro = [];
    for (const p of pontos) {
      const saida = saidaDaCaixa(p, caixa);
      if (saida) dentro.push([p, ...saida]);
    }
    empurrar(dentro, outro);
  }
  return { forca, apoios };
}

// Se o ponto está dentro da caixa, devolve a face mais perto: [normal, distância]
function saidaDaCaixa(p, [min, max]) {
  let melhor = Infinity,
    n = null;
  for (let e = 0; e < 3; e++) {
    const a = p[e] - min[e],
      b = max[e] - p[e];
    if (a <= 0 || b <= 0) return null;
    if (Math.min(a, b) < melhor) {
      melhor = Math.min(a, b);
      n = [0, 0, 0];
      n[e] = a < b ? -1 : 1;
    }
  }
  return [n, melhor];
}

// Choque num ponto r (a partir do centro) com uma superfície de normal n.
// Devolve o que muda nas duas velocidades e a velocidade da pancada.
function chocar(c, r, n) {
  const v = somar(c.v, externo(c.w, r)),
    vn = interno(v, n);
  if (vn >= 0) return null; // já se está a afastar
  // quanto custa mudar a velocidade do ponto nesta direção: parte vai para o centro, parte para a rotação
  const custa = (direcao) => 1 + comprimento(externo(r, direcao)) ** 2 / c.inercia;
  const ressalto = vn < -0.6 ? 0.25 : 0,
    j = (-(1 + ressalto) * vn) / custa(n);
  let impulso = vezes(n, j);
  // atrito: trava o que desliza ao longo da superfície
  const vt = subtrair(v, vezes(n, vn)),
    desliza = comprimento(vt);
  if (desliza > 1e-4) {
    const t = vezes(vt, -1 / desliza);
    impulso = somar(impulso, vezes(t, Math.min(ATRITO * j, desliza / custa(t))));
  }
  return { v: impulso, w: vezes(externo(r, impulso), 1 / c.inercia), forca: -vn };
}

// ---- partir ----

// Divide os triângulos grandes em quatro, até nenhum lado passar do tamanho
function dividirTriangulos(malha, tamanho) {
  const T = TAMANHO_VERTICE,
    saida = [],
    fila = [];
  for (let i = 0; i < malha.length; i += 3 * T) fila.push([0, 1, 2].map((k) => malha.slice(i + k * T, i + (k + 1) * T)));
  while (fila.length) {
    const [a, b, c] = fila.pop(),
      lado = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (Math.max(lado(a, b), lado(b, c), lado(c, a)) < tamanho) {
      saida.push([a, b, c]);
      continue;
    }
    const meio = (p, q) => p.map((v, k) => (v + q[k]) / 2);
    const [ab, bc, ca] = [meio(a, b), meio(b, c), meio(c, a)];
    fila.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }
  return saida;
}

// Escolhem-se pontos ao acaso na malha e cada triângulo vai para o caco do ponto mais perto (como no k-means, aula 11)
function estilhacar(o) {
  const c = o.corpo,
    grande = Math.max(...c.meias),
    triangulos = [];
  for (const p of o.pecas)
    for (const t of dividirTriangulos(transformar(p.malha, o.M), limitar(grande / 6, 0.012, 0.09)))
      triangulos.push({ t, material: p.material, meio: [0, 1, 2].map((e) => (t[0][e] + t[1][e] + t[2][e]) / 3) });
  const n = Math.round(limitar(60 * grande, 22, 40)),
    centros = Array.from({ length: n }, () => triangulos[Math.floor(Math.random() * triangulos.length)].meio);
  const cacos = centros.map(() => []);
  for (const tri of triangulos) {
    const d = centros.map((q) => comprimento(subtrair(q, tri.meio)));
    cacos[d.indexOf(Math.min(...d))].push(tri);
  }

  for (const caco of cacos) {
    if (!caco.length) continue;
    const pecas = caco.map(({ t, material }) => peca(t.flat(), material));
    const q = novoObjeto('Caco de vidro', o.sala, pecas, identidade(), estilhacar, [], { caco: true });
    q.caixas = [caixaDaMalha(q.pecas.flatMap((p) => p.malha))];
    q.corpo = criarCorpo(q);
    q.corpo.vidro = false; // um caco já não se parte
    q.corpo.pontos = cantos([vezes(q.corpo.meias, -1), q.corpo.meias]);
    // os cacos saltam para fora do centro
    const fora = normalizar(subtrair(q.corpo.pos, c.pos));
    q.corpo.v = somar(vezes(c.v, 0.4), somar(vezes(fora, entreValores(0.4, 1.6)), [0, 0, entreValores(0.2, 1.4)]));
    q.corpo.w = [0, 0, 0].map(() => entreValores(-12, 12));
    acordar(q);
    acrescentarObjeto(q);
  }
  acordarVizinhos(o);
  retirarObjeto(o);
}

function acrescentarObjeto(o) {
  o.id = ++cena.ultimoId;
  for (const p of o.pecas) {
    p.sala = o.sala;
    p.vao = criarVAO(p.malha);
  }
  cena.objetos.push(o);
}
function retirarObjeto(o) {
  for (const p of o.pecas) apagarVAO(p.vao);
  cena.objetos.splice(cena.objetos.indexOf(o), 1);
  if (o.candeeiro) CANDEEIROS.splice(CANDEEIROS.indexOf(o.candeeiro), 1);
  if (o.movel) MOVEIS.splice(MOVEIS.indexOf(o.movel), 1);
  if (cena.pega && cena.pega.o === o) cena.pega = null;
  if (estado.selecionado === o) deixarDeSelecionar();
}
