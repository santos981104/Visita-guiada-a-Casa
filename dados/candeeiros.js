// Candeeiros. lm: fluxo em lúmenes. K: temperatura da cor em kelvin.
// Os de teto iluminam para todos os lados; os outros são focos com um ângulo.

const CANDEEIROS = [
  { sala: 'sala', nome: 'Candeeiro de teto', tipo: 'teto', pos: [4.81, 2.68, 2.6], lm: 1600, K: 2700 },
  { sala: 'cozinha', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-1.16, 2.82, 2.6], lm: 1500, K: 3500 },
  { sala: 'escritorio', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-5.97, 4.36, 2.6], lm: 900, K: 3500 },
  { sala: 'hall', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-5.97, 0.7, 2.6], lm: 1200, K: 3000 },
  { sala: 'wc', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-6.84, -3.66, 2.6], lm: 700, K: 4000 },
  { sala: 'corredor', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-2.03, -1.68, 2.6], lm: 800, K: 3000 },
  { sala: 'quarto2', nome: 'Candeeiro de teto', tipo: 'teto', pos: [-2.03, -4.5, 2.6], lm: 900, K: 2700 },
  { sala: 'suite', nome: 'Candeeiro de teto', tipo: 'teto', pos: [4.81, -3.66, 2.6], lm: 1100, K: 2700 },
  { sala: 'sala', nome: 'Candeeiro de leitura', tipo: 'leitura', pos: [4.59, -0.44, 1.55], base: 0, alvo: [5.54, 0.48, 0.45], angulo: 30, lm: 450, K: 3000 },
  { sala: 'cozinha', nome: 'Foco da bancada', tipo: 'foco', pos: [-2.99, 3.53, 1.45], base: 0, alvo: [-2.92, 3.53, 0.9], angulo: 60, lm: 400, K: 3500 },
  { sala: 'escritorio', nome: 'Candeeiro da secretária', tipo: 'leitura', pos: [-5.82, 6.07, 1.2], base: 0.75, alvo: [-6.26, 5.72, 0.75], angulo: 45, lm: 350, K: 4000 },
  { sala: 'suite', nome: 'Candeeiro de cabeceira', tipo: 'mesa', pos: [6.24, -1.14, 0.88], base: 0.5, alvo: [6.24, -1.14, 0], angulo: 75, lm: 300, K: 2700 },
  { sala: 'sala', nome: 'Candeeiro de chão', tipo: 'chao', pos: [1.5, 1.25, 1.78], base: 0, alvo: [1.5, 1.25, 2.6], angulo: 60, lm: 1200, K: 2700 },
  { sala: 'sala', nome: 'Candeeiro de mesa', tipo: 'mesa', pos: [1.44, -0.33, 0.86], base: 0.5, alvo: [1.44, -0.33, 0], angulo: 75, lm: 400, K: 2700 },
  { sala: 'escritorio', nome: 'Candeeiro de pé', tipo: 'pe', pos: [-7.75, 3.45, 1.62], base: 0, alvo: [-7.75, 3.45, 0], angulo: 70, lm: 700, K: 3000 },
  { sala: 'hall', nome: 'Candeeiro de mesa', tipo: 'mesa', pos: [-6.7, 2, 1.26], base: 0.9, alvo: [-6.7, 2, 0], angulo: 75, lm: 400, K: 2700 },
  { sala: 'quarto2', nome: 'Candeeiro de mesa', tipo: 'mesa', pos: [-0.12, -6.1, 1.11], base: 0.75, alvo: [-0.12, -6.1, 0], angulo: 75, lm: 400, K: 4000 },
  { sala: 'quarto2', nome: 'Candeeiro de pé', tipo: 'pe', pos: [-4.85, -4.6, 1.62], base: 0, alvo: [-4.85, -4.6, 0], angulo: 70, lm: 600, K: 2700 },
  { sala: 'suite', nome: 'Candeeiro de cabeceira', tipo: 'mesa', pos: [3.08, -1.14, 0.88], base: 0.5, alvo: [3.08, -1.14, 0], angulo: 75, lm: 300, K: 2700 },
  { sala: 'suite', nome: 'Candeeiro de chão', tipo: 'chao', pos: [6.95, -6.1, 1.78], base: 0, alvo: [6.95, -6.1, 2.6], angulo: 60, lm: 1000, K: 2700 },
  { sala: 'wc', nome: 'Luz do espelho', tipo: 'espelho', pos: [-5.37, -4.72, 1.94], base: 0, alvo: [-6.9, -4.72, 0.7], angulo: 85, lm: 1000, K: 4000 },
];
