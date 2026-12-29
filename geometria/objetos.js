// Objetos pequenos. Constroem-se na origem, assentes em z = 0.
// Quase todos são superfícies de revolução: um perfil [raio, altura] que roda à volta de z.

const deRevolucao = (perfil, r, h, material) => [
  peca(
    revolucao(
      0,
      0,
      perfil.map(([a, b]) => [a * r, b * h]),
    ),
    material,
  ),
];

function jarra(r, h, material) {
  const perfil = [
    [0, 0],
    [0.7, 0],
    [0.95, 0.2],
    [1, 0.38],
    [0.85, 0.68],
    [0.45, 0.9],
    [0.5, 1], // por fora
    [0.38, 0.98],
    [0.3, 0.88],
    [0, 0.85], // boca
  ];
  return deRevolucao(perfil, r, h, material);
}

function taca(r, h, material) {
  const perfil = [
    [0, 0],
    [0.45, 0],
    [0.8, 0.35],
    [1, 1],
    [0.93, 1],
    [0.75, 0.42],
    [0.4, 0.14],
    [0, 0.12],
  ];
  return deRevolucao(perfil, r, h, material);
}

function copo(r, h, material) {
  const perfil = [
    [0, 0],
    [0.78, 0],
    [0.88, 0.5],
    [1, 1],
    [0.92, 1],
    [0.8, 0.5],
    [0.7, 0.08],
    [0, 0.08],
  ];
  return deRevolucao(perfil, r, h, material);
}

function garrafa(r, h, material) {
  const perfil = [
    [0, 0],
    [0.95, 0],
    [1, 0.03],
    [1, 0.6],
    [0.75, 0.7],
    [0.36, 0.78],
    [0.36, 1],
    [0.25, 1],
    [0.25, 0.8],
    [0, 0.78],
  ];
  return deRevolucao(perfil, r, h, material);
}

function livro(material) {
  return [
    peca(caixa(-0.09, 0.09, -0.125, 0.125, 0, 0.003), material),
    peca(caixa(-0.09, 0.09, -0.125, 0.125, 0.025, 0.028), material),
    peca(caixa(-0.09, -0.086, -0.125, 0.125, 0.003, 0.025), material), // lombada
    peca(caixa(-0.086, 0.086, -0.121, 0.121, 0.003, 0.025), 'linho'), // folhas
  ];
}

function tabua(L, P, material) {
  return [peca(caixaRedonda(-L / 2, L / 2, -P / 2, P / 2, 0, 0.02, 0.008), material)];
}

const FUNCOES_OBJETOS = { jarra, taca, copo, garrafa, livro, tabua };
