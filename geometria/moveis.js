// Móveis. Cada função constrói o móvel à volta da origem, virado para -y,
// com L de largura (x), P de fundo (y) e H de altura (z).
// Depois a matriz do modelo leva-o para o sítio (M = T · R, em casa.js).

// número "ao acaso" entre 0 e 1, sempre igual para o mesmo i
const acaso = (i) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5;
  return s - Math.floor(s);
};

const pe = (x, y, z, r = 0.024) => cilindro(x, y, 0, z, r * 0.7, r);

function sofa(L, P) {
  const l = L / 2,
    p = P / 2,
    braco = 0.2,
    assento = (L - 2 * braco) / 2;
  const pecas = [
    peca(caixaRedonda(-l, l, -p + 0.03, p, 0.1, 0.32, 0.05), 'veludo'),
    peca(caixaRedonda(-l, -l + braco, -p, p, 0.1, 0.62, 0.09), 'veludo'),
    peca(caixaRedonda(l - braco, l, -p, p, 0.1, 0.62, 0.09), 'veludo'),
    peca(caixaRedonda(-l + 0.1, l - 0.1, p - 0.22, p, 0.1, 0.8, 0.09), 'veludo'),
  ];
  for (const x of [-assento, 0]) {
    // almofadas do assento e das costas
    pecas.push(peca(caixaRedonda(x + 0.01, x + assento - 0.01, -p, p - 0.2, 0.29, 0.47, 0.07), 'veludo'));
    const costas = caixaRedonda(x + 0.02, x + assento - 0.02, p - 0.4, p - 0.2, 0.44, 0.9, 0.09);
    pecas.push(peca(rodar(costas, rotacaoX(-9), [0, p - 0.2, 0.44]), 'veludo'));
  }
  for (const [x, cor] of [
    [-l + 0.25, 'almofada'],
    [l - 0.7, 'manta'],
  ])
    pecas.push(
      peca(rodar(caixaRedonda(x, x + 0.45, p - 0.54, p - 0.42, 0.47, 0.9, 0.06), rotacaoX(-16), [0, p - 0.42, 0.47]), cor),
    );
  for (const x of [-l + 0.1, l - 0.1]) for (const y of [-p + 0.1, p - 0.1]) pecas.push(peca(pe(x, y, 0.12), 'nogueira'));
  return pecas;
}

function cama(L, P) {
  const l = L / 2,
    p = P / 2,
    pecas = [
      peca(caixaRedonda(-l, l, -p, p - 0.08, 0.08, 0.34, 0.04), 'tecidoCama'),
      peca(caixaRedonda(-l - 0.03, l + 0.03, p - 0.1, p, 0.08, 1.05, 0.05), 'tecidoCama'),
      peca(caixaRedonda(-l + 0.03, l - 0.03, -p + 0.03, p - 0.12, 0.32, 0.55, 0.06), 'linho'),
      peca(caixaRedonda(-l - 0.04, l + 0.04, -p - 0.03, p - 0.6, 0.3, 0.61, 0.09), 'tecidoCama'),
      peca(caixaRedonda(-l - 0.05, l + 0.05, -p - 0.05, -p + 0.48, 0.42, 0.635, 0.05), 'manta'),
    ];
  const n = L > 1.3 ? 2 : 1,
    a = (L - 0.12) / n; // almofadas
  for (let i = 0; i < n; i++) {
    const x = -l + 0.06 + i * a;
    pecas.push(
      peca(
        rodar(caixaRedonda(x + 0.02, x + a - 0.02, p - 0.58, p - 0.14, 0.55, 0.7, 0.07), rotacaoX(20), [0, p - 0.58, 0.55]),
        'linho',
      ),
    );
  }
  pecas.push(
    peca(rodar(caixaRedonda(-0.21, 0.21, p - 0.68, p - 0.57, 0.6, 0.95, 0.05), rotacaoX(-18), [0, p - 0.57, 0.6]), 'almofada'),
  );
  for (const x of [-l + 0.08, l - 0.08]) for (const y of [-p + 0.08, p - 0.15]) pecas.push(peca(pe(x, y, 0.1), 'nogueira'));
  return pecas;
}

