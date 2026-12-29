METODOS.exposicao = {
  aula: 'Aula 2',
  titulo: 'Adaptação à luz',
  texto: 'O olho adapta-se: ao sol fecha, à noite abre.',
  opcoes: [
    {
      id: 'fixa',
      nome: 'Fixa',
      texto: 'Sempre a mesma. De dia serve para o interior, à noite fica escuro.',
      formula: 'L · constante',
      glsl: `
float exposicao() {
  return 0.25;
}`,
    },
    {
      id: 'automatica',
      nome: 'Automática',
      melhor: true,
      texto: 'Mede a luz média da imagem e acerta a exposição, como o olho.',
      formula: 'L · 0,17 / média',
      glsl: `
uniform sampler2D mediaLog;    // logaritmo da luminância, reduzido com mipmaps até 1x1

float exposicao() {
  float media = exp(textureLod(mediaLog, vec2(0.5), 10.0).r);
  return 0.17 / pow(max(media, 0.0015), 0.93);
}`,
    },
  ],
};
