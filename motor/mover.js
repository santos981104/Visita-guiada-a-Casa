// Pegar nos objetos, pousá-los e atirá-los.
//
// Os leves (corpos, em fisica.js) vão na mão: seguem o rato por cima do que lá estiver.
// Os pesados (sofá, camas, armários) deslizam pelo chão e não atravessam nada.

const NA_PAREDE = ['espelho', 'armarioParede', 'televisao', 'bengaleiro'];
const LEVES = ['cadeira', 'planta', 'espelho', 'televisao'];
const FIXOS = ['teto', 'foco', 'espelho']; // candeeiros que não se tiram do sítio

const seAgarra = (o) =>
  !!o.solto || (!!o.movel && LEVES.includes(o.movel.tipo)) || (!!o.candeeiro && !FIXOS.includes(o.candeeiro.tipo));
const vaiAParede = (o) => !!o.movel && ['espelho', 'televisao'].includes(o.movel.tipo);
const podeMover = (o) => !!o && (!!o.gato || !!o.corpo || !!o.movel);
const podeRodar = (o) => !!o && (!!o.corpo || (!!o.movel && !NA_PAREDE.includes(o.movel.tipo)));

function prepararCorpo(o) {
  if (o.candeeiro) o.lampada = { pos: o.candeeiro.pos, alvo: o.candeeiro.alvo };
  o.corpo = criarCorpo(o, !o.movel && !['livro', 'tabua'].includes(o.funcao.name));
  o.corpo.preso = vaiAParede(o); // pendurado: não cai
  aplicarCorpo(o);
}

// ---- onde está o rato na casa ----

// Linha que passa pelo olho e pelo píxel do rato: origem e direção
function linhaDoRato([px, py]) {
  const cam = cena.camara,
    lado = somar(vezes(cam.direita, px), vezes(cam.cima, py));
  if (estado.escolhas.projecao === 'ortografica')
    return { origem: somar(cam.olho, vezes(lado, cam.escalaOrto)), direcao: cam.frente };
  return { origem: cam.olho, direcao: normalizar(somar(cam.frente, lado)) };
}
// e onde essa linha corta um plano (N · p = d)
function pontoNoPlano(ecra, { N, d }) {
  const { origem, direcao } = linhaDoRato(ecra),
    t = (d - interno(N, origem)) / interno(N, direcao);
  return t > 0 && t < 80 ? somar(origem, vezes(direcao, t)) : null;
}

// ---- levar um corpo na mão ----

function pegarCorpo(o, rato) {
  acordarVizinhos(o); // o que estava em cima dele cai
  const c = o.corpo;
  Object.assign(c, { v: [0, 0, 0], w: [0, 0, 0], dorme: true });
  return { o, corpo: true, rato, historia: [], destino: c.pos, naParede: false, giro: Math.atan2(c.R[1], c.R[0]) / RAD };
}

// Em cada imagem: vê o que está debaixo do rato e leva o objeto para lá, aos poucos
function levarNaMao(pega, segundos) {
  const { o, rato } = pega,
    c = o.corpo,
    agora = c.pos;
  pega.destino = sitioPara(pega, lerPonto(...rato.pixel, o));
  c.pos = somar(agora, vezes(subtrair(pega.destino, agora), 1 - Math.exp(-20 * segundos)));
  const antes = o.sala;
  aplicarCorpo(o);
  atualizarLuzes([antes, o.sala]);
}

