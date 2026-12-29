METODOS.tom = {
  aula: 'Aula 10',
  titulo: 'Tone mapping',
  texto: 'A cena vai até 100 000 lux e o ecrã só de 0 a 1.',
  opcoes: [
    {
      id: 'nenhum',
      nome: 'Sem curva',
      texto: 'O que passa de 1 fica branco.',
      formula: 'min(c, 1)',
      glsl: `
vec3 tom(vec3 c) {
  return clamp(c, 0.0, 1.0);
}`,
    },
    {
      id: 'reinhard',
      nome: 'Reinhard',
      texto: 'Nunca chega a 1. Perde contraste.',
      formula: 'c / (1 + c)',
      glsl: `
vec3 tom(vec3 c) {
  return c / (c + vec3(1.0));
}`,
    },
    {
      id: 'aces',
      nome: 'ACES',
      melhor: true,
      texto: 'Curva em S: mantém o contraste e guarda as luzes altas.',
      formula: 'c (2,51c + 0,03) / (c (2,43c + 0,59) + 0,14)',
      glsl: `
vec3 tom(vec3 c) {
  return clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
}`,
    },
  ],
};
