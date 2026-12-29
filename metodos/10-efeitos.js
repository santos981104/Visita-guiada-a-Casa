METODOS.efeitos = {
  aula: 'Aula 10',
  titulo: 'Pós-processamento',
  texto: 'Efeitos sobre a imagem já desenhada.',
  opcoes: [
    { id: 'nenhum', nome: 'Nenhum', texto: 'A imagem fica como saiu.', formula: '', bloom: false, vinheta: false },
    {
      id: 'vinheta',
      nome: 'Vinheta',
      texto: 'Escurece os cantos da imagem.',
      formula: 'c · (1 − smoothstep(d))',
      bloom: false,
      vinheta: true,
    },
    {
      id: 'bloom',
      nome: 'Bloom',
      melhor: true,
      texto: 'O que é muito claro espalha luz à volta.',
      formula: 'limiar → metade do tamanho → Gauss 9 → somar',
      bloom: true,
      vinheta: false,
    },
    { id: 'ambos', nome: 'Bloom e vinheta', texto: 'Os dois efeitos.', formula: '', bloom: true, vinheta: true },
  ],
};

const GLSL_VINHETA = `
vec3 vinheta(vec3 c) {
  vec2 d = TexCoords - vec2(0.5);
  return c * (1.0 - smoothstep(0.35, 0.95, length(d) * 1.2) * 0.75);
}`;

// Passo 1 do bloom: fica só o que passa do limiar (e já se escreve a metade do tamanho)
const FS_LIMIAR = `
uniform sampler2D screenTexture;
uniform float limiar;
void main() {
  vec3 c = texture(screenTexture, TexCoords).rgb;
  float b = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= min(1.0, 12.0 * limiar / max(b, 1e-5));              // corta pontos muito brilhantes
  FragColor = vec4(b > limiar ? c - c * limiar / b : vec3(0.0), 1.0);
}`;

// Passo 2: Gauss de 9 pontos, primeiro na horizontal e depois na vertical (filtro separável)
const FS_GAUSS = `
uniform sampler2D screenTexture;
uniform vec2 direcao;
const float peso[5] = float[](0.227, 0.195, 0.122, 0.054, 0.016);
void main() {
  vec2 passo = direcao / vec2(textureSize(screenTexture, 0));
  vec3 soma = texture(screenTexture, TexCoords).rgb * peso[0];
  for (int i = 1; i < 5; i++)
    soma += (texture(screenTexture, TexCoords + passo * float(i)).rgb + texture(screenTexture, TexCoords - passo * float(i)).rgb) * peso[i];
  FragColor = vec4(soma, 1.0);
}`;