// Centro do objeto para ele assentar no ponto: em cima de uma mesa, pendurado numa parede ou encostado a ela
function sitioPara(pega, ponto) {
  const { o, rato } = pega,
    c = o.corpo;
  c.R = rotacaoZ(pega.giro);
  if (ponto && vaiAParede(o) && !ponto.N[2]) {
    const { p, N } = ponto,
      R = rotacaoZ(ANGULO_FRENTE[N[0] ? (N[0] > 0 ? '+x' : '-x') : N[1] > 0 ? '+y' : '-y']),
      pos = somar(p, vezes(N, c.meias[1] + 0.002));
    if (cabeNaParede(o, pos, R, N)) {
      c.R = R;
      pega.naParede = true;
      return pos;
    }
  }
  pega.naParede = false;
  const R = c.R,
    e = [0, 1, 2].map((k) => Math.abs(R[k]) * c.meias[0] + Math.abs(R[4 + k]) * c.meias[1] + Math.abs(R[8 + k]) * c.meias[2]);
  let pos;
  if (ponto) pos = [0, 1, 2].map((k) => ponto.p[k] + ponto.N[k] * (e[k] + 0.002));
  else {
    const { origem, direcao } = linhaDoRato(rato.ecra);
    pos = somar(origem, vezes(direcao, 2.5));
  }
  return desencravar(o, pos, e[2]);
}

// O retângulo inteiro tem de ter parede por trás e nada à frente
function cabeNaParede(o, pos, R, N) {
  const c = o.corpo,
    [a, , h] = c.meias;
  const paredes = cena.objetos.filter((q) => q.funcao === parede).flatMap(caixasNoMundo);
  for (const i of [-1, 0, 1])
    for (const k of [-1, 1]) {
      const p = somar(somar(pos, rodaR(R, [i * a, 0, k * h])), vezes(N, -c.meias[1] - 0.04));
      if (!paredes.some((b) => saidaDaCaixa(p, b))) return false;
    }
  const meio = rodaR(R, [a, c.meias[1], h]).map(Math.abs),
    zona = [subtrair(pos, meio), somar(pos, meio)];
  return !caixasPerto(zona, o).some((q) => q.o.funcao !== parede);
}

// Se o objeto ficou metido noutro, empurra-o para o lado (ou para cima) mais perto
function desencravar(o, pos, meiaAltura) {
  const c = o.corpo;
  for (let vez = 0; vez < 10; vez++) {
    pos = [pos[0], pos[1], Math.max(pos[2], chaoEm(pos[0], pos[1]) + meiaAltura + 0.001)];
    c.pos = pos;
    o.M = multiplicar(translacao(...pos), multiplicar(c.R, translacao(...vezes(c.centro, -1))));
    let pior = 0.0005,
      saida = null;
    for (const [a, b] of caixasNoMundo(o))
      for (const { caixa } of caixasPerto([a, b], o)) {
        // quanto falta para sair por cada lado
        const lados = [0, 1, 2].flatMap((e) => [
          [e, caixa[1][e] - a[e]],
          [e, caixa[0][e] - b[e]],
        ]);
        const menor = lados.filter(([e, d]) => e < 2 || d > 0).reduce((x, y) => (Math.abs(y[1]) < Math.abs(x[1]) ? y : x));
        if (Math.abs(menor[1]) > pior) {
          pior = Math.abs(menor[1]);
          saida = menor;
        }
      }
    if (!saida) break;
    pos = pos.map((v, e) => (e === saida[0] ? v + saida[1] + Math.sign(saida[1]) * 0.001 : v));
  }
  return pos;
}

// Largar: devagar pousa, com balanço atira
function soltar(pega, agora) {
  const { o } = pega,
    c = o.corpo,
    v = balanco(pega, agora);
  if (v) return atirar(o, v);
  c.pos = pega.destino;
  aplicarCorpo(o);
  c.preso = pega.naParede;
  if (!c.preso && !temApoio(o)) acordar(o); // ficou no ar: cai
  atualizarLuzes([o.sala]);
  arrumarNoFim();
}

// Há alguma coisa logo por baixo do centro?
function temApoio(o) {
  const [x, y] = o.corpo.pos,
    z = baseDe(o);
  if (z - chaoEm(x, y) < 0.02) return true;
  return caixasPerto([[x - 0.01, y - 0.01, z - 0.02], [x + 0.01, y + 0.01, z]], o).length > 0; // prettier-ignore
}

