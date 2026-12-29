// Modelo de reflexão: que luz sai de um ponto, conhecidas a normal N, a luz L e o observador V.
// Cada opção define difusa() e especular(). A parte ambiente é comum a todas.

const GLSL_LAMBERT = `
// Difusa (Lambert): depende do ângulo entre a normal e a luz
vec3 difusa(vec3 N, vec3 L, vec3 V) {
  return vec3(max(dot(N, L), 0.0));
}`;

METODOS.reflexao = {
  aula: 'Aulas 6 e 7',
  titulo: 'Modelo de reflexão',
  texto: 'Quanta luz reflete cada ponto.',
  opcoes: [
    {
      id: 'ambiente',
      nome: 'Só ambiente',
      texto: 'Luz constante. Não há sol nem lâmpadas, só a cor de cada material.',
      formula: 'I = k_a · L_a',
      glsl: '',
    },
    {
      id: 'lambert',
      nome: 'Ambiente + difusa',
      texto: 'Dá volume. Não há reflexos.',
      formula: 'I = k_a L_a + k_d L max(0, N·L)',
      glsl:
        GLSL_LAMBERT +
        `

// Sem parte especular
vec3 especular(vec3 N, vec3 L, vec3 V) {
  return vec3(0.0);
}`,
    },
    {
      id: 'phong',
      nome: 'Phong',
      texto: 'Junta o reflexo, com o vetor refletido R. O k_s e o n são escolhidos à mão.',
      formula: 'I = k_a L_a + L [k_d max(0, N·L) + k_s max(0, R·V)ⁿ]',
      glsl:
        GLSL_LAMBERT +
        `

// Especular de Phong: R é a luz refletida em torno da normal
vec3 especular(vec3 N, vec3 L, vec3 V) {
  if (dot(N, L) <= 0.0) return vec3(0.0);
  vec3 R = reflect(-L, N);
  return material.specular * pow(max(dot(R, V), 0.0), material.shininess);
}`,
    },
    {
      id: 'blinn',
      nome: 'Blinn-Phong',
      texto: 'Em vez de R usa H, a meio de L e V. Precisa de um expoente cerca de 4 vezes maior.',
      formula: 'H = (L + V) / |L + V|     k_s max(0, N·H)⁴ⁿ',
      glsl:
        GLSL_LAMBERT +
        `

// Especular de Blinn-Phong: H fica a meio da luz e do observador
vec3 especular(vec3 N, vec3 L, vec3 V) {
  if (dot(N, L) <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  return material.specular * pow(max(dot(N, H), 0.0), 4.0 * material.shininess);
}`,
    },
    {
      id: 'pbr',
      nome: 'PBR (Cook-Torrance)',
      melhor: true,
      texto: 'Microfacetas. Só se dá a rugosidade e se é metal; a força do reflexo sai da conta.',
      formula: 'f = D · G · F / (4 · N·L · N·V)',
      glsl: `
const float PI = 3.14159265;

// F, Fresnel (Schlick): reflete-se mais quando se olha de lado
vec3 fresnel(float VdotH) {
  vec3 F0 = mix(vec3(0.04), material.diffuse, material.metallic);
  return F0 + (1.0 - F0) * pow(1.0 - min(VdotH, 1.0), 5.0);
}

// D, distribuição (GGX): quantas microfacetas estão viradas para H
float distribuicao(float NdotH) {
  float a = material.roughness * material.roughness, a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / (PI * d * d);
}

// G, geometria (Smith): as microfacetas tapam-se umas às outras
float geometria(float NdotV, float NdotL) {
  float k = (material.roughness + 1.0) * (material.roughness + 1.0) / 8.0;
  return NdotV / (NdotV * (1.0 - k) + k) * NdotL / (NdotL * (1.0 - k) + k);
}

// O que não é refletido entra no material e sai como luz difusa. Os metais não têm difusa.
vec3 difusa(vec3 N, vec3 L, vec3 V) {
  vec3 F = fresnel(max(dot(V, normalize(L + V)), 0.0));
  return (1.0 - F) * (1.0 - material.metallic) * max(dot(N, L), 0.0);
}

// O PI está aqui porque a difusa também não foi dividida por PI
vec3 especular(vec3 N, vec3 L, vec3 V) {
  float NdotL = max(dot(N, L), 0.0), NdotV = max(dot(N, V), 0.001);
  if (NdotL <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  float D = distribuicao(max(dot(N, H), 0.0)), G = geometria(NdotV, NdotL);
  vec3 F = fresnel(max(dot(V, H), 0.0));
  return PI * D * G * F / (4.0 * NdotL * NdotV) * NdotL;
}`,
    },
  ],
};
