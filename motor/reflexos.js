// Mapas de cubo para o reflexo de Fresnel: um por divisão e um para o exterior.
// Cada cubo são seis imagens de 90 graus, uma por face, desenhadas a partir do mesmo ponto.
// Só se voltam a desenhar quando alguma coisa muda, um cubo por imagem.

const LADO_CUBO = 256;

// Para onde olha a câmara em cada face e o que fica para cima (ordem e sentido definidos pelo OpenGL)
const FACES_CUBO = [
  [[1, 0, 0], [0, -1, 0]],
  [[-1, 0, 0], [0, -1, 0]],
  [[0, 1, 0], [0, 0, 1]],
  [[0, -1, 0], [0, 0, -1]],
  [[0, 0, 1], [0, -1, 0]],
  [[0, 0, -1], [0, -1, 0]],
];

const temReflexos = () => estado.escolhas.fresnel !== 'sem';

function prepararReflexos() {
  cena.cubos = {};
  if (!temReflexos()) return;
  // dentro de um reflexo não se veem outros reflexos
  const e = { ...estado.escolhas, fresnel: 'sem' };
  cena.programas.semReflexo = criarPrograma(shaderDeVertices(e), shaderDeFragmentos(e));
  for (const s of SALAS) {
    const [x0, x1, y0, y1] = s.ret;
    cena.cubos[s.id] = { ...criarCubo(LADO_CUBO), centro: [(x0 + x1) / 2, (y0 + y1) / 2, 1.4], vez: 0, nivel: 1 };
  }
  cena.cubos.fora = { ...criarCubo(LADO_CUBO), centro: [0, 0, 1.5], vez: 0, nivel: 1 };
}

// Luz ambiente de cada sítio, para acertar um cubo desenhado há pouco com outra luz
const nivelDaLuz = (id, luz) => (id === 'fora' ? luz.corCeu : ambienteDaSala(SALAS.find((s) => s.id === id), luz, luzesAcesas(luz), estado))[1];

// No cubo de uma divisão entram as coisas dela, as paredes e o exterior. No do exterior, só o exterior.
const entraNoCubo = (o, id) => !o.gato && (o.exterior || (id !== 'fora' && (!o.sala || o.sala === id)));

function desenharCubo(id, luz) {
  const cubo = cena.cubos[id],
    projection = perspetiva(90, 1, 0.05, 700);
  FACES_CUBO.forEach(([frente, cima], i) => {
    const cam = {
      olho: cubo.centro,
      projection,
      view: olharPara(cubo.centro, somar(cubo.centro, frente), cima),
      frente,
      cima,
      direita: externo(frente, cima),
    };
    const face = { fbo: cubo.fbos[i], largura: LADO_CUBO, altura: LADO_CUBO };
    desenharCena(cam, luz, face, { origem: face, programa: cena.programas.semReflexo, entra: (o) => entraNoCubo(o, id) });
  });
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubo.textura);
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP); // cópias mais pequenas, para as superfícies rugosas
  cubo.nivel = nivelDaLuz(id, luz);
  cubo.velho = false;
}

// Ao carregar desenham-se todos. Depois, um por imagem: ora o da divisão onde se está, ora o que espera há mais tempo.
let vezDoCubo = 0;
function atualizarReflexos(luz) {
  if (!temReflexos()) return;
  const ids = Object.keys(cena.cubos);
  if (cena.mudou) for (const id of ids) cena.cubos[id].velho = true;
  const porFazer = ids.filter((id) => cena.cubos[id].velho).sort((a, b) => cena.cubos[a].vez - cena.cubos[b].vez);
  const aqui = (camara.modo === 'andar' && salaEm(camara.pos[0], camara.pos[1])) || 'fora';
  const primeiraVez = porFazer.filter((id) => !cena.cubos[id].vez);
  const fazer = primeiraVez.length ? primeiraVez : [vezDoCubo % 2 && cena.cubos[aqui].velho ? aqui : porFazer[0]];
  for (const id of fazer) {
    if (!id) continue;
    desenharCubo(id, luz);
    cena.cubos[id].vez = ++vezDoCubo;
  }
}

// Que cubo se reflete numa peça: o da divisão dela. Uma janela vista da rua reflete a rua.
function cuboDaPeca(o, q, olho) {
  if (o.parede && (olho[o.parede.eixo === 'x' ? 1 : 0] - o.parede.em) * o.parede.em > 0) return 'fora';
  return cena.cubos[q.sala] ? q.sala : 'fora';
}

function uniformsDoReflexo(p, id, luz) {
  ligarTextura(p, 'cubo', 6, cena.cubos[id].textura, gl.TEXTURE_CUBE_MAP);
  enviar(p, { nivelCubo: nivelDaLuz(id, luz) / cena.cubos[id].nivel });
}
