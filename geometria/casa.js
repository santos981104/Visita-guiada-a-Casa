// Construção da casa a partir da planta (dados/planta.js).
//
// Um objeto tem um nome, uma divisão e várias peças. Uma peça é uma malha com um material.
// funcao e medidas servem para mostrar no ecrã o código que o construiu.

function novoObjeto(nome, sala, pecas, M, funcao, medidas = [], extra = {}) {
  const caixas = extra.exterior ? null : pecas.map((p) => caixaDaMalha(p.malha)); // para os choques
  return { nome, sala, caixas, pecas: juntarPecas(pecas), M, funcao, medidas, ...extra };
}

const peca = (malha, material, sala) => ({ malha, material, sala });

// Junta as malhas que têm o mesmo material e a mesma divisão, para desenhar menos vezes
function juntarPecas(pecas) {
  const juntas = [];
  for (const p of pecas) {
    const igual = juntas.find((q) => q.material === p.material && q.sala === p.sala && !p.nome);
    if (igual) for (const v of p.malha) igual.malha.push(v);
    else juntas.push({ ...p, malha: [...p.malha] });
  }
  return juntas;
}

function salaEm(x, y) {
  const s = SALAS.find(({ ret }) => x > ret[0] - 0.01 && x < ret[1] + 0.01 && y > ret[2] - 0.01 && y < ret[3] + 0.01);
  return s ? s.id : null;
}

// Uma parede é feita de caixas entre os vãos: por baixo da janela, por cima e nos troços cheios
function parede(p) {
  return blocosDaParede(p).flatMap((b) => trocoDeParede(p, ...b));
}
function blocosDaParede(p) {
  const H = PLANTA.peDireito,
    blocos = [];
  // cortes: pontas, vãos e paredes que tocam nesta (para cada face ficar numa só divisão)
  const cortes = [p.de, p.ate];
  for (const v of p.vaos) cortes.push(v.c - v.l / 2, v.c + v.l / 2);
  for (const q of PAREDES) if (q.eixo !== p.eixo) cortes.push(q.em - q.e / 2, q.em + q.e / 2);
  const pontos = cortes.filter((c) => c >= p.de && c <= p.ate).sort((a, b) => a - b);

  for (let i = 0; i < pontos.length - 1; i++) {
    const a = pontos[i],
      b = pontos[i + 1];
    if (b - a < 0.005) continue;
    const vao = p.vaos.find((v) => (a + b) / 2 > v.c - v.l / 2 && (a + b) / 2 < v.c + v.l / 2);
    const alturas = vao
      ? [
          [0, vao.z0],
          [vao.z1, H],
        ]
      : [[0, H]];
    for (const [z0, z1] of alturas) if (z1 - z0 > 0.01) blocos.push([a, b, z0, z1]);
  }
  return blocos;
}

function trocoDeParede(p, a, b, z0, z1) {
  const e = p.e / 2,
    emX = p.eixo === 'x';
  const malha = emX ? caixa(a, b, p.em - e, p.em + e, z0, z1) : caixa(p.em - e, p.em + e, a, b, z0, z1);
  // cada triângulo fica na divisão para onde está virado
  const pecas = [],
    T = 3 * TAMANHO_VERTICE;
  for (let i = 0; i < malha.length; i += T) {
    const n = malha.slice(i + 3, i + 6),
      c = [0, 1].map((k) => (malha[i + k] + malha[i + 11 + k] + malha[i + 22 + k]) / 3);
    let sala = salaEm(c[0] + n[0] * 0.1, c[1] + n[1] * 0.1);
    const lateral = Math.abs(emX ? n[1] : n[0]) < 0.5; // lados do vão e topos
    if (lateral)
      sala = emX
        ? salaEm(c[0], p.em + e + 0.1) || salaEm(c[0], p.em - e - 0.1)
        : salaEm(p.em + e + 0.1, c[1]) || salaEm(p.em - e - 0.1, c[1]);
    pecas.push(peca(malha.slice(i, i + T), sala ? 'estuque' : p.fora || 'reboco', sala));
  }
  return pecas;
}

// Caixilho de alumínio com duas folhas de correr, e cortinas dos dois lados.
// A folha do lado de c menor fica fixa, por fora. A outra corre por dentro dela (folhaDeCorrer).
const PERFIL = 0.05;

