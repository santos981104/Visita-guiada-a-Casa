// Terreno, ruas e prédios à volta da casa.
// Estão em coordenadas (este, norte, altura) e a matriz do modelo leva-os para os eixos da casa:
//   M = R(-rotação) · T(-posição da casa)

function construirExterior() {
  const M = multiplicar(rotacaoZ(-LOCAL.rotacao), translacao(-LOCAL.este, -LOCAL.norte, -alturaDoLote() - 0.2));
  const extra = { exterior: true };
  return [
    novoObjeto('Terreno', null, terreno(), M, terreno, [], extra),
    novoObjeto('Ruas', null, ruas(), M, ruas, [], extra),
    ...PREDIOS.map((p) => novoObjeto('Prédio', null, predio(p), M, predio, [p], extra)),
  ];
}

// Os dados vêm em metros inteiros e fazem degraus: passa-se um filtro de média 3x3 (aula 9)
let alturasSuaves = null;
function suavizarAlturas() {
  const { n } = TERRENO;
  let h = TERRENO.alturas;
  for (let vez = 0; vez < 2; vez++)
    h = h.map((_, k) => {
      let soma = 0,
        i = k % n,
        j = Math.floor(k / n);
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) soma += h[limitar(j + a, 0, n - 1) * n + limitar(i + b, 0, n - 1)];
      return soma / 9;
    });
  return h;
}

// Interpolação bilinear entre os quatro pontos à volta
function alturaDosDados(e, n) {
  alturasSuaves = alturasSuaves || suavizarAlturas();
  const N = TERRENO.n,
    x = limitar((e - TERRENO.origem) / TERRENO.passo, 0, N - 1.001),
    y = limitar((n - TERRENO.origem) / TERRENO.passo, 0, N - 1.001);
  const i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j,
    h = (p, q) => alturasSuaves[q * N + p];
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
const alturaDoLote = () => alturaDosDados(LOCAL.este, LOCAL.norte);

// À volta da casa o terreno é plano e depois junta-se ao natural
function altura(e, n) {
  const d = Math.hypot(e - LOCAL.este, n - LOCAL.norte),
    t = limitar((d - 17) / 25, 0, 1),
    k = t * t * (3 - 2 * t);
  return alturaDoLote() * (1 - k) + alturaDosDados(e, n) * k;
}

function terreno() {
  const malha = [],
    passo = 6,
    lado = 40;
  const vertice = (i, j) => {
    const e = LOCAL.este + i * passo,
      n = LOCAL.norte + j * passo,
      d = 3;
    const N = normalizar([altura(e - d, n) - altura(e + d, n), altura(e, n - d) - altura(e, n + d), 2 * d]);
    malha.push(e, n, altura(e, n), ...N, e, n, 1, 0, 0);
  };
  for (let i = -lado; i < lado; i++)
    for (let j = -lado; j < lado; j++) {
      vertice(i, j);
      vertice(i + 1, j);
      vertice(i + 1, j + 1);
      vertice(i, j);
      vertice(i + 1, j + 1);
      vertice(i, j + 1);
    }
  return [peca(malha, 'relva', null)];
}

// Cada rua é uma faixa que acompanha o terreno
function ruas() {
  const pecas = [];
  for (const r of RUAS) {
    const malha = [],
      pontos = [],
      sobe = r.tipo === 'asfalto' ? 0.12 : 0.09;
    for (let i = 0; i < r.linha.length - 2; i += 2) {
      // um ponto a cada 4 m
      const [x0, y0, x1, y1] = r.linha.slice(i, i + 4),
        k = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
      for (let j = 0; j < k; j++) pontos.push([x0 + ((x1 - x0) * j) / k, y0 + ((y1 - y0) * j) / k]);
    }
    pontos.push(r.linha.slice(-2));
    const bordos = pontos.map((p, i) => {
      const a = pontos[Math.max(0, i - 1)],
        b = pontos[Math.min(pontos.length - 1, i + 1)],
        c = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const l = [((-(b[1] - a[1]) / c) * r.largura) / 2, (((b[0] - a[0]) / c) * r.largura) / 2];
      return [1, -1].map((s) => {
        const e = p[0] + s * l[0],
          n = p[1] + s * l[1];
        return [e, n, altura(e, n) + sobe];
      });
    });
    for (let i = 0; i < bordos.length - 1; i++) {
      const [a, b] = bordos[i],
        [c, d] = bordos[i + 1];
      for (const v of [a, b, d, a, d, c]) malha.push(...v, 0, 0, 1, v[0], v[1], 1, 0, 0);
    }
    pecas.push(peca(malha, r.tipo, null));
  }
  return pecas;
}

function predio({ andares, contorno }) {
  const p = [],
    paredes = [],
    cobertura = [];
  for (let i = 0; i < contorno.length; i += 2) p.push([contorno[i], contorno[i + 1]]);
  // contorno sempre no sentido contrário ao dos ponteiros (área positiva)
  if (
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0) < 0
  )
    p.reverse();
  const z0 = Math.min(...p.map(([e, n]) => altura(e, n))) - 1,
    z1 = Math.max(...p.map(([e, n]) => altura(e, n))) + andares * 3 + 0.6;
  let s = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      c = Math.hypot(b[0] - a[0], b[1] - a[1]),
      T = [(b[0] - a[0]) / c, (b[1] - a[1]) / c, 0],
      N = [T[1], -T[0], 0];
    for (const [q, z, u] of [
      [a, z0, s],
      [b, z0, s + c],
      [b, z1, s + c],
      [a, z0, s],
      [b, z1, s + c],
      [a, z1, s],
    ])
      paredes.push(...q, z, ...N, u, z - z1, ...T);
    s += c;
  });
  for (const [a, b, c] of triangular(p)) for (const q of [a, b, c]) cobertura.push(...q, z1, 0, 0, 1, ...q, 1, 0, 0);
  return [peca(paredes, 'fachada', null), peca(cobertura, 'cobertura', null)];
}

// Divide um polígono em triângulos (aula 3): corta "orelhas" até sobrar um triângulo
function triangular(poligono) {
  const p = [...poligono],
    T = [];
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const dentro = (q, a, b, c) => area(a, b, q) >= 0 && area(b, c, q) >= 0 && area(c, a, q) >= 0;
  while (p.length > 3) {
    let i = p.findIndex((b, k) => {
      const a = p[(k + p.length - 1) % p.length],
        c = p[(k + 1) % p.length];
      return area(a, b, c) > 0 && !p.some((q) => q !== a && q !== b && q !== c && dentro(q, a, b, c));
    });
    if (i < 0) i = 0;
    T.push([p[(i + p.length - 1) % p.length], p[i], p[(i + 1) % p.length]]);
    p.splice(i, 1);
  }
  return [...T, p];
}