// Velocidade da mão nos últimos 120 ms. Para cima no ecrã é também para a frente.
function balanco({ o, historia }, agora) {
  const recentes = historia.filter((h) => agora - h.t < 120);
  if (recentes.length < 2) return null;
  const a = recentes[0],
    b = recentes[recentes.length - 1],
    dt = Math.max(0.016, (b.t - a.t) / 1000);
  const vx = (b.ecra[0] - a.ecra[0]) / dt,
    vy = (b.ecra[1] - a.ecra[1]) / dt;
  if (Math.hypot(vx, vy) < 1.5) return null;
  const cam = cena.camara,
    longe = Math.min(6, comprimento(subtrair(o.corpo.pos, cam.olho)));
  const v = somar(
    somar(vezes(cam.direita, vx * longe), vezes(cam.cima, vy * longe)),
    vezes(emFrente(), Math.max(0, vy) * longe * 0.7),
  );
  return vezes(v, Math.min(1, 8 / comprimento(v)));
}
const emFrente = () => normalizar([cena.camara.frente[0], cena.camara.frente[1], 0]);

function atirar(o, v = somar(vezes(emFrente(), 5.5), [0, 0, 2.2])) {
  if (!o || !o.corpo) return;
  if (cena.pega && cena.pega.o === o) cena.pega = null;
  acordarVizinhos(o);
  acordar(o);
  o.corpo.v = v;
  o.corpo.w = [0, 0, 0].map(() => entreValores(-5, 5));
}

// ---- espaço ocupado ----

// Metade da largura e do fundo de um móvel, já virado para o lado certo
function metades(m) {
  let [L, P] = m.medidas;
  if (m.tipo === 'cadeira') [L, P] = [0.42, 0.42];
  if (m.tipo === 'planta') [L, P] = [0.45, 0.45];
  if (m.tipo === 'espelho') P = 0.03;
  return m.frente[1] === 'y' ? [L / 2, P / 2] : [P / 2, L / 2];
}
const sobrepoem = (a, A, b, B) => Math.abs(a[0] - b[0]) < A[0] + B[0] - 0.03 && Math.abs(a[1] - b[1]) < A[1] + B[1] - 0.03;

// O móvel cabe em (x, y)? Tem de ficar numa só divisão e não tocar nos outros
function cabeAqui(m, x, y) {
  const sala = SALAS.find((s) => s.id === salaEm(x, y)),
    [a, b] = metades(m),
    naParede = NA_PAREDE.includes(m.tipo);
  if (!sala) return false;
  const [x0, x1, y0, y1] = sala.ret,
    folga = 0.03;
  if (x - a < x0 - folga || x + a > x1 + folga || y - b < y0 - folga || y + b > y1 + folga) return false;
  if (naParede && tapaVao(m, x, y)) return false;
  for (const n of MOVEIS) {
    if (n === m || NA_PAREDE.includes(n.tipo) !== naParede) continue;
    if (n.noAr === !naParede) continue; // uma cadeira em cima da mesa, ou um espelho que já não está na parede
    let [c, d] = metades(n);
    if (naParede) {
      // na parede só conta a distância ao longo dela
      if (n.frente === m.frente) [c, d] = m.frente[1] === 'y' ? [c, 0.5] : [0.5, d];
      else continue;
    }
    const cadeiraEMesa = [m.tipo, n.tipo].includes('cadeira') && [m.tipo, n.tipo].includes('mesa');
    if (cadeiraEMesa) [c, d] = [c - 0.2, d - 0.2]; // as cadeiras entram debaixo da mesa
    if (sobrepoem([x, y], [a, b], [n.x, n.y], [c, d])) return false;
  }
  const noChao = cena.objetos.filter((q) => q.candeeiro && q.corpo && baseDe(q) < 0.1);
  return naParede || !noChao.some((q) => sobrepoem([x, y], [a, b], q.corpo.pos, [0.14, 0.14]));
}

