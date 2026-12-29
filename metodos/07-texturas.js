// Texturas: geradas por código, ponto a ponto, e repetidas pela superfície (GL_REPEAT).

METODOS.texturas = {
  aula: 'Aula 7',
  titulo: 'Texturas',
  texto: 'De onde vem a cor de cada ponto.',
  opcoes: [
    { id: 'lisa', nome: 'Cor lisa', texto: 'Uma só cor por material.', formula: 'k_d', glsl: '' },
    {
      id: 'nearest',
      nome: 'Textura, texel mais perto',
      texto: 'Ao perto veem-se os quadrados, ao longe cintila.',
      formula: 'GL_NEAREST',
    },
    { id: 'bilinear', nome: 'Textura, bilinear', texto: 'Média dos 4 texels mais próximos.', formula: 'GL_LINEAR' },
    {
      id: 'trilinear',
      nome: 'Textura, mipmaps',
      melhor: true,
      texto: 'Ao longe usa cópias mais pequenas da imagem.',
      formula: 'GL_LINEAR_MIPMAP_LINEAR + anisotrópico',
    },
  ],
};

// Ruído suave que se repete ao fim de n células: valores ao acaso numa grelha, interpolados
function ruido(x, y, n, semente = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j,
    s = (t) => t * t * (3 - 2 * t);
  const v = (p, q) => acaso((((p % n) + n) % n) + 57 * (((q % n) + n) % n) + 1000 * semente);
  return (v(i, j) * (1 - s(a)) + v(i + 1, j) * s(a)) * (1 - s(b)) + (v(i, j + 1) * (1 - s(a)) + v(i + 1, j + 1) * s(a)) * s(b);
}
const veios = (u, v, n) => 0.6 * ruido(u * n, v * 3, 3 * n, 1) + 0.4 * ruido(u * n * 4, v * 6, 12 * n, 2);

