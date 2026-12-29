// Objetos soltos: os que se podem agarrar, pousar e atirar.
// pos: onde assentam (x, y, z). angulo: rotação à volta de z, em graus.
// Os que têm o material "cristal" são de vidro e partem-se.

const OBJETOS = [
  // sala
  { nome: 'Taça', tipo: 'taca', pos: [4.07, 4.73, 0.76], angulo: 0, medidas: [0.15, 0.08, 'ceramica'] },
  { nome: 'Jarra de vidro', tipo: 'jarra', pos: [4.47, 4.73, 0.76], angulo: 0, medidas: [0.055, 0.22, 'cristal'] },
  { nome: 'Copo', tipo: 'copo', pos: [3.72, 4.99, 0.76], angulo: 0, medidas: [0.035, 0.11, 'cristal'] },
  { nome: 'Copo', tipo: 'copo', pos: [3.72, 4.47, 0.76], angulo: 0, medidas: [0.035, 0.11, 'cristal'] },
  { nome: 'Livro', tipo: 'livro', pos: [3.68, 1.08, 0.4], angulo: 5, medidas: ['livroAzul'] },
  { nome: 'Livro', tipo: 'livro', pos: [3.68, 1.08, 0.43], angulo: 3, medidas: ['livroVerde'] },
  { nome: 'Jarra de vidro', tipo: 'jarra', pos: [3.68, 1.08, 0.46], angulo: 0, medidas: [0.04, 0.14, 'cristal'] },
  { nome: 'Taça', tipo: 'taca', pos: [3.88, 0.58, 0.4], angulo: 0, medidas: [0.11, 0.07, 'ceramica'] },
  { nome: 'Jarra', tipo: 'jarra', pos: [1.44, 0.2, 0.5], angulo: 0, medidas: [0.06, 0.24, 'ceramica'] },
  { nome: 'Taça de madeira', tipo: 'taca', pos: [1.44, 0.56, 0.5], angulo: 0, medidas: [0.1, 0.06, 'carvalho'] },
  { nome: 'Jarra', tipo: 'jarra', pos: [3.195, -0.63, 1.294], angulo: 0, medidas: [0.07, 0.24, 'ceramica'] },
  { nome: 'Taça de barro', tipo: 'taca', pos: [3.195, -0.63, 1.697], angulo: 0, medidas: [0.1, 0.07, 'vaso'] },
  { nome: 'Jarra', tipo: 'jarra', pos: [2.135, -0.63, 0.488], angulo: 0, medidas: [0.07, 0.24, 'ceramica'] },
  { nome: 'Taça de barro', tipo: 'taca', pos: [2.135, -0.63, 0.891], angulo: 0, medidas: [0.1, 0.07, 'vaso'] },
  // cozinha
  { nome: 'Garrafa', tipo: 'garrafa', pos: [-3.12, 3.86, 0.9], angulo: 0, medidas: [0.038, 0.29, 'cristal'] },
  { nome: 'Tábua de cozinha', tipo: 'tabua', pos: [-3.12, 3.41, 0.9], angulo: 90, medidas: [0.4, 0.28, 'carvalho'] },
  { nome: 'Taça', tipo: 'taca', pos: [-0.79, 1.54, 0.76], angulo: 0, medidas: [0.15, 0.08, 'ceramica'] },
  { nome: 'Jarra de vidro', tipo: 'jarra', pos: [-0.415, 1.54, 0.76], angulo: 0, medidas: [0.055, 0.22, 'cristal'] },
  { nome: 'Copo', tipo: 'copo', pos: [-1.0, 1.22, 0.76], angulo: 0, medidas: [0.035, 0.11, 'cristal'] },
  { nome: 'Copo', tipo: 'copo', pos: [-1.0, 1.86, 0.76], angulo: 0, medidas: [0.035, 0.11, 'cristal'] },
  // escritório
  { nome: 'Livro', tipo: 'livro', pos: [-7.01, 6.04, 0.75], angulo: 5, medidas: ['livroAzul'] },
  { nome: 'Livro', tipo: 'livro', pos: [-7.01, 6.04, 0.78], angulo: 3, medidas: ['livroVerde'] },
  { nome: 'Livro', tipo: 'livro', pos: [-7.01, 6.04, 0.81], angulo: 0, medidas: ['livroCreme'] },
  { nome: 'Jarra', tipo: 'jarra', pos: [-8.16, 2.885, 1.234], angulo: 0, medidas: [0.07, 0.24, 'ceramica'] },
  { nome: 'Taça de barro', tipo: 'taca', pos: [-8.16, 2.885, 1.617], angulo: 0, medidas: [0.1, 0.07, 'vaso'] },
  // hall
  { nome: 'Jarra', tipo: 'jarra', pos: [-7.4, 2.01, 0.9], angulo: 0, medidas: [0.06, 0.24, 'ceramica'] },
  { nome: 'Taça de madeira', tipo: 'taca', pos: [-7.08, 2.01, 0.9], angulo: 0, medidas: [0.1, 0.06, 'carvalho'] },
  // quarto 2
  { nome: 'Livro', tipo: 'livro', pos: [-0.99, -6.06, 0.75], angulo: 5, medidas: ['livroAzul'] },
  { nome: 'Livro', tipo: 'livro', pos: [-0.99, -6.06, 0.78], angulo: 3, medidas: ['livroVerde'] },
  { nome: 'Livro', tipo: 'livro', pos: [-0.99, -6.06, 0.81], angulo: 0, medidas: ['livroCreme'] },
  // quarto principal
  { nome: 'Jarra', tipo: 'jarra', pos: [8.03, -6.13, 0.8], angulo: 0, medidas: [0.06, 0.24, 'ceramica'] },
  { nome: 'Taça de madeira', tipo: 'taca', pos: [7.48, -6.13, 0.8], angulo: 0, medidas: [0.1, 0.06, 'carvalho'] },
];
