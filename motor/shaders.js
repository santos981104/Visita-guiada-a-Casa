// Junta os pedaços de cada método num vertex shader e num fragment shader.
// Só entra o código das opções escolhidas.

const pedaco = (grupo, escolhas) => {
  const o = opcaoDe(grupo, escolhas);
  return o.glsl
    ? `\n// ---- ${METODOS[grupo].titulo}: ${o.nome} (${METODOS[grupo].aula.toLowerCase()}) ----` + o.glsl + '\n'
    : '';
};

// Só os valores que o modelo de reflexão usa
function materialGLSL(e) {
  const campos = ['  vec3 diffuse;      // k_d'];
  if (e.shading !== 'arame' && (e.reflexao === 'phong' || e.reflexao === 'blinn'))
    campos.push('  vec3 specular;     // k_s', '  float shininess;   // n');
  if (e.shading !== 'arame' && (e.reflexao === 'pbr' || e.fresnel !== 'sem'))
    campos.push('  float roughness;   // rugosidade', '  float metallic;    // 1 se for metal');
  return `
struct Material {
${campos.join('\n')}
};
uniform Material material;
`;
}

const luzesGLSL = (temLuz) =>
  `
uniform vec3 ambientLight;          // luz ambiente da divisão` +
  (temLuz
    ? `
uniform vec3 viewerPosition;
uniform vec3 sunDirection, sunColor;
uniform int lightCount;             // candeeiros da divisão; o primeiro é o de teto
uniform vec3 lightPosition[6], lightColor[6];
uniform vec4 lightCone[6];          // direção e cosseno do ângulo`
    : '') +
  '\n';

// Luz que chega de um candeeiro: cai com o quadrado da distância e só dentro do cone
const GLSL_CANDEEIRO = `
vec3 luzDoCandeeiro(int i, vec3 P, out vec3 L) {
  vec3 d = lightPosition[i] - P;
  L = normalize(d);
  float cone = smoothstep(lightCone[i].w, lightCone[i].w + 0.2, dot(-L, lightCone[i].xyz));
  return lightColor[i] * cone / max(dot(d, d), 0.02);
}`;

function shaderDeVertices(e) {
  const nosVertices = e.shading === 'flat' || e.shading === 'gouraud',
    temLuz = e.reflexao !== 'ambiente',
    temSombra = e.sombras !== 'sem';
  const q = e.shading === 'flat' ? 'flat ' : '';
  let s = `#version 300 es
precision highp float;

layout (location = 0) in vec3 position;
layout (location = 1) in vec3 normal;
layout (location = 2) in vec2 texCoord;
layout (location = 3) in vec3 tangent;

uniform mat4 model, view, projection;
uniform mat3 normalMatrix;
uniform float texScale;

out vec3 fragPos;
out vec2 fragTexCoord;
`;
  if (e.shading === 'phong') s += 'out vec3 vNormal;\n' + (e.relevo === 'normais' ? 'out vec3 vTangent;\n' : '');
  if (nosVertices) {
    s += `${q}out vec3 vDifusa, vEspecular;          // luz calculada aqui, no vértice\n`;
    if (temLuz && temSombra) s += `${q}out vec3 vDifusaSol, vEspecularSol, vDifusaTeto, vEspecularTeto;\n`;
    s +=
      materialGLSL(e) + luzesGLSL(temLuz) + pedaco('ambiente', e) + pedaco('reflexao', e) + (temLuz ? GLSL_CANDEEIRO + '\n' : '');
  }
  s += `
void main() {
  fragPos = vec3(model * vec4(position, 1.0));
  fragTexCoord = texCoord / texScale;
  gl_Position = projection * view * vec4(fragPos, 1.0);
`;
  if (e.shading === 'phong')
    s += '  vNormal = normalMatrix * normal;\n' + (e.relevo === 'normais' ? '  vTangent = mat3(model) * tangent;\n' : '');
  if (nosVertices) {
    s += `
  vec3 N = normalize(normalMatrix * normal);
${temLuz ? '  vec3 V = normalize(viewerPosition - fragPos);\n' : ''}  vDifusa = ambientLight${e.ambiente === 'oclusao' ? ' * oclusao(fragPos, N)' : ''};
  vEspecular = vec3(0.0);
`;
    if (temLuz && temSombra)
      s += `
  // o sol e o candeeiro de teto vão à parte, porque a sombra é vista em cada fragmento
  vDifusaSol = sunColor * difusa(N, sunDirection, V);
  vEspecularSol = sunColor * especular(N, sunDirection, V);
  vDifusaTeto = vec3(0.0);
  vEspecularTeto = vec3(0.0);
  for (int i = 0; i < lightCount; i++) {
    vec3 L, E = luzDoCandeeiro(i, fragPos, L);
    if (i == 0) { vDifusaTeto = E * difusa(N, L, V); vEspecularTeto = E * especular(N, L, V); }
    else { vDifusa += E * difusa(N, L, V); vEspecular += E * especular(N, L, V); }
  }
`;
    else if (temLuz)
      s += `
  vDifusa += sunColor * difusa(N, sunDirection, V);
  vEspecular += sunColor * especular(N, sunDirection, V);
  for (int i = 0; i < lightCount; i++) {
    vec3 L, E = luzDoCandeeiro(i, fragPos, L);
    vDifusa += E * difusa(N, L, V);
    vEspecular += E * especular(N, L, V);
  }
`;
  }
  return s + '}\n';
}

