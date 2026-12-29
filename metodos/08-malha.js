METODOS.malha = {
  aula: 'Aula 8',
  titulo: 'Densidade da malha',
  texto: 'Quantos triângulos tem cada forma.',
  opcoes: [
    {
      id: 'pouca',
      nome: 'Poucos triângulos',
      texto: 'Os cilindros têm 8 lados. Veem-se os cantos.',
      formula: '8 lados',
      detalhe: { celula: 3, lados: 8, curva: 1 },
    },
    {
      id: 'media',
      nome: 'Média',
      texto: 'Já parece redondo ao longe.',
      formula: '16 lados',
      detalhe: { celula: 1, lados: 16, curva: 2 },
    },
    {
      id: 'muita',
      nome: 'Muitos triângulos',
      melhor: true,
      texto: 'Formas redondas. As paredes também ficam divididas.',
      formula: '28 lados',
      detalhe: { celula: 0.5, lados: 28, curva: 4 },
    },
  ],
};
