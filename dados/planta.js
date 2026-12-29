// Planta da casa, em metros. x ao longo da fachada, y perpendicular, z para cima.
// O chão está em z = 0 e o centro da casa é a origem.

const LOCAL = {
  latitude: 40.629883, longitude: -8.659239, // junto ao campus da UA, em Santiago
  este: -83.3, norte: 34.3,                  // posição da casa no terreno
  rotacao: -40.9,                            // graus, em relação a este
};

const PLANTA = {
  x0: -8.63, x1: 8.63, y0: -6.66, y1: 6.66,
  peDireito: 2.7,
  cobertura: { x0: -9.83, x1: 10.13, y0: -7.56, y1: 7.26, z0: 2.7, z1: 3 },
  deck: { x0: 8.63, x1: 12.63, y0: -6.66, y1: 6.66 },
};

// eixo: direção da parede. em: posição no outro eixo. e: espessura.
// vãos: c = centro, l = largura, z0 e z1 = alturas.
// folha: as passagens estreitas têm porta. dobradica: -1 se roda no lado de c menor, 1 no maior.
//   abre: para que lado do eixo da parede vai quando se abre (sempre para dentro da divisão).
const PAREDES = [
  { nome: 'Parede noroeste', eixo: 'y', em: -8.48, de: -6.66, ate: 6.66, e: 0.3, exterior: true, fora: 'pedraClara', vaos: [
    { tipo: 'porta', c: 0.7, l: 1.2, z0: 0, z1: 2.5, folha: { dobradica: -1, abre: 1 } },
    { tipo: 'janela', c: 4.29, l: 1.68, z0: 0.4, z1: 2.5 },
  ] },
  { nome: 'Parede sudeste', eixo: 'y', em: 8.48, de: -6.66, ate: 6.66, e: 0.3, exterior: true, fora: 'ripado', vaos: [
    { tipo: 'janela', c: 2.82, l: 5.6, z0: 0, z1: 2.5 },
    { tipo: 'janela', c: -3.59, l: 3.64, z0: 0, z1: 2.5 },
  ] },
  { nome: 'Parede sudoeste', eixo: 'x', em: -6.51, de: -8.33, ate: 8.33, e: 0.3, exterior: true, fora: 'reboco', vaos: [
    { tipo: 'janela', c: -6.9, l: 2, z0: 0.9, z1: 2.4 },
    { tipo: 'janela', c: -2.03, l: 3.48, z0: 0, z1: 2.5 },
    { tipo: 'janela', c: 4.73, l: 5.22, z0: 0, z1: 2.5 },
  ] },
  { nome: 'Parede nordeste', eixo: 'x', em: 6.51, de: -8.33, ate: 8.33, e: 0.3, exterior: true, fora: 'reboco', vaos: [
    { tipo: 'janela', c: -5.97, l: 1.74, z0: 0.9, z1: 2.2 },
    { tipo: 'janela', c: -1.16, l: 3.48, z0: 1.05, z1: 2.2 },
    { tipo: 'janela', c: 4.81, l: 4.64, z0: 0, z1: 2.5 },
  ] },
  { nome: 'Parede entre a sala e a cozinha', eixo: 'y', em: 1.16, de: -6.36, ate: 6.36, e: 0.12, exterior: false, vaos: [
    { tipo: 'passagem', c: -1.68, l: 0.8, z0: 0, z1: 2.1, folha: { dobradica: -1, abre: 1 } },
    { tipo: 'passagem', c: 2.82, l: 2.24, z0: 0, z1: 2.4 },
  ] },
  { nome: 'Parede entre a cozinha e o hall', eixo: 'y', em: -3.48, de: -0.84, ate: 6.36, e: 0.12, exterior: false, vaos: [
    { tipo: 'passagem', c: 0.7, l: 0.8, z0: 0, z1: 2.1, folha: { dobradica: -1, abre: 1 } },
  ] },
  { nome: 'Parede do escritório', eixo: 'x', em: 2.24, de: -8.33, ate: -3.48, e: 0.12, exterior: false, vaos: [
    { tipo: 'passagem', c: -4.78, l: 0.8, z0: 0, z1: 2.1, folha: { dobradica: -1, abre: 1 } },
  ] },
  { nome: 'Parede do corredor', eixo: 'x', em: -0.84, de: -8.33, ate: 8.33, e: 0.12, exterior: false, vaos: [
    { tipo: 'passagem', c: -6.76, l: 0.7, z0: 0, z1: 2.1, folha: { dobradica: -1, abre: -1 } },
    { tipo: 'passagem', c: -4.37, l: 1.3, z0: 0, z1: 2.1 },
  ] },
  { nome: 'Parede da casa de banho', eixo: 'y', em: -5.22, de: -6.36, ate: -0.84, e: 0.12, exterior: false, vaos: [] },
  { nome: 'Parede do quarto 2', eixo: 'x', em: -2.52, de: -5.22, ate: 1.16, e: 0.12, exterior: false, vaos: [
    { tipo: 'passagem', c: -1.45, l: 0.8, z0: 0, z1: 2.1, folha: { dobradica: -1, abre: -1 } },
  ] },
];

// ret: x0, x1, y0, y1. vista: onde se fica ao entrar e para onde se olha.
const SALAS = [
  { id: 'sala', nome: 'Sala', chao: 'soalho', ret: [1.22, 8.33, -0.78, 6.36], vista: [[2, 5.7], [6.4, 0.6]] },
  { id: 'cozinha', nome: 'Cozinha', chao: 'mosaico', ret: [-3.42, 1.1, -0.78, 6.36], vista: [[0.4, -0.2], [-2.2, 5.6]] },
  { id: 'escritorio', nome: 'Escritório', chao: 'soalho', ret: [-8.33, -3.54, 2.3, 6.36], vista: [[-4, 2.7], [-7.6, 5.6]] },
  { id: 'hall', nome: 'Hall de entrada', chao: 'soalho', ret: [-8.33, -3.54, -0.78, 2.18], vista: [[-4.2, -0.2], [-7.6, 1.6]] },
  { id: 'wc', nome: 'Casa de banho', chao: 'mosaico', ret: [-8.33, -5.28, -6.36, -0.9], vista: [[-6.4, -1.3], [-6.9, -6]] },
  { id: 'corredor', nome: 'Corredor', chao: 'soalho', ret: [-5.16, 1.1, -2.46, -0.9], vista: [[0.7, -1.6], [-5, -1.8]] },
  { id: 'quarto2', nome: 'Quarto 2', chao: 'soalho', ret: [-5.16, 1.1, -6.36, -2.58], vista: [[0, -3], [-3.6, -5.8]] },
  { id: 'suite', nome: 'Quarto principal', chao: 'soalho', ret: [1.22, 8.33, -6.36, -0.9], vista: [[2.3, -5.6], [6, -1.6]] },
];
