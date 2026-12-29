METODOS.relevo = {
  aula: 'Aula 8',
  titulo: 'Relevo',
  texto: 'Pormenor sem mais triângulos.',
  vazio: 'sem',
  depende: (e) => e.shading !== 'phong' && 'Precisa da normal em cada fragmento, ou seja, de Phong shading.',
  opcoes: [
    { id: 'sem', nome: 'Superfície lisa', texto: 'Usa-se a normal da malha.', formula: 'N', glsl: '' },
    {
      id: 'normais',
      nome: 'Mapa de normais',
      melhor: true,
      texto: 'A normal vem de uma textura: juntas do soalho, tecido, pedra.',
      formula: 'N = TBN · (2 · rgb − 1)',
      glsl: `
uniform sampler2D normalMap;

// A textura guarda a normal no espaço da superfície; a TBN leva-a para o mundo
vec3 normalDoMapa(vec3 N) {
  vec3 T = normalize(vTangent - dot(vTangent, N) * N);
  mat3 TBN = mat3(T, cross(N, T), N);
  return normalize(TBN * (texture(normalMap, fragTexCoord).rgb * 2.0 - 1.0));
}`,
    },
  ],
};

// Da altura para a normal: a inclinação em x e em y (diferença entre os texels vizinhos)
function normaisDasAlturas(h, N, fundo) {
  const rgba = new Uint8Array(N * N * 4),
    em = (i, j) => h[((j + N) % N) * N + ((i + N) % N)];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const n = normalizar([((em(i - 1, j) - em(i + 1, j)) * fundo) / 2, ((em(i, j - 1) - em(i, j + 1)) * fundo) / 2, 1]);
      rgba.set([...n.map((v) => 127.5 * v + 127.5), 255], 4 * (j * N + i));
    }
  return rgba;
}
