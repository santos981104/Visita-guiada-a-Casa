// Sombras com mapa de profundidade.
// Desenha-se a casa vista da luz (matrizes da aula 5) para uma textura que guarda a distância (aula 10).
// Um ponto está à sombra se estiver mais longe da luz do que diz a textura.

const GLSL_MAPA = `
uniform sampler2D mapaSol;              // distâncias vistas do sol
uniform sampler2D mapaLuzes;            // e vistas de cada candeeiro da divisão, lado a lado
uniform mat4 luzSol, luzCandeeiro[6];   // projection * view de cada luz
`;
const GLSL_COORDENADAS = `
  vec4 q = luz * vec4(P, 1.0);
  vec3 c = q.xyz / q.w * 0.5 + 0.5;                       // de [-1, 1] para [0, 1]
  if (q.w <= 0.0 || c.z > 1.0 || c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) return 1.0;
  c.x = (c.x + qual.x) / qual.y;                          // o mapa n.º qual.x, de qual.y`;

METODOS.sombras = {
  aula: 'Aulas 5, 6 e 10',
  titulo: 'Sombras',
  texto: 'Se a luz chega a cada ponto ou é tapada.',
  vazio: 'sem',
  depende: (e) =>
    (e.shading === 'arame' && 'A malha não tem luz.') || (e.reflexao === 'ambiente' && 'Sem luz direta não há sombras.'),
  opcoes: [
    { id: 'sem', nome: 'Sem sombras', texto: 'A luz atravessa as paredes e os móveis.', formula: 'V = 1', glsl: '' },
    {
      id: 'duras',
      nome: 'Duras',
      texto: 'Uma pergunta por ponto: sim ou não.',
      formula: 'V = 0 se z > mapa + bias',
      glsl:
        GLSL_MAPA +
        `
float visivel(sampler2D mapa, mat4 luz, vec3 P, float bias, vec2 qual) {${GLSL_COORDENADAS}
  return c.z - bias > texture(mapa, c.xy).r ? 0.0 : 1.0;
}`,
    },
    {
      id: 'suaves',
      nome: 'Suaves',
      melhor: true,
      texto: 'Pergunta-se a 25 pontos vizinhos e faz-se a média.',
      formula: 'V = média 5×5 das respostas',
      glsl:
        GLSL_MAPA +
        `
float visivel(sampler2D mapa, mat4 luz, vec3 P, float bias, vec2 qual) {${GLSL_COORDENADAS}
  vec2 texel = 1.0 / vec2(textureSize(mapa, 0));
  float soma = 0.0;
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++)
      soma += c.z - bias > texture(mapa, c.xy + vec2(x, y) * texel).r ? 0.0 : 1.0;
  return soma / 25.0;
}`,
    },
  ],
};
