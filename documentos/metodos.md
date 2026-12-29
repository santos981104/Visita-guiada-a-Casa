# Métodos

O que faz cada opção, a fórmula e onde se nota melhor na casa.

Símbolos: **N** normal, **L** direção da luz, **V** direção do observador, **R** luz refletida, **H** a meio de L e V. Todos com comprimento 1.

## 1. Projeção (aula 5)

| Opção | Ideia | Onde ver |
|---|---|---|
| Perspetiva | A última linha da matriz copia −z para w. A GPU divide por w e o que está longe encolhe. | Qualquer vista |
| Ortográfica | w fica igual a 1, a divisão não altera nada. | Exterior: a cobertura fica um paralelogramo |

## 2. Modelo de reflexão (aulas 6 e 7)

A luz de um ponto é a soma da ambiente com, para cada fonte, a difusa e a especular.

* **Só ambiente**: `I = k_a L_a`. Não há sol nem lâmpadas.
* **Ambiente + difusa** (Lambert): junta `k_d L max(0, N·L)`. Uma superfície inclinada recebe a mesma luz numa área maior, por isso fica mais escura.
* **Phong**: junta `k_s L max(0, R·V)ⁿ`. Quanto maior o n, mais pequeno o reflexo. O k_s e o n são escolhidos à mão.
* **Blinn-Phong**: usa `max(0, N·H)`, sem calcular R. O ângulo entre N e H é menor, por isso o expoente é 4 vezes maior.
* **PBR** (Cook-Torrance): `f = D G F / (4 N·L N·V)`
  * D (GGX): quantas microfacetas estão viradas para H. Depende da rugosidade.
  * G (Smith): quantas ficam tapadas por outras.
  * F (Schlick): `F₀ + (1 − F₀)(1 − V·H)⁵`. De lado reflete-se mais. F₀ é 0,04, ou a cor do material se for metal.
  * O que não é refletido (1 − F) vai para a difusa, por isso a energia conserva-se.

Onde ver: jarras e taças da sala às 21h, com as luzes acesas. Ao clicar num objeto podem mudar-se o k_s e o n (Phong) ou a rugosidade (PBR).

## 3. Shading (aula 6)

| Opção | Onde se calcula | O que se interpola |
|---|---|---|
| Malha | não se calcula | só arestas (`GL_LINES`) |
| Flat | num vértice por triângulo | nada (`flat out`) |
| Gouraud | em cada vértice | a cor |
| Phong | em cada fragmento | a normal |

Onde ver: Gouraud com poucos triângulos, à noite. O círculo de luz do candeeiro espalha-se pelo teto todo, porque só há vértices de 3 em 3 metros.

## 4. Sombras (aulas 5, 6 e 10)

1. Desenha-se a casa vista da luz e guarda-se a profundidade numa textura. O sol usa projeção ortográfica; os candeeiros usam perspetiva, com um quadrado do mapa para cada um da divisão.
2. Para cada fragmento, calcula-se a posição vista da luz.
3. Se a distância for maior do que a guardada, há alguma coisa à frente e o ponto está à sombra.

O ponto é afastado 4 cm da superfície antes de comparar, para ela não se tapar a si própria.

* **Duras**: uma comparação por fragmento.
* **Suaves**: 25 comparações, numa vizinhança de 5×5, e a média das respostas. É o filtro de média da aula 9, aplicado às respostas e não às distâncias. A largura da transição é sempre a mesma.
* **Sem sombras**: o sol atravessa as paredes e todo o chão fica iluminado.

## 5. Luz ambiente (aula 7)

* **Constante**: a mesma em toda a divisão. Os cantos quase não se distinguem.
* **Com oclusão**: menos luz perto das paredes, do chão e do teto. Debaixo dos móveis usa-se um mapa: pinta-se a planta dos móveis numa imagem e passa-se um filtro de média 3×3 oito vezes. O gato, que se mexe, escurece o chão conforme a distância ao corpo: 1 − 0,55 · exp(−d² / 0,012).