function shaderDeFragmentos(e) {
  const nosVertices = e.shading === 'flat' || e.shading === 'gouraud',
    temLuz = e.reflexao !== 'ambiente',
    temSombra = e.sombras !== 'sem' && temLuz;
  const q = e.shading === 'flat' ? 'flat ' : '',
    comTextura = e.texturas !== 'lisa',
    comReflexo = e.fresnel !== 'sem';
  let s = `#version 300 es
precision highp float;

in vec3 fragPos;
in vec2 fragTexCoord;
`;
  if (e.shading === 'phong') s += 'in vec3 vNormal;\n' + (e.relevo === 'normais' ? 'in vec3 vTangent;\n' : '');
  if (nosVertices)
    s +=
      `${q}in vec3 vDifusa, vEspecular;\n` +
      (temSombra ? `${q}in vec3 vDifusaSol, vEspecularSol, vDifusaTeto, vEspecularTeto;\n` : '');
  s +=
    'out vec4 FragColor;\nuniform vec4 plano;          // na imagem de um espelho: só conta o que está à frente dele\n' +
    materialGLSL(e);
  if (e.shading !== 'arame')
    s += `uniform vec3 emission;     // luz própria (abajures e janelas acesas)
uniform float alpha;${comTextura ? '\nuniform float windows;      // 1 nas fachadas: só brilham as janelas acesas (canal alfa da textura)' : ''}`;
  if (e.shading === 'phong') s += luzesGLSL(temLuz);
  s += '\n';
  if (comTextura) s += `\n// ---- Texturas: ${opcaoDe('texturas', e).nome} (aula 7) ----\nuniform sampler2D diffuseMap;\n`;
  if (e.shading === 'phong') s += pedaco('relevo', e) + pedaco('ambiente', e) + pedaco('reflexao', e) + pedaco('fresnel', e);
  if (temSombra) s += (nosVertices ? 'uniform highp int lightCount;\n' : '') + pedaco('sombras', e);
  if (e.shading === 'phong' && temLuz) s += GLSL_CANDEEIRO + '\n';

  s += '\nvoid main() {\n  if (dot(plano, vec4(fragPos, 1.0)) < 0.0) discard;\n';
  s += comTextura
    ? '  vec4 textura = texture(diffuseMap, fragTexCoord);\n  vec3 kd = material.diffuse * textura.rgb;\n'
    : '  vec3 kd = material.diffuse;\n';

  if (e.shading === 'arame') return s + '  FragColor = vec4(kd, 1.0);          // sem luz: só a cor do material\n}\n';

  if (nosVertices) {
    s += '  vec3 cor = kd * vDifusa + vEspecular;     // interpolado a partir dos vértices\n';
    if (temSombra)
      s += `
  float sol = visivel(mapaSol, luzSol, fragPos, 0.0012, vec2(0, 1));
  float teto = visivel(mapaLuzes, luzCandeeiro[0], fragPos, 0.0012, vec2(0, max(lightCount, 1)));
  cor += sol * (kd * vDifusaSol + vEspecularSol);
  cor += teto * (kd * vDifusaTeto + vEspecularTeto);
`;
  } else {
    s += `  vec3 N = normalize(vNormal);               // voltar a normalizar depois de interpolar\n`;
    if (temSombra)
      s += '  vec3 P = fragPos + 0.04 * N;               // afastado da superfície, para ela não se tapar a si própria\n';
    if (e.relevo === 'normais') s += '  N = normalDoMapa(N);\n';
    s += `
  // ambiente${e.ambiente === 'oclusao' ? '\n  float ao = oclusao(fragPos, normalize(vNormal));' : ''}
  vec3 cor = kd * ambientLight${e.ambiente === 'oclusao' ? ' * ao' : ''};
`;
    if (temLuz) s += '  vec3 V = normalize(viewerPosition - fragPos);\n';
    if (comReflexo)
      s += `
  // reflexo do que está à volta. O que se reflete já não sai como luz difusa, e os metais não têm difusa.
  // Usa-se a normal da malha: com a do relevo, as juntas do chão ficavam cheias de pontos brancos.
  vec3 M = normalize(vNormal);
  if (dot(M, V) < 0.0) M = -M;               // o vidro vê-se dos dois lados
  vec3 F = parteRefletida(min(dot(M, V), 1.0));
  cor *= (1.0 - F) * (1.0 - material.metallic);
  vec3 refletida = F * reflexo(M, V)${e.ambiente === 'oclusao' ? ' * ao' : ''};
`;
    if (temLuz)
      s += `
  // sol
  vec3 L = sunDirection;
  float sombra = ${temSombra ? 'dot(N, L) > 0.0 ? visivel(mapaSol, luzSol, P, 0.0004, vec2(0, 1)) : 0.0' : '1.0'};
  cor += sombra * sunColor * (kd * difusa(N, L, V) + especular(N, L, V));

  // candeeiros
  for (int i = 0; i < lightCount; i++) {
    vec3 E = luzDoCandeeiro(i, fragPos, L);
    ${temSombra ? 'if (E.g > 0.0002 && dot(N, L) > 0.0) E *= visivel(mapaLuzes, luzCandeeiro[i], P, 0.0004, vec2(i, lightCount));\n    ' : ''}cor += E * (kd * difusa(N, L, V) + especular(N, L, V));
  }
`;
  }
  s += `  cor += emission${comTextura ? ' * mix(1.0, 1.0 - textura.a, windows)' : ''};\n`;
  if (!comReflexo) return s + '  FragColor = vec4(cor, alpha);\n}\n';
  return (
    s +
    `
  // quanto mais reflete, menos se vê através do vidro
  float opaco = mix(alpha, 1.0, F.g);
  FragColor = vec4((alpha * cor + refletida) / opaco, opaco);
}
`
  );
}