// Caixa ao longo da parede: s ao longo dela, d para dentro da casa (positivo = dentro)
function barraDaJanela(p) {
  const dentro = p.em > 0 ? -1 : 1;
  return (s0, s1, z0, z1, d0 = -0.035, d1 = 0.035) => {
    const t0 = p.em + Math.min(d0 * dentro, d1 * dentro),
      t1 = p.em + Math.max(d0 * dentro, d1 * dentro);
    return p.eixo === 'x' ? caixa(s0, s1, t0, t1, z0, z1) : caixa(t0, t1, s0, s1, z0, z1);
  };
}
function salaDaJanela(p, v) {
  const dentro = p.em > 0 ? -1 : 1;
  return p.eixo === 'x' ? salaEm(v.c, p.em + dentro * 0.3) : salaEm(p.em + dentro * 0.3, v.c);
}

function janela(p, v) {
  const f = PERFIL,
    a = v.c - v.l / 2,
    b = v.c + v.l / 2,
    barra = barraDaJanela(p),
    sala = salaDaJanela(p, v),
    dentro = p.em > 0 ? -1 : 1,
    pecas = [];
  pecas.push(peca(barra(a, b, v.z0, v.z0 + f), 'aluminio', sala), peca(barra(a, b, v.z1 - f, v.z1), 'aluminio', sala));
  pecas.push(peca(barra(a, a + f, v.z0, v.z1), 'aluminio', sala), peca(barra(b - f, b, v.z0, v.z1), 'aluminio', sala));
  pecas.push(...folhaDeCorrer(p, v, 'fixa'));
  // cortinas: cilindros encostados, que fazem as pregas
  const baixo = v.z0 > 0.3 ? v.z0 - 0.15 : 0.03;
  for (let i = 0; i < 4; i++)
    for (const s of [a - 0.05 - i * 0.055, b + 0.05 + i * 0.055]) {
      const d = p.em + dentro * (p.e / 2 + 0.07 + 0.012 * (i % 2));
      pecas.push(peca(p.eixo === 'x' ? cilindro(s, d, baixo, 2.62, 0.034) : cilindro(d, s, baixo, 2.62, 0.034), 'cortina', sala));
    }
  return pecas;
}

// Uma folha: quatro perfis e o vidro. As duas folhas sobrepõem-se 4 cm no meio e ficam em calhas diferentes.
function folhaDeCorrer(p, v, qual) {
  const f = PERFIL,
    g = 0.04,
    a = v.c - v.l / 2 + f,
    b = v.c + v.l / 2 - f,
    meio = (a + b) / 2,
    barra = barraDaJanela(p),
    sala = salaDaJanela(p, v);
  const [s0, s1] = qual === 'fixa' ? [a, meio + 0.02] : [meio - 0.02, b];
  const [d0, d1] = qual === 'fixa' ? [-0.03, -0.006] : [0.006, 0.03];
  const z0 = v.z0 + f,
    z1 = v.z1 - f,
    dv = (d0 + d1) / 2;
  return [
    peca(barra(s0, s1, z0, z0 + g, d0, d1), 'aluminio', sala),
    peca(barra(s0, s1, z1 - g, z1, d0, d1), 'aluminio', sala),
    peca(barra(s0, s0 + g, z0, z1, d0, d1), 'aluminio', sala),
    peca(barra(s1 - g, s1, z0, z1, d0, d1), 'aluminio', sala),
    peca(barra(s0 + g, s1 - g, z0 + g, z1 - g, dv - 0.003, dv + 0.003), 'vidro', sala),
  ];
}

// A folha que corre: uma translação ao longo da parede (aula 4). Aberta, fica por trás da fixa.
function matrizDaFolhaDeCorrer(p, v, abertura) {
  const curso = (v.l - 2 * PERFIL) / 2 - 0.04,
    s = -curso * suave(abertura);
  return p.eixo === 'x' ? translacao(s, 0, 0) : translacao(0, s, 0);
}

// Começa e acaba devagar, como uma porta empurrada à mão
const suave = (x) => x * x * (3 - 2 * x);

// Aro da porta de entrada: dois montantes e a padieira, em alumínio
function aroDaPorta(p, v) {
  const a = v.c - v.l / 2,
    b = v.c + v.l / 2,
    x = p.em;
  return [
    peca(caixa(x - 0.05, x + 0.05, a, a + 0.05, 0, v.z1), 'aluminio', 'hall'),
    peca(caixa(x - 0.05, x + 0.05, b - 0.05, b, 0, v.z1), 'aluminio', 'hall'),
    peca(caixa(x - 0.05, x + 0.05, a, b, v.z1 - 0.05, v.z1), 'aluminio', 'hall'),
  ];
}

