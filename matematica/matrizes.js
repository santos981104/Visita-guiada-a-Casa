// Vetores e matrizes 4x4 (aulas 4 e 5).
// As matrizes guardam-se por colunas, como o OpenGL espera.

const RAD = Math.PI / 180;

const somar = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const subtrair = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vezes = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const interno = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const externo = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const comprimento = (a) => Math.hypot(a[0], a[1], a[2]);
const normalizar = (a) => vezes(a, 1 / (comprimento(a) || 1));
const limitar = (x, a, b) => Math.min(b, Math.max(a, x));

function identidade() {
  return [1, 0, 0, 0,  0, 1, 0, 0,  0, 0, 1, 0,  0, 0, 0, 1];
}

// A · B: aplica-se primeiro B e depois A
function multiplicar(A, B) {
  const C = [];
  for (let c = 0; c < 4; c++)
    for (let l = 0; l < 4; l++)
      C[c * 4 + l] = A[l] * B[c * 4] + A[4 + l] * B[c * 4 + 1] + A[8 + l] * B[c * 4 + 2] + A[12 + l] * B[c * 4 + 3];
  return C;
}

function translacao(x, y, z) {
  return [1, 0, 0, 0,  0, 1, 0, 0,  0, 0, 1, 0,  x, y, z, 1];
}

function escala(x, y, z) {
  return [x, 0, 0, 0,  0, y, 0, 0,  0, 0, z, 0,  0, 0, 0, 1];
}

function rotacaoX(graus) {
  const c = Math.cos(graus * RAD), s = Math.sin(graus * RAD);
  return [1, 0, 0, 0,  0, c, s, 0,  0, -s, c, 0,  0, 0, 0, 1];
}

function rotacaoY(graus) {
  const c = Math.cos(graus * RAD), s = Math.sin(graus * RAD);
  return [c, 0, -s, 0,  0, 1, 0, 0,  s, 0, c, 0,  0, 0, 0, 1];
}

function rotacaoZ(graus) {
  const c = Math.cos(graus * RAD), s = Math.sin(graus * RAD);
  return [c, s, 0, 0,  -s, c, 0, 0,  0, 0, 1, 0,  0, 0, 0, 1];
}

// Matriz da câmara: roda o mundo para os eixos dela e põe-na na origem (lookAt)
function olharPara(olho, alvo, cima) {
  const t = normalizar(subtrair(olho, alvo));
  const d = normalizar(externo(cima, t));
  const c = externo(t, d);
  return [d[0], c[0], t[0], 0,  d[1], c[1], t[1], 0,  d[2], c[2], t[2], 0,
    -interno(d, olho), -interno(c, olho), -interno(t, olho), 1];
}

// A última linha copia -z para w. A divisão por w faz o resto.
function perspetiva(angulo, aspeto, perto, longe) {
  const f = 1 / Math.tan(angulo * RAD / 2), k = 1 / (perto - longe);
  return [f / aspeto, 0, 0, 0,  0, f, 0, 0,  0, 0, (perto + longe) * k, -1,  0, 0, 2 * perto * longe * k, 0];
}

// w fica igual a 1: a distância não altera o tamanho
function ortografica(e, d, b, c, perto, longe) {
  return [2 / (d - e), 0, 0, 0,  0, 2 / (c - b), 0, 0,  0, 0, -2 / (longe - perto), 0,
    -(d + e) / (d - e), -(c + b) / (c - b), -(longe + perto) / (longe - perto), 1];
}

function aplicar(M, p, w = 1) {
  return [0, 1, 2].map((i) => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i] * w);
}

// (M⁻¹)ᵀ da parte 3x3: mantém as normais perpendiculares quando a escala não é igual nos três eixos
function matrizNormais(M) {
  const a = [M[0], M[1], M[2]], b = [M[4], M[5], M[6]], c = [M[8], M[9], M[10]];
  const det = interno(a, externo(b, c));
  return [...externo(b, c), ...externo(c, a), ...externo(a, b)].map((v) => v / det);
}
