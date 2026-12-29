// Espelhos: desenha-se a casa outra vez, vista por uma câmara refletida no plano do espelho,
// e essa imagem é colada no vidro, no mesmo sítio do ecrã.

// Plano do espelho: normal N para fora do vidro e distância d à origem (N · p = d)
function planoDoEspelho(o) {
  const ponto = aplicar(o.M, [0, -0.011, 0]),
    N = aplicar(o.M, [0, -1, 0], 0);
  return { N, d: interno(N, ponto) };
}

// Reflexão num plano: p' = p - 2 (N · p - d) N. É uma escala de -1 na direção de N e uma translação.
function matrizDeReflexao({ N, d }) {
  const M = identidade();
  for (let c = 0; c < 3; c++) for (let l = 0; l < 3; l++) M[c * 4 + l] -= 2 * N[c] * N[l];
  for (let l = 0; l < 3; l++) M[12 + l] = 2 * d * N[l];
  return M;
}

function camaraRefletida(cam, plano) {
  const R = matrizDeReflexao(plano),
    refletir = (v, w) => aplicar(R, v, w);
  return {
    ...cam,
    olho: refletir(cam.olho, 1),
    view: multiplicar(cam.view, R),
    frente: refletir(cam.frente, 0),
    direita: refletir(cam.direita, 0),
    cima: refletir(cam.cima, 0),
  };
}

// O espelho que se vê, se houver: a câmara tem de estar à frente dele e ele dentro do ecrã
function espelhoAVista(cam) {
  if (estado.vista === 'exterior' || estado.escolhas.shading === 'arame') return null;
  const VP = multiplicar(cam.projection, cam.view);
  return cena.objetos.find((o) => {
    if (o.funcao !== espelho) return false;
    const { N, d } = planoDoEspelho(o);
    if (interno(N, cam.olho) <= d) return false;
    const [L, z0, z1] = o.medidas;
    const cantos = [-L / 2, L / 2].flatMap((x) => [z0, z1].map((z) => [...aplicar(o.M, [x, 0, z]), 1]));
    const c = cantos.map((p) => [0, 1, 3].map((l) => VP[l] * p[0] + VP[4 + l] * p[1] + VP[8 + l] * p[2] + VP[12 + l]));
    const fora = [([x, , w]) => x < -w, ([x, , w]) => x > w, ([, y, w]) => y < -w, ([, y, w]) => y > w, ([, , w]) => w <= 0];
    return !fora.some((teste) => c.every(teste));
  });
}

// Cola a imagem refletida: cada fragmento do vidro lê a textura na sua posição no ecrã
const FS_ESPELHO = `#version 300 es
precision highp float;
uniform sampler2D reflexo;
out vec4 FragColor;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(reflexo, 0));
  FragColor = vec4(0.9 * texture(reflexo, uv).rgb, 1.0);     // o vidro absorve um pouco
}`;

function desenharVidroDoEspelho(o, cam) {
  const p = cena.programas.espelho;
  gl.useProgram(p.p);
  enviar(p, { viewProjection: multiplicar(cam.projection, cam.view), model: o.M });
  ligarTextura(p, 'reflexo', 5, cena.alvos.reflexo.textura);
  const q = o.pecas.find((x) => x.material === 'espelho');
  gl.bindVertexArray(q.vao.vao);
  gl.drawArrays(gl.TRIANGLES, 0, q.vao.n);
}
