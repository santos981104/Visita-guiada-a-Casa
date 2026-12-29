// Reflexo de Fresnel: cada superfície reflete a divisão onde está, e reflete mais quando é vista de lado.
// O que está à volta vem de um mapa de cubo, desenhado em motor/reflexos.js.

const GLSL_CUBO = `
uniform samplerCube cubo;      // o que está à volta, visto do meio da divisão ou da rua
uniform float nivelCubo;       // acerto, se a luz mudou desde que o cubo foi desenhado

// Luz que chega da direção refletida. Quanto mais rugoso, mais pequena a cópia (mipmap) e mais desfocado o reflexo
vec3 reflexo(vec3 N, vec3 V) {
  return nivelCubo * textureLod(cubo, reflect(-V, N), 7.0 * material.roughness).rgb;
}

// F0, o que se reflete de frente: 4 % ou, se for metal, a cor do material
vec3 reflexoDeFrente() {
  return mix(vec3(0.04), material.diffuse, material.metallic);
}
`;

METODOS.fresnel = {
  aula: 'Aula 7',
  titulo: 'Reflexo de Fresnel',
  texto: 'O que está à volta, refletido em cada superfície.',
  vazio: 'sem',
  depende: (e) =>
    (e.shading !== 'phong' && 'Precisa da normal em cada fragmento, ou seja, de Phong shading.') ||
    ((e.reflexao === 'ambiente' || e.reflexao === 'lambert') && 'Este modelo de reflexão não tem reflexos.'),
  opcoes: [
    { id: 'sem', nome: 'Sem reflexo', texto: 'Só brilham o sol e as lâmpadas.', formula: 'F = 0', glsl: '' },
    {
      id: 'constante',
      nome: 'Igual de todos os lados',
      texto: 'Reflete o mesmo de frente e de lado. O vidro e o chão ficam baços.',
      formula: 'F = F₀',
      glsl:
        GLSL_CUBO +
        `
// A mesma parte em qualquer ângulo
vec3 parteRefletida(float NdotV) {
  return reflexoDeFrente();
}`,
    },
    {
      id: 'schlick',
      nome: 'Fresnel (Schlick)',
      melhor: true,
      texto: 'De frente reflete pouco, de lado quase tudo. Vê-se nos vidros, no soalho e no ecrã da televisão.',
      formula: 'F = F₀ + (1 − F₀)(1 − N·V)⁵',
      glsl:
        GLSL_CUBO +
        `
// Schlick: sobe de F0, de frente, até 1, de lado. Uma superfície rugosa não chega a 1.
vec3 parteRefletida(float NdotV) {
  vec3 F0 = reflexoDeFrente();
  return F0 + (max(vec3(1.0 - material.roughness), F0) - F0) * pow(1.0 - NdotV, 5.0);
}`,
    },
  ],
};