// Folha de uma porta, construída fechada e com a dobradiça na origem.
// d diz para que lado da dobradiça vai a folha, ao longo da parede.
function folhaDePorta(p, v) {
  const entrada = v.tipo === 'porta',
    folga = entrada ? 0.05 : 0.01,
    L = v.l - 2 * folga,
    e = entrada ? 0.06 : 0.04,
    h = v.z1 - (entrada ? 0.05 : 0.01),
    d = -v.folha.dobradica,
    sala = salaDaFolha(p, v),
    puxador = d * (L - 0.1),
    t = e / 2 + 0.05;
  const naParede = (s0, s1, t0, t1, z0, z1) => (p.eixo === 'x' ? caixa(s0, s1, t0, t1, z0, z1) : caixa(t0, t1, s0, s1, z0, z1));
  const vara = (s, t) => (p.eixo === 'x' ? cilindro(s, t, 0.95, entrada ? 1.2 : 1.05, 0.012) : cilindro(t, s, 0.95, entrada ? 1.2 : 1.05, 0.012));
  return [
    peca(naParede(Math.min(0, d * L), Math.max(0, d * L), -e / 2, e / 2, 0, h), entrada ? 'porta' : 'lacado', sala),
    peca(vara(puxador, v.folha.abre * t), 'inox', sala),
    peca(vara(puxador, -v.folha.abre * t), 'inox', entrada ? null : sala), // o de fora da porta de entrada tem a luz do céu
  ];
}
const salaDaFolha = (p, v) => (p.eixo === 'x' ? salaEm(v.c, p.em + v.folha.abre * 0.3) : salaEm(p.em + v.folha.abre * 0.3, v.c));

// Abrir uma porta é rodá-la em torno do eixo vertical da dobradiça: M = T(dobradiça) · Rz(ângulo) (aula 4).
// O sinal do ângulo leva a folha para o lado "abre", que é o de dentro da divisão.
function matrizDaFolha(p, v, abertura) {
  const folga = v.tipo === 'porta' ? 0.05 : 0.01,
    s = v.c + v.folha.dobradica * (v.l / 2 - folga),
    T = p.eixo === 'x' ? translacao(s, p.em, 0) : translacao(p.em, s, 0),
    angulo = (p.eixo === 'x' ? 1 : -1) * 90 * v.folha.abre * -v.folha.dobradica * suave(abertura);
  return multiplicar(T, rotacaoZ(angulo));
}

// Estore: uma placa que desce do topo da janela. A escala em z diz quanto desceu.
function estore(p, v) {
  const fora = p.em > 0 ? 1 : -1,
    d = fora * 0.09,
    L = v.l / 2 - 0.02;
  const malha =
    p.eixo === 'x' ? caixa(-L, L, d - 0.01, d + 0.01, v.z0 - v.z1, 0) : caixa(d - 0.01, d + 0.01, -L, L, v.z0 - v.z1, 0);
  return [peca(malha, 'estore', null)];
}
function matrizEstore(p, v, descida) {
  const T = p.eixo === 'x' ? translacao(v.c, p.em, v.z1) : translacao(p.em, v.c, v.z1);
  return multiplicar(T, escala(1, 1, Math.max(0.03, descida)));
}

function chao(sala) {
  const [x0, x1, y0, y1] = sala.ret;
  return [peca(face([x0 - 0.06, y0 - 0.06, 0], [x1 - x0 + 0.12, 0, 0], [0, y1 - y0 + 0.12, 0]), sala.chao, sala.id)];
}
function teto(sala) {
  const [x0, x1, y0, y1] = sala.ret;
  return [peca(face([x0 - 0.06, y0 - 0.06, PLANTA.peDireito], [0, y1 - y0 + 0.12, 0], [x1 - x0 + 0.12, 0, 0]), 'teto', sala.id)];
}
function cobertura() {
  const c = PLANTA.cobertura;
  return [peca(caixa(c.x0, c.x1, c.y0, c.y1, c.z0 + 0.01, c.z1), 'cobertura', null)];
}
function deck() {
  const d = PLANTA.deck;
  return [
    peca(caixa(d.x0, d.x1, d.y0, d.y1, -0.12, -0.02), 'deck', null),
    peca(caixa(d.x0, d.x1 - 0.1, d.y0 + 0.1, d.y1 - 0.1, -0.8, -0.12), 'soco', null),
  ];
}
function base() {
  return [peca(caixa(PLANTA.x0 + 0.02, PLANTA.x1 - 0.02, PLANTA.y0 + 0.02, PLANTA.y1 - 0.02, -0.8, -0.01), 'soco', null)];
}