function cadeira() {
  const pecas = [
    peca(caixaRedonda(-0.18, 0.18, -0.18, 0.18, 0.37, 0.415, 0.01), 'carvalho'),
    peca(caixaRedonda(-0.205, 0.205, -0.21, 0.2, 0.405, 0.5, 0.04), 'tecidoCadeira'),
  ];
  const inclinar = (malha) => rodar(malha, rotacaoX(-8), [0, 0.18, 0.45]);
  pecas.push(peca(inclinar(caixaRedonda(-0.2, 0.2, 0.155, 0.215, 0.53, 0.89, 0.03)), 'tecidoCadeira'));
  for (const x of [-0.15, 0.15]) {
    pecas.push(peca(inclinar(cilindro(x, 0.185, 0.4, 0.6, 0.012)), 'carvalho'));
    for (const y of [-0.16, 0.16]) pecas.push(peca(pe(x * 1.1, y, 0.4, 0.02), 'carvalho'));
  }
  return pecas;
}

const LIVROS = ['livroAzul', 'livroVerde', 'livroCreme', 'livroVermelho', 'livroCreme', 'preto'];
function mesa(L, P, H, madeira) {
  const l = L / 2,
    p = P / 2,
    pecas = [
      peca(caixaRedonda(-l, l, -p, p, H - 0.036, H, 0.012), madeira),
      peca(caixa(-l + 0.09, l - 0.09, -p + 0.09, p - 0.09, H - 0.1, H - 0.036), madeira),
    ];
  for (const x of [-l + 0.09, l - 0.09])
    for (const y of [-p + 0.09, p - 0.09]) pecas.push(peca(pe(x, y, H - 0.04, 0.028), madeira));
  return pecas;
}
function mesaBaixa(L, P, H, madeira) {
  const l = L / 2,
    p = P / 2,
    pecas = [peca(caixaRedonda(-l, l, -p, p, H - 0.05, H, 0.02), madeira)];
  for (const x of [-l + 0.13, l - 0.13]) for (const y of [-p + 0.13, p - 0.13]) pecas.push(peca(pe(x, y, H - 0.04), madeira));
  return pecas;
}

function estante(L, P, H) {
  const l = L / 2,
    p = P / 2,
    t = 0.025,
    pecas = [peca(caixa(-l, l, p - 0.015, p, 0, H), 'nogueira')];
  const modulos = Math.ceil(L / 1.1),
    m = L / modulos,
    vao = (H - 0.06 - t) / 5;
  for (let i = 0; i <= modulos; i++) {
    const x = limitar(-l + i * m, -l + t / 2, l - t / 2);
    pecas.push(peca(caixa(x - t / 2, x + t / 2, -p, p, 0, H), 'nogueira'));
  }
  for (let k = 0; k <= 5; k++) pecas.push(peca(caixa(-l, l, -p, p - 0.015, 0.06 + k * vao, 0.06 + k * vao + t), 'nogueira'));
  let n = 0; // livros de várias larguras e alturas, até encher cada prateleira
  for (let i = 0; i < modulos; i++)
    for (let k = 0; k < 5; k++) {
      const z = 0.06 + k * vao + t,
        fim = -l + (i + 1) * m - t - (acaso(i * 7 + k) < 0.5 ? 0.3 : 0.05); // às vezes sobra espaço para uma jarra
      let x = -l + i * m + t;
      while (x < fim) {
        const largura = 0.02 + 0.03 * acaso(++n),
          altura = 0.18 + (vao - 0.24) * acaso(n + 500);
        pecas.push(
          peca(
            caixa(x, x + largura - 0.002, -p + 0.03 + 0.04 * acaso(n + 90), p - 0.02, z, z + altura),
            LIVROS[Math.floor(acaso(n + 40) * 6)],
          ),
        );
        x += largura;
      }
    }
  return pecas;
}

