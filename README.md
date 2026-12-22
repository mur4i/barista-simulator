# Primeiro Turno

Simulador de barista em 3D no navegador: moer, compactar, extrair, vaporizar e desenhar no leite. Three.js 0.187 (WebGL 2), sem build.

**Jogar:** https://mur4i.github.io/barista-simulator/

![Xícara com latte art feita no jogo](assets/cover.jpg)

## Rodar no seu computador

    node serve.mjs . 8124

Abrir http://127.0.0.1:8124/ (`?auto` ou `?auto=heart` joga sozinho).

## Controles

Um botão só: segurar e soltar (mouse, toque ou Espaço). O mouse guia a mão: nivela o tamper, põe o bico do vapor na superfície ou no fundo e move o pitcher. Shift ou botão direito encosta o pitcher antes da hora. M liga e desliga o som.

## Como funciona

- `src/latte.js`: fluido incompressível na placa de vídeo (256 de velocidade, 1024 de cor). O leite é uma fonte que empurra o creme; nada do desenho é imagem pronta.
- `src/main.js`: passos, física simplificada do espresso (18 g, 36 g, 25 a 30 s), leite, câmera e nota.
- `src/scene.js`: luz de uma cafeteria fotografada, sombra de contato, profundidade de campo e filme.

## Créditos

CC BY 4.0 (modelos adaptados), crédito obrigatório se publicar:

- [Canarian Cafe - Coffee Machine](https://sketchfab.com/3d-models/17042d9af8c5461e98876064fd80385d) e [Coffee Grinder](https://sketchfab.com/3d-models/78d7e61da65c4b368074c978e742bdfc), de lanzaboy
- [Coffee Cup](https://sketchfab.com/3d-models/992750b0df674378989fa915b0688ce1), de inven2000
- [Milk Pitcher](https://sketchfab.com/3d-models/82df114bcb8a4238a0c2e0bd381f2e50), de PixiArch
- [Coffee Paper Bag 3D Scan](https://sketchfab.com/3d-models/4873908248a04f7b9af32a58a1918a28), de zdenkoroman

CC0: iluminação, madeira, tábua, croissant e planta da Poly Haven.
