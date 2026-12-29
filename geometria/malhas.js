// Malhas de triângulos (aula 8).
// Uma malha é uma lista de números, 11 por vértice:
//   posição (3), normal (3), coordenadas de textura (2), tangente (3)
// Cada três vértices seguidos fazem um triângulo.

const TAMANHO_VERTICE = 11;

// muda com a opção "Densidade da malha"
const DETALHE = { celula: 1, lados: 24, curva: 3 };

// Retângulo com um canto em p e lados a e b. A normal é a × b.
// As faces grandes são divididas em células.
function face(p, a, b) {
  const N = normalizar(externo(a, b));
  // projeção da textura numa caixa: v para cima nas paredes, y no chão
  const V = Math.abs(N[2]) > 0.5 ? [0, 1, 0] : [0, 0, 1];
  const T = normalizar(externo(V, N));
  const nu = Math.max(1, Math.round(comprimento(a) / DETALHE.celula));
  const nv = Math.max(1, Math.round(comprimento(b) / DETALHE.celula));
  const malha = [];
  const vertice = (i, j) => {
    const q = somar(p, somar(vezes(a, i / nu), vezes(b, j / nv)));
    malha.push(...q, ...N, interno(q, T), interno(q, V), ...T);
  };
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      vertice(i, j);
      vertice(i + 1, j);
      vertice(i + 1, j + 1);
      vertice(i, j);
      vertice(i + 1, j + 1);
      vertice(i, j + 1);
    }
  return malha;
}

// Paralelepípedo: seis faces
function caixa(x0, x1, y0, y1, z0, z1) {
  const X = [x1 - x0, 0, 0],
    Y = [0, y1 - y0, 0],
    Z = [0, 0, z1 - z0];
  return [
    ...face([x0, y0, z1], X, Y),
    ...face([x0, y0, z0], Y, X), // cima e baixo
    ...face([x0, y0, z0], X, Z),
    ...face([x0, y1, z0], Z, X), // frente e trás
    ...face([x1, y0, z0], Y, Z),
    ...face([x0, y0, z0], Z, Y), // direita e esquerda
  ];
}

// Caixa com as arestas redondas, de raio r.
// Cada ponto da caixa é puxado para uma esfera com centro na caixa mais pequena (encolhida de r).
function caixaRedonda(x0, x1, y0, y1, z0, z1, r) {
  const min = [x0, y0, z0],
    max = [x1, y1, z1];
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2);
  const malha = [],
    n = DETALHE.curva;
  // divisões de um lado: apertadas nas duas pontas, onde a caixa curva
  const divisoes = (e) => {
    const d = [];
    for (let i = 0; i <= n; i++) d.push(min[e] + r * (1 - Math.cos(((i / n) * Math.PI) / 2)));
    for (let i = n; i >= 0; i--) d.push(max[e] - r * (1 - Math.cos(((i / n) * Math.PI) / 2)));
    return d;
  };
  for (let e = 0; e < 3; e++)
    for (const lado of [0, 1]) {
      const a = (e + 1) % 3,
        b = (e + 2) % 3,
        A = divisoes(a),
        B = divisoes(b);
      const vertice = (i, j) => {
        const p = [];
        p[e] = lado ? max[e] : min[e];
        p[a] = A[i];
        p[b] = B[j];
        const centro = p.map((v, k) => limitar(v, min[k] + r, max[k] - r));
        const N = normalizar(subtrair(p, centro)),
          q = somar(centro, vezes(N, r));
        const V = e === 2 ? [0, 1, 0] : [0, 0, 1],
          T = normalizar(externo(V, N));
        return [...q, ...N, e === 0 ? q[1] : q[0], e === 2 ? q[1] : q[2], ...T];
      };
      for (let i = 0; i < A.length - 1; i++)
        for (let j = 0; j < B.length - 1; j++) {
          const q = [vertice(i, j), vertice(i + 1, j), vertice(i + 1, j + 1), vertice(i, j + 1)];
          if (!lado) q.reverse(); // para os triângulos ficarem virados para fora
          malha.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
        }
    }
  return malha;
}

// Superfície de revolução: roda um perfil [raio, z] à volta de um eixo vertical em (x, y).
// Se suave for verdadeiro, a normal de cada ponto é a média das duas partes do perfil que lá chegam.
function revolucao(x, y, perfil, suave = true) {
  const malha = [],
    n = DETALHE.lados;
  const normais = []; // de cada troço do perfil, em (raio, z)
  for (let i = 0; i < perfil.length - 1; i++) {
    const dr = perfil[i + 1][0] - perfil[i][0],
      dz = perfil[i + 1][1] - perfil[i][1],
      c = Math.hypot(dr, dz) || 1;
    normais.push([dz / c, -dr / c]);
  }
  const vertice = (i, troco, k) => {
    let [nr, nz] = normais[troco];
    if (suave) {
      const outra = normais[i === troco ? Math.max(0, i - 1) : Math.min(normais.length - 1, i)];
      const c = Math.hypot(nr + outra[0], nz + outra[1]) || 1;
      nr = (nr + outra[0]) / c;
      nz = (nz + outra[1]) / c;
    }
    const ang = (2 * Math.PI * k) / n,
      cos = Math.cos(ang),
      sen = Math.sin(ang),
      [r, z] = perfil[i];
    malha.push(x + r * cos, y + r * sen, z, nr * cos, nr * sen, nz, ang * 0.3, z, -sen, cos, 0);
  };
  for (let t = 0; t < perfil.length - 1; t++)
    for (let k = 0; k < n; k++) {
      vertice(t, t, k);
      vertice(t, t, k + 1);
      vertice(t + 1, t, k + 1);
      vertice(t, t, k);
      vertice(t + 1, t, k + 1);
      vertice(t + 1, t, k);
    }
  return malha;
}

// Cilindro (ou cone cortado, se os raios forem diferentes)
function cilindro(x, y, z0, z1, r0, r1 = r0) {
  return revolucao(
    x,
    y,
    [
      [0, z0],
      [r0, z0],
      [r1, z1],
      [0, z1],
    ],
    false,
  );
}

function esfera(x, y, z, r) {
  const perfil = [],
    n = Math.max(3, DETALHE.lados / 2);
  for (let i = 0; i <= n; i++) perfil.push([r * Math.sin((Math.PI * i) / n), z - r * Math.cos((Math.PI * i) / n)]);
  return revolucao(x, y, perfil);
}

// Aplica uma matriz a todos os vértices de uma malha
function transformar(malha, M) {
  const G = matrizNormais(M),
    saida = [];
  for (let i = 0; i < malha.length; i += TAMANHO_VERTICE) {
    const p = aplicar(M, malha.slice(i, i + 3)),
      n = malha.slice(i + 3, i + 6);
    const N = normalizar([0, 1, 2].map((k) => G[k] * n[0] + G[3 + k] * n[1] + G[6 + k] * n[2]));
    saida.push(...p, ...N, malha[i + 6], malha[i + 7], ...normalizar(aplicar(M, malha.slice(i + 8, i + 11), 0)));
  }
  return saida;
}

// Roda uma malha à volta de um ponto: leva-o à origem, roda e volta
function rodar(malha, R, p) {
  return transformar(malha, multiplicar(translacao(p[0], p[1], p[2]), multiplicar(R, translacao(-p[0], -p[1], -p[2]))));
}
