// Luz ambiente: igual em toda a divisão ou mais fraca nos cantos (mapa de oclusão, aula 7).

METODOS.ambiente = {
  aula: 'Aula 7',
  titulo: 'Luz ambiente',
  texto: 'A luz que chega de todos os lados.',
  vazio: 'constante',
  depende: (e) => e.shading === 'arame' && 'A malha não tem luz.',
  opcoes: [
    {
      id: 'constante',
      nome: 'Constante',
      texto: 'A mesma em toda a divisão, como no modelo de Phong.',
      formula: 'L_a',
      glsl: '',
    },
    {
      id: 'oclusao',
      nome: 'Com oclusão',
      melhor: true,
      texto: 'Nos cantos e debaixo dos móveis chega menos luz.',
      formula: 'L_a · AO',
      glsl: `
uniform vec4 sala;            // x0, x1, y0, y1 da divisão
uniform sampler2D aoMap;      // sombra de contacto dos móveis no chão
uniform vec4 gato;            // as duas pontas do corpo do gato, que também tapa o chão

// Perto de uma parede chega menos luz. Não conta a parede onde o próprio ponto está.
float canto(float distancia, float virado) {
  return 1.0 - 0.45 * exp(-distancia / 0.35) * (1.0 - abs(virado));
}

float oclusao(vec3 P, vec3 N) {
  if (sala.x == sala.y) return 0.7 + 0.3 * N.z;       // no exterior: as paredes veem menos céu
  float ao = canto(P.x - sala.x, N.x) * canto(sala.y - P.x, N.x)
           * canto(P.y - sala.z, N.y) * canto(sala.w - P.y, N.y)
           * canto(P.z, N.z) * canto(2.7 - P.z, N.z);
  if (N.z < 0.0) ao *= 1.0 + 0.4 * N.z * step(P.z, 2.6);        // por baixo dos móveis
  if (P.z < 0.03) {
    ao *= texture(aoMap, (P.xy + vec2(9.0, 7.0)) / vec2(18.0, 14.0)).r;
    vec2 corpo = gato.zw - gato.xy, q = P.xy - gato.xy;
    float d = length(q - corpo * clamp(dot(q, corpo) / max(dot(corpo, corpo), 0.001), 0.0, 1.0));
    ao *= 1.0 - 0.55 * exp(-d * d / 0.012);
  }
  return ao;
}`,
    },
  ],
};

// Mapa de oclusão do chão: pinta-se a planta dos móveis e desfoca-se com um filtro de média 3x3 (aula 9)
function criarMapaDeOclusao(objetos) {
  const L = 360,
    A = 280,
    passo = 0.05;
  let mapa = new Float32Array(L * A).fill(1);
  for (const o of objetos) {
    if (!o.movel) continue;
    for (const p of o.pecas)
      for (let i = 0; i < p.malha.length; i += 3 * TAMANHO_VERTICE) {
        const pontos = [0, 1, 2].map((k) => aplicar(o.M, p.malha.slice(i + k * TAMANHO_VERTICE, i + k * TAMANHO_VERTICE + 3)));
        const [xs, ys, zs] = [0, 1, 2].map((e) => pontos.map((q) => q[e]));
        const valor = 1 - 0.75 * Math.exp(-Math.min(...zs) / 0.2);
        if (valor > 0.97) continue;
        const j0 = Math.round((Math.min(...ys) + 7) / passo),
          j1 = Math.round((Math.max(...ys) + 7) / passo);
        const i0 = Math.round((Math.min(...xs) + 9) / passo),
          i1 = Math.round((Math.max(...xs) + 9) / passo);
        for (let j = Math.max(0, j0); j <= Math.min(A - 1, j1); j++)
          for (let k = Math.max(0, i0); k <= Math.min(L - 1, i1); k++) mapa[j * L + k] = Math.min(mapa[j * L + k], valor);
      }
  }
  for (let vez = 0; vez < 8; vez++) {
    const novo = mapa.slice();
    for (let j = 1; j < A - 1; j++)
      for (let i = 1; i < L - 1; i++) {
        let soma = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) soma += mapa[(j + b) * L + i + a];
        novo[j * L + i] = soma / 9;
      }
    mapa = novo;
  }
  const rgba = new Uint8Array(L * A * 4);
  for (let i = 0; i < L * A; i++) rgba.fill(255 * mapa[i], i * 4, i * 4 + 4);
  return criarTextura(rgba, L, A, { filtro: 'bilinear', repetir: false });
}
