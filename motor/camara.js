// Câmara (aula 5). Dois modos: à volta da casa ou a andar lá dentro.

const camara = {
  modo: 'orbita',
  alvo: [0, 0, 1],
  distancia: 24,
  rumo: -50,
  inclinacao: 28, // à volta
  pos: [0, 0, 1.6],
  olhar: 0,
  altura: 0, // a andar (graus)
  angulo: 45,
};

const VISTAS = {
  exterior: { nome: 'Exterior', distancia: 24, rumo: -42, inclinacao: 14, alvo: [1, 0, 1.2] },
  semTeto: { nome: 'Casa sem teto', distancia: 21, rumo: -75, inclinacao: 58, alvo: [0.5, 0, 0] },
};
for (const s of SALAS) VISTAS[s.id] = { nome: s.nome, sala: s };

function irPara(vista) {
  const v = VISTAS[vista];
  if (v.sala) {
    const [[x, y], [a, b]] = v.sala.vista;
    Object.assign(camara, { modo: 'andar', pos: [x, y, 1.6], olhar: Math.atan2(b - y, a - x) / RAD, altura: -10, angulo: 65 });
  } else
    Object.assign(camara, {
      modo: 'orbita',
      distancia: v.distancia,
      rumo: v.rumo,
      inclinacao: v.inclinacao,
      alvo: v.alvo,
      angulo: 45,
    });
}

const direcaoDe = (rumo, altura) => [
  Math.cos(altura * RAD) * Math.cos(rumo * RAD),
  Math.cos(altura * RAD) * Math.sin(rumo * RAD),
  Math.sin(altura * RAD),
];

// Posição do olho, view e projection
function matrizesDaCamara(aspeto, projecao) {
  const c = camara,
    andar = c.modo === 'andar';
  const olho = andar ? c.pos : somar(c.alvo, vezes(direcaoDe(c.rumo, c.inclinacao), c.distancia));
  const alvo = andar ? somar(c.pos, direcaoDe(c.olhar, c.altura)) : c.alvo;
  const t = Math.tan((c.angulo * RAD) / 2),
    meiaAltura = andar ? 1.7 : c.distancia * t; // do que se vê, na projeção ortográfica
  const view = olharPara(olho, alvo, [0, 0, 1]);
  const projection = projecao.matriz({
    angulo: c.angulo,
    aspeto,
    perto: andar ? 0.05 : 0.5,
    longe: 700,
    pertoOrto: andar ? 0.05 : -60,
    meiaAltura,
  });
  // eixos da câmara, para o céu
  const frente = normalizar(subtrair(alvo, olho)),
    direita = normalizar(externo(frente, [0, 0, 1])),
    cima = externo(direita, frente);
  return {
    olho,
    view,
    projection,
    frente,
    direita: vezes(direita, t * aspeto),
    cima: vezes(cima, t),
    escalaOrto: meiaAltura / t,
  };
}

// ---- andar pela casa ----

const teclas = {};

// não se passa por paredes nem por móveis
function livre(x, y) {
  const r = 0.22;
  for (const p of PAREDES) {
    const [ao, atravessa] = p.eixo === 'x' ? [x, y] : [y, x];
    if (Math.abs(atravessa - p.em) > p.e / 2 + r || ao < p.de - r || ao > p.ate + r) continue;
    const passa = p.vaos.some((v) => {
      if (v.z0 > 0.1) return false;
      if (v.tipo === 'janela') return v.abertura > 0.6 && Math.abs(ao - (v.c + v.l / 4)) < v.l / 4 - r * 0.7; // só a metade que abriu
      if (v.folha && v.abertura < 0.6) return false; // porta fechada
      return Math.abs(ao - v.c) < v.l / 2 - r * 0.7;
    });
    if (!passa) return false;
  }
  return !MOVEIS.some((m) => {
    if (!m.medidas.length || m.tipo === 'espelho' || m.tipo === 'televisao') return false;
    const [L, P] = m.frente[1] === 'y' ? m.medidas : [m.medidas[1], m.medidas[0]];
    return Math.abs(x - m.x) < L / 2 + r * 0.6 && Math.abs(y - m.y) < P / 2 + r * 0.6;
  });
}

function andar(segundos) {
  if (camara.modo !== 'andar') return;
  const frente = (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0);
  const lado = (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0);
  if (!frente && !lado) return;
  const f = direcaoDe(camara.olhar, 0),
    v = (2 * segundos) / Math.hypot(frente, lado);
  const dx = (f[0] * frente + f[1] * lado) * v,
    dy = (f[1] * frente - f[0] * lado) * v,
    [x, y] = camara.pos;
  const preso = !livre(x, y), // puseram um móvel onde estava a câmara: pode sair
    pode = (a, b) => (preso ? !!salaEm(a, b) : livre(a, b));
  if (pode(x + dx, y)) camara.pos[0] += dx; // um eixo de cada vez, para deslizar ao longo da parede
  if (pode(camara.pos[0], y + dy)) camara.pos[1] += dy;
}