// roda a frente do móvel (que é construído virado para -y) para o lado pedido
const matrizDoObjeto = (s) => multiplicar(translacao(...s.pos), rotacaoZ(s.angulo));
const ANGULO_FRENTE = { '-y': 0, '+x': 90, '+y': 180, '-x': 270 };

function construirCasa() {
  const I = identidade(),
    objetos = [];
  for (const s of SALAS) {
    objetos.push(novoObjeto('Chão', s.id, chao(s), I, chao, [s.id]));
    objetos.push(novoObjeto('Teto', s.id, teto(s), I, teto, [s.id], { cobre: true }));
  }
  for (const p of PAREDES) {
    const caixas = blocosDaParede(p).map(([a, b, z0, z1]) => {
      const [c, d] = [p.em - p.e / 2, p.em + p.e / 2];
      return p.eixo === 'x' ? [[a, c, z0], [b, d, z1]] : [[c, a, z0], [d, b, z1]]; // prettier-ignore
    });
    objetos.push(novoObjeto(p.nome, null, parede(p), I, parede, [p.nome], { caixas }));
    for (const v of p.vaos) {
      if (v.tipo === 'janela') {
        objetos.push(novoObjeto('Janela', null, janela(p, v), I, janela, [p.nome, v], { vao: v, parede: p, abre: [p, v] }));
        objetos.push(
          novoObjeto('Folha da janela', null, folhaDeCorrer(p, v, 'corre'), matrizDaFolhaDeCorrer(p, v, v.abertura), folhaDeCorrer, [p.nome, v, 'corre'], {
            vao: v,
            parede: p,
            abre: [p, v],
            move: matrizDaFolhaDeCorrer,
          }),
        );
        objetos.push(
          novoObjeto('Estore', null, estore(p, v), matrizEstore(p, v, 0), estore, [p.nome, v], { estore: [p, v], vao: v }),
        );
      }
      if (v.tipo === 'porta') objetos.push(novoObjeto('Aro da porta de entrada', 'hall', aroDaPorta(p, v), I, aroDaPorta, [p.nome, v]));
      if (v.folha)
        objetos.push(
          novoObjeto(v.tipo === 'porta' ? 'Porta de entrada' : 'Porta', salaDaFolha(p, v), folhaDePorta(p, v), matrizDaFolha(p, v, v.abertura), folhaDePorta, [p.nome, v], {
            abre: [p, v],
            move: matrizDaFolha,
          }),
        );
    }
  }
  objetos.push(novoObjeto('Cobertura', null, cobertura(), I, cobertura, [], { cobre: true }));
  objetos.push(novoObjeto('Deck', null, deck(), I, deck));
  objetos.push(novoObjeto('Base da casa', null, base(), I, base));

  for (const m of MOVEIS) {
    objetos.push(
      novoObjeto(m.nome, m.sala, FUNCOES_MOVEIS[m.tipo](...m.medidas), matrizDoMovel(m), FUNCOES_MOVEIS[m.tipo], m.medidas, {
        movel: m,
      }),
    );
  }
  for (const c of CANDEEIROS)
    objetos.push(novoObjeto(c.nome, c.sala, candeeiro(c), I, candeeiro, [c], { candeeiro: c, cobre: c.tipo === 'teto' }));

  for (const s of OBJETOS)
    objetos.push(
      novoObjeto(
        s.nome,
        salaEm(s.pos[0], s.pos[1]),
        FUNCOES_OBJETOS[s.tipo](...s.medidas),
        matrizDoObjeto(s),
        FUNCOES_OBJETOS[s.tipo],
        s.medidas,
        {
          solto: true,
        },
      ),
    );
  objetos.push(novoObjeto('Gato', 'sala', gato(), I, gato, [], { gato: true }));
  objetos.push(...construirExterior());

  cena.ultimoId = objetos.length;
  objetos.forEach((o, i) => {
    o.id = i + 1;
    for (const p of o.pecas) if (p.sala === undefined) p.sala = o.sala;
    if (o.solto) o.caixas = [caixaDaMalha(o.pecas.flatMap((p) => p.malha))]; // uma caixa só chega
    if (seAgarra(o)) prepararCorpo(o);
  });
  return objetos;
}
