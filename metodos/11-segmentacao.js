// Segmentação e morfologia. O limiar de Otsu e as cores do k-means calculam-se em JavaScript
// numa cópia pequena da imagem; a separação de cada píxel faz-se no shader.

const FS_OTSU = `
uniform sampler2D screenTexture;
uniform float limiarOtsu;
void main() {
  float cinzento = dot(texture(screenTexture, TexCoords).rgb, vec3(0.299, 0.587, 0.114));
  FragColor = vec4(vec3(step(limiarOtsu, cinzento)), 1.0);
}`;

// Erosão: mínimo da vizinhança 3x3. Dilatação: máximo.
const morfologia = (funcao, inicio) => `
uniform sampler2D screenTexture;
void main() {
  vec2 texel = 1.0 / vec2(textureSize(screenTexture, 0));
  float v = ${inicio};
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++)
      v = ${funcao}(v, texture(screenTexture, TexCoords + vec2(x, y) * texel).r);
  FragColor = vec4(vec3(v), 1.0);
}`;

METODOS.segmentacao = {
  aula: 'Aula 11',
  titulo: 'Segmentação',
  texto: 'Separar a imagem em regiões.',
  opcoes: [
    { id: 'nenhuma', nome: 'Nenhuma', melhor: true, texto: 'A imagem normal.', formula: '', passos: [] },
    {
      id: 'otsu',
      nome: 'Limiar de Otsu',
      texto: 'Branco e preto: separa o que está ao sol do que está à sombra.',
      formula: 'máx w₀ w₁ (μ₀ − μ₁)²',
      passos: [FS_OTSU],
    },
    {
      id: 'abertura',
      nome: 'Otsu e abertura 3×3',
      texto: 'Erosão e depois dilatação: tira os pontos soltos.',
      formula: '(I ⊖ B) ⊕ B',
      passos: [FS_OTSU, morfologia('min', '1.0'), morfologia('max', '0.0')],
    },
    {
      id: 'kmeans',
      nome: 'K-means, 8 cores',
      texto: 'Cada píxel fica com a cor do grupo mais próximo.',
      formula: 'mín ‖c − μₖ‖',
      passos: [
        `
uniform sampler2D screenTexture;
uniform vec3 centros[8];
void main() {
  vec3 c = texture(screenTexture, TexCoords).rgb, melhor = centros[0];
  for (int k = 1; k < 8; k++)
    if (distance(c, centros[k]) < distance(c, melhor)) melhor = centros[k];
  FragColor = vec4(melhor, 1.0);
}`,
      ],
    },
  ],
};

// Experimenta todos os limiares e fica com o que mais afasta as duas classes
function limiarDeOtsu(rgba) {
  const h = new Array(256).fill(0),
    n = rgba.length / 4;
  for (let i = 0; i < rgba.length; i += 4) h[Math.round(0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2])]++;
  let total = 0;
  h.forEach((c, v) => {
    total += c * v;
  });
  let melhor = 0,
    limiar = 128,
    n0 = 0,
    soma0 = 0;
  for (let t = 0; t < 255; t++) {
    n0 += h[t];
    soma0 += t * h[t];
    if (!n0 || n0 === n) continue;
    const m0 = soma0 / n0,
      m1 = (total - soma0) / (n - n0),
      variancia = n0 * (n - n0) * (m0 - m1) ** 2;
    if (variancia > melhor) {
      melhor = variancia;
      limiar = t;
    }
  }
  return (limiar + 0.5) / 255;
}

// k-means: cada píxel vai para o centro mais próximo e cada centro para a média dos seus píxeis
function centrosKMeans(rgba, centros, voltas) {
  const K = 8;
  if (!centros)
    centros = Array.from({ length: K }, (_, k) => {
      const i = 4 * Math.floor((((k + 0.5) / K) * rgba.length) / 4);
      return [rgba[i], rgba[i + 1], rgba[i + 2]];
    });
  for (let vez = 0; vez < voltas; vez++) {
    const soma = centros.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < rgba.length; i += 4) {
      let k = 0,
        menor = Infinity;
      centros.forEach((c, j) => {
        const d = (rgba[i] - c[0]) ** 2 + (rgba[i + 1] - c[1]) ** 2 + (rgba[i + 2] - c[2]) ** 2;
        if (d < menor) {
          menor = d;
          k = j;
        }
      });
      soma[k][0] += rgba[i];
      soma[k][1] += rgba[i + 1];
      soma[k][2] += rgba[i + 2];
      soma[k][3]++;
    }
    centros = centros.map((c, k) => (soma[k][3] ? soma[k].slice(0, 3).map((v) => v / soma[k][3]) : c));
  }
  return centros;
}