O valor de cada divisão (em `motor/luz.js`) é a luz que entra pelas janelas e a das lâmpadas, dividida pela área das superfícies. As reflexões sucessivas somam `ρ + ρ² + ρ³ + … = ρ / (1 − ρ)`.

## 6. Reflexo de Fresnel (aula 7)

No PBR, o termo F já era usado para o sol e para as lâmpadas. Aqui usa-se para tudo o que está à volta: paredes, janelas, céu.

* **Sem reflexo**: só brilham o sol e as lâmpadas.
* **Igual de todos os lados**: `F = F₀`. O vidro reflete sempre 4 %.
* **Fresnel (Schlick)**: `F = F₀ + (1 − F₀)(1 − N·V)⁵`. De frente, N·V é 1 e reflete-se 4 %. A 60 graus são 7 %, a 80 graus são 41 % e de lado é tudo.

F₀ é 0,04, ou a cor do material se for metal. Numa superfície rugosa, o máximo desce de 1 para `1 − rugosidade`. A luz refletida lê-se num mapa de cubo, na direção `R = reflect(−V, N)`, e o que se reflete tira-se à luz difusa.

Onde ver: na sala às 21h, encostado a uma janela. De frente vê-se a rua, de lado vê-se a sala. Também no soalho com as janelas ao fundo e no ecrã da televisão.

## 7. Texturas (aula 7)

As imagens são calculadas ponto a ponto e repetidas (`GL_REPEAT`). As coordenadas são as medidas em metros, por projeção numa caixa.

* **Texel mais perto**: aos quadrados ao perto, cintila ao longe. Ver o deck e a relva por fora.
* **Bilinear**: média de 4 texels. Continua a cintilar ao longe.
* **Mipmaps**: ao longe usa cópias mais pequenas, com filtro anisotrópico para as superfícies vistas de lado.

## 8. Relevo (aula 8)

De cada textura calcula-se também a altura. A inclinação entre texels vizinhos dá a normal, que se guarda em RGB. No shader, a matriz TBN leva-a do espaço da superfície para o mundo. Nota-se nas juntas do soalho e no deck. A silhueta não muda.

## 9. Densidade da malha (aula 8)

Número de lados das formas redondas (8, 16 ou 28), pontos nas arestas curvas e tamanho das células das paredes (3 m, 1 m ou 0,5 m).

## 10. Adaptação à luz (aula 2)

O olho adapta-se à luz que há. Na opção automática calcula-se a média do logaritmo da luminância: escreve-se o logaritmo numa textura de 64×64 e os mipmaps reduzem-na até 1×1. Na fixa, de dia o exterior fica branco e à noite fica tudo escuro.

## 11. Tone mapping (aula 10)

| Opção | Curva |
|---|---|
| Sem curva | corta em 1 |
| Reinhard | `c / (1 + c)` |
| ACES | `c (2,51c + 0,03) / (c (2,43c + 0,59) + 0,14)` |

No fim aplica-se a correção gama, `c^(1/2,2)`.

## 12. Pós-processamento (aula 10)

* **Bloom**: fica só o que passa de um limiar, a metade do tamanho; desfoca-se com um Gauss de 9 pontos, primeiro na horizontal e depois na vertical; soma-se à imagem antes do tone mapping.
* **Vinheta**: escurece conforme a distância ao centro, com `smoothstep`.

## 13. Processamento de imagem (aula 9)

* **Cinzento**: `0,299 R + 0,587 G + 0,114 B`
* **Média 3×3**: todos os pesos 1/9
* **Nitidez**: a imagem mais o Laplaciano (5 no centro, −1 nos quatro vizinhos)
* **Sobel**: `G = √(Gx² + Gy²)`

## 14. Segmentação (aula 11)

* **Otsu**: experimenta todos os limiares do histograma e fica com o que dá o maior `w₀ w₁ (μ₀ − μ₁)²`.
* **Otsu e abertura**: erosão (mínimo 3×3) e depois dilatação (máximo 3×3). Tira os pontos soltos.
* **K-means**: 8 centros no espaço RGB. Cada píxel fica com a cor do centro mais próximo.

O limiar e os centros calculam-se numa cópia de 160×90 da imagem.