// Um objeto pendurado não pode ficar à frente de uma janela ou de uma porta
function tapaVao(m, x, y) {
  const aoLongoDeX = m.frente[1] === 'y',
    [a, b] = metades(m);
  const [centro, metade, outro] = aoLongoDeX ? [x, a, y] : [y, b, x];
  return PAREDES.some(
    (p) =>
      (p.eixo === 'x') === aoLongoDeX &&
      Math.abs(p.em - outro) < 0.4 &&
      p.vaos.some((v) => Math.abs(v.c - centro) < v.l / 2 + metade),
  );
}

// ---- mudar os pesados de sítio ----

// M = T · R, com a posição e a frente atuais
const matrizDoMovel = (m) => multiplicar(translacao(m.x, m.y, 0), rotacaoZ(ANGULO_FRENTE[m.frente]));

function porNaSala(o, x, y) {
  const sala = salaEm(x, y);
  if (sala) for (const p of [o, ...o.pecas]) p.sala = sala;
  return o.sala;
}

function porMovel(o, x, y) {
  const m = o.movel,
    d = [x - m.x, y - m.y, 0];
  for (const q of emCima(o)) {
    q.corpo.pos = somar(q.corpo.pos, d);
    aplicarCorpo(q);
  }
  m.x = x;
  m.y = y;
  o.M = matrizDoMovel(m);
  m.sala = porNaSala(o, x, y);
}

// Corpos que estão em cima do móvel ou nas prateleiras: vão com ele
function emCima(o) {
  const m = o.movel,
    [a, b] = metades(m);
  return cena.objetos.filter(
    (q) =>
      q.corpo && !q.corpo.preso && baseDe(q) > 0.05 && Math.abs(q.corpo.pos[0] - m.x) < a && Math.abs(q.corpo.pos[1] - m.y) < b,
  );
}

// Começa a pegar. Num pesado guarda-se a distância entre o rato e o centro, para ele não saltar.
function pegar(o, rato) {
  if (o.corpo) return pegarCorpo(o, rato);
  const m = o.movel,
    naParede = m && NA_PAREDE.includes(m.tipo);
  // no chão usa-se um plano horizontal; na parede, o plano da parede
  const plano = !naParede ? { N: [0, 0, 1], d: 0.3 } : m.frente[1] === 'y' ? { N: [0, 1, 0], d: m.y } : { N: [1, 0, 0], d: m.x };
  const p = pontoNoPlano(rato.ecra, plano);
  if (!p) return null;
  const { x, y } = o.gato ? cena.gato : m;
  return { o, plano, naParede, dx: x - p[0], dy: y - p[1] };
}

function arrastar(pega, rato) {
  if (pega.corpo) {
    pega.rato = rato; // o resto faz-se em levarNaMao, uma vez por imagem
    pega.historia.push(rato);
    return;
  }
  const { o, plano, naParede } = pega,
    p = pontoNoPlano(rato.ecra, plano);
  if (!p) return;
  let nx = p[0] + pega.dx,
    ny = p[1] + pega.dy;
  if (o.gato) {
    if (cena.gato.mapa[celulaDe(nx, ny)]) Object.assign(cena.gato, { x: nx, y: ny, caminho: [], sentarAte: 0 });
    return;
  }
  const { x, y, frente } = o.movel;
  if (naParede && frente[1] === 'y') ny = y;
  if (naParede && frente[1] === 'x') nx = x;
  // se não couber, tenta só num eixo, para deslizar ao longo do que está à frente
  const sitio = [
    [nx, ny],
    [nx, y],
    [x, ny],
  ].find(([a, b]) => cabeAqui(o.movel, a, b));
  if (!sitio) return;
  const antes = o.sala;
  porMovel(o, ...sitio);
  atualizarLuzes([antes, o.sala]);
}

