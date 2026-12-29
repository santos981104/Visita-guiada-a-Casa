// O gato é um modelo hierárquico (aula 4): cada parte é construída na sua origem
// e a matriz dela multiplica a da parte onde está presa.
//   M_perna = M_corpo · T(anca) · R(passo)      M_pe = M_perna · T(joelho) · R(dobra)

const PERNAS = [
  [0.13, 0.045],
  [0.13, -0.045],
  [-0.13, 0.045],
  [-0.13, -0.045],
];

function gato() {
  const oval = (x, y, z, a, b, c) => transformar(esfera(0, 0, 0, 1), multiplicar(translacao(x, y, z), escala(a, b, c)));
  const corpo = [...oval(0, 0, 0, 0.2, 0.075, 0.08), ...oval(0.13, 0, 0.01, 0.09, 0.07, 0.08)];
  const cabeca = [...oval(0, 0, 0, 0.068, 0.062, 0.058), ...oval(0.055, 0, -0.015, 0.025, 0.03, 0.02)];
  for (const y of [-0.035, 0.035]) cabeca.push(...cilindro(-0.005, y, 0.035, 0.1, 0.026, 0.002));
  const pecas = [
    { ...peca(corpo, 'pelo'), nome: 'corpo' },
    { ...peca(cabeca, 'pelo'), nome: 'cabeca' },
    {
      ...peca(
        [...esfera(0.05, 0.028, 0.012, 0.01), ...esfera(0.05, -0.028, 0.012, 0.01), ...esfera(0.08, 0, -0.008, 0.007)],
        'preto',
      ),
      nome: 'cabeca',
    },
  ];
  PERNAS.forEach((_, i) => {
    pecas.push({ ...peca(caixaRedonda(-0.024, 0.024, -0.02, 0.02, -0.11, 0.02, 0.02), 'pelo'), nome: 'perna' + i });
    pecas.push({
      ...peca(
        [...caixaRedonda(-0.016, 0.016, -0.016, 0.016, -0.09, 0.01, 0.015), ...oval(0.01, 0, -0.085, 0.026, 0.018, 0.014)],
        'pelo',
      ),
      nome: 'pe' + i,
    });
  });
  for (let i = 0; i < 5; i++)
    pecas.push({ ...peca(caixaRedonda(-0.075, 0.01, -0.014, 0.014, -0.014, 0.014, 0.013), 'pelo'), nome: 'cauda' + i });
  return pecas;
}

// Põe cada parte no sítio. g: posição, direção (graus), passo e sentado (0 de pé, 1 sentado).
// Pelo meio, os ângulos passam aos poucos de uma pose para a outra.
function poseDoGato(objeto, g) {
  const s = g.sentado,
    T = translacao,
    M = {};
  const entre = (dePe, sentado) => dePe * (1 - s) + sentado * s;
  const inclinado = entre(0, 40); // sentado, o corpo sobe à frente

  const z = entre(0.225 + 0.004 * Math.sin(2 * g.passo), 0.155);
  M.corpo = multiplicar(T(g.x, g.y, z), multiplicar(rotacaoZ(g.direcao), rotacaoY(-inclinado)));
  M.cabeca = multiplicar(M.corpo, multiplicar(T(0.23, 0, entre(0.075, 0.055)), rotacaoY(inclinado + 4 * Math.sin(g.passo))));
  PERNAS.forEach(([x, y], k) => {
    const fase = g.passo + (k === 0 || k === 3 ? 0 : Math.PI); // andam duas a duas, em diagonal
    const frente = x > 0;
    const anca = entre(-24 * Math.sin(fase), frente ? inclinado : -65);
    const joelho = entre(20 + 18 * Math.cos(fase), frente ? 0 : 85);
    M['perna' + k] = multiplicar(M.corpo, multiplicar(T(x, y, -0.02), rotacaoY(anca)));
    M['pe' + k] = multiplicar(M['perna' + k], multiplicar(T(0, 0, -0.1), rotacaoY(joelho)));
  });
  // cauda: levantada a andar, enrolada no chão quando se senta
  let cauda = multiplicar(M.corpo, multiplicar(T(-0.18, 0, entre(0.03, 0)), rotacaoY(entre(25, inclinado))));
  for (let k = 0; k < 5; k++) {
    M['cauda' + k] = cauda;
    const curva = multiplicar(rotacaoZ(entre(9 * Math.sin(g.passo * 0.4), 33)), rotacaoY(entre(14, 0)));
    cauda = multiplicar(cauda, multiplicar(T(-0.065, 0, 0), curva));
  }
  for (const p of objeto.pecas) p.M = M[p.nome];
}
