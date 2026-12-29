// Processamento de imagem: filtros sobre a imagem final

const kernel3x3 = (valores) => `
uniform sampler2D screenTexture;
const float K[9] = float[](${valores});
void main() {
  vec2 texel = 1.0 / vec2(textureSize(screenTexture, 0));
  vec3 soma = vec3(0.0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++)
      soma += K[(y + 1) * 3 + x + 1] * texture(screenTexture, TexCoords + vec2(x, y) * texel).rgb;
  FragColor = vec4(soma, 1.0);
}`;

METODOS.filtro = {
  aula: 'Aula 9',
  titulo: 'Processamento de imagem',
  texto: 'Operações em cada píxel ou na vizinhança.',
  opcoes: [
    { id: 'nenhum', nome: 'Nenhum', melhor: true, texto: 'A imagem sem filtro.', formula: '' },
    {
      id: 'cinzento',
      nome: 'Tons de cinzento',
      texto: 'Média com pesos: o olho vê melhor o verde.',
      formula: '0,299 R + 0,587 G + 0,114 B',
      glsl: `
uniform sampler2D screenTexture;
void main() {
  vec3 c = texture(screenTexture, TexCoords).rgb;
  FragColor = vec4(vec3(dot(c, vec3(0.299, 0.587, 0.114))), 1.0);
}`,
    },
    {
      id: 'media',
      nome: 'Média 3×3',
      texto: 'Suaviza o ruído e desfoca.',
      formula: 'todos os pesos 1/9',
      glsl: kernel3x3('0.1111, 0.1111, 0.1111, 0.1111, 0.1111, 0.1111, 0.1111, 0.1111, 0.1111'),
    },
    {
      id: 'nitidez',
      nome: 'Nitidez',
      texto: 'Original mais Laplaciano: realça os contornos.',
      formula: 'centro 5, vizinhos −1',
      glsl: kernel3x3('0.0, -1.0, 0.0, -1.0, 5.0, -1.0, 0.0, -1.0, 0.0'),
    },
    {
      id: 'sobel',
      nome: 'Contornos (Sobel)',
      texto: 'Mostra onde a intensidade muda.',
      formula: 'G = √(Gx² + Gy²)',
      glsl: `
uniform sampler2D screenTexture;
const float Sx[9] = float[](-1.0, 0.0, 1.0, -2.0, 0.0, 2.0, -1.0, 0.0, 1.0);
const float Sy[9] = float[](-1.0, -2.0, -1.0, 0.0, 0.0, 0.0, 1.0, 2.0, 1.0);
void main() {
  vec2 texel = 1.0 / vec2(textureSize(screenTexture, 0));
  float Gx = 0.0, Gy = 0.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      float I = dot(texture(screenTexture, TexCoords + vec2(x, y) * texel).rgb, vec3(0.299, 0.587, 0.114));
      Gx += I * Sx[(y + 1) * 3 + x + 1];
      Gy += I * Sy[(y + 1) * 3 + x + 1];
    }
  FragColor = vec4(vec3(sqrt(Gx * Gx + Gy * Gy)), 1.0);
}`,
    },
  ],
};