const SEGUINTE = { '-y': '+x', '+x': '+y', '+y': '-x', '-x': '-y' };
function rodarObjeto(o) {
  if (!podeRodar(o)) return;
  if (cena.pega && cena.pega.corpo) {
    cena.pega.giro += 45;
    return;
  }
  if (o.corpo) {
    if (o.corpo.preso) return;
    o.corpo.R = multiplicar(rotacaoZ(45), o.corpo.R);
    o.corpo.pos = somar(o.corpo.pos, [0, 0, 0.002]);
    aplicarCorpo(o);
    acordar(o);
    return;
  }
  const m = o.movel,
    antes = m.frente,
    levados = emCima(o);
  m.frente = SEGUINTE[antes];
  if (!cabeAqui(m, m.x, m.y)) {
    m.frente = antes; // não há espaço para rodar aqui
    return;
  }
  o.M = matrizDoMovel(m);
  for (const q of levados) {
    // o que está em cima roda à volta do centro do móvel
    const c = q.corpo,
      [x, y, z] = c.pos;
    c.pos = [m.x - (y - m.y), m.y + (x - m.x), z];
    c.R = multiplicar(rotacaoZ(90), c.R);
    aplicarCorpo(q);
  }
  atualizarLuzes([o.sala]);
  arrumarNoFim();
}

function atualizarLuzes(salas) {
  cena.mudou = true;
  prepararLuzes();
  if (cena.mapaSol) for (const s of SALAS) if (salas.includes(s.id)) desenharMapaDoTeto(s);
}

// No fim: sombra de contacto e caminhos do gato com os móveis no sítio novo
function arrumarNoFim() {
  if (cena.ao) {
    gl.deleteTexture(cena.ao);
    cena.ao = criarMapaDeOclusao(cena.objetos);
  }
  const g = cena.gato;
  g.mapa = mapaDoGato();
  g.caminho = [];
  if (!g.mapa[celulaDe(g.x, g.y)]) {
    // ficou um móvel em cima dele: vai para o sítio livre mais perto
    const distancia = (c) => Math.hypot(centroDe(c)[0] - g.x, centroDe(c)[1] - g.y);
    let perto = null;
    g.mapa.forEach((livre, c) => {
      if (livre && (perto === null || distancia(c) < distancia(perto))) perto = c;
    });
    if (perto !== null) [g.x, g.y] = centroDe(perto);
  }
  mostrarCodigo();
}

// Largar um pesado: o que estava no chão e ficou debaixo dele sai para o lado
function largar(o) {
  for (const q of cena.objetos)
    if (q.corpo && !q.corpo.preso && baseDe(q) < 0.05 && caixasNoMundo(q).some((c) => caixasNoMundo(o).some((b) => tocam(b, c))))
      acordar(q);
  arrumarNoFim();
}

// ---- portas e janelas ----

// Um clique numa porta ou janela pede o contrário do que ela está a fazer
function abrirOuFechar(o) {
  const [, v] = o.abre;
  v.pedidoAbrir = v.pedidoAbrir > 0.5 ? 0 : 1;
}

// Leva cada vão, aos poucos, até à abertura pedida (0 fechado, 1 aberto), num segundo.
// A matriz de cada folha volta a calcular-se a partir da abertura, como a dos estores.
function moverVaos(segundos) {
  const mexeram = [];
  for (const p of PAREDES)
    for (const v of p.vaos) {
      const falta = (v.pedidoAbrir || 0) - (v.abertura || 0);
      if (!falta) continue;
      v.abertura = (v.abertura || 0) + limitar(falta, -segundos, segundos);
      mexeram.push(v);
    }
  if (!mexeram.length) return;
  const salas = [];
  for (const o of cena.objetos) {
    if (!o.move || !mexeram.includes(o.abre[1])) continue;
    const [p, v] = o.abre;
    o.M = o.move(p, v, v.abertura);
    if (v.abertura === v.pedidoAbrir) salas.push(o.sala); // parou: a sombra do candeeiro de teto volta a fazer-se
  }
  cena.mudou = true;
  if (salas.length) atualizarLuzes(salas);
}
