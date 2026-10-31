# Sereno · Sudoku

Sudoku 9×9 em português brasileiro, feito com React, TypeScript, Vite e CSS. Executa integralmente no navegador, sem backend, banco de dados ou autenticação.

## Executar localmente

Use **Node.js 24 LTS** (`.nvmrc`). O projeto aceita Node >= 22.12; Vite 7 requer 20.19+ ou 22.12+ ([documentação oficial](https://v7.vite.dev/guide/)). A validação desta implementação foi feita no Node 24.22.1 LTS e também no Node 26.13.0 disponível no ambiente.

```sh
nvm use
npm ci
npm run dev
```

Abra http://localhost:5173. Caso a versão indicada ainda não esteja instalada, execute `nvm install` antes de `nvm use`. O NVM é opcional: você pode instalar Node 24 LTS diretamente.

```sh
npm test                # suíte automatizada
npm run test:watch      # modo contínuo
npm run typecheck      # TypeScript
npm run build          # valida tipos e gera dist/
npm run preview        # serve o build, normalmente na porta 4173
```

## Funcionalidades e regras

- Três níveis estimados: Fácil, Médio e Difícil. Todo desafio gerado possui exatamente uma solução.
- Mouse e toque para selecionar células e operar o teclado numérico.
- Com foco no tabuleiro: setas para navegar, 1–9 para preencher, Backspace/Delete para apagar, N para alternar anotações, Ctrl/⌘ + Z para desfazer, Ctrl/⌘ + Shift + Z ou Ctrl/⌘ + Y para refazer.
- Células iniciais bloqueadas, destaque de pares e números iguais e indicação de conflitos nas linhas, colunas e blocos.
- Jogadas incorretas são permitidas. Cada novo preenchimento diferente da solução soma um erro, mesmo sem repetição visível. Não há limite de erros. Repetir o valor já presente não cria uma jogada nem soma um erro.
- Anotações só em células vazias; o mesmo número alterna o candidato. Preencher uma célula limpa suas notas e remove aquele candidato de seus pares. Apagar uma célula com anotações limpa todas as notas dela.
- Dicas revelam a solução na célula selecionada, se ela estiver incompleta/incorreta; caso contrário, revelam outra célula. A interface informa a posição e o valor revelado. Cada dica soma uma utilização.
- Desfazer/refazer restaura números e anotações. Erros, dicas e jogadas são contadores acumulados, preservados ao desfazer. Uma nova jogada descarta o caminho de refazer.
- Pausar para o cronômetro, oculta o tabuleiro e bloqueia edição. O cronômetro conta o tempo enquanto a aba permanece aberta e a partida não está pausada, inclusive em segundo plano; o tempo com a aba fechada não é acrescentado.
- Vitória automática, resumo de tempo, erros, dicas e jogadas. Partidas concluídas ficam bloqueadas e são registradas uma única vez por ID. É possível ver o tabuleiro final.
- Reiniciar usa o mesmo desafio e zera o progresso e contadores, preservando o histórico de partidas concluídas. Novo jogo substitui o jogo atual após a escolha do nível.
- Temas claro/escuro, foco visível, rótulos e grade acessível, diálogos modais e respeito à preferência por movimento reduzido.

## Geração, unicidade e dificuldade

1. O resolvedor preenche um tabuleiro vazio com backtracking aleatório e escolha da célula com menos candidatos (MRV).
2. O gerador tenta remover células em ordem aleatória. Cada remoção só é aceita quando a contagem de soluções, limitada a duas, retorna **exatamente uma**. O tabuleiro continua consistente com a solução original.
3. Após 30 remoções, calcula-se uma estimativa: **média do quadrado da quantidade de candidatos iniciais nas células vazias + 3 × número de nós com ramificação na busca MRV até a primeira solução**.
4. Fácil: score ≤ 4,5; Médio: 4,5 < score ≤ 9; Difícil: score > 9. O gerador busca também 36/44/52 vazios, respectivamente, mas pode usar um desafio com menos vazios desde que seu score esteja no intervalo correto. Até 40 tentativas são permitidas; se nenhuma atender, a interface oferece nova tentativa com uma mensagem de erro.

**Esta heurística não classifica técnicas humanas nem representa dificuldade humana exata.** Usa ambiguidade e esforço computacional, e não apenas quantidade de vazios. O resultado depende do algoritmo e da ordem de exploração. A interface informa que os níveis são estimados.

Geração em Web Worker mantém a interface responsiva. Não há chamada a serviço de Sudoku. A solução completa fica na memória e no armazenamento local: este é um jogo casual, sem proteção contra consulta da solução pelas ferramentas do navegador.

## Persistência

A chave `sereno-sudoku-v1` armazena um envelope com `version: 1`, partida, resultados concluídos e tema. Inclui tabuleiro inicial, solução, dificuldade/score, notas, tempo, pausa, contadores e pilhas completas de desfazer/refazer. O salvamento ocorre a cada alteração e a cada segundo do cronômetro.

A recuperação valida estrutura, intervalos, células iniciais, solução, unicidade, histórico e consistência da vitória. Dados inválidos/incompatíveis iniciam um estado limpo com aviso, sem quebrar a aplicação. Armazenamento bloqueado ou sem espaço gera um aviso e permite continuar na memória. Limpar os dados do site remove o progresso. Não há sincronização entre dispositivos ou abas simultâneas; se duas abas forem usadas, a última gravação prevalece.

Estatísticas guardam cada conclusão com dificuldade, tempo, erros, dicas, jogadas e data; a interface mostra total de conclusões e melhor tempo para o nível atual, incluindo partidas com dicas. Reiniciar após concluir cria uma nova tentativa com outro ID.

## Estrutura

```text
src/
  App.tsx                       composição, controles e conclusão
  components/Board.tsx          grade, seleção e teclado
  components/NewGame.tsx        escolha de nível
  sudoku/rules.ts               unidades, candidatos, conflitos e vitória
  sudoku/solver.ts              backtracking MRV e contagem de soluções
  sudoku/generator.ts           geração, remoção e estimativa de nível
  sudoku/generator.worker.ts    geração fora da thread da interface
  game/state.ts                 jogadas, notas, dicas, desfazer/refazer
  game/persistence.ts           formato versionado e validação
  game/useGame.ts               integração React, tempo e estatísticas
  types.ts                      tipos compartilhados
  styles.css                    temas e layout responsivo
  test/                         testes de lógica, persistência e interface
```

Os testes verificam regras, soluções completas, unicidade em cada nível, intervalos da estimativa, conflitos, vitória, edição de células iniciais, notas, dicas, histórico, corrupção de dados, falhas de armazenamento, teclado, pausa, cronômetro, restauração e registro único da conclusão. O setup de testes vincula uma implementação real de Web Storage do jsdom para evitar interferência do armazenamento global do Node.

## Publicar no GitHub Pages

O projeto usa `base: './'` no Vite, sem roteador ou URLs absolutas para os recursos do build. Isso permite servir tanto na raiz quanto em `https://usuario.github.io/nome-do-repositorio/`, incluindo o worker. Não abra `dist/index.html` por `file://`; use um servidor HTTP.

Nenhum commit ou publicação é feito automaticamente. Quando desejar publicar, envie os arquivos a um repositório e, em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**. Crie `.github/workflows/pages.yml` com:

```yaml
name: Publicar Sudoku
on:
  workflow_dispatch:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - uses: actions/configure-pages@v5
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Publicar
        id: deployment
        uses: actions/deploy-pages@v4
```

Adapte `main` se sua branch tiver outro nome. A disponibilidade de Pages em repositórios privados depende do plano do GitHub; não é necessário alterar a visibilidade deste projeto para executá-lo localmente.

## Limites de verificação

A suíte usa jsdom para interações; não substitui inspeção visual em navegador e aparelho real. O navegador de prévia estava indisponível na sessão de implementação. Layout usa breakpoints para celular, área de toque nos controles e tabuleiro fluido; recomenda-se uma inspeção final nos navegadores/dispositivos de destino. As fontes do Google são opcionais e têm fallback local; o jogo funciona sem esse carregamento. É necessário um navegador moderno com módulos, Web Workers e suporte a `<dialog>`.