// Frente dividida em colunas e linhas de portas ou gavetas, com juntas de 4 mm
function frentes(L, p, z0, z1, colunas, linhas, material, puxador) {
  const pecas = [],
    a = L / colunas,
    h = (z1 - z0) / linhas;
  for (let i = 0; i < colunas; i++)
    for (let j = 0; j < linhas; j++) {
      const x = -L / 2 + i * a,
        z = z0 + j * h;
      pecas.push(peca(caixa(x + 0.002, x + a - 0.002, -p, -p + 0.02, z + 0.002, z + h - 0.002), material));
      if (puxador === 'botao') pecas.push(peca(esfera(x + a / 2, -p - 0.012, z + h / 2, 0.014), 'latao'));
      if (puxador === 'barra')
        pecas.push(peca(cilindro(x + (i % 2 ? 0.05 : a - 0.05), -p - 0.02, z + h * 0.4, z + h * 0.6, 0.006), 'inox'));
      if (puxador === 'deitado')
        pecas.push(peca(caixa(x + a / 2 - 0.1, x + a / 2 + 0.1, -p - 0.025, -p - 0.013, z + h / 2, z + h / 2 + 0.012), 'inox'));
    }
  return pecas;
}

function gavetas(L, P, H, colunas, linhas, material) {
  const l = L / 2,
    p = P / 2;
  const pecas = [
    peca(caixa(-l, l, -p + 0.02, p, 0.14, H - 0.02), material),
    peca(caixaRedonda(-l - 0.005, l + 0.005, -p - 0.005, p, H - 0.022, H, 0.008), material),
    ...frentes(L, p, 0.14, H - 0.022, colunas, linhas, material, material === 'lacado' ? 'deitado' : 'botao'),
  ];
  for (const x of [-l + 0.05, l - 0.05])
    for (const y of [-p + 0.05, p - 0.05]) pecas.push(peca(pe(x, y, 0.14, 0.018), 'nogueira'));
  return pecas;
}

function roupeiro(L, P, H) {
  const p = P / 2;
  return [
    peca(caixa(-L / 2, L / 2, -p + 0.02, p, 0.08, H), 'lacado'),
    peca(caixa(-L / 2 + 0.01, L / 2 - 0.01, -p + 0.06, p, 0, 0.08), 'preto'),
    ...frentes(L, p, 0.08, H, Math.round(L / 0.5), 1, 'lacado', 'barra'),
  ];
}

function televisao(L, P, z0, z1) {
  return [
    peca(caixaRedonda(-L / 2, L / 2, -P / 2, -P / 2 + 0.03, z0, z1, 0.008), 'ecra'),
    peca(caixa(-0.25, 0.25, -P / 2 + 0.03, P / 2, z0 + 0.15, z1 - 0.15), 'preto'),
  ];
}

function bengaleiro(L, P, H) {
  const p = P / 2,
    pecas = [peca(caixa(-L / 2, L / 2, p - 0.022, p, H - 0.14, H), 'nogueira')];
  for (const x of [-0.36, -0.1, 0.14, 0.44])
    pecas.push(peca(caixa(x - 0.007, x + 0.007, p - 0.1, p - 0.02, H - 0.107, H - 0.093), 'latao'));
  // casacos: uma caixa redonda para o corpo e outra para os ombros
  for (const [x, larg, alt, cor] of [
    [-0.36, 0.42, 1.0, 'casaco'],
    [0.14, 0.4, 0.78, 'tecidoCadeira'],
    [0.44, 0.15, 0.85, 'linho'],
  ]) {
    pecas.push(peca(caixaRedonda(x - larg / 2, x + larg / 2, p - 0.15, p - 0.03, H - 0.12 - alt, H - 0.2, 0.05), cor));
    pecas.push(peca(caixaRedonda(x - larg * 0.3, x + larg * 0.3, p - 0.13, p - 0.03, H - 0.3, H - 0.1, 0.05), cor));
  }
  return pecas;
}