// ---- shaders fixos ----

const VS_POSICAO = `#version 300 es
layout (location = 0) in vec3 position;
uniform mat4 model, viewProjection;
void main() {
  gl_Position = viewProjection * model * vec4(position, 1.0);
}`;
const FS_NADA = `#version 300 es
precision mediump float;
void main() {}`;
const FS_COR = `#version 300 es
precision mediump float;
uniform vec4 cor;
out vec4 FragColor;
void main() { FragColor = cor; }`;

// O que está debaixo do rato: posição no mundo, número do objeto e para que lado está virada a face
const VS_PONTO = `#version 300 es
layout (location = 0) in vec3 position;
uniform mat4 model, viewProjection;
out vec3 fragPos;
void main() {
  vec4 p = model * vec4(position, 1.0);
  fragPos = p.xyz;
  gl_Position = viewProjection * p;
}`;
const FS_PONTO = `#version 300 es
precision highp float;
in vec3 fragPos;
uniform float numero;
uniform vec3 olho;
out vec4 FragColor;
void main() {
  vec3 N = cross(dFdx(fragPos), dFdy(fragPos));             // normal do triângulo
  if (dot(N, olho - fragPos) < 0.0) N = -N;
  vec3 a = abs(N);
  float eixo = a.z >= max(a.x, a.y) ? 2.0 : a.y > a.x ? 1.0 : 0.0;    // eixo mais parecido com N
  float sentido = N[int(eixo)] > 0.0 ? 1.0 : 0.0;
  FragColor = vec4(fragPos, 8.0 * numero + 2.0 * eixo + sentido);
}`;

// Retângulo que ocupa o ecrã todo (aula 10)
const VS_ECRA = `#version 300 es
layout (location = 0) in vec2 position;
out vec2 TexCoords;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
  TexCoords = position * 0.5 + 0.5;
}`;
const CABECA_ECRA = `#version 300 es
precision highp float;
in vec2 TexCoords;
out vec4 FragColor;
`;

