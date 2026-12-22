# Visão computacional para Libras

Tudo roda no navegador da pessoa. A imagem da câmera não vai para o servidor.

1. O MediaPipe Hands encontra 21 pontos em cada mão.
2. **Letras:** cinco redes neurais pequenas votam na letra. São 20 letras paradas; F e T formam uma opção só, porque são muito parecidas para a câmera.
3. **Sinais:** a pessoa grava exemplos, e o movimento novo é comparado com eles (DTW).

## Quanto acerta

| Medida | Resultado |
|---|---|
| Letra certa na primeira opção, pessoas novas | 82% |
| Letra certa entre as 3 opções, pessoas novas | 97% |
| Acerto quando o site escreve sozinho (certeza acima de 85%) | 96%, em 61% das fotos |
| Letras com movimento, 3 exemplos ensinados | cerca de 9 em 10, na mesma sessão de gravação |

As três primeiras linhas usam cerca de 680 fotos de um acervo diferente do treino. Elas são fotos paradas com fundo claro; com vídeo, luz ruim ou outra câmera, o acerto pode ser menor. Uma parte do mesmo acervo ajudou a escolher o tipo de modelo.

**Letras fracas:** D costuma ser lida como G, R como U e G como L. Nesses casos, escolha entre as opções ou ensine a letra em Sinais.

Ainda não houve avaliação com pessoas surdas nem com professores de Libras.