function planta() {
  const pecas = [
    peca(
      revolucao(
        0,
        0,
        [
          [0, 0],
          [0.14, 0],
          [0.19, 0.38],
          [0.17, 0.38],
          [0.165, 0.33],
          [0, 0.33],
        ],
        false,
      ),
      'vasoBranco',
    ),
    peca(cilindro(0, 0, 0.3, 1.2, 0.018, 0.01), 'nogueira'),
  ];
  // folhas: esferas achatadas, inclinadas para fora em espiral
  for (let i = 0; i < 26; i++) {
    const z = 0.55 + i * 0.033,
      tam = 0.2 - i * 0.002;
    let M = multiplicar(translacao(0, 0, z), multiplicar(rotacaoZ(i * 137.5), rotacaoY(-25 + i * -1.2)));
    M = multiplicar(M, multiplicar(translacao(tam * 1.15, 0, 0), escala(tam, tam * 0.42, 0.008)));
    pecas.push(peca(transformar(esfera(0, 0, 0, 1), M), 'folha'));
  }
  return pecas;
}

function torneira(x, y, z, h, avanco) {
  return [
    peca(cilindro(x, y, z, z + h, 0.013), 'inox'),
    peca(caixaRedonda(x - 0.012, x + 0.012, y - avanco, y + 0.012, z + h - 0.024, z + h, 0.01), 'inox'),
  ];
}

function bancada(L, P, H, tipo) {
  const l = L / 2,
    p = P / 2,
    n = Math.round(L / 0.6);
  const pecas = [
    peca(caixa(-l, l, -p + 0.02, p, 0.08, H - 0.03), 'lacado'),
    peca(caixa(-l + 0.01, l - 0.01, -p + 0.06, p, 0, 0.08), 'preto'),
    ...frentes(L, p, 0.08, 0.7, n, 1, 'lacado', 'barra'),
    ...frentes(L, p, 0.7, H - 0.03, n, 1, 'lacado', 'deitado'),
  ];
  if (tipo === 'placa') {
    pecas.push(
      peca(caixa(-l, l, -p - 0.02, p, H - 0.03, H), 'pedra'),
      peca(caixa(-0.29, 0.29, -0.25, 0.25, H, H + 0.006), 'preto'),
    );
    for (const x of [-0.15, 0.15])
      for (const y of [-0.12, 0.12]) pecas.push(peca(cilindro(x, y, H + 0.006, H + 0.007, 0.08), 'antracite'));
    return pecas;
  }
  // tampo em quatro peças, à volta do buraco da bacia
  const a = -0.28,
    b = 0.28,
    c = -p + 0.08,
    d = p - 0.12;
  pecas.push(
    peca(caixa(-l, a, -p - 0.02, p, H - 0.03, H), 'pedra'),
    peca(caixa(b, l, -p - 0.02, p, H - 0.03, H), 'pedra'),
    peca(caixa(a, b, -p - 0.02, c, H - 0.03, H), 'pedra'),
    peca(caixa(a, b, d, p, H - 0.03, H), 'pedra'),
  );
  pecas.push(peca(caixa(a, b, c, d, H - 0.19, H - 0.18), 'inox'));
  for (const [x0, x1, y0, y1] of [
    [a, a + 0.01, c, d],
    [b - 0.01, b, c, d],
    [a, b, c, c + 0.01],
    [a, b, d - 0.01, d],
  ])
    pecas.push(peca(caixa(x0, x1, y0, y1, H - 0.18, H + 0.003), 'inox'));
  pecas.push(...torneira(0, d + 0.05, H, 0.3, 0.2));
  return pecas;
}

function armarioParede(L, P, z0, z1) {
  return [
    peca(caixa(-L / 2, L / 2, -P / 2 + 0.02, P / 2, z0, z1), 'lacado'),
    ...frentes(L, P / 2, z0, z1, Math.round(L / 0.5), 1, 'lacado'),
  ];
}