const FS_CEU =
  CABECA_ECRA +
  `
uniform vec3 direita, cima, frente;     // eixos da câmara, já com o ângulo de abertura
uniform vec3 sunDirection, sunColor, skyColor;
uniform float quente, nuvens, noite, hora, disco;

float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 p = TexCoords * 2.0 - 1.0;
  vec3 d = normalize(frente + p.x * direita + p.y * cima);
  float h = max(d.z, 0.0);
  // mais azul no alto, mais claro no horizonte, quente do lado do sol quando ele está baixo
  vec3 cor = skyColor * mix(vec3(1.1, 1.12, 1.15), vec3(0.32, 0.55, 1.05), pow(h, 0.45));
  float s = max(dot(d, sunDirection), 0.0);
  cor += skyColor * quente * vec3(1.3, 0.45, 0.05) * pow(s, 4.0) * exp(-4.0 * h);
  cor += skyColor * 0.8 * pow(s, 60.0) * (1.0 - noite);
  cor += disco * sunColor * (noite > 0.5 ? 4.0 : 3.0) * smoothstep(0.99985, 0.99992, dot(d, sunDirection));
  // nuvens: quatro ruídos somados, cada um com o dobro da frequência e metade do peso
  if (nuvens > 0.0 && d.z > 0.0) {
    vec2 q = d.xy / (d.z + 0.12) * 1.3 + hora * 0.15;
    float n = 0.5 * ruido(q) + 0.25 * ruido(q * 2.0) + 0.125 * ruido(q * 4.0) + 0.0625 * ruido(q * 8.0);
    float densa = smoothstep(0.75 - 0.72 * nuvens, 0.95 - 0.55 * nuvens, n) * smoothstep(0.0, 0.12, d.z);
    cor = mix(cor, skyColor * (1.25 - 0.5 * n) + sunColor * 0.12, densa);
  }
  FragColor = vec4(cor, 1.0);
}`;

const FS_LOG =
  CABECA_ECRA +
  `
uniform sampler2D screenTexture;
void main() {
  float L = dot(texture(screenTexture, TexCoords).rgb, vec3(0.2126, 0.7152, 0.0722));
  FragColor = vec4(log(max(L, 1e-5)), 0.0, 0.0, 1.0);
}`;

// Último passo em HDR: bloom, exposição, tone mapping, gama e vinheta, por esta ordem (aula 10)
function shaderFinal(e) {
  const ef = opcaoDe('efeitos', e);
  return (
    CABECA_ECRA +
    `uniform sampler2D screenTexture;
uniform float ev;            // acerto da exposição feito pelo utilizador
${ef.bloom ? 'uniform sampler2D bloomTexture;\n' : ''}` +
    pedaco('exposicao', e) +
    pedaco('tom', e) +
    (ef.vinheta ? GLSL_VINHETA + '\n' : '') +
    `
void main() {
  vec3 c = texture(screenTexture, TexCoords).rgb;
${ef.bloom ? '  c += 0.35 * texture(bloomTexture, TexCoords).rgb;\n' : ''}  c *= exposicao() * exp2(ev);
  c = pow(tom(c), vec3(1.0 / 2.2));
${ef.vinheta ? '  c = vinheta(c);\n' : ''}  FragColor = vec4(c, 1.0);
}
`
  );
}

const FS_COPIA =
  CABECA_ECRA +
  `
uniform sampler2D screenTexture;
void main() { FragColor = texture(screenTexture, TexCoords); }`;

// Que parte do chão à volta de um ponto está ao sol: 12 perguntas ao mapa de sombras, num círculo de 35 cm.
// O círculo é maior do que o gato, para a sombra dele não contar muito.
const FS_SOL =
  CABECA_ECRA +
  `
uniform sampler2D mapaSol;
uniform mat4 luzSol;
uniform vec2 centro;
void main() {
  float soma = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = 6.2832 * float(i) / 12.0;
    vec4 q = luzSol * vec4(centro + 0.35 * vec2(cos(a), sin(a)), 0.04, 1.0);
    vec3 c = q.xyz * 0.5 + 0.5;
    soma += c.z - 0.0004 > texture(mapaSol, c.xy).r ? 0.0 : 1.0;
  }
  FragColor = vec4(soma / 12.0);
}`;
