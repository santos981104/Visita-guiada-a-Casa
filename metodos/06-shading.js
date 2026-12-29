// Shading: onde se faz a conta da luz. O código está em motor/shaders.js.

METODOS.shading = {
  aula: 'Aula 6',
  titulo: 'Shading',
  texto: 'Onde se calcula a luz.',
  opcoes: [
    { id: 'arame', nome: 'Malha (wireframe)', texto: 'Só as arestas dos triângulos. Não há conta de luz.', formula: 'GL_LINES' },
    { id: 'flat', nome: 'Flat', texto: 'Uma cor por triângulo. Veem-se as facetas.', formula: 'flat out: não há interpolação' },
    {
      id: 'gouraud',
      nome: 'Gouraud',
      texto: 'Calcula-se nos vértices e interpola-se a cor. Pode perder reflexos.',
      formula: 'cor = αA + βB + γC',
    },
    {
      id: 'phong',
      nome: 'Phong',
      melhor: true,
      texto: 'Interpola-se a normal e calcula-se em cada fragmento.',
      formula: 'N = normalize(αN_a + βN_b + γN_c)',
    },
  ],
};
