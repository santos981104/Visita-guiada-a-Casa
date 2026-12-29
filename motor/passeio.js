// Passeio do gato: escolhe um sítio da casa ao acaso, vai até lá sem bater em nada
// e, se passar por chão com sol, senta-se durante uns segundos.

const PASSO_GRELHA = 0.1; // m
const COLUNAS = Math.round((PLANTA.x1 - PLANTA.x0) / PASSO_GRELHA);
const LINHAS = Math.round((PLANTA.y1 - PLANTA.y0) / PASSO_GRELHA);

const entreValores = (a, b) => a + (b - a) * Math.random();
const celulaDe = (x, y) => Math.floor((x - PLANTA.x0) / PASSO_GRELHA) + COLUNAS * Math.floor((y - PLANTA.y0) / PASSO_GRELHA);
const centroDe = (c) => [
  PLANTA.x0 + ((c % COLUNAS) + 0.5) * PASSO_GRELHA,
  PLANTA.y0 + (Math.floor(c / COLUNAS) + 0.5) * PASSO_GRELHA,
];

// Onde o gato cabe: dentro de casa, longe das paredes, dos móveis e do que está no chão
function mapaDoGato() {
  const noChao = cena.objetos
    .filter((o) => o.corpo && !o.caco && baseDe(o) < 0.3)
    .map((o) => [...o.corpo.pos.slice(0, 2), folgaDe(o)]);
  return Array.from({ length: COLUNAS * LINHAS }, (_, c) => {
    const [x, y] = centroDe(c);
    if (Math.abs(x) > 8.1 || Math.abs(y) > 6.1 || !livre(x, y)) return false;
    return !noChao.some(([a, b, folga]) => Math.hypot(x - a, y - b) < folga);
  });
}
const folgaDe = (o) => 0.15 + Math.min(0.21, Math.max(o.corpo.meias[0], o.corpo.meias[1]));

function novoGato() {
  return {
    mapa: mapaDoGato(),
    x: 4.4,
    y: 2.2,
    direcao: 0,
    passo: 0,
    sentado: 0,
    caminho: [],
    sentarAte: 0,
    voltaASentar: 0,
    tempo: 0,
    proximaPergunta: 0,
  };
}

// Onde começa e acaba o corpo, no chão: serve para a sombra de contacto
function pontasDoGato({ x, y, direcao, sentado }) {
  const a = 0.16 * (1 - 0.6 * sentado),
    c = Math.cos(direcao * RAD),
    s = Math.sin(direcao * RAD);
  return [x - a * c, y - a * s, x + a * c, y + a * s];
}

// Propagação em largura (como o flood fill da aula 11): espalha-se a partir do gato, célula a célula,
// e cada uma guarda de onde veio. Seguindo para trás a partir do destino tem-se o caminho mais curto.
function caminhoAte(g, destino) {
  const inicio = celulaDe(g.x, g.y),
    veioDe = { [inicio]: inicio },
    fila = [inicio];
  for (let i = 0; i < fila.length && fila[i] !== destino; i++)
    for (const vizinha of [fila[i] - 1, fila[i] + 1, fila[i] - COLUNAS, fila[i] + COLUNAS])
      if (g.mapa[vizinha] && veioDe[vizinha] === undefined) {
        veioDe[vizinha] = fila[i];
        fila.push(vizinha);
      }
  if (veioDe[destino] === undefined) return [];
  const caminho = [];
  for (let c = destino; c !== inicio; c = veioDe[c]) caminho.unshift(centroDe(c));
  return endireitar(g, caminho);
}

// Tira os pontos a mais: segue a direito até ao ponto mais longe a que se chega sem bater
function endireitar(g, caminho) {
  const direto = [];
  let [x, y] = [g.x, g.y];
  for (let i = 0; i < caminho.length;) {
    let j = caminho.length - 1;
    while (j > i && !semObstaculos(g.mapa, x, y, ...caminho[j])) j--;
    direto.push(caminho[j]);
    [x, y] = caminho[j];
    i = j + 1;
  }
  return direto;
}
function semObstaculos(mapa, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.04);
  for (let i = 1; i <= n; i++) if (!mapa[celulaDe(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)]) return false;
  return true;
}

function destinoAoAcaso(g) {
  const sala = SALAS[Math.floor(Math.random() * SALAS.length)].ret; // primeiro a divisão, para ir a todas
  for (let i = 0; i < 50; i++) {
    const c = celulaDe(entreValores(sala[0], sala[1]), entreValores(sala[2], sala[3]));
    if (g.mapa[c]) return c;
  }
  return celulaDe(g.x, g.y);
}

function passearGato(g, segundos, temSol) {
  g.tempo += segundos;
  // três vezes por segundo pergunta se há sol no chão onde está
  if (g.tempo > g.proximaPergunta) {
    g.proximaPergunta = g.tempo + 0.33;
    if (g.tempo > g.sentarAte && g.tempo > g.voltaASentar && temSol(g.x, g.y)) {
      g.sentarAte = g.tempo + entreValores(4, 12);
      g.voltaASentar = g.sentarAte + entreValores(6, 15); // anda um bocado antes de se sentar outra vez
    }
  }
  const sentar = g.tempo < g.sentarAte;
  g.sentado = limitar(g.sentado + (sentar ? 1 : -1) * 1.6 * segundos, 0, 1);
  if (sentar || g.sentado > 0) return;

  if (!g.caminho.length) g.caminho = caminhoAte(g, destinoAoAcaso(g));
  if (!g.caminho.length) return;
  const [x, y] = g.caminho[0],
    falta = Math.hypot(x - g.x, y - g.y);
  // vira-se aos poucos e só avança quando está quase virado para o ponto
  const desvio = ((Math.atan2(y - g.y, x - g.x) / RAD - g.direcao + 540) % 360) - 180;
  g.direcao += limitar(desvio, -220 * segundos, 220 * segundos);
  if (falta > 0.02 && Math.abs(desvio) > 50) {
    g.passo += 5 * segundos;
    return;
  }
  const anda = Math.min(0.55 * segundos, falta);
  g.x += ((x - g.x) / (falta || 1)) * anda;
  g.y += ((y - g.y) / (falta || 1)) * anda;
  g.passo += 14 * anda; // a fase avança com a distância: os pés não escorregam
  if (falta - anda < 0.02) g.caminho.shift();
}
