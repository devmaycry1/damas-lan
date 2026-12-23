# Tarefa: aplicar o novo visual e as melhorias de UX no Damas LAN

Você está no repositório do Damas LAN: `damas-frontend/` (React 19, Vite, MUI, CSS Modules, STOMP/SockJS) e `backend/` (Java, Spring Boot). O servidor é a única fonte da verdade sobre regras e estado.

## Como trabalhar
1. Antes de alterar, leia o README, `Game.jsx`, `Home.jsx`, os componentes `Board`, `Square`, `Piece`, o `RoomService` e o pacote `game`. Se algo aqui divergir do código, avise.
2. Apresente um plano curto e espere minha aprovação.
3. Faça uma etapa por vez, em um branch. Ao fim de cada uma, rode `npm run lint` e `npm run build` no frontend e os testes do backend (`./mvnw test`, ou `.\mvnw.cmd test` no Windows), mostre o resultado e espere eu revisar. Faça commit só quando eu pedir.
4. Mantenha CSS Modules e MUI. Não use Tailwind nem TypeScript. Pergunte antes de adicionar dependências.

## Referência visual
`docs/prototipo/` tem o código das telas aprovadas. São protótipos (`.dc.html`, dependem de um runtime que não existe aqui): leia como referência de cores, medidas e tempos, sem copiar a estrutura. Os dados e a partida simulada são fictícios.
- `Home.dc.html` e `InicialCelular.dc.html`: tela inicial
- `Main.dc.html` e `PartidaCelular.dc.html`: partida
- `Simulacao.dc.html`: animações e cartão de vitória

## Imagens das telas
Em `docs/prototipo/` também há imagens (PNG) das telas aprovadas. Abra todas antes de planejar e antes de cada etapa visual. Nomes sugeridos: `inicial-pc.png`, `partida-pc.png`, `inicial-celular.png`, `partida-celular.png`, `vitoria.png`. Se alguma faltar, me avise.

Reproduza as telas com a maior fidelidade possível: espaçamentos, tamanhos, raios, sombras, pesos de fonte e posição dos elementos. Sobrescreva os estilos padrão do MUI quando divergirem. Use as imagens para o resultado visual e os `.dc.html` para as medidas exatas e as animações. Regras e dados continuam vindo do código real. Se precisar se afastar do protótipo, explique o motivo. Ao fim de cada etapa visual, liste as diferenças entre a sua implementação e as imagens.

## Tokens
Coloque em variáveis CSS e no `theme.js`:
- fundo verde: gradiente radial `#376B57` → `#1C3A30`; primário `#2E5E4E`
- casas: `#EBDDBF` e `#3F6B59`; moldura `#5A3A28`
- painéis `#FBF7EE`; texto `#1F2421`; texto sobre verde `#F6EDD9`
- destaque dourado `#FFC94D`; captura `#FF7A5C`; última jogada `#9C8F3F`
- títulos em Fraunces 700, restante em Inter

## Etapa 1: jogabilidade
- Virar o tabuleiro para quem joga com as escuras. Só a exibição muda; as coordenadas enviadas continuam as mesmas. Coordenadas A–H e 1–8 acompanham.
- Usando `legalMoves`: anel dourado nas peças que podem jogar, ponto no destino, anel vermelho nas capturáveis, aviso de captura obrigatória.
- Só enviar jogada se o destino for válido para a peça selecionada.

## Etapa 2: visual e responsividade
- Tela inicial: título, formulário, tabuleiro decorativo, três passos e resumo das regras.
- Partida: cabeçalho (código, som, sair), cartões dos jogadores com peças capturadas, bloco dourado "Sua vez", legenda, confirmação ao sair durante a partida.
- Abaixo de ~900 px, empilhar: adversário, tabuleiro (`width: 100%`, `aspect-ratio: 1`), você, aviso e ação principal. Botões com pelo menos 48 px. Testar em 360×640 e 390×844, permitindo rolagem se faltar altura.
- Mensagens como "Código copiado" em `Snackbar`, sem substituir o aviso de vez.
- "Copiar link de convite" (`/room/CODIGO`): quem abre o link sem sessão deve poder informar apelido e entrar; se a sala estiver cheia, observa.

## Etapa 3: animações e fim de jogo
- Backend: incluir `lastMove` (from, to, path, capturedPositions) e um motivo do fim (sem jogadas ou desistência) em `GameResponse`. Adicionar testes.
- Animar a partir do `path`, com `transform` e `opacity`: ~320 ms por salto, leve elevação, capturadas somem só ao fim da sequência, destaque na promoção. A jogada otimista não pode animar duas vezes quando o servidor confirmar. Jogada recusada volta com uma tremida.
- Respeitar `prefers-reduced-motion`.
- Sons curtos de movimento e captura, desligados por padrão.
- Cartão de vitória como no protótipo, com texto conforme o vencedor e o motivo. Para quem perdeu, tom discreto e sem confete. "Voltar ao início" deve funcionar.

## Bugs a confirmar e corrigir (com teste)
- `rebuildRoom` cria o `Game` sem histórico e sem vencedor: após reiniciar o servidor (ou recarregar uma sala finalizada), `moveCount` volta a 0, o frontend passa a descartar atualizações e `winner` fica nulo.

## Etapa 4 (só se eu pedir)
- Revanche, com aceite dos dois jogadores. Até lá, não mostrar o botão.
