// Materiais.
//   cor        cor difusa (k_d)
//   ks, n      brilho e expoente, para Phong e Blinn-Phong (aula 6)
//   rug, metal rugosidade e metal, para PBR (aula 7)
//   textura    nome em metodos/texturas.js

const MATERIAIS = {
  // casa
  estuque:       { cor: '#ece9e2', ks: 0.03, n: 8,  rug: 0.9,  metal: 0, textura: 'reboco' },
  reboco:        { cor: '#efece6', ks: 0.02, n: 8,  rug: 0.95, metal: 0, textura: 'reboco' },
  teto:          { cor: '#f2f2ef', ks: 0.02, n: 8,  rug: 0.95, metal: 0 },
  soalho:        { cor: '#c39c70', ks: 0.12, n: 40, rug: 0.42, metal: 0, textura: 'soalho' },
  mosaico:       { cor: '#d8c2a0', ks: 0.2,  n: 60, rug: 0.3,  metal: 0, textura: 'mosaico' },
  pedraClara:    { cor: '#d8d2c6', ks: 0.04, n: 10, rug: 0.85, metal: 0, textura: 'pedra' },
  ripado:        { cor: '#a87650', ks: 0.05, n: 15, rug: 0.7,  metal: 0, textura: 'ripado' },
  deck:          { cor: '#a87c5c', ks: 0.05, n: 15, rug: 0.75, metal: 0, textura: 'deck' },
  cobertura:     { cor: '#8f8d89', ks: 0.02, n: 8,  rug: 0.95, metal: 0, textura: 'reboco' },
  soco:          { cor: '#a39f97', ks: 0.02, n: 8,  rug: 0.95, metal: 0, textura: 'reboco' },
  aluminio:      { cor: '#2b2d30', ks: 0.35, n: 40, rug: 0.4,  metal: 0.3 },
  porta:         { cor: '#6e4f39', ks: 0.12, n: 30, rug: 0.5,  metal: 0, textura: 'madeira' },
  cortina:       { cor: '#f0eadd', ks: 0,    n: 1,  rug: 1,    metal: 0, textura: 'tecido' },
  estore:        { cor: '#d9d6cf', ks: 0.05, n: 10, rug: 0.7,  metal: 0, textura: 'laminas' },
  vidro:         { cor: '#9fb8c0', ks: 0.6,  n: 200, rug: 0.08, metal: 0, alfa: 0.1 },
  // móveis
  cristal:       { cor: '#b9dcd6', ks: 1,    n: 220, rug: 0.06, metal: 0, alfa: 0.38 },
  nogueira:      { cor: '#8a6749', ks: 0.15, n: 40, rug: 0.45, metal: 0, textura: 'madeira' },
  carvalho:      { cor: '#cfb18c', ks: 0.12, n: 35, rug: 0.5,  metal: 0, textura: 'madeira' },
  lacado:        { cor: '#ecece8', ks: 0.3,  n: 80, rug: 0.25, metal: 0 },
  preto:         { cor: '#1c1c1e', ks: 0.4,  n: 80, rug: 0.25, metal: 0 },
  ecra:          { cor: '#08080a', ks: 0.6,  n: 160, rug: 0.12, metal: 0 },
  antracite:     { cor: '#34363a', ks: 0.3,  n: 40, rug: 0.4,  metal: 0.3 },
  inox:          { cor: '#c4c6ca', ks: 0.8,  n: 60, rug: 0.3,  metal: 1 },
  latao:         { cor: '#d8b26a', ks: 0.8,  n: 50, rug: 0.3,  metal: 1 },
  espelho:       { cor: '#cfd8dc', ks: 1,    n: 300, rug: 0.05, metal: 1 },
  pedra:         { cor: '#3c3a37', ks: 0.4,  n: 70, rug: 0.25, metal: 0, textura: 'reboco' },
  ceramica:      { cor: '#f4f4f1', ks: 0.45, n: 120, rug: 0.15, metal: 0 },
  vaso:          { cor: '#a0644c', ks: 0.05, n: 10, rug: 0.8,  metal: 0 },
  vasoBranco:    { cor: '#e6e2da', ks: 0.1,  n: 20, rug: 0.6,  metal: 0 },
  folha:         { cor: '#4f7547', ks: 0.12, n: 30, rug: 0.5,  metal: 0 },
  veludo:        { cor: '#5f7868', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  almofada:      { cor: '#cf9f56', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  manta:         { cor: '#a8614f', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  tecidoCadeira: { cor: '#b07a5e', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  tecidoCama:    { cor: '#c2b6a5', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  linho:         { cor: '#ebe6dc', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  casaco:        { cor: '#3d4a66', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  abajur:        { cor: '#f0e8d8', ks: 0,    n: 1,  rug: 1,    metal: 0, textura: 'tecido' },
  livroAzul:     { cor: '#3d5073', ks: 0.05, n: 15, rug: 0.7,  metal: 0 },
  livroVerde:    { cor: '#557060', ks: 0.05, n: 15, rug: 0.7,  metal: 0 },
  livroCreme:    { cor: '#e6dcc8', ks: 0.05, n: 15, rug: 0.7,  metal: 0 },
  livroVermelho: { cor: '#94503f', ks: 0.05, n: 15, rug: 0.7,  metal: 0 },
  pelo:          { cor: '#cf9058', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'tecido' },
  // exterior
  relva:         { cor: '#75855a', ks: 0,    n: 1,  rug: 1,    metal: 0, textura: 'relva' },
  asfalto:       { cor: '#6b6b6e', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'asfalto' },
  passeio:       { cor: '#b9b2a4', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'asfalto' },
  fachada:       { cor: '#ddd9cf', ks: 0.02, n: 6,  rug: 0.95, metal: 0, textura: 'fachada' },
};