function frigorifico(L, P, H) {
  const l = L / 2,
    p = P / 2;
  return [
    peca(caixa(-l, l, -p + 0.05, p, 0.02, H), 'inox'),
    peca(caixaRedonda(-l, l, -p, -p + 0.05, 0.03, 0.745, 0.015), 'inox'),
    peca(caixaRedonda(-l, l, -p, -p + 0.05, 0.755, H, 0.015), 'inox'),
    peca(cilindro(l - 0.06, -p - 0.035, 0.4, 0.68, 0.009), 'inox'),
    peca(cilindro(l - 0.06, -p - 0.035, 0.83, 1.3, 0.009), 'inox'),
  ];
}

function banheira(L, P, H) {
  const l = L / 2,
    p = P / 2,
    e = 0.06;
  return [
    peca(caixaRedonda(-l, -l + e, -p, p, 0, H, 0.03), 'ceramica'),
    peca(caixaRedonda(l - e, l, -p, p, 0, H, 0.03), 'ceramica'),
    peca(caixaRedonda(-l, l, -p, -p + e, 0, H, 0.03), 'ceramica'),
    peca(caixaRedonda(-l, l, p - e, p, 0, H, 0.03), 'ceramica'),
    peca(caixa(-l + 0.03, l - 0.03, -p + 0.03, p - 0.03, 0.1, 0.14), 'ceramica'),
    ...torneira(0, p - 0.03, H, 0.12, 0.16),
  ];
}

function lavatorio(L, P, H) {
  const p = P / 2;
  return [
    peca(caixa(-L / 2, L / 2, -p + 0.02, p, 0.08, H - 0.03), 'lacado'),
    peca(caixa(-L / 2, L / 2, -p - 0.01, p, H - 0.03, H), 'ceramica'),
    ...frentes(L, p, 0.08, H - 0.03, 1, 1, 'lacado', 'barra'),
    peca(
      revolucao(0, -0.02, [
        [0, H],
        [0.1, H],
        [0.17, H + 0.06],
        [0.2, H + 0.13],
        [0.185, H + 0.13],
        [0.15, H + 0.06],
        [0.05, H + 0.025],
        [0, H + 0.02],
      ]),
      'ceramica',
    ),
    ...torneira(0, p - 0.05, H, 0.24, 0.12),
  ];
}

function sanita(L, P) {
  const p = P / 2,
    oval = multiplicar(translacao(0, -0.04, 0), escala(1, 1.35, 1));
  return [
    peca(caixaRedonda(-0.11, 0.11, 0, p, 0.12, 0.4, 0.03), 'ceramica'),
    peca(
      transformar(
        revolucao(0, 0, [
          [0, 0.16],
          [0.09, 0.16],
          [0.13, 0.21],
          [0.17, 0.32],
          [0.18, 0.4],
          [0, 0.4],
        ]),
        oval,
      ),
      'ceramica',
    ),
    peca(
      transformar(
        revolucao(0, 0, [
          [0, 0.4],
          [0.18, 0.4],
          [0.185, 0.415],
          [0.17, 0.43],
          [0, 0.435],
        ]),
        oval,
      ),
      'lacado',
    ),
    peca(caixa(-0.12, 0.12, p - 0.012, p, 0.95, 1.1), 'lacado'),
  ];
}

function espelho(L, z0, z1) {
  return [
    peca(caixa(-L / 2, L / 2, -0.01, 0.012, z0, z1), 'espelho'),
    peca(caixa(-L / 2 - 0.02, L / 2 + 0.02, -0.004, 0.012, z0 - 0.02, z1 + 0.02), 'antracite'),
  ];
}

const FUNCOES_MOVEIS = {
  sofa,
  cama,
  cadeira,
  mesa,
  mesaBaixa,
  estante,
  gavetas,
  roupeiro,
  televisao,
  bengaleiro,
  planta,
  bancada,
  armarioParede,
  frigorifico,
  banheira,
  lavatorio,
  sanita,
  espelho,
};
