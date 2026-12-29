METODOS.projecao = {
  aula: 'Aula 5',
  titulo: 'Projeção',
  texto: 'Como a cena 3D passa para o ecrã.',
  opcoes: [
    {
      id: 'perspetiva',
      nome: 'Perspetiva',
      melhor: true,
      texto: 'O que está longe fica mais pequeno.',
      formula: 'w = −z, e a GPU divide x, y e z por w',
      matriz: (c) => perspetiva(c.angulo, c.aspeto, c.perto, c.longe),
    },
    {
      id: 'ortografica',
      nome: 'Ortográfica',
      texto: 'O tamanho não depende da distância. As linhas paralelas ficam paralelas.',
      formula: 'w = 1, a divisão não muda nada',
      matriz: (c) =>
        ortografica(-c.meiaAltura * c.aspeto, c.meiaAltura * c.aspeto, -c.meiaAltura, c.meiaAltura, c.pertoOrto, c.longe),
    },
  ],
};