// metros: tamanho que a imagem ocupa. fundo: profundidade do relevo, em metros.
// ponto(u, v) devolve [claridade, altura], entre 0 e 1. A claridade multiplica a cor do material.
const TEXTURAS = {
  soalho: {
    metros: 1.6,
    fundo: 0.0015,
    ponto: (u, v) => {
      const tabua = Math.floor(v * 12),
        corte = (u + acaso(tabua) * 0.9) % 1,
        junta = Math.min((v * 12) % 1, 1 - ((v * 12) % 1)) * 0.133,
        topo = Math.min(corte, 1 - corte) * 1.6;
      if (junta < 0.0015 || topo < 0.0015) return [0.45, 0];
      return [0.72 + 0.2 * acaso(tabua + 30) + 0.14 * (veios(v + tabua * 0.37, u, 24) - 0.5), 0.8 + 0.2 * veios(v, u, 24)];
    },
  },
  madeira: {
    metros: 1,
    fundo: 0.0004,
    ponto: (u, v) => {
      const g = veios(v, u, 16);
      return [0.72 + 0.32 * g, g];
    },
  },
  mosaico: {
    metros: 1.8,
    fundo: 0.003,
    ponto: (u, v) => {
      const i = Math.floor(u * 4),
        j = Math.floor(v * 4),
        a = Math.min((u * 4) % 1, 1 - ((u * 4) % 1), (v * 4) % 1, 1 - ((v * 4) % 1)) * 0.45;
      if (a < 0.003) return [0.68, 0];
      return [0.86 + 0.12 * acaso(i + 4 * j) + 0.06 * (ruido(u * 60, v * 60, 60) - 0.5), 1];
    },
  },
  reboco: {
    metros: 1.5,
    fundo: 0.002,
    ponto: (u, v) => {
      const g = 0.5 * ruido(u * 12, v * 12, 12) + 0.3 * ruido(u * 48, v * 48, 48, 1) + 0.2 * ruido(u * 128, v * 128, 128, 2);
      return [0.93 + 0.06 * (g - 0.5), g];
    },
  },
  pedra: {
    metros: 1.6,
    fundo: 0.008,
    ponto: (u, v) => {
      const fila = Math.floor(v * 8),
        x = (u * 3 + acaso(fila) * 3) % 3,
        i = Math.floor(x),
        a = Math.min((x % 1) * 0.53, (1 - (x % 1)) * 0.53, ((v * 8) % 1) * 0.2, (1 - ((v * 8) % 1)) * 0.2);
      if (a < 0.004) return [0.55, 0];
      return [
        0.76 + 0.2 * acaso(i + fila * 3 + 9) + 0.12 * (ruido(u * 40, v * 40, 40) - 0.5),
        0.6 + 0.4 * ruido(u * 40, v * 40, 40),
      ];
    },
  },
  ripado: {
    metros: 1.2,
    fundo: 0.01,
    ponto: (u, v) => {
      const r = Math.floor(u * 12),
        a = Math.min((u * 12) % 1, 1 - ((u * 12) % 1));
      return a < 0.08 ? [0.25, 0] : [0.72 + 0.22 * acaso(r) + 0.14 * (veios(u, v, 24) - 0.5), 1];
    },
  },
  deck: {
    metros: 1.4,
    fundo: 0.008,
    ponto: (u, v) => {
      const r = Math.floor(v * 10),
        a = Math.min((v * 10) % 1, 1 - ((v * 10) % 1));
      return a < 0.035 ? [0.2, 0] : [0.74 + 0.2 * acaso(r + 5) + 0.14 * (veios(v, u, 20) - 0.5), 1];
    },
  },
  tecido: {
    metros: 0.12,
    fundo: 0.0006,
    ponto: (u, v) => {
      const g = 0.5 + 0.25 * Math.sin(u * 48 * Math.PI) + 0.25 * Math.sin(v * 48 * Math.PI);
      return [0.82 + 0.16 * g, g];
    },
  },
  laminas: {
    metros: 0.5,
    fundo: 0.006,
    ponto: (u, v) => {
      const a = (v * 10) % 1;
      return [a < 0.12 ? 0.5 : 0.95, a];
    },
  },
  relva: {
    metros: 6,
    fundo: 0.03,
    ponto: (u, v) => {
      const g = 0.15 * ruido(u * 8, v * 8, 8) + 0.35 * ruido(u * 50, v * 50, 50, 1) + 0.5 * ruido(u * 160, v * 160, 160, 2);
      return [0.62 + 0.55 * g, g];
    },
  },
  asfalto: {
    metros: 3,
    fundo: 0.004,
    ponto: (u, v) => {
      const g = ruido(u * 128, v * 128, 128);
      return [0.75 + 0.2 * g, g];
    },
  },
  // janelas de 3 em 3 m; a terceira coluna diz quais acendem à noite
  fachada: {
    metros: 24,
    fundo: 0.15,
    ponto: (u, v) => {
      const i = Math.floor(u * 8),
        j = Math.floor(v * 8),
        a = (u * 8) % 1,
        b = (v * 8) % 1;
      if (a < 0.28 || a > 0.72 || b < 0.32 || b > 0.78) return [0.94, 1];
      return [0.16, 0, acaso(i + 8 * j + 3) < 0.4 ? 1 : 0];
    },
  },
};

// Cria as duas imagens de uma textura: a cor e o mapa de normais (metodos/08-relevo.js)
function gerarTextura(nome, filtro) {
  const t = TEXTURAS[nome],
    N = 512,
    cor = new Uint8Array(N * N * 4),
    alturas = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [claro, altura, acende = 0] = t.ponto((i + 0.5) / N, (j + 0.5) / N),
        k = j * N + i,
        c = 255 * limitar(claro, 0, 1);
      cor.set([c, c, c, 255 * (1 - acende)], 4 * k);
      alturas[k] = altura;
    }
  return {
    metros: t.metros,
    cor: criarTextura(cor, N, N, { filtro, sRGB: true }),
    normal: criarTextura(normaisDasAlturas(alturas, N, t.fundo / (t.metros / N)), N, N, { filtro }),
  };
}
