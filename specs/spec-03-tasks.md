# Spec — Tasks: App de Finanças Pessoais (Familiar)

**Fase:** 3/3 — Tasks
**Status:** Rascunho para revisão
**Baseado em:** spec-01-requisitos.md, spec-02-design.md

---

## Como usar este documento

Cada tarefa abaixo é pequena o suficiente para ser implementada e revisada isoladamente. O fluxo recomendado com o Claude Code:

1. Peça uma tarefa por vez, referenciando os três documentos como contexto, ex: *"Implemente a Task 1 de spec-03-tasks.md, usando spec-02-design.md como referência de arquitetura/schema e spec-01-requisitos.md para as regras de negócio."*
2. Revise o resultado (diff, rodando localmente) antes de pedir a próxima.
3. Se algo sair diferente do esperado, corrija a spec (não só o código) antes de seguir — mantém o documento como fonte da verdade.

As tarefas estão agrupadas em marcos (M1–M7); a ordem entre marcos importa (cada um depende do anterior), mas dentro de um marco algumas tarefas podem ser paralelizadas se você preferir.

**Marcação de conclusão.** Cada task concluída recebe uma linha `✅ **Concluída** — commit \`hash\`` logo abaixo do título, ligando a spec ao código que a implementou. Os hashes foram obtidos do próprio histórico do git (commits no formato `Task N: ...`), não preenchidos de memória — commits que cobrem um intervalo (`Tasks 75-79`) marcam todas as tasks do intervalo. A única exceção é a **Task 34 (Publicação)**, tarefa operacional (deploy e smoke test manual) que por natureza não gerou commit.

---

## M1 — Setup do projeto ✅

**Task 1. Inicializar projeto**
✅ **Concluída** — commit `6faac17`
Next.js 14+ (App Router, JavaScript, não TypeScript), Tailwind CSS, shadcn/ui. Estrutura de pastas conforme seção 2 do Design.

**Task 2. Banco de dados**
✅ **Concluída** — commit `1430a68`
Provisionar Vercel Postgres, configurar Prisma (`npx prisma init`), criar `schema.prisma` com o conteúdo da seção 3 do Design, rodar a primeira migration.

**Task 3. Testes**
✅ **Concluída** — commit `d045f1f`
Configurar Vitest no projeto (conforme seção 1 do Design — "Testes: por que Vitest").

---

## M2 — Autenticação ✅

**Task 4. NextAuth + Usuario**
✅ **Concluída** — commit `2ea580d`
Configurar NextAuth.js com Credentials Provider, hash de senha com bcrypt, validando contra o model `Usuario`.

**Task 5. Telas de cadastro e login**
✅ **Concluída** — commit `e44b38f`
`/cadastro` (nome, email, senha) e `/login` (email, senha).

**Task 6. Middleware de proteção**
✅ **Concluída** — commit `978261c`
Middleware do Next.js protegendo todas as rotas exceto `/login` e `/cadastro`, redirecionando não autenticados.

*(Checkpoint sugerido: critérios de aceite 1 e 8 do spec-01.)*

---

## M3 — Núcleo de negócio (funções puras) ✅

**Task 7. `calcularFatura` + testes**
✅ **Concluída** — commit `f5b4278`
Implementar conforme seção 4 do Design. Testes cobrindo: vencimento antes/depois do fechamento, rollover de mês e de ano, fechamento em dia inexistente no mês (ex: dia 31 em fevereiro) — usar as tabelas de exemplo do Design como casos de teste.

**Task 8. `gerarParcelas` + testes**
✅ **Concluída** — commit `75a6a6b`
Implementar conforme seção 5 do Design (inclui `ultimoDiaDoMes` e `dataAberturaProximaFatura`). Testes cobrindo: número correto de parcelas, progressão de exatamente 1 mês de referência por parcela, e o caso de borda de fechamento dia 31 caindo em fevereiro (ver tabela de exemplo do Design).

*(Estas duas tarefas são as de maior risco do projeto — revisar com atenção antes de seguir.)*

---

## M4 — Contas ✅

**Task 9. Server actions de Conta**
✅ **Concluída** — commit `a44f955`
`criarConta`, `editarConta`, `apagarConta`. Validação: campos de fechamento/vencimento obrigatórios só quando `tipo = CARTAO_CREDITO`.

**Task 10. Tela `/contas`**
✅ **Concluída** — commit `063ce11`
Listagem + formulário de criação/edição com campos condicionais por tipo (seção 7 do Design).

*(Checkpoint: critério de aceite 3 do spec-01.)*

---

## M5 — Lançamento e gestão de transações ✅

**Task 11. Server action `criarTransacao` (não parcelada)**
✅ **Concluída** — commit `7f0d426`
Cobre entrada, saída débito, saída crédito (sem parcelamento), e a marcação de investimento (aporte/resgate) com `contaInvestimentoId`. Deduz débito/crédito do `conta.tipo` (não pede escolha manual).

**Task 12. Server action `criarTransacaoParcelada`**
✅ **Concluída** — commit `98f36a9`
Usa `gerarParcelas` (Task 8) para criar as N transações numa única transaction do Prisma.

**Task 13. Editar e apagar transação**
✅ **Concluída** — commit `e71c9e9`
`editarTransacao` e `apagarTransacao`, aplicando a qualquer transação independente de quem a criou (sem histórico de alterações). Por padrão, ambas afetam apenas a transação/parcela selecionada.

**Task 14. Propagação para parcelas restantes**
✅ **Concluída** — commit `937b0a9`
Opção adicional, tanto na edição quanto na exclusão, de propagar a ação para todas as parcelas de `dataEfetiva` futura do mesmo `parcelamentoId` (ex: apagar as restantes ao cancelar uma compra, ou editar o valor das restantes se o valor da parcela mudou).

**Task 15. Tela `/lancamento`**
✅ **Concluída** — commit `9484a2f`
Formulário completo: tipo, conta (define os campos seguintes), valor, categoria, descrição, data; checkbox "É investimento" + select de conta de investimento; se conta = cartão, checkbox "Parcelado" + nº parcelas + valor da parcela.

*(Checkpoint: critérios de aceite 2, 4, 5, 6, 7, 9–16 do spec-01 — o maior bloco de regras de negócio do MVP.)*

---

## M6 — Telas de consulta ✅

**Task 16. Queries de consolidação**
✅ **Concluída** — commit `84d7503`
Implementar as 4 queries da seção 6 do Design (Entradas, Saídas débito, Saídas crédito, Investimentos), parametrizadas por mês/ano de referência.

**Task 17. Tela `/acompanhamento`**
✅ **Concluída** — commit `6f4b5eb`
Seletor de mês/ano + 4 blocos (agrupados por dia onde aplicável) + gráfico de gastos por categoria (Recharts).

**Task 18. Tela `/transacoes`**
✅ **Concluída** — commit `cd6d5ea`
Tabela com as 11 colunas da seção 3.3 do spec-01, filtro por qualquer coluna, ações de editar/apagar por linha (reaproveita Tasks 13–14), paginação.

*(Checkpoint: critérios de aceite 20–23 do spec-01.)*

---

## M7 — Navegação principal e redesign da Visão geral e Contas ✅

**Task 19. Layout protegido + navegação principal**
✅ **Concluída** — commit `74f8834`
Criar `app/(protegido)/layout.jsx` com `NavegacaoPrincipal` (menu lateral no desktop / barra inferior no mobile, Design §8.1), incluindo a ação global "+ Nova transação" que navega direto para `/lancamento`, sem etapa intermediária.

**Task 20. Renomear `/acompanhamento` → `/visao-geral`**
✅ **Concluída** — commit `6e99ba9`
Rename de pasta/arquivo (`page.jsx`, `acompanhamento-client.jsx`) e ajuste de links internos (Design §8.5). Sem mudança de comportamento nesta task.

**Task 21. Remover gráfico órfão**
✅ **Concluída** — commit `0c78349`
Remove `GraficoGastosPorCategoria`, a dependência `recharts` do `package.json`, e qualquer referência restante — o requisito de gráfico foi removido do spec-01 (item 7).

**Task 22. Reordenar blocos, renomear indicador e identidade visual contínua**
✅ **Concluída** — commit `6507e1f`
Ordem dos 4 blocos passa a Entradas → Investimentos → Saídas no débito → Saídas no crédito (Design §8.3.3); indicador "Saldo" do resumo passa a se chamar "Disponível" (Design §8.3.2); cada bloco ganha ícone próprio e cor de destaque discreta (Design §8.3.6); blocos passam de Cards independentes para seções abertas separadas por espaçamento vertical e divisores sutis, com cabeçalho ícone+nome+total consolidado na mesma linha (Design §8.3.7).

**Task 23. Seletor de período (setas + Popover/Sheet de mês/ano)**
✅ **Concluída** — commit `41b630a`
Substitui os dois `Select` atuais (mês, ano) pelo controle `‹ Agosto 2026 ›`: setas navegam sequencialmente um mês por vez; clicar no período abre um seletor dedicado — `Popover` no desktop, `Sheet` bottom no mobile — com grade de 12 meses, mês selecionado destacado e navegação entre anos (Design §8.3.1). Sem gesto de swipe.

**Task 24. Detalhamento diário via Popover/Sheet**
✅ **Concluída** — commit `8cd7100`
Substitui a exibição atual por: hover → `Popover` (shadcn/ui) no desktop, toque → `Sheet` bottom no mobile (Design §8.3.4), incluindo truncamento de descrições longas (Design §8.3.15).

**Task 25. Estados de erro, loading e vazio da Visão geral**
✅ **Concluída** — commit `eba6947`
Skeleton loading (acesso inicial, troca de período, retorno à tela), estado de erro com ação "Tentar novamente", e estado vazio por bloco com mensagem contextual (Design §8.3.8, §8.3.9, §8.3.12).

**Task 26. Destaque do dia atual**
✅ **Concluída** — commit `6171f89`
Destaque visual sutil do dia atual quando o período visualizado for o mês corrente (Design §8.3.13). A formatação de data `DD MMM` da seção 8.3.10 fica fora do escopo desta task — ver nota em spec-02 §11.

**Task 27. Refazer tela `/contas` — wizard de 2 etapas**
✅ **Concluída** — commit `3a8818c`
Substituir o formulário único condicional pelo fluxo de 2 etapas (escolher tipo → formulário específico do tipo) + listagem agrupada visualmente por tipo: Contas correntes, Cartões de crédito, Contas de investimento (Design §8.2.3).

*(Checkpoint sugerido: critérios de aceite de navegação principal, criação de conta em 2 etapas, e os critérios já existentes de Visão geral com a nova ordem/nomenclatura — spec-01 §6.)*

---

## M8 — Saída recorrente ✅

**Task 29. `gerarOcorrenciasRecorrencia` + testes**
✅ **Concluída** — commit `40cf063`
Implementar conforme seção 5.2 do Design (`proximaDataMensal` + `gerarOcorrenciasRecorrencia`, reaproveitando `ultimoDiaDoMes` da seção 5.1). Testes cobrindo: número correto de ocorrências, progressão de 1 mês por ocorrência, clamping de dia (ex: dia 31 caindo em fevereiro), e cálculo de mês de referência tanto para débito (mês da própria data) quanto para crédito (via `calcularFatura`, recalculado de forma independente por ocorrência).

**Task 30. Server action `criarTransacaoRecorrente`**
✅ **Concluída** — commit `37a25ce`
Cobre saída no débito ou no crédito, N ≥ 2 meses, usando `gerarOcorrenciasRecorrencia` (Task 29) numa única transaction do Prisma. Aceita também a marcação de investimento (aporte) quando a conta for corrente, seguindo as mesmas regras de `criarTransacao` (Task 11).

**Task 31. Editar e apagar ocorrência recorrente**
✅ **Concluída** — commit `b8796c0`
Estende `editarTransacao` e `apagarTransacao` (Tasks 13–14) para tratar linhas com `recorrenciaId !== null`: por padrão afeta só a ocorrência selecionada, com a mesma opção de propagar para as ocorrências futuras (`dataEfetiva` ≥ selecionada) e a mesma restrição de campos editáveis (valor/descrição/categoria) já usada para parcelas.

**Task 32. Checkbox "Recorrente" em `/lancamento`**
✅ **Concluída** — commit `5293d1c`
Adiciona o checkbox "Recorrente" + campo "Quantidade de meses", disponível para saída em Conta corrente ou Cartão de crédito, mutuamente exclusivo com "Parcelado" (Design §7).

**Task 33. Coluna "Recorrência" em `/transacoes`**
✅ **Concluída** — commit `d2e4c33`
Nova coluna (formato "X de X", vazio quando não aplicável) na tabela e no filtro, reaproveitando o padrão já usado para a coluna "Parcela" (Task 18).

*(Checkpoint sugerido: critérios de aceite novos de saída recorrente — spec-01 §6.)*

---

## M9 — Deploy ✅

**Task 34. Publicação**
✅ **Concluída** — tarefa operacional (deploy), sem commit associado
Deploy no Vercel, variáveis de ambiente (banco, NextAuth secret), smoke test manual percorrendo os critérios de aceite do spec-01 de ponta a ponta.

---

## M10 — Menu do usuário e login ✅

**Task 35. Menu do usuário (logoff)**
✅ **Concluída** — commit `c5bdccc`
Componente `MenuUsuario` (Design §8.1.3): nome do usuário + ação "Sair" via `DropdownMenu` do shadcn/ui, usando `useSession()`/`signOut()` do `next-auth/react` direto em `NavegacaoPrincipal`. Rodapé do `<aside>` no desktop; barra superior fixa e enxuta no mobile (`layout.jsx` ganha `pt-14 md:pt-0` correspondente).

**Task 36. Redirecionamento pós-login**
✅ **Concluída** — commit `f8c836d`
Login bem-sucedido passa a redirecionar para `/visao-geral` em vez de `/`.

*(Checkpoint sugerido: critérios de aceite de menu do usuário e redirecionamento pós-login — spec-01 §6.)*

---

## M11 — Entrada recorrente ✅

**Task 37. Estender `criarTransacaoRecorrente` para aceitar `tipo`**
✅ **Concluída** — commit `4654673`
Passa a receber `tipo` (`ENTRADA` ou `SAIDA`). `gerarOcorrenciasRecorrencia` não muda (Design §5.2, já agnóstica de tipo). Validação: `ENTRADA` só é permitida em `CONTA_CORRENTE` (rejeita `CARTAO_CREDITO`) e nunca pode vir com `ehInvestimento = true` (rejeita resgate recorrente).

**Task 38. Habilitar "Recorrente" para entrada em `/lancamento`**
✅ **Concluída** — commit `8989186`
Checkbox "Recorrente" passa a ficar disponível também com Tipo = Entrada quando a conta é Conta corrente (não quando é Cartão de crédito). Quando Recorrente + Entrada estiverem marcados, o checkbox "É investimento" fica indisponível (Design §7).

*(Checkpoint sugerido: critérios de aceite de entrada recorrente — spec-01 §6.)*

---

## M12 — Redesenho de `/transacoes` ✅

**Task 39. Tabela enxuta com indicadores visuais compactos**
✅ **Concluída** — commit `3e8b4a6`
Reduz as colunas visíveis para Data da compra, Descrição, Categoria, Conta e Valor (Design §12.1). Remove as demais colunas (Tipo, Data efetiva, Mês de referência, Parcela, Recorrência, É investimento, Conta de investimento) da tabela. Adiciona os indicadores compactos: cor/sinal no Valor para Tipo, badge "X de Y" para Parcela, badge "X de Y ↻" para Recorrência, badge "Aporte"/"Resgate" para investimento.

**Task 40. Modal único de detalhe/edição/exclusão**
✅ **Concluída** — commit `149816a`
Substitui `EditarTransacaoDialog` e `ApagarTransacaoDialog` por um único `DetalheTransacaoDialog` (Design §12.2), aberto ao clicar em qualquer ponto da linha (remove a coluna "Ações" — Design §12.4). Contém o formulário de edição existente + botão "Apagar" que troca o conteúdo do mesmo modal para a confirmação de exclusão (com a opção de propagar, quando aplicável).

**Task 41. Barra de filtros (busca + Conta/Categoria/Mês-Ano)**
✅ **Concluída** — commit `63d54c6`
Substitui o filtro por coluna por uma barra acima da tabela: busca livre por Descrição, e filtros por Conta, Categoria e Mês/Ano de referência (Design §12.3), reaproveitando o `columnFilters` do `@tanstack/react-table` com colunas ocultas para os campos que saíram da tabela.

**Task 42. Coluna de data usa Data efetiva, não Data da compra**
✅ **Concluída** — commit `4d22c0f`
Troca a primeira coluna da tabela de `dataCompra` para `dataEfetiva` e a ordenação (`orderBy`) da consulta em `page.jsx` para `dataEfetiva` (Design §12.1). O modal de detalhe passa a exibir "Data da compra" no lugar de "Data efetiva" no bloco somente-leitura.

**Task 43. Rótulo "Data do lançamento" no modal de detalhe**
✅ **Concluída** — commit `20392c6`
Troca o rótulo "Data da compra" por "Data do lançamento" no texto somente-leitura do modal de detalhe (Design §12.1) — termo neutro para entrada, saída e investimento. Só o rótulo muda; o campo `dataCompra` no schema não é renomeado.

*(Checkpoint sugerido: critérios de aceite de `/transacoes` — spec-01 §6.)*

---

## M13 — Swipe de mês na Visão geral (mobile) ✅

**Task 44. Swipe horizontal troca de mês no mobile**
✅ **Concluída** — commit `c41a8ef`
Extrai `mesAnterior`/`mesSeguinte` de `SeletorPeriodo` para um hook compartilhado `useNavegacaoPeriodo(mes, ano)` (Design §8.3.1). Adiciona um listener de `touchstart`/`touchend` no container raiz de `VisaoGeralClient`: deslizar para a esquerda chama `mesSeguinte()`, para a direita `mesAnterior()` — só quando o deslocamento horizontal supera o vertical e passa de 50px, e só abaixo do breakpoint `md`. Layout desktop inalterado.

**Task 45. Transição visual (fade + slide) na troca de mês via swipe**
✅ **Concluída** — commit `4a32e50`
Remonta o conteúdo abaixo do seletor de período com `key={mes-ano}` ao trocar de mês via swipe, disparando `animate-in fade-in slide-in-from-right-8`/`slide-in-from-left-8` (`tailwindcss-animate`, já instalado) conforme a direção do gesto (Design §8.3.1). Direção guardada num `ref` em `VisaoGeralClient`, lido diretamente durante a renderização (sobrevive entre navegações, já que a troca de `searchParams` não desmonta o componente) e limpo depois via `useEffect`. Sem animação no carregamento inicial nem nas trocas via setas/seletor de mês.

*(Checkpoint sugerido: critérios de aceite da Visão geral — spec-01 §6.)*

---

## M14 — Endurecimento de segurança ✅

Vem antes de tudo: a aplicação está publicada com dados financeiros reais e, hoje, qualquer pessoa que descubra a URL pode se cadastrar e ler, editar e apagar tudo (Design §17.1). A **Task 46 é a urgente** — fecha o vazamento. As Tasks 47 a 49 devolvem, de forma controlada, a capacidade de criar usuários; as demais fecham o restante dos achados.

**Task 46. Fechar o cadastro público**
✅ **Concluída** — commit `0405347`
Remove a rota `/cadastro`, sua página e a Server Action `criarUsuario`. Ajusta o matcher do `middleware.js` para excluir apenas `/login` e os assets do Next (Design §17.2). Depois desta task, não deve existir nenhum caminho na aplicação que crie um usuário. **Pode e deve ser publicada isoladamente**, antes das seguintes.

**Task 47. Coluna `ehAdmin` e propagação na sessão**
✅ **Concluída** — commit `f834736`
Adiciona `ehAdmin Boolean @default(false)` ao model `Usuario` (Design §3). A migration inclui um passo de dados que marca **o usuário mais antigo** como administrador — em produção, o seu —, evitando qualquer `UPDATE` manual no console do provedor. Os callbacks `jwt` e `session` do NextAuth passam a carregar o campo, de modo que `session.user.ehAdmin` fique disponível no servidor e no cliente (Design §17.2).

**Task 48. Server Actions de gestão de usuários**
✅ **Concluída** — commit `df3c124`
`criarUsuario` e `editarUsuario` em `lib/actions/usuarios.js`, ambas iniciando por um helper `exigirAdmin()` que rejeita quem não for administrador (Design §17.2). Valida e-mail único, senha mínima e nome obrigatório; o hash usa bcrypt custo 10, igual ao login. Duas travas contra auto-bloqueio: o administrador **não pode remover o próprio `ehAdmin`** nem **alterar o próprio e-mail** por esta via. Sem exclusão de usuários — revogar acesso é trocar a senha.

**Task 49. Tela `/usuarios`**
✅ **Concluída** — commit `64b1916`
Lista os usuários e oferece criação e edição, restrita ao administrador (Design §17.2). A guarda é aplicada em **três camadas**: matcher do middleware, verificação no Server Component antes do render, e `exigirAdmin()` dentro de cada action — esconder o link no cliente não é proteção, já que Server Actions são endpoints HTTP. A tela exibe um aviso explícito de que qualquer usuário criado ali enxerga e edita **todos** os dados financeiros da família (spec-01 §2). Link temporário na navegação; ~~a entrada definitiva no grupo Ajustes vem na Task 65~~ — **decisão revista no M17**: o Design §15.1 (que prevalece sobre versões anteriores) fixou os cinco destinos da navegação agrupada sem incluir `/usuarios`. Em vez de expandir esse escopo, `/usuarios` permanece acessível só pelo menu do usuário logado (já com as três camadas de guarda), e o link temporário na barra principal é removido na Task 65 sem substituto.

**Task 50. Limitação de taxa no login**
✅ **Concluída** — commit `3292e1c`
Contador em memória por e-mail no `authorize` do Credentials Provider: 5 tentativas malsucedidas bloqueiam novas tentativas por 15 minutos (Design §17.3). A mensagem de erro **não distingue** senha incorreta de bloqueio, para não confirmar a existência da conta.

**Task 51. Travar tipo e fechamento de contas com transações**
✅ **Concluída** — commit `6ede05e`
`editarConta` passa a rejeitar alteração de `tipo`, `diaFechamento` e `diaVencimento` quando a conta possui transações vinculadas — esses valores originaram o `mesReferencia` já gravado, e alterá-los corrompe a consolidação silenciosamente (Design §17.4). O nome continua editável. A UI desabilita os campos e explica o motivo, em vez de deixar o usuário tentar e receber erro.

**Task 52. Duração explícita da sessão e avaliação das dependências**
✅ **Concluída** — commit `4692d60`
Declara `session.maxAge` em `authOptions` (7 dias) em vez de herdar o padrão de 30 (Design §17.5). Na mesma task, trata as dependências vulneráveis conforme o Design §17.6 — **avaliando antes de atualizar**: `npm audit fix --force` sugere um *downgrade* do `next-auth` e um salto de major do Next que quebra `visao-geral/page.jsx` (no Next 15 `searchParams` é assíncrono). Verificar quais avisos se aplicam a um deploy na Vercel, tratar primeiro o que é explorável neste contexto, e rodar QA completo em todas as rotas depois de qualquer atualização.

*(Checkpoint sugerido: critérios de aceite de autenticação — spec-01 §6.)*

---

## M15 — Tema escuro ✅

Os marcos seguintes criam três telas novas, e construí-las já no tema definitivo evita revisar contraste duas vezes.

**Task 53. Tokens do tema escuro**
✅ **Concluída** — commit `5089e90`
Substitui os valores do bloco `:root` de `app/globals.css` pela paleta escura da tabela do Design §16.1 e **remove o bloco `.dark`** — hoje código morto, já que nada nunca aplica essa classe. Adiciona os tokens semânticos novos (`--entrada`, `--investimento`, `--saida-debito`, `--saida-credito`, `--periodo-bg`, `--periodo-fg`, `--estimado`) e registra todos em `tailwind.config.js`, seguindo o padrão `{ DEFAULT, foreground }` já usado por `primary`/`secondary`. Nenhum componente muda nesta task — só o sistema de tokens.

**Task 54. Substituir cores literais por tokens**
✅ **Concluída** — commit `bd85945`
Troca as classes cravadas na paleta clara pelos tokens da Task 53 (Design §16.1): `text-emerald-600`, `text-blue-600`, `text-amber-600` e `text-rose-600` em `visao-geral-client.jsx`; `bg-indigo-50`/`text-indigo-600` em `seletor-periodo.jsx`; `text-emerald-600` em `transacoes-client.jsx`. Depois desta task, nenhuma cor semântica deve estar fora do sistema de tokens.

**Task 55. Revisão de contraste dos componentes**
✅ **Concluída** — commit `23d7db9`
Percorre a lista do Design §16.3 — `Button` (todas as variantes), `Input`, `Select`, `Checkbox`, `Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Table`, `Card`, `Skeleton`, os quatro blocos da Visão geral, a pílula do seletor de período e os badges de parcela/recorrência/investimento — verificando cada um sobre o novo fundo e corrigindo o que não atingir **WCAG AA** (4.5:1 para texto normal, 3:1 para texto grande e elementos de interface). Atenção específica ao `Skeleton`, que tende a sumir no escuro. QA com captura de tela de cada rota.

*(Checkpoint sugerido: "A aplicação é exibida em tema escuro, com todos os elementos legíveis sobre o novo fundo" — spec-01 §6.)*

---

## M16 — Valores padrão e Projeção ✅

**Task 56. Modelo `ValorPadrao` e migration**
✅ **Concluída** — commit `4a204d4`
Adiciona o enum `MeioPagamento` e o model `ValorPadrao` ao `schema.prisma` conforme o Design §3, com a relação em `Usuario`. Gera e aplica a migration. Sem UI nesta task.

**Task 57. Server Actions de valores padrão**
✅ **Concluída** — commit `e11a5e4`
CRUD em `lib/actions/valores-padrao.js`: criar, editar e apagar. Valida que `meio` é obrigatório quando `tipo = SAIDA` e nulo quando `ENTRADA` (Design §3), e que o valor é positivo. `revalidatePath` para `/valores-padrao`, `/visao-geral` e `/projecao` — omitir alguma reproduz o bug de cache já ocorrido com contas.

**Task 58. Tela `/valores-padrao`**
✅ **Concluída** — commit `4486653`
Tela única com as duas listas (Receitas padrão e Despesas padrão), cada uma com CRUD inline (Design §15.4). O formulário de despesa tem seletor Crédito/Débito; o de receita, não. Reaproveita `CampoValor`. Adiciona um link temporário na navegação existente para a tela ficar alcançável — a estrutura definitiva vem no M17.

**Task 59. `lib/projecao.js` — fronteiras da estimativa**
✅ **Concluída** — commit `cd40f21`
Implementa `dataFechamentoDaReferencia`, `creditoAindaEstimavel` e `debitoAindaEstimavel` conforme o Design §13.1 e §13.2 — a inversa de `calcularFatura`. Testes no Vitest cobrindo os casos 6, 7, 8 e 11 da lista do Design §13.4 (fatura fechada, dois cartões com fechamentos distintos, nenhum cartão cadastrado, fechamento dia 31 em mês de 30 dias). Função pura, sem banco.

**Task 60. `lib/projecao.js` — composição de um mês**
✅ **Concluída** — commit `a4a81ae`
Implementa `comporMes` conforme o Design §13.3, devolvendo `real` e `estimado` separados por bloco. Testes cobrindo os casos 1 a 5, 9 e 10 do Design §13.4 — com atenção aos dois que a spec mudou no meio do caminho: ocorrência de recorrência **consome** o teto, parcela **soma por cima**, e receita padrão nunca é consumida.

**Task 61. Composição real + estimado na Visão geral**
✅ **Concluída** — commit `2936cb0`
`visao-geral/page.jsx` passa a usar `comporMes` em vez de somar transações direto. Os blocos exibem a estimativa como **linha própria com borda tracejada e rótulo "estimado"** (Design §16.2), e os cards de resumo ganham o subtexto de composição (`R$ 800 real + R$ 400 estimado`). Primeira tela a consumir os valores padrão.

**Task 62. Tela `/projecao`**
✅ **Concluída** — commit `f25d5cb`
Rota nova com `export const dynamic = "force-dynamic"` (Design §14.1 — sem isso a projeção congela na data do build). Server Component busca transações da janela, valores padrão e contas, chama `comporMes` doze vezes e converte `Decimal` para `Number` antes de passar ao cliente. Renderiza o gráfico de 12 barras em CSS puro e a lista de meses — cards empilhados no mobile. Link temporário na navegação, como na Task 58.

**Task 63. Simulação de compra**
✅ **Concluída** — commit `6516ef3`
Formulário client-side na `/projecao` com cartão, data, valor **total** e nº de parcelas (Design §14.3). Deriva o valor da parcela, distribui via `gerarParcelas` e soma cada parcela ao mês de referência correspondente. Efêmera, em `useState`. Exibe o delta ao lado do número e sinaliza quando o parcelamento ultrapassa a janela ("10 de 24 parcelas dentro da janela").

*(Checkpoint sugerido: critérios de aceite de valores padrão, projeção e simulação — spec-01 §6.)*

---

## M17 — Navegação agrupada ✅

Fecha o ciclo: só agora os cinco destinos existem, e a estrutura definitiva pode substituir os links temporários das Tasks 58 e 62.

**Task 64. Barra lateral do desktop em dois grupos**
✅ **Concluída** — commit `d112de7`
`NavegacaoPrincipal` passa a listar os cinco destinos na ordem do Design §15.1, com um divisor entre Dados e Ajustes e sem rótulos de grupo (Design §15.2). Botão "+ Nova transação" e menu do usuário permanecem onde estão.

**Task 65. Menu inferior de três alvos no mobile**
✅ **Concluída** — commit `b4bff9c`
Reduz a barra inferior a Dados · Nova · Ajustes (Design §15.3). "Dados" navega para `/visao-geral`; "Nova" continua indo para `/lancamento`; "Ajustes" abre um `Sheet` inferior com Contas e Valores padrão. Remove os links temporários.

**Task 66. Abas do grupo Dados no mobile**
✅ **Concluída** — commit `c082f0c`
Novo componente cliente `components/navegacao/abas-dados.jsx`, renderizado por `app/(protegido)/layout.jsx` acima de `{children}`, alternando Visão geral / Transações / Projeção em um único toque. Auto-oculta no desktop e fora das três rotas do grupo, sem reorganizar diretórios (Design §15.3). **Cuidado com o `tailwind-merge`:** não repetir utilitário de `display` sem prefixo de breakpoint em constante compartilhada — foi esse padrão que duplicou o seletor de período no mobile.

*(Checkpoint sugerido: critérios de aceite de navegação — spec-01 §6.)*

**Task 67. Card do mês em `/projecao` vira link pra Visão geral**
✅ **Concluída** — commit `5fed9bc`
Cada card da lista de 12 meses passa a ser um link para `/visao-geral?mes=X&ano=Y` (Requisitos 3.6, Design §14.2), com hover destacando borda/fundo/sombra do card como affordance de clique. Usa tokens sólidos do tema (`border-ring`, `bg-muted`) em vez da sintaxe de opacidade `/NN` do Tailwind, que não gera CSS nos tokens deste projeto (achado registrado em spec-01 §7, correção mais ampla não priorizada).

**Task 68. Renomear "Visão geral" → "Visão mensal" (rota `/visao-geral` → `/visao-mensal`)**
✅ **Concluída** — commit `145c9af`
Renomeação de tela e rota, terceira da linhagem depois de `/acompanhamento` → `/visao-geral` (Task 20) — ver spec-02 §8.5 e a linha da tabela de rotas em §8.2. Nenhuma mudança de comportamento, só identidade:

- **Pastas/arquivos**: `app/(protegido)/visao-geral/` → `app/(protegido)/visao-mensal/` (`page.jsx`, `visao-geral-client.jsx` → `visao-mensal-client.jsx`, `loading.jsx`, `error.jsx`); `components/visao-geral/` → `components/visao-mensal/` (`seletor-periodo.jsx`, `detalhe-diario.jsx`).
- **Componentes/funções**: `VisaoGeralClient` → `VisaoMensalClient`, `VisaoGeralPage` → `VisaoMensalPage`, `VisaoGeralLoading` → `VisaoMensalLoading`, `VisaoGeralError` → `VisaoMensalError`, e os imports que os referenciam (inclui os imports de `seletor-periodo`/`detalhe-diario` a partir do novo caminho `@/components/visao-mensal/...`).
- **String de rota `/visao-geral` → `/visao-mensal`** em: `navegacao-principal.jsx` (entrada do grupo Dados no sidebar + link "Dados" da barra inferior), `abas-dados.jsx` (aba "Visão geral"), redirect pós-login (`app/(auth)/login/page.jsx`), redirect de fallback em `app/(protegido)/usuarios/page.jsx`, `revalidatePath` em `lib/actions/transacoes.js` (5 Server Actions) e `lib/actions/valores-padrao.js`, `router.push` do `useNavegacaoPeriodo` em `seletor-periodo.jsx`, link dos cards em `projecao-client.jsx` (Task 67).
- **Texto "Visão geral" → "Visão mensal"**: label de navegação (sidebar + abas) e os três H1 (`page.jsx`, `loading.jsx`, `error.jsx`).

Specs atualizadas nesta mesma task (spec-01 e spec-02 já refletem "Visão mensal"/`/visao-mensal` em toda referência ao estado atual; tasks já concluídas que citam `/visao-geral` — Task 20 e as que vieram depois dela — permanecem como estão, registro histórico do que era verdade quando foram escritas, mesmo padrão já usado no rename anterior).

**Task 69. Receita padrão não é tratada como estimativa no bloco Entradas**
✅ **Concluída** — commit `b0b2ee5`
`entradas.estimado` (de `comporMes`) carrega a receita padrão — um valor garantido, nunca reduzido pelo real (Requisitos 3.5) — mas hoje é exibido com a mesma linguagem visual de "estimativa" usada nas Saídas, o que sugere uma incerteza que não existe. Design §16.2 revisado com o tratamento diferenciado; aplicar em ambas as telas que consomem o campo (Design §13.3: "a mesma função serve as duas telas"):

- **Visão mensal** (`visao-mensal-client.jsx`): no bloco Entradas expandido, a linha de receita padrão passa a vir **antes** dos lançamentos reais agrupados por dia (não mais depois), com rótulo "Receita padrão", borda sólida (`border-b`, não tracejada) e cor `text-entrada` (não `text-estimado`). O bloco recebe uma prop (ex.: `ehEntradas`) pra `BlocoPorDia` escolher entre esse tratamento e o de "Estimado" já existente (mantido, sem mudança, para Saídas no débito/crédito). No card de resumo "Entradas", o subtexto inverte a ordem: receita padrão primeiro, real depois.
- **Projeção** (`projecao-client.jsx`): `ValorComposto` recebe uma prop equivalente pra aplicar o mesmo subtexto invertido e a mesma cor só na chamada de Entradas de cada card de mês; a chamada de Saídas mantém o comportamento atual.
- Nenhuma mudança em `lib/projecao.js` — `comporMes` continua devolvendo `{real, estimado, total}` com a mesma chave para os dois casos (nota já registrada em Design §13.3 sobre por que a chave não foi renomeada); só a camada de exibição muda.

*(Checkpoint sugerido: critérios de aceite revisados de Visão mensal e Projeção — spec-01 §6.)*

**Task 70. Cards de mês da Projeção — layout enxuto**
✅ **Concluída** — commit `1978831`
Os cards da lista de 12 meses (`projecao-client.jsx`) estavam poluídos: cada mês repetia o mesmo nível de detalhe (composição real/estimado) que já existe na Visão mensal, destino do clique. Requisitos 3.6 e Design §14.2/§16.2 revisados (validados com o usuário via mock em HTML antes desta task, decisão registrada aqui):

- Remove `ValorComposto` (subtexto de composição real/estimado) e `LinhaMes`'s grid de 3 colunas iguais. Cada card passa a ter: mês à esquerda (nome em destaque, ano em `text-muted-foreground`) — no desktop empilhado em duas linhas com largura fixa pra padronizar o card, no mobile lado a lado numa linha só separado por ponto (`Agosto · 2026`), mesmas cores/tamanhos nos dois casos; três indicadores compactos ícone + valor ao centro — Entradas (`ArrowDownCircle`, `text-entrada`), Saídas (`ArrowUpCircle`, `text-muted-foreground` — sem token de cor único pra "saída" combinada de débito+crédito, ver justificativa em Design §14.2), Investimentos (`PiggyBank`, `text-investimento`), mostrando `R$ 0` quando o mês não teve nenhum; Disponível em destaque à direita (`text-xl font-semibold`, mantendo `DisponivelComDelta` — cor `text-destructive` só quando negativo, seta de simulação quando houver).
- Cada indicador usa `title` no elemento (nome do indicador) como alternativa textual ao ícone, já que o rótulo em texto sai do layout.
- `mes.investimentos` (já devolvido por `comporMes`, Design §13.3) passa a ser consumido nesta tela pela primeira vez — nenhuma mudança em `lib/projecao.js`.
- Sem mudança na tela "Antes" (Visão mensal) nem na simulação (§14.3) — só o card de mês da Projeção muda.

*(Checkpoint sugerido: critérios de aceite revisados da Projeção — spec-01 §6.)*

**Task 71. Simetria dos indicadores no mobile e rótulo do Disponível — card de mês da Projeção**
✅ **Concluída** — commit `fab9162`
Achado do usuário em uso real: no mobile, os três indicadores (Entradas/Saídas/Investimentos) do card de mês quebravam em duas linhas assimétricas (2 numa linha, 1 sozinho embaixo), e o valor de Disponível não tinha nenhuma indicação textual do que representava. Design §14.2 revisado com as duas correções, validadas com o usuário via mock em HTML (comparação de alternativas + validação em escala real no pior caso) antes desta task:

- **`Indicador` (`projecao-client.jsx`):** fonte e ícone ganham valores menores só no mobile, mantendo o desktop inalterado — `text-[11px] md:text-sm`, `h-3.5 w-3.5 md:h-4 md:w-4`, `gap-1 md:gap-1.5`. O valor mantém `tabular-nums`.
- **Container dos indicadores em `LinhaMes`:** troca `flex-wrap gap-x-5 gap-y-1.5` por `flex-nowrap gap-x-2 md:gap-x-5` — nunca mais quebra entre os três, em nenhum breakpoint. `gap-y-1.5` sai (não há mais wrap, não há mais segunda linha).
- **`DisponivelComDelta`:** ganha uma legenda `text-[9.5px] font-bold uppercase tracking-[0.07em] text-muted-foreground mb-0.5` com o texto "Disponível", numa linha própria acima do valor (`text-xl font-semibold`, mantendo a regra de `text-destructive` quando negativo e o delta de simulação quando houver). Alinhamento herdado do container pai (`md:ml-auto md:text-right` em `LinhaMes`, já existente) — sem classe nova de alinhamento na legenda.
- Sem mudança em `lib/projecao.js` nem nos outros cards/telas — só o `LinhaMes` da Projeção.

*(Checkpoint sugerido: critérios de aceite revisados da Projeção — spec-01 §6. QA de interface obrigatório — mudança de UI — cobrindo especificamente o viewport 393px com um mês de valores de 5 dígitos, pra confirmar visualmente o que já foi validado por medição.)*

**Task 72. Gráfico de Disponível da Projeção migra pra Recharts**
✅ **Concluída** — commit `ca763b4`
O gráfico de barras do topo da Projeção era `div` + CSS puro (Task 62), deliberadamente simples pra não reintroduzir a dependência `recharts` (órfã desde a Task 21). A pedido do usuário, evolui pra algo mais robusto — eixo, tooltip, indicador de estado — o que muda esse cálculo. Design §1 e §14.2 revisados (entrevista de requisitos + mock em HTML validados com o usuário antes desta task):

- **Dependência:** `npm install recharts` — reintroduzida, escopada só a este gráfico (Design §1). A Visão mensal continua sem gráficos (Requisitos, item 7, inalterado).
- **`GraficoDisponivel` (`projecao-client.jsx`):** substitui a implementação em `div`+CSS por `ResponsiveContainer` + `BarChart`/`Bar`/`XAxis`/`Tooltip` do Recharts. Uma série só, `disponivelExibido` (o mesmo valor já calculado hoje) — sem quebra por categoria. `ALTURA_BARRA_PX` e o cálculo manual de `maiorAbsoluto`/`alturaPx` saem — o domínio escala automaticamente.
- **Cor por `Cell`:** `fill="var(--entrada)"` (`disponivelExibido >= 0`, não simulado), `fill="var(--destructive)"` (`< 0`, não simulado), `fill="var(--periodo-fg)"` (`mes.simulado`, qualquer sinal — resolve o cruzamento do zero sem precisar empilhar, ver Design §14.2). Usa a variável CSS direto no `fill`, não classe Tailwind (Recharts não aceita classe ali).
- **Indicador "Simulado":** chip de cor (`var(--periodo-fg)`) + texto "Simulado", **igual no desktop e no mobile**, renderizado condicionalmente (`meses.some(m => m.simulado)`) acima do gráfico. Substitui o contorno `ring-2 ring-inset ring-primary` e a frase de rodapé condicional atuais — ambos saem. Sem legenda pra positivo/negativo.
- **Eixo Y — só desktop:** `YAxis` com formatador próprio sem centavos (função local, não `formatarReais`) e `CartesianGrid`, renderizados condicionalmente via detecção de largura em runtime — reaproveita o padrão de `BREAKPOINT_MD_PX`/`window.innerWidth` já usado em `useSwipeMes` (`visao-mensal-client.jsx`), já que Tailwind não consegue condicionar isso (Recharts não lê classes `md:`). Eixo X (mês abreviado) continua em ambos.
- **Tooltip customizado** (`content={<TooltipDisponivel />}` ou equivalente): `Mês/Ano` + `formatarReais(disponivel)` quando não simulado; `formatarReais(disponivel)} → ${formatarReais(disponivelSimulado)}` quando simulado — mesmo formato "antes → depois" de `DisponivelComDelta`. Sem `onClick` nas barras — não navega.
- **Acessibilidade:** `<title>` SVG (ou `aria-label`) em cada barra, com o mesmo texto do tooltip — fallback pro Tooltip do Recharts não ser acessível via teclado/leitor de tela, mesmo padrão já usado nos indicadores dos cards.
- **Sem animação:** `isAnimationActive={false}` nas barras — recalcular a simulação deve continuar instantâneo.
- Sem mudança em `lib/projecao.js`, no formulário de simulação, nem na lista de cards de mês — só o `GraficoDisponivel`.

*(Checkpoint sugerido: critérios de aceite revisados da Projeção — spec-01 §6. QA de interface obrigatório — mudança de UI — cobrindo desktop [eixo, tooltip, indicador] e mobile [sem eixo, tooltip no toque], com e sem simulação ativa, incluindo um mês que a simulação empurra de positivo pra negativo.)*

**Task 73. Consolidação mensal de receita padrão, por item**
✅ **Concluída** — commit `d656e83`
Receita padrão é sempre o valor cheio em todo mês, puramente aditiva — diferente de despesa padrão, cujo teto é naturalmente consumido pelo real. Isso tira do usuário a possibilidade de registrar um mês com renda menor que o padrão, e torna pouco intuitivo registrar uma renda maior (exige calcular a diferença manualmente). Requisitos 3.8 e Design §3/§13.5 (schema `ConsolidacaoValorPadrao`) revisados, validados com o usuário numa entrevista de requisitos aprofundada + mock em HTML interativo, antes desta task:

- **Schema:** novo model `ConsolidacaoValorPadrao` (`valorPadraoId`, `mesReferencia`, `anoReferencia`, `valor`, `@@unique([valorPadraoId, mesReferencia, anoReferencia])`) — migration nova. **Não** é um campo em `ValorPadrao`, **não** é uma `Transacao` (ver Design §13.5 pros dois "porquês").
- **`comporMes` (`lib/projecao.js`):** ganha o parâmetro `consolidacoes` (mesmo padrão de `transacoes` — lista bruta, filtrada internamente por mês). `entradaPadrao` passa a ser calculado por item: usa `consolidacao.valor` quando existir uma pra `(item.id, mesReferencia, anoReferencia)`, senão `item.valor`. `lib/projecao.test.js` ganha os 4 casos novos do Design §13.4 (12-15).
- **`app/(protegido)/visao-mensal/page.jsx` e `app/(protegido)/projecao/page.jsx`:** ambos buscam `db.consolidacaoValorPadrao.findMany(...)` (Visão mensal filtrando o mês em exibição; Projeção, a janela de 12 meses, mesmo padrão `OR` já usado pra `transacoes`) e passam pra `comporMes`. Visão mensal **também** monta a lista de itens de receita padrão (`id`, `descricao`, valor resolvido do mês) fora de `comporMes`, só pra essa tela — Projeção não muda em mais nada, já consome só o agregado.
- **`visao-mensal-client.jsx`:** `LinhaReceitaPadrao` (linha agregada) sai; entra uma lista, um item de receita padrão por linha, sempre visível quando o bloco Entradas está expandido. Cada linha: descrição do item (não mais rótulo genérico "Receita padrão") + valor resolvido, sem marcação visual entre consolidado/genérico. **Um único divider** fecha o bloco de itens (não entre os itens em si) — separa o bloco inteiro dos lançamentos reais agrupados por dia abaixo. **`DetalheDiario` e o agrupamento por dia dos lançamentos reais não mudam em nada.**
- **Edição inline por ícone de lápis:** cada linha ganha um botão-ícone `Pencil` (`lucide-react`, discreto, antes do valor) que troca só aquela linha por um formulário compacto — campo de valor + botões-ícone `Check`/`X` (Salvar/Cancelar), sem campo de descrição. Quando o item já tem consolidação ativa nesse mês, o formulário ganha um link "usar padrão (R$ X)" que remove a consolidação imediatamente.
- **`CampoValor` (`components/campo-valor.jsx`):** ganha um prop `label` opcional — quando omitido, não renderiza o `<Label>` (usa `aria-label` no input em vez disso), pra caber no espaço inline da edição por lápis. Uso existente (Valores padrão, lançamento, simulação) continua passando `label` normalmente, sem mudança de comportamento.
- **Server Actions novas** (`lib/actions/valores-padrao.js` ou arquivo dedicado): `consolidarValorPadrao` (`upsert` por `valorPadraoId`+mês+ano, valida sessão e `tipo === "ENTRADA"`) e `removerConsolidacaoValorPadrao` (apaga a linha). Ambas seguidas de `router.refresh()` no cliente.
- Nenhuma mudança em despesa padrão, na tela Valores padrão, nem em `/transacoes`.

*(Checkpoint sugerido: critérios de aceite revisados da seção 3.8 — spec-01 §6. QA de interface obrigatório — mudança de UI e mutação de dado — cobrindo: consolidar um item, ver o valor refletido na Visão mensal e na Projeção (mesmo mês), remover a consolidação e confirmar volta ao valor genérico, um mês com consolidação sobrevivendo ao fechamento do mês, e confirmação de que o agrupamento por dia dos lançamentos reais permanece idêntico ao de antes da task.)*

---

**Task 74. Correção: `dataCompra`/`dataEfetiva` gravadas/exibidas um dia a menos em produção**
✅ **Concluída** — commit `182235d`
Bug reportado pelo usuário — investigado, causa raiz confirmada por reprodução controlada (servidor com `TZ=UTC` forçado + navegador simulando fuso do Brasil), corrigido e revalidado com o mesmo cenário antes desta task. Design §1 revisado (nova subseção "Fuso do servidor").

- **Causa:** `paraData()` (`lib/actions/transacoes.js`) constrói a data com `new Date(ano, mes-1, dia)`, que resolve no fuso do processo. Servidor na Vercel roda em UTC; a exibição/edição acontece em Client Components, no fuso do navegador (Brasil). O valor gravado é tecnicamente correto (meia-noite UTC do dia certo), mas toda leitura no navegador mostra o dia anterior — e o modal de edição reenvia essa data já errada se salva sem alteração, andando a data real pra trás a cada edição.
- **Correção:** `process.env.TZ = "America/Sao_Paulo"` fixado em `lib/db.js` (módulo importado por toda Server Action/Server Component que lida com data) — não como variável de ambiente, porque a **Vercel bloqueia `TZ` por ser reservada internamente**. Nenhuma mudança em `paraData`, `calcularFatura`, ou qualquer lógica de data existente — só o fuso do processo em si.
- Reversão das tentativas anteriores de configurar `TZ` via `.env`/`.env.example` (não teriam efeito de qualquer forma — `.env` não sobrescreve uma variável já presente no processo, e a Vercel não aceita a variável).
- Sem mudança em `mesReferencia`/`anoReferencia` — já eram calculados corretamente no servidor a partir da data original, antes de qualquer releitura; o bug era só na data de calendário exibida/gravada, não na lógica financeira de qual mês cada transação conta.

*(Checkpoint: reprodução controlada — servidor iniciado com `TZ=UTC` forçado no shell (simulando o runtime da Vercel) + Playwright com `timezoneId: "America/Sao_Paulo"` — confirmando que uma data digitada é gravada e exibida de volta como o mesmo dia, sem a correção depender de nenhuma variável de ambiente. Suite de testes completa, sem mudança de comportamento nela — os testes de `lib/` são funções puras sem I/O, não importam `lib/db.js`.)*

---

**Task 75. Ícones no lugar de botões de texto e ações de criar/editar mais acessíveis — Valores padrão e Contas**
✅ **Concluída** — commit `bc2d6a6`
Os botões "Editar"/"Apagar" (texto + cor sólida) por linha poluem visualmente as duas telas, e o gatilho de criar item fica escondido — no fim de cada lista em Valores padrão, atrás de um wizard de 2 etapas em Contas. Design §8.2.3 e §15.4 revisados, validados com o usuário via mock em HTML interativo (antes/depois nas duas telas) antes desta task:

- **Ícones (`valores-padrao-client.jsx` e `contas-client.jsx`):** `LinhaValorPadrao` e `SecaoContas` trocam os `Button` de texto ("Editar" outline, "Apagar" destructive) por botões-ícone discretos — `Pencil`/`Trash2` (`lucide-react`), `text-muted-foreground` em repouso; hover leva editar a `text-foreground` e apagar a um tom vermelho suave (não mais o vermelho sólido do botão antigo). `window.confirm` antes de apagar continua idêntico — só o gatilho visual muda.
- **Valores padrão — "+" no cabeçalho:** `ListaValoresPadrao` move o gatilho de adicionar do fim do `CardContent` pro `CardHeader` (`justify-between`, "+" ao lado do título "Receitas padrão"/"Despesas padrão"). Quando `adicionando`, `FormularioInline` passa a renderizar **antes** de `itens.map(...)` (topo da lista), não depois.
- **Contas — edição vira inline:** `EditarContaDialog`/`EditarContaConteudo` saem; `SecaoContas` ganha um estado de "qual conta está em edição" (mesmo espírito de `editandoId` em `ListaValoresPadrao`) e troca a linha da conta por um formulário inline reaproveitando `CamposConta`, mesma estrutura de `FormularioInline`. A regra de campos bloqueados quando a conta tem transações (Design §17.4) continua idêntica, só muda o container visual (inline em vez de dentro de um `Dialog`).
- **Contas — criação vira por seção, sem escolha de tipo:** o botão global "+ Nova conta" (`flex justify-end` no topo da página) e `NovaContaDialog` (com sua etapa `escolherTipo`) saem. Cada `SecaoContas` (Contas correntes, Cartões de crédito, Contas de investimento) ganha seu próprio "+" no `CardHeader`, que abre `CamposConta` **inline, no topo da lista daquela seção**, já com o `tipo` implícito pela seção clicada — sem tela/etapa intermediária de escolha.
- Nenhuma mudança nas Server Actions (`criarConta`, `editarConta`, `apagarConta`, `criarValorPadrao`, `editarValorPadrao`, `apagarValorPadrao`) nem no schema — a task é inteiramente de UI/mecanismo de interação nos dois Client Components.

*(Checkpoint sugerido: critérios de aceite revisados de Contas — spec-01 item 5 e §6. QA de interface obrigatório — mudança de UI e mutação de dado — cobrindo: criar uma conta de cada tipo pelo "+" da seção correta (confirmando que o tipo vem certo, sem etapa de escolha), editar uma conta bloqueada (campos desabilitados) e uma não bloqueada, apagar uma conta, e o mesmo roteiro (criar via "+" do cabeçalho, editar, apagar) para receita padrão e despesa padrão em Valores padrão.)*

---

## M18 — Consolidação de despesa padrão no débito ✅

Quatro tasks que entregam a funcionalidade descrita em Requisitos 3.9 e Design §13.6, validada com o usuário numa entrevista de requisitos aprofundada + mock em HTML interativo antes de qualquer código. A ordem é de dependência: refatoração e campo novo primeiro, regra e schema depois, superfície da funcionalidade por último.

**Task 76. Renomear `ConsolidacaoValorPadrao` → `ConsolidacaoReceitaPadrao`**
✅ **Concluída** — commit `bc2d6a6`
Refatoração pura, **sem nenhuma mudança de comportamento**, preparando terreno pra `ConsolidacaoDespesaPadrao` (Task 78): com duas consolidações de naturezas diferentes, o nome genérico atual (que na prática é receita-only) vira ambíguo. Design §3 e §13.5 revisados.

- **Schema/migration:** renomeia o model e a tabela. A relação em `ValorPadrao` passa de `consolidacoes` para `consolidacoesReceita`.
- **Server Actions (`lib/actions/valores-padrao.js`):** `consolidarValorPadrao` → `consolidarReceitaPadrao`; `removerConsolidacaoValorPadrao` → `removerConsolidacaoReceitaPadrao`.
- **Chamadas:** `visao-mensal-client.jsx` (os dois imports e usos em `LinhaItemReceitaPadrao`), `db.consolidacaoValorPadrao.findMany` em `visao-mensal/page.jsx` e `projecao/page.jsx`, e o `deleteMany` dentro de `apagarValorPadrao`.
- **`lib/projecao.js`:** nada muda ainda — o parâmetro `consolidacoes` de `comporMes` só é renomeado na Task 78, quando passa a existir um segundo. Manter aqui evitaria um rename em duas etapas, mas misturaria refatoração com mudança de regra.
- Tasks 73 e anteriores em spec-03 **mantêm o nome antigo** no texto, como registro histórico — mesmo padrão dos renames de rota (Tasks 20 e 68).

*(Checkpoint: lint + testes + build. QA de interface leve — consolidar e remover uma receita padrão na Visão mensal continua funcionando exatamente como antes; nenhum comportamento novo a validar.)*

**Task 77. `ValorPadrao` ganha categoria**
✅ **Concluída** — commit `bc2d6a6`
Prepara a consolidação de despesa (Task 79), que precisa de uma categoria pra criar o lançamento — `Transacao.categoria` é obrigatória e `ValorPadrao` não tinha nenhuma. Reabre parcialmente um item listado como fora do escopo no spec-01 (só categoria; a conta continua sendo escolhida na hora de consolidar). Design §3 e §15.4 revisados.

- **Schema/migration:** `ValorPadrao.categoria Categoria?` — nulável, usada só quando `tipo = SAIDA`.
- **`valores-padrao-client.jsx`:** o `FormularioInline` de despesa ganha um `Select` de Categoria (mesmas opções de `CATEGORIA_LABELS` já usadas em `/lancamento`), ao lado do seletor Crédito/Débito. Receita padrão não exibe o campo. Default `OUTROS` ao criar.
- **`LinhaValorPadrao`:** o subtexto da despesa passa a exibir a categoria junto do meio (ex.: `R$ 1.500,00 · Débito · Mercado`).
- **Server Actions:** `criarValorPadrao`/`editarValorPadrao` passam a aceitar e validar `categoria` — obrigatória quando `tipo = SAIDA`, forçada a `null` quando `ENTRADA` (mesmo padrão já usado para `meio`).
- Nenhuma mudança em `comporMes` — a categoria não participa de cálculo nenhum, só de exibição e do pré-preenchimento futuro.

*(Checkpoint: critério de aceite de Valores padrão — spec-01 §6. QA de interface: criar uma despesa padrão com categoria, editar trocando a categoria, e confirmar que receita padrão não pede o campo.)*

**Task 78. Schema da consolidação de despesa e a virada da regra do débito**
✅ **Concluída** — commit `bc2d6a6`
Entrega o modelo de dados e a regra de negócio, **sem superfície de uso** — nada ainda cria consolidações. Requisitos 3.5 (revisado) e 3.9, Design §3, §13.3, §13.4 e §13.6.

- **Schema/migration:** novo model `ConsolidacaoDespesaPadrao` (`valorPadraoId`, `mesReferencia`, `anoReferencia`, `transacaoId String? @unique` com `onDelete: Cascade`, `@@unique([valorPadraoId, mesReferencia, anoReferencia])`). **Sem coluna `valor`** — quando há transação, o valor é o dela (ver Design §3 pro porquê). `Transacao` ganha a relação inversa `consolidacaoDespesa`.
- **`comporMes` (`lib/projecao.js`):** `comporSaidas(meio)` se divide em `comporCredito()` e `comporDebito()`. Crédito mantém a regra de teto, idêntica. Débito passa a `real` = todos os lançamentos de débito do mês; `estimado` = soma dos itens padrão de débito **sem** consolidação naquele mês (zero se `debitoAindaEstimavel` for falso). Nenhum lançamento consome nada no débito.
- **Parâmetros:** `consolidacoes` vira `consolidacoesReceita`, e entra `consolidacoesDespesa` (ambos com o mesmo padrão de lista bruta filtrada internamente).
- **`visao-mensal/page.jsx` e `projecao/page.jsx`:** passam a buscar e repassar `consolidacoesDespesa` (Visão mensal pelo mês exibido; Projeção pela janela de 12 meses).
- **`apagarValorPadrao`:** o `deleteMany` dentro da `$transaction` passa a apagar também as consolidações de despesa do item. As transações vinculadas **sobrevivem** (Requisitos 3.9) — e, por deixarem de ser consolidações, voltam a aparecer no agrupamento por dia.
- **`lib/projecao.test.js`:** 9 casos novos (16 a 24 do Design §13.4), cobrindo a inversão no débito (avulso/recorrência não consomem, real acima da previsão não zera), item consolidado, consolidação por R$ 0, vazamento entre meses e a não-contaminação do crédito. Os casos 2-5 existentes ganham a marcação de que valem **só para crédito**.

> **Atenção ao deploy:** entre esta task e a 79 o total de Saídas no débito fica **inflado** nos meses com gasto real — a previsão passa a somar cheia, mas ainda não existe como consolidar nada. Publicar as duas juntas, ou publicar a 79 logo em seguida.

*(Checkpoint: critérios de aceite revisados de valores padrão — spec-01 §6. Sem QA de interface — não há tela nova; lint + testes + build bastam, e os 9 casos novos do Vitest são a evidência principal.)*

**Task 79. Checklist de despesas padrão na Visão mensal**
✅ **Concluída** — commit `bc2d6a6`
A superfície da funcionalidade: consolidar, editar, desfazer e acompanhar o que falta pagar. Layout **fiel ao mock validado com o usuário** (Design §13.6, que descreve cada elemento).

- **Server Actions (`lib/actions/valores-padrao.js`):** `consolidarDespesaPadrao({ valorPadraoId, mesReferencia, anoReferencia, valor, data, contaId, categoria })` e `removerConsolidacaoDespesaPadrao({ valorPadraoId, mesReferencia, anoReferencia })`. A primeira valida sessão, `tipo === "SAIDA" && meio === "DEBITO"`, conta `CONTA_CORRENTE` e **data dentro do mês exibido** (sem isso o lançamento nasce em outro mês e some da lista, sem erro aparente). Cria/atualiza a `Transacao` e faz `upsert` do registro numa `$transaction`; com valor zero não cria transação e apaga a que existir. Ambas revalidam `/visao-mensal`, `/projecao` e `/transacoes`.
- **`buscarSaidasDebito` (`lib/consolidacao.js`):** ganha `consolidacaoDespesa: null` no `where` — tira os lançamentos consolidados do agrupamento por dia. `/transacoes` **não** filtra.
- **`visao-mensal/page.jsx`:** monta `itensDespesaPadraoDebito` (`id`, `descricao`, `categoria`, `valorPadrao`, e quando consolidado `valor`/`data`/`contaId` vindos da transação — `contaId` pré-preenche a conta no formulário ao editar), na mesma composição que já monta `itensReceitaPadrao`.
- **`visao-mensal-client.jsx`:** `BlocoPorDia` do débito passa a renderizar a lista **antes** dos grupos por dia, com rótulo de seção `Despesas padrão`, seguida do divisor tracejado. `LinhaEstimado` deixa de ser usada no débito (continua no crédito, sem mudança). Cada linha: botão-ícone `Circle`/`CheckCircle2` (estado **e** gatilho), descrição, data (só quando pago com lançamento), valor — item pago inteiro em `text-muted-foreground`, pendente na cor normal. Em mês encerrado, pendente exibe `não registrado` no lugar do valor.
- **Formulário inline:** valor (`CampoValor`), data, conta corrente (`Select` só de `CONTA_CORRENTE`) e categoria (`Select` pré-preenchido pelo item). Ações `Cancelar`/`Consolidar`; quando o item já está resolvido, o primário vira `Salvar` e aparece à esquerda **`Apagar lançamento`** (ou **`Desfazer`**, quando resolvido por R$ 0 — não há lançamento a apagar). O rótulo é explícito de propósito: um "Apagar" solo se leria como apagar o item padrão, que é global.
- **Confirmações (`window.confirm`):** antes de apagar o lançamento, e antes de salvar com R$ 0 um item que tinha lançamento — este é uma exclusão de transação disparada por edição de valor, destrutiva demais pra acontecer em silêncio.
- Despesa padrão no **crédito** não ganha nada disso; o bloco de crédito fica idêntico.

*(Checkpoint: critérios de aceite da seção 3.9 — spec-01 §6. QA de interface obrigatório, cobrindo: consolidar um item e ver o lançamento sair do agrupamento por dia mas aparecer em /transações; editar o valor consolidado; apagar o lançamento e ver o item voltar a pendente; apagar o mesmo lançamento por /transações e confirmar o mesmo efeito; consolidar por R$ 0 e confirmar que nenhuma transação foi criada; data fora do mês rejeitada; e um mês encerrado exibindo "não registrado" sem somar ao total.)*

## M19 — Lançamento: persistência de Tipo/Conta/Data após salvar ✅

**Task 80. Formulário de lançamento mantém Tipo, Conta e Data ao salvar**
✅ **Concluída** — commit `08ff96c`
Reduz a repetição ao lançar várias transações seguidas com a mesma conta/data (ex.: várias compras no mesmo cartão, no mesmo dia). Requisitos item 2 (revisado), Design §8.1 (revisado).

- **`lancamento-client.jsx`:** `handleSubmit`, ao concluir com sucesso, deixa de resetar pra `FORM_INICIAL` fixo — passa a resetar pro padrão preservando `tipo`, `contaId` e `dataCompra` do estado atual (os demais campos, incluindo checkboxes de investimento/parcelado/recorrente e seus campos dependentes, voltam ao padrão).
- Nenhuma mudança de validação ou nas Server Actions — é só o valor inicial do próximo preenchimento.

*(Checkpoint: critério de aceite do item 2 — spec-01 §6. QA de interface: salvar um lançamento e confirmar que Tipo/Conta/Data continuam preenchidos, e que valor/categoria/descrição/checkboxes voltam ao padrão.)*

## M20 — Correção: agrupamento por dia herdava horário de lançamento antigo ✅

**Task 81. `agruparPorDia` deriva o dia exibido da chave, não da data bruta de uma transação**
✅ **Concluída** — commit `0da0777`
Bug reportado pelo usuário — investigado, causa raiz confirmada por reprodução controlada, corrigido e revalidado antes desta task. Design §1 revisado (nova subseção logo após "Fuso do servidor").

- **Causa:** `agruparPorDia` (`lib/consolidacao.js`, usada por Entradas/Débito/Crédito) agrupa por `dataCompra.toISOString().slice(0,10)` (chave estável), mas exibe `dia: transacao.dataCompra` da **primeira** transação (por `dataCompra` crescente) que cria o grupo. Lançamentos gravados **antes** da Task 74 continuam em meia-noite UTC literal (`T00:00:00.000Z`) — sempre ordenam antes de um lançamento novo e correto do mesmo dia (`T03:00:00.000Z`) — e, exibida em `toLocaleDateString("pt-BR")` no fuso de São Paulo, meia-noite UTC literal volta um dia. O cabeçalho do grupo inteiro herda essa data errada, mesmo pra transações do grupo gravadas certinho. Reproduzido consultando os dados reais de produção (só leitura, credenciais rotacionadas logo em seguida).
- **Correção:** `agruparPorDia` reconstrói o `dia` exibido a partir da própria chave (`"YYYY-MM-DD"` → `new Date(ano, mes-1, dia)`, construção local, mesmo padrão de `paraData`) em vez de reaproveitar a data bruta de uma transação do grupo. Nenhuma mudança na chave de agrupamento em si, em `mesReferencia`/`anoReferencia`, ou em qualquer Server Action.
- Sem migração de dados — os valores antigos (`T00:00:00.000Z`) continuam gravados como estão; a correção torna a **exibição agrupada** robusta a essa mistura, sem depender de corrigir cada linha antiga.

*(Checkpoint: reprodução controlada — replicação de `agruparPorDia` rodada contra os dados reais de produção (mês/ano do caso relatado), confirmando o cabeçalho errado antes da correção e o cabeçalho correto depois, com o mesmo conjunto de dados. Suite de testes completa. QA de interface leve — criar dois lançamentos de crédito no mesmo dia com horários UTC distintos (simulando a mistura antigo/novo) e confirmar que o cabeçalho do dia exibe a data correta.)*

---

## M21 — Acompanhamento de fatura por cartão na Visão mensal ✅

Duas tasks entregando a funcionalidade descrita em Requisitos 3.1 (revisado) e Design §8.3.7/§8.3.16, validadas com o usuário numa entrevista de requisitos + mock em HTML interativo (duas rodadas: mecanismo de alternância, depois o card por seção) antes de qualquer código. Ordem de dependência: o container visual (card por seção) primeiro, a funcionalidade nova (alternância por cartão) depois — a Task 83 já assume que "Saídas no crédito" é um card.

**Task 82. Cada seção da Visão mensal vira um card independente**
✅ **Concluída** — commit `bd0ef78`
Puramente visual — **sem mudança de comportamento, dado ou lógica**. Design §8.3.7 revisado.

- **`visao-mensal-client.jsx`:** o container `<div className="flex flex-col divide-y divide-border mt-8">` que hoje envolve os quatro blocos (`BlocoPorDia`×3 + `BlocoInvestimentos`) é substituído por `<div className="flex flex-col gap-6 mt-8">` (mesmo `gap-6` já usado no grid do resumo, seção 8.3.2). Cada bloco (`BlocoPorDia`, `BlocoInvestimentos`) passa a renderizar sua própria `<section>` como um `Card` do shadcn/ui (`components/ui/card.jsx`, já usado no resumo) em vez do `<section className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0">` atual — cabeçalho (`CabecalhoBloco`) e corpo continuam com a mesma estrutura interna, só a casca visual muda (borda + `rounded-lg` + padding do `Card`/`CardContent`, no lugar do `divide-y`/`py-6`).
- **Sem mudança em:** `CabecalhoBloco`, `ListaReceitaPadrao`, `ListaDespesaPadrao`, `DetalheDiario`, `LinhaEstimado`, nenhuma Server Action, nenhuma query. É troca de wrapper, não de conteúdo.

*(Checkpoint: critério de aceite revisado da Visão mensal — spec-01 §6 (novo bullet "cada bloco é um card independente"). QA de interface: confirmar visualmente os quatro blocos como cards distintos (borda + espaçamento entre eles, sem `divide-y`), expandir/recolher cada um, e conferir que nenhum dado/total mudou — é regressão pura de layout.)*

---

**Task 83. Alternância "Por dia" / "Por cartão" no bloco Saídas no crédito**
✅ **Concluída** — commit `e71445c`
A funcionalidade em si: apoiar a conferência manual dos lançamentos do app contra a fatura do banco. Design §8.3.16 (que descreve cada elemento fielmente ao mock validado com o usuário).

- **`visao-mensal-client.jsx`:** o corpo do bloco "Saídas no crédito" ganha duas abas construídas à mão ("Por dia" / "Por cartão", sem nova dependência — Design §8.3.16), estado local (`useState`) controlando qual vista está ativa, default "Por dia". A vista "Por dia" é o `DetalheDiario` já existente, sem mudança. A vista "Por cartão" é um componente novo (`ListaPorCartao` ou nome equivalente) que reagrupa as mesmas `saidasCredito` já recebidas via prop — **sem nova busca** — por `transacao.conta.id`/`conta.nome`, omitindo cartões sem lançamento no mês. Cada subgrupo: cabeçalho com ícone `CreditCard` (`text-muted-foreground`, não a cor de destaque do bloco) + nome do cartão + total do subgrupo em destaque; lista de lançamentos (descrição, `DD/MM`, valor) em ordem crescente por `dataCompra`, sem agrupar por dia; divisor tracejado entre subgrupos consecutivos.
- **`LinhaEstimado` ("Estimado restante"):** permanece fora da área que alterna, ao final do bloco, idêntica nas duas vistas — não reagrupada por cartão.
- **Sem mudança em:** `buscarSaidasCredito` (já traz `conta` via `include`), `comporMes`, nenhuma Server Action, nenhum schema.

*(Checkpoint: critério de aceite da seção 3.1 revisada — spec-01 §6. QA de interface: alternar entre as duas abas e conferir que os totais por cartão somam o total do bloco; um cartão sem lançamento no mês não aparece na vista "Por cartão"; a ordem cronológica dentro de um subgrupo; e que "Estimado restante" não muda ao trocar de aba.)*

---

**Task 84. Tag de parcela nas duas visões do bloco Saídas no crédito**
✅ **Concluída** — commit `dd6d2e2`
Mock em HTML interativo validado com o usuário antes da implementação. Design §8.3.4 e §8.3.16 revisados.

- **Visão "Por dia":** `visao-mensal-client.jsx` passa a fornecer `renderTag` no `BlocoPorDia` de Saídas no crédito (hoje só Entradas usa esse prop, pra `TagResgate`) — retorna a mesma tag pill de `/transacoes` ("X de Y") quando `transacao.numeroParcela` existe, senão `null`. Nenhuma mudança em `DetalheDiario`.
- **Visão "Por cartão":** cada linha de `ListaPorCartao` (Task 83) ganha a mesma tag, ao lado da descrição, com a mesma condição (`numeroParcela` existe).
- Reaproveita o componente/estilo de tag já existente (`BadgeTransacao` em `transacoes-client.jsx`, ou uma cópia local idêntica caso não seja exportável de lá) — sem inventar um novo visual.

*(Checkpoint: critério de aceite revisado da Visão mensal — spec-01 §6. QA de interface: um lançamento parcelado exibe a tag "X de Y" no popover/sheet do dia e, ao trocar pra visão "Por cartão", a mesma tag aparece na linha correspondente; um lançamento não-parcelado não exibe tag em nenhuma das duas visões.)*

---

## M22 — Redução de fricção no lançamento de transações ✅

Três tasks resolvendo Requisitos §3 itens 2, 6, 8 e 11 (revisados) e Design §8.2.4, validadas com o usuário numa entrevista de requisitos + mock em HTML interativo (várias rodadas — mecanismo de alternância de Tipo/Meio, posição do stepper de parcelas, Tipo Investimento) antes de qualquer código. Motivação: o uso mais comum não é um lançamento isolado, é uma sequência de vários lançamentos de crédito em conjunto, olhando a fatura do cartão — cada clique evitável pesa multiplicado pela sequência. Ordem: reorganização geral primeiro (86 e 87 partem do formulário já reorganizado); Investimento e remoção de Recorrência depois, cada uma isolada por tocarem áreas de risco diferentes (schema, em Recorrência).

**Task 85. Reorganização geral do formulário de lançamento**
✅ **Concluída** — commit `5e22765`
Puramente o formulário em si — sem tocar em Investimento (Task 86) nem em Recorrência (Task 87), que continuam exatamente como estão até suas próprias tasks. Design §8.2.4 (que descreve cada elemento fielmente ao mock validado com o usuário).

- **Tipo e Meio viram toggles de um clique** (`lancamento-client.jsx`), substituindo o `Select` de Tipo e introduzindo Meio como campo novo — mesmo padrão de segmented control já usado nesta sessão (crédito/débito da despesa padrão, Tarefa 77). Meio esconde a opção Crédito e força Débito quando Tipo = Entrada (regra de negócio já vigente — "só existe entrada no débito" — hoje só implícita, sem nenhum feedback visual quando violada).
- **Conta e Categoria viram chips** de um clique, substituindo os dois `Select`. Conta continua filtrada pelo Meio (equivalente ao filtro por tipo de conta já existente); trocar o Meio pré-seleciona o primeiro chip visível.
- **Categoria passa a persistir** entre lançamentos — entra no reset seletivo já existente da Task 80 (Tipo/Conta/Data), que passa a incluir Categoria também.
- **Valor e Parcelas se fundem num único campo:** o checkbox "Parcelado" e os campos separados "Nº de parcelas"/"Valor da parcela" saem. Nasce um stepper de parcelas (`−`/`+`) embutido dentro do próprio campo Valor (canto direito, via `position: relative`/`absolute`), visível só quando Meio = Crédito, começando em 1. `parcelas > 1`: rótulo do campo vira "Valor da parcela", nasce uma legenda abaixo do campo com o total calculado em tempo real (`Nx de R$ X = R$ Y`), força Tipo = Saída, e trava (desabilita, via `pointer-events: none` + opacidade reduzida) o toggle de Tipo enquanto ativo. **Nenhuma mudança** em `criarTransacaoParcelada` nem no algoritmo de `gerarParcelas` (Design §5.1) — só a decisão "isso é parcelado" migra do estado do checkbox pro estado do stepper (`parcelas > 1` no lugar de `form.parcelado`).
- **Data ganha navegação rápida:** botões `‹`/`›` (dia anterior/seguinte) flanqueando o `<input type="date">`, mesmo padrão visual do seletor de período da Visão mensal (sem reaproveitar o componente em si, só o padrão visual — contextos diferentes).
- **Ordem dos campos:** Tipo → Meio → Conta → Categoria → Valor (+ parcelas) → Descrição → Data → "Lançar" (Categoria muda de posição — hoje vem depois de Valor).
- **Foco automático:** após salvar com sucesso, o foco do teclado volta pro campo Valor (hoje fica parado no botão "Lançar").
- **Sem menu avançado:** nenhuma opção fica escondida atrás de um accordion/"Mais opções" — tudo permanece visível no fluxo do formulário (o bloco de Parcelado/Recorrente/Investimento que hoje existe dentro de um `<div className="rounded-md border p-4">` condicional sai dessa estrutura).
- **Sem mudança em:** schema, Server Actions (além do já citado não-uso do parâmetro de recorrência, que sai só na Task 87), `/transacoes`, `/visao-mensal`.

*(Checkpoint: critério de aceite revisado do item 2 — spec-01 §6. QA de interface: alternar Tipo/Meio/Conta/Categoria só de clique; lançar uma saída simples e confirmar reset seletivo (Valor/Descrição limpos, Tipo/Conta/Categoria/Data mantidos) e foco de volta no Valor; lançar uma compra parcelada (parcelas > 1) e confirmar o total calculado, o Tipo travado em Saída, e que `criarTransacaoParcelada` recebe os valores certos; navegar a Data pelos botões ‹ ›.)*

---

**Task 86. Tipo "Investimento" substitui o checkbox "É investimento"**
✅ **Concluída** — commit `5395a62`
Puramente de apresentação — **sem mudança de schema** (decisão do usuário: manter `TipoTransacao` como `ENTRADA | SAIDA`, gravando aporte exatamente como já é gravado hoje). Parte do formulário já reorganizado pela Task 85. Design §8.2.4.

- **Tipo ganha uma terceira opção, "Investimento"** (ícone `PiggyBank`, mesmo do bloco Investimentos da Visão mensal), ao lado de Entrada/Saída no toggle. Selecioná-la: força Meio = Débito e esconde a opção Crédito (mesma mecânica já usada pra Entrada na Task 85); nasce um campo novo, **"Conta de destino"**, logo abaixo de Conta, com os mesmos chips que hoje ficam sob o checkbox "É investimento" — sempre visíveis nesse contexto, não atrás de mais uma marcação. O rótulo do campo "Conta" vira **"Conta de origem"** enquanto Tipo = Investimento (volta a "Conta" nos outros dois Tipos).
- **Mapeamento interno:** Tipo = Investimento no formulário → `criarTransacao({ tipo: "SAIDA", ehInvestimento: true, contaId: <conta de origem>, contaInvestimentoId: <conta de destino>, ... })` — idêntico ao que o checkbox já produzia. Nenhuma Server Action muda de assinatura.
- **Checkbox "É investimento" e seu campo condicional saem** do formulário — junto com o `marcarInvestimento`/estado `ehInvestimento` do form local (a informação agora vem do Tipo escolhido, não de uma marcação à parte).
- **Resgate não ganha nada dedicado.** Fica sem superfície de uso — `ehInvestimento`/`contaInvestimentoId` numa transação `ENTRADA` continuam existindo no schema (usados pelo lado do aporte, não removíveis), mas a tela de lançamento não oferece mais essa marcação pra entrada. A tag "Resgate de investimento" (Visão mensal, bloco Entradas) só volta a aparecer pra lançamentos antigos que já tinham essa marcação — comportamento aceito explicitamente pelo usuário.

*(Checkpoint: critério de aceite revisado do item 6 — spec-01 §6. QA de interface: escolher Tipo = Investimento, confirmar que "Conta"/"Conta de investimento" viram "Conta de origem"/"Conta de destino", lançar um aporte e confirmar no banco que gravou `tipo: SAIDA, ehInvestimento: true` com as duas contas corretas — idêntico ao que o checkbox antigo gravava; confirmar que uma Entrada comum não tem mais nenhuma opção de conta de investimento.)*

---

**Task 87. Remoção completa de Recorrência**
✅ **Concluída** — commit `4bd9ebe`
A mais arriscada das três — schema, backend e telas. Sem substituto imediato (Requisitos §3, item 11, revisado). Design §5.2 e §8.2.4.

- **Schema/migration:** remove `Transacao.numeroOcorrencia`, `totalOcorrencias`, `recorrenciaId` (+ `@@index([recorrenciaId])`) via `ALTER TABLE ... DROP COLUMN`. Confirmado com o usuário: sem recorrência no débito em produção (nada a preservar ali); no crédito, existem séries já lançadas, mas a única funcionalidade vinculada às três colunas é a tag "X de Y ↻" em `/transacoes` (Design §12.1) — o usuário aceita explicitamente perdê-la. As transações em si (valor, descrição, categoria, data, conta) **não são apagadas**, só a marcação de série.
- **`lib/recorrencia.js`** — arquivo inteiro removido (`gerarOcorrenciasRecorrencia`, `proximaDataMensal`; `ultimoDiaDoMes` continua em `lib/parcelamento.js`, usada só por ele).
- **`lib/actions/transacoes.js`:** `criarTransacaoRecorrente` removida por completo. `grupoDaTransacao` perde o ramo `recorrenciaId` (só considera `parcelamentoId` daqui em diante). `editarTransacao`/`apagarTransacao` simplificam — `propagarParaRestantes` só se aplica a parcelamento.
- **`lancamento-client.jsx`:** checkbox "Recorrente" e campo "Quantidade de meses" saem (já não apareciam mais no crédito desde a revisão intermediária do mock desta sessão — agora saem também do débito, e o código é removido, não só escondido).
- **`transacoes-client.jsx`:** remove a tag "X de Y ↻" (`t.numeroOcorrencia`), o texto "Ocorrência X de Y de uma entrada/saída recorrente..." no modal de edição, e o checkbox "Aplicar às ocorrências restantes" (`ehRecorrencia`) — só a variante de parcela desse texto/checkbox continua.
- **Testes:** `lib/recorrencia.test.js` removido junto com o arquivo que testa.

*(Checkpoint: critério de aceite revisado do item 11 (removido) — spec-01 §6. Migration aplicada e `npx prisma migrate status` confirmando sincronia; suite de testes completa (sem `lib/recorrencia.test.js`); QA de interface: `/lancamento` não oferece mais "Recorrente" em nenhum meio; `/transacoes` não exibe mais a tag "X de Y ↻" nem o texto/checkbox de propagação de recorrência, inclusive numa transação antiga que já era parte de uma série (a tag simplesmente não aparece mais, a transação continua editável/visível normalmente).)*

---

## M23 — Widgets nativos coerentes com o tema escuro ✅

**Task 88. `color-scheme: dark` no `:root`**
✅ **Concluída** — commit `9672ad0`
Fecha uma lacuna do M15: os tokens definem o tema para o *app*, mas nunca informaram o *navegador*, que é quem desenha o interior dos widgets nativos. Design §16.1.

- **`app/globals.css`:** adiciona `color-scheme: dark;` ao bloco `:root`.
- **`lancamento-client.jsx`:** remove o `[color-scheme:dark]` escopado no `<input type="date">` do campo Data, que vira redundante.
- **Efeito medido:** o ícone de calendário dos `<input type="date">` de `/projecao`, `/visao-mensal` e `/transacoes` sai de brilho 48 (sobre fundo 36 — invisível na prática) para 255. O popup do calendário desses campos deixa de abrir branco no meio da aplicação escura. Scrollbars e o preenchimento automático do Chrome no login passam a acompanhar o tema.
- **Sem mudança de comportamento:** `color-scheme` não sobrepõe cor definida pelo autor. Nenhum componente, token ou classe muda além do citado acima.

*(Checkpoint: requisito de tema — spec-01 §4, complementando o M15. QA de interface: comparar o brilho do ícone nos date inputs antes/depois por asserção, não por inspeção visual; confirmar por asserção que `body`, superfície de card, fundo/borda de `Input` e cor de texto permanecem idênticos — a mudança não pode vazar para superfície estilizada pelo app.)*

---

## M24 — Correção: toggle de Tipo estourava a largura no mobile ✅

**Task 89. `ToggleSegmentado` que não vaza com três opções**
✅ **Concluída** — commit `83dad93`
Regressão introduzida pela Task 86, que acrescentou a terceira opção ("Investimento") ao toggle de Tipo sem revisar o comportamento em telas estreitas. Design §8.2.4.

- **Causa raiz:** os botões são itens flex com `flex-1`, mas `min-width` continua no default `auto` — que impede um item flex de encolher abaixo da largura do próprio conteúdo. Com três rótulos, o grupo passava a exigir mais largura do que a coluna tinha e transbordava à direita. Medido: a 320px o container tem 206px e os botões exigiam 274px; **o vazamento começava já em 390px** (4px), ou seja, atingia celulares atuais, não só telas pequenas.
- **Correção estrutural:** `min-w-0` nos botões, que devolve ao flex a permissão de encolher, e rótulo dentro de um `<span className="truncate">`, para degradar com reticências em vez de vazar caso o espaço ainda falte.
- **Ícone só a partir de `sm:`, apenas no toggle de Tipo:** medido que **o ícone é o que não cabe, não a fonte** — com ele, "Investimento" trunca em toda largura de celular testada (320/360/375/390), mesmo reduzindo a fonte a 11px; sem ele, cabe inteiro a 12px a partir de 360px. O rótulo carrega o significado sozinho; o ícone permanece onde há espaço. A supressão é **opt-in** (prop `ocultarIconeNoMobile`) porque `ToggleSegmentado` é compartilhado: o toggle de **Meio** tem só dois rótulos curtos, cabe com ícone inclusive a 320px, e **mantém os ícones em toda largura**.
- **Fonte do toggle para `text-xs`** (12px), aplicada aos dois toggles do formulário (Tipo e Meio) por serem o mesmo componente — mantém a consistência visual entre eles e dá folga para as métricas de fonte de aparelhos reais, diferentes das do ambiente de teste.
- **Limite conhecido e aceito:** a 320px (iPhone SE de 1ª geração) "Investimento" ainda trunca com reticências. O layout permanece íntegro e sem rolagem horizontal — apenas o rótulo aparece cortado. Resolver também esse caso exigiria encurtar o rótulo, decisão de conteúdo que não cabe a esta correção.

*(Checkpoint: QA de interface por asserção em 320/360/375/390/412/1100px — o último botão não pode ultrapassar a borda direita do container, a página não pode ganhar rolagem horizontal, e de 360px para cima nenhum rótulo pode truncar; confirmar que o ícone do Tipo reaparece a partir de `sm:` e que o toggle de Meio mantém o ícone e não trunca em nenhuma largura.)*

---

## M25 — Categorias gerenciáveis pelo usuário ✅

Substitui o `enum Categoria` por uma tabela com CRUD próprio. Requisitos item 4 revisado e §3.10; Design §18.

O marco segue **expandir → migrar → contrair** (Design §18.2): a coluna antiga só é removida na última task, depois que todo o código já usa a nova. Cada task é deployável de forma independente — importante porque o `build` roda `prisma migrate deploy` antes de a nova versão entrar no ar, e uma remoção precoce deixaria produção com código antigo sobre schema novo.

**Task 90. Modelo `Categoria`, seed e backfill (expandir)**
✅ **Concluída** — commit `a646422`
Puramente aditivo — nenhuma tela muda, o enum continua sendo a fonte da verdade. Design §18.1 e §18.2.

- Cria o model `Categoria` (`nome` único, `cor`, `ativa`, `criadoEm`) e os tokens `--categoria-<slug>` da paleta (Design §18.4) em `globals.css` e `tailwind.config.js`.
- Migration semeia as **sete categorias atuais** com os nomes já usados em `CATEGORIA_LABELS` e na ordem do enum (Mercado, Lazer, Saúde, Transporte, Moradia, Salário, Outros), atribuindo uma cor da paleta a cada uma.
- Adiciona `categoriaId` **anulável** em `Transacao` e `ValorPadrao`, com índice, e faz o **backfill** por correspondência com o enum.
- A coluna `categoria` e o `enum Categoria` **permanecem intactos**.

*(Checkpoint: sem QA de interface — nenhuma tela muda. `npx prisma migrate status` sincronizado; verificar por consulta que **nenhuma** `Transacao` ficou com `categoriaId` nulo e que a contagem por categoria antes e depois bate exatamente, categoria a categoria — é a prova de que o histórico foi preservado.)*

---

**Task 91. Tela `/categorias` (CRUD)**
✅ **Concluída** — commit `302f567`
Requisitos §3.10; Design §18.3 e §18.5.

- Rota `/categorias` e entrada na navegação junto de Contas e Valores padrão (Design §8.1).
- Server Actions em `lib/actions/categorias.js`: criar, editar (nome e cor), alternar `ativa`, excluir. `revalidatePath` para `/categorias`, `/lancamento`, `/transacoes`, `/visao-mensal` e `/valores-padrao`.
- Nome único validado na action, com mensagem clara no conflito.
- Exclusão **bloqueada** quando houver `Transacao` ou `ValorPadrao` referenciando a categoria; a mensagem informa **quantos** lançamentos impedem e sugere desativar.
- Inativas aparecem na listagem visualmente distintas, não escondidas.
- Seletor de cor pela paleta fixa (Design §18.4) — sem input de cor livre.

*(Checkpoint: critério de aceite do item 4 revisado. QA de interface: criar, renomear, trocar cor, desativar e reativar; tentar criar nome duplicado e conferir a mensagem; tentar excluir uma categoria em uso e confirmar o bloqueio com a contagem correta; excluir uma categoria sem uso e confirmar a remoção no banco.)*

---

**Task 92. Telas passam a usar `categoriaId` (migrar)**
✅ **Concluída** — commit `9884b77`
O núcleo do marco. Design §18.3.

- `/lancamento`: chips de categoria vêm da tabela, filtrando `ativa = true`; grava `categoriaId`.
- `/transacoes`: coluna e filtro passam a usar a categoria relacionada, **sem** filtrar por `ativa` (histórico precisa continuar consultável). No modal de edição, a categoria atual da transação continua selecionável mesmo se inativa (Design §18.3).
- `/visao-mensal` e `detalhe-diario.jsx`: exibem a categoria relacionada.
- `/valores-padrao` e a consolidação de despesa padrão: passam a usar `categoriaId`, filtrando `ativa` nos formulários.
- Server Actions validam contra a tabela; `CATEGORIA_LABELS` e a lista `CATEGORIAS_VALIDAS` duplicada em `lib/actions/transacoes.js` são removidas.
- Escrita passa a preencher **as duas** colunas enquanto a antiga existir, para não quebrar um eventual rollback desta task.

*(Checkpoint: QA de interface cobrindo as quatro telas — lançar uma transação e conferir no banco `categoriaId` correto; filtrar por categoria em `/transacoes`; confirmar que categoria inativa **não** aparece no formulário de lançamento mas **continua** aparecendo na coluna e no filtro do histórico; editar uma transação de categoria inativa sem trocar a categoria e confirmar que salva sem erro.)*

---

**Task 93. Cor da categoria nas listagens**
✅ **Concluída** — commit `3495944`
Design §18.4.

- Marcador de cor ao lado do nome da categoria na coluna de `/transacoes`, no detalhe diário da Visão mensal e nos chips de `/lancamento`.
- O nome acompanha sempre o marcador — cor nunca é a única portadora de informação (mesmo princípio do §16.2).

*(Checkpoint: QA de interface: confirmar por asserção de cor computada que o marcador reflete a cor da categoria e que trocar a cor em `/categorias` se propaga para as listagens — validando de passagem o `revalidatePath` da Task 91.)*

---

**Task 94. Remoção do enum (contrair)**
✅ **Concluída** — commit `b6058be`
Só depois que as Tasks 92 e 93 estiverem em produção e verificadas. Design §18.2.

- `categoriaId` vira **obrigatório** em `Transacao` (segue anulável em `ValorPadrao`, espelhando a regra atual: obrigatória quando `tipo = SAIDA`, nula quando `ENTRADA`).
- Remove a coluna `categoria` de `Transacao` e `ValorPadrao` e o `enum Categoria` do schema.
- Remove a escrita dupla introduzida na Task 92.

*(Checkpoint: antes de aplicar, confirmar por consulta que nenhuma linha tem `categoriaId` nulo onde ele passará a ser obrigatório — a migration falharia no meio do deploy. `npx prisma migrate status` sincronizado; suite completa; QA de interface rápido nas quatro telas confirmando que nada regrediu.)*

---

## M26 — Instalação como app na tela inicial (PWA instalável) ✅

Resolve o requisito de instalabilidade da spec-01 §4; Design §19. Escopo restrito ao app instalável: **sem service worker, sem offline, sem push** (decisões do usuário registradas nos Requisitos).

Alvo é **iPhone**, por Safari e por Chrome — que no iOS roda sobre WebKit e herda o mesmo comportamento. Isso descarta de saída o prompt automático de instalação (`beforeinstallprompt` é de Chromium e nunca dispara no iOS): instalar é sempre manual, pelo menu Compartilhar.

**Task 95. Manifest, ícones e liberação no middleware**
✅ **Concluída** — commit `b18f39d`
As três coisas numa task só porque, separadas, produziriam um estado quebrado: manifest sem ícone não instala, e qualquer um dos dois bloqueado pelo middleware falha em silêncio. Design §19.1–19.3.

- **Ícones**, gerados a partir de uma fonte única: `apple-touch-icon` 180×180 **opaco** (iOS compõe fundo branco sob transparência, o que num tema escuro criaria moldura branca), mais 192 e 512 para o manifest.
- **`app/manifest.js`** com `name`, `short_name`, `start_url`, `display: "standalone"`, `background_color`/`theme_color` vindos dos tokens do tema (§16.1) e os ícones acima.
- **Meta tags do iOS** no `layout.jsx`: `apple-touch-icon` (o que o iPhone de fato lê — ele **ignora** os `icons` do manifest), `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` e `theme-color`. Mantidas junto com o `display` do manifest, não no lugar dele (Design §19.2).
- **`middleware.js`** libera `manifest.webmanifest` e os ícones. Sem isso o navegador recebe um redirecionamento para `/login` no lugar do manifest e a instalação falha sem mensagem alguma.
- **Renomeação do app**, que esta task não tem como evitar — o manifest precisa de `name` e `short_name`. Passa a ser **"Pode Comprá?"**, abreviado **"Pó Comprá?"** sob o ícone (spec-01 §4), no manifest e no `title` do `layout.jsx`. A funcionalidade de simulação perde o apelido `("Can I Buy It?")`, que só existia para ecoar o nome antigo do app — mantê-lo sugeriria que só aquela tela é o "Pode Comprá?". **Repositório e pacote não mudam:** renomear o repositório alteraria a URL do remote e a integração de deploy, risco desproporcional para um nome que ninguém vê.

*(Checkpoint: requisito de instalabilidade — spec-01 §4. QA por asserção: `/manifest.webmanifest` responde 200 com `Content-Type` de manifest e **não** 3xx para o login, tanto autenticado quanto **deslogado**; o JSON traz os campos obrigatórios; cada ícone declarado responde 200, tem as dimensões prometidas e o apple-touch-icon é opaco — verificar o canal alfa, não confiar no arquivo estar certo; as meta tags do iOS aparecem no HTML servido.)*

---

**Task 96. Área segura em modo standalone**
✅ **Concluída** — commit `e81f13a`
Só se manifesta depois de instalado, quando o app passa a ocupar a tela inteira e a moldura do navegador deixa de reservar espaço para a barra de status e o indicador de home. Design §19.4.

- `viewport-fit=cover` no viewport.
- `env(safe-area-inset-top)` no cabeçalho mobile e `env(safe-area-inset-bottom)` na barra de navegação inferior (§15.3) — os dois elementos `fixed` que hoje encostariam nas bordas do sistema.
- Sem tratamento, a barra inferior fica sob o indicador de home, que é exatamente onde estão os alvos de toque mais usados ("Nova", "Dados", "Ajustes").

*(Checkpoint: QA por asserção simulando o recorte — aplicar valores de `safe-area-inset` e confirmar que o preenchimento dos dois elementos fixos responde, e que sem eles nada regride no navegador comum, onde os insets valem zero. A conferência final do recorte real fica no iPhone do usuário, ver Design §19.5.)*

---

## M27 — Estorno no crédito ✅

Resolve Requisitos §3.11 (novo), §3.1 revisado (bloco Entradas só no débito; valores negativos), §3.3 revisado (indicador de estorno) e §3.5 revisado (estorno não devolve teto). Design §6, §8.2.4, §8.3.2, §8.3.16, §8.3.17 (novo), §12.1, §13.3, §13.4.

**Sem migration e sem mudança de Server Action.** Um estorno é uma `Transacao` de `tipo: ENTRADA` com `contaId` de um cartão — já representável, e `criarTransacao` já aceita a combinação (Design §8.2.4). O marco é regra de composição + apresentação.

**A ordem das tasks importa.** A tela de Lançamento vem **por último**, de propósito: até ela, não há como criar um estorno pela interface, então cada task intermediária entrega uma camada correta sem expor um estado meio-pronto ao usuário. As tasks 97-98 mexem só em funções puras/queries e não pedem QA de interface; as 99-103 pedem.

Decisões do usuário registradas antes da primeira task, todas validadas em mock: (1) estorno **não** devolve teto de despesa padrão no crédito; (2) agregado negativo sai em verde com sinal em **todos** os níveis; (3) tag "Estorno" só em `/transacoes`; (4) não existe estorno parcelado.

---

**Task 97. `comporMes`: estorno sai de Entradas e abate o crédito**
✅ **Concluída** — commit `0a457be`

Só `lib/projecao.js` e `lib/projecao.test.js` — função pura, nenhuma tela. Design §13.3.

- `ehEstorno(t)` local à função: `t.tipo === "ENTRADA" && t.conta.tipo === "CARTAO_CREDITO"`.
- `entradaReal` passa a excluir estornos.
- `comporCredito` ganha o termo `estornos`, subtraído **só** de `real` (e portanto de `total`). O `consumidor` continua bruto, então `estimado` não muda — é a decisão do usuário sobre o teto (Requisitos §3.5).
- `real` e `total` do crédito podem ficar negativos; nada é truncado em zero.
- Casos 25-32 de §13.4 adicionados a `lib/projecao.test.js`. O caso 29 (`disponivel` sobe exatamente o valor do estorno) é o que trava a contagem dupla, e o 27 (estimado inalterado) é o que trava a decisão do teto.

*(Checkpoint: `npm run lint` + `npm run test` + build. Sem Playwright — não há tela nova. A Projeção herda a regra sem tocar em `projecao/page.jsx`, já que consome `comporMes`.)*

---

**Task 98. Camada de dados: helper de sinal e queries dos dois blocos**
✅ **Concluída** — commit `60c4e53`

`lib/estorno.js` (novo), `lib/estorno.test.js` (novo) e `lib/consolidacao.js`. Design §6 e §8.3.17.

- `lib/estorno.js` com `ehEstorno(transacao)` e `valorComSinal(transacao)` — módulo sem `import { db }`, justamente pra poder ser importado por Client Component (ao contrário de `lib/consolidacao.js`).
- `buscarEntradas` ganha `conta: { tipo: "CONTA_CORRENTE" }` no `where`.
- `buscarSaidasCredito` perde o filtro `tipo: "SAIDA"`, passando a trazer estornos junto.
- `lib/estorno.test.js` cobrindo: saída em cartão → positivo; entrada em cartão → negativo; entrada em conta corrente → positivo (o caso que garante que o helper é seguro no bloco Entradas); transação sem `conta` carregada → não quebra.

*(Checkpoint: lint + test + build. Sem Playwright. Estado intermediário conhecido e aceito: a partir desta task o bloco de crédito já recebe estornos, mas ainda os soma como positivos — as tasks 99-100 resolvem, e nada disso é alcançável pelo usuário antes da 103.)*

---

**Task 99. Saídas no crédito, visão "Por dia": soma com sinal e verde no negativo**
✅ **Concluída** — commit `563459d`

`app/(protegido)/visao-mensal/visao-mensal-client.jsx` (`somarGrupo`) e `components/visao-mensal/detalhe-diario.jsx`. Design §8.3.17.

- `somarGrupo` passa a somar por `valorComSinal` — vale pros três blocos agrupados por dia, e é seguro nos outros dois porque só estorno é negativo.
- `ListaTransacoes` (dentro do popover/sheet): valor de cada linha por `valorComSinal`, e `text-entrada` quando negativo.
- Total do dia dentro do popover/sheet e `LinhaResumoDia` (linha fechada): mesma regra de cor.
- `formatarReais` já emite `-R$ …` — nenhum sinal montado à mão.

*(Checkpoint: QA de interface. Cenário com um dia de total positivo, um dia contendo estorno e um dia de total negativo. Asserções sobre `textContent()` dos totais e `getComputedStyle().color` das linhas — a cor é computável, não vai a screenshot. `:visible` desde a primeira tentativa: a tela tem popover desktop e sheet mobile simultâneos no DOM.)*

---

**Task 100. Saídas no crédito, visão "Por cartão": total líquido por cartão**
✅ **Concluída** — commit `0003c0e`

`ListaPorCartao`, em `visao-mensal-client.jsx`. Design §8.3.16 e §8.3.17.

- `totalCartao` soma por `valorComSinal`.
- Linha do estorno com valor negativo e `text-entrada`; posição cronológica e ausência de tag inalteradas.
- Cor do total do cartão pela mesma regra, quando negativo.

*(Checkpoint: QA de interface na aba "Por cartão", com dois cartões — um só com gastos, outro com gasto e estorno — confirmando por asserção que o total do segundo é o líquido, e que a soma dos dois bate com o `real` do cabeçalho do bloco.)*

---

**Task 101. Agregados negativos em verde no cabeçalho do bloco e no resumo**
✅ **Concluída** — commit `98543ed`

`CabecalhoBloco` e `CardResumo`, em `visao-mensal-client.jsx`. Design §8.3.17.

Fecha a regra "verde em todos os níveis" nos dois agregados que as tasks 99-100 não alcançam: o total no cabeçalho de um bloco e os cards Entradas/Saídas/Disponível do topo. Condição única `valor < 0 → text-entrada`, sem o componente precisar saber por que ficou negativo.

*(Checkpoint: QA de interface com um mês de crédito líquido negativo, assertando cor e texto no cabeçalho do bloco e no card de Saídas. O card Disponível já podia ser negativo antes desta task por outros motivos — verificar que ele passa a seguir a mesma regra é parte do escopo.)*

---

**Task 102. `/transacoes`: badge "Estorno"**
✅ **Concluída** — commit `ed16915`

`app/(protegido)/transacoes/transacoes-client.jsx`. Design §12.1.

- Badge "Estorno" ao lado da descrição quando `ehEstorno(t)`, no mesmo `BadgeTransacao` já usado por parcela e investimento.
- Coluna Valor **inalterada**: continua `+ R$ …` em `text-entrada`. Mudar o sinal aqui contradiria o tipo do registro — a composição da fatura é da Visão mensal.

*(Checkpoint: QA de interface filtrando a tabela pela descrição exclusiva do registro de QA antes de qualquer asserção — a tela mistura dados reais e de teste. Confirmar badge presente no estorno e ausente numa entrada em conta corrente.)*

---

**Task 103. Lançamento: Meio Crédito liberado para Entrada**
✅ **Concluída** — commit `eff2440`

`app/(protegido)/lancamento/lancamento-client.jsx`. Design §8.2.4. **Última do marco** — é ela que torna o estorno alcançável.

- O toggle de Meio passa a oferecer Crédito e Débito com Tipo = Entrada (hoje filtra pra Débito). Investimento continua forçando Débito.
- `selecionarTipo` deixa de embutir "Entrada ⇒ Débito"; Entrada preserva o Meio corrente e a lógica de pré-seleção de conta já existente cuida do resto.
- Stepper de parcelas ganha a condição `Tipo !== "ENTRADA"` além de `Meio === "CREDITO"`.
- Nenhuma Server Action muda de assinatura.

*(Checkpoint: QA de interface + **confirmação no banco**. Lançar um estorno pela tela e ler a linha via Prisma: `tipo: ENTRADA`, `contaId` do cartão, `ehInvestimento: false`, `parcelamentoId: null` e `mesReferencia`/`anoReferencia` batendo com o que `calcularFatura` daria pra aquela data e aquele cartão — incluindo um caso com data **posterior ao fechamento**, que deve cair na fatura seguinte. Depois, navegar até a Visão mensal do mês de referência e assertar o efeito ponta a ponta: bloco Entradas sem o estorno, crédito abatido, Disponível somando o valor uma vez só. Apagar as linhas de QA por `usuarioId` ao final.)*

---

## M28 — Percentual do disponível na Projeção ✅

Resolve Requisitos §3.12 (nova) e o bullet acrescentado em §3.6. Design §14.4 (nova) e §16.1 (tokens).

Sem migration, sem Server Action, sem mudança de leitura de dados: `comporMes` já devolve `entradas.total` e `disponivel` para os doze meses, e a Projeção já os recebe. O marco é uma função pura mais apresentação.

Régua e formato validados com o usuário via mock em HTML antes da primeira task, incluindo três decisões dele: rótulo **curto** (`31%`, sem complemento textual, em todos os viewports), **sem rótulo** quando as Entradas são zero, e percentual **acompanhando o valor simulado** quando há simulação ativa.

---

**Task 104. Funções puras de percentual e faixa**
✅ **Concluída** — commit `9e26be5`

`lib/disponivel.js` (novo) e `lib/disponivel.test.js` (novo). Sem UI, sem Playwright. Design §14.4.

- `percentualDoDisponivel(disponivel, entradas)` — devolve o percentual, ou **`null`** quando não há base (`!(entradas > 0)`, cobrindo zero, negativo, `null` e `NaN`). Null e não zero: zero é um percentual legítimo, e confundir os dois faria um mês sem renda parecer um mês sem folga.
- `faixaDoPercentual(percentual)` — `"otimo" | "bom" | "atencao" | "baixo" | "critico"`, limites inclusivos no piso.
- Testes cobrindo: cada uma das cinco faixas; os quatro limites exatos (40, 25, 10, 5) caindo na faixa superior; percentual negativo → `critico`; acima de 100% → `otimo`; e as quatro entradas sem base (`0`, negativa, `null`, `NaN`) devolvendo `null`.

*(Checkpoint: lint + test + build. Nenhuma tela consome as funções ainda — a Task 105 é que as liga.)*

---

**Task 105. Tokens da régua e rótulo no card da Projeção**
✅ **Concluída** — commit `0479ca9`

`app/globals.css`, `tailwind.config.js` e `app/(protegido)/projecao/projecao-client.jsx`. Design §14.4 e §16.1.

- Cinco tokens `--disponivel-otimo` … `--disponivel-critico` em `globals.css`, e o grupo `disponivel` correspondente em `tailwind.config.js`. Quatro reaproveitam hexadecimais já na paleta; só `--disponivel-critico` (`#F43F5E`) é valor novo.
- **Mapa literal de classe** no componente (`{ otimo: "text-disponivel-otimo", ... }`), nunca `text-disponivel-${faixa}` — o JIT do Tailwind descarta nome montado em runtime, mesma armadilha já registrada em `CLASSE_COR_CATEGORIA` (Design §18.4). Sem isso o rótulo sai sem cor, e só na build de produção.
- `DisponivelComDelta` passa a receber `entradas` e renderizar o rótulo: `text-xs`, `font-semibold` só nas faixas `otimo` e `critico`, alinhado pela linha de base do valor.
- Com simulação ativa, o percentual sai do `disponivelSimulado` e aparece **uma vez só**, ao fim da linha.
- Rótulo ausente quando `percentualDoDisponivel` devolve `null`.

*(Checkpoint: QA de interface. Cenário com meses cobrindo as cinco faixas, um mês de Entradas zeradas e um mês de Disponível negativo — asserção de `textContent()` e `getComputedStyle().color`/`fontWeight`, sem screenshot: cor e peso são computáveis. Verificar também com uma simulação ativa que existe **um** percentual na linha e que ele corresponde ao segundo valor. Como a régua depende de agregados do mês num banco sem isolamento por usuário, os valores padrão globais entram na conta — montar o cenário conferindo o número que a tela exibe, não o que o script criou isoladamente.)*

---

## Detalhamento de investimentos — M29 a M33

> **Estas cinco seções registram o escopo acordado na entrevista de 2026-08-25.** Os cinco
> marcos estão **concluídos**: cada um passou pelo ciclo normal — Requisitos, Design, tasks —
> antes do código, e as referências estão na seção de cada marco. O bloco abaixo permanece
> como registro das decisões que deram origem a eles.

**O modelo, em uma frase:** a conta de investimento deixa de ser um saco só e passa a
ter **saldo em conta** (dinheiro parado na corretora) e **saldo investido** (dentro de
ativos), com uma entidade nova — **Ativo** — representando cada posição.

**Quatro fluxos, dois deles novos:**

| Fluxo | De → Para | Existe hoje? |
|---|---|---|
| Aporte | Conta corrente → saldo em conta | Sim (transação) |
| Compra de ativo | Saldo em conta → saldo investido | **Novo** |
| Liquidação do ativo | Saldo investido → saldo em conta | **Novo** |
| Resgate | Saldo em conta → conta corrente | Existe, mas perdeu o vínculo com a conta na Task 86 |

**Decisões do usuário, tomadas na entrevista:**

- O que a área responde: quanto tenho hoje, quanto rendeu, histórico por conta e evolução no tempo — as quatro.
- Rendimento **calculado por indexador**, com as séries públicas do Banco Central. Três estratégias: **Pós-fixado** (%CDI, %Selic, CDI+, Selic+), **Pré-fixado** (% fixo a.a.) e **Inflação** (IPCA+).
- Liquidar um ativo e resgatar para a conta corrente são **duas operações separadas** — permite reinvestir sem passar pelo banco.
- Rendimento exibido **bruto e líquido lado a lado**.
- **Saldo em conta não rende** — dinheiro parado é dinheiro parado.
- **Resgate volta a ser vinculado** a uma conta de investimento (reabre a superfície removida na Task 86).
- Posições já existentes entram por **cadastro manual**, com data e valor de aquisição reais.
- Área nova no grupo **Dados**, com a navegação mobile passando a usar **ícones** nas abas.

**Atributos de um ativo de renda fixa** (definidos pelo usuário): Conta, Mercado (só "Renda
fixa" por ora), Estratégia, Produto (CDB, LCA, LCI, Tesouro Direto), Emissor, Indexador
(restrito pela estratégia), Taxa, Data de aquisição, Valor de aquisição, Vencimento.

---

### M29 — Modelo de investimentos: ativos e os dois saldos ✅

**Status:** ✅ **concluído.** Foi reaberto em 26/08/2026 para tasks de revisão (Task 115 em diante), também concluídas.

**Decisão que virou pivô (Task 125).** A primeira leitura do bug de data futura levou a filtrar o futuro na exibição, com ícone e popover de "agendados" no card. O usuário reverteu: *"aporte no futuro é simulação, não acho que caiba pra esse contexto"* — e travar na escrita ficou menor, sem UI nova e sem duas fontes de verdade sobre o mesmo número.

**Status original:** As nove tasks originais (106–114) estão concluídas e commitadas — Requisitos §3.13 e Design §20. O uso da tela revelou ajustes que pertencem a este marco, e não a um novo: são refinamentos do que o M29 entregou, não escopo novo. As tasks de revisão começam na **Task 115**.

Duas decisões vindas da revisão do schema, depois da primeira versão destas tasks: os **movimentos avulsos** entram no M29 (sem eles o saldo desencontra do extrato real em seis meses de Tesouro Direto), e **transferência entre corretoras não ganha operação própria** — quem precisar registra dois ajustes, um de cada lado.

Primeira fatia: o ativo passa a existir, os dois saldos aparecem, e as duas operações novas funcionam — **sem rendimento**. Enquanto vivo, um ativo vale o que custou.

**Ordem e uma amarração:** o usuário pediu a aba como primeiro passo. Uma aba apontando para uma rota inexistente daria 404, então a **Task 106 cria também a rota mínima** que ela aponta — só o título, sem conteúdo. É o menor acréscimo que evita entregar um link quebrado, e está explícito aqui para não parecer escopo esticado.

---

**Task 106. Navegação: quarta aba e rótulos por breakpoint**
✅ **Concluída** — commit `290eb93`

`components/navegacao/navegacao-principal.jsx`, `components/navegacao/abas-dados.jsx` e uma rota `/investimentos` mínima. Design §20.5, Requisitos §3.13.4.

- `GRUPO_DADOS` ganha o destino `/investimentos` e cada item passa a ter `label` (desktop) e `labelCurto` (mobile).
- Barra lateral do desktop inalterada em estrutura — só o sexto item, rotulado **"Investimentos"**.
- `AbasDados` passa a ícone + rótulo curto: **"Mês"**, "Transações", "Projeção", **"Investir"**.
- Rota `/investimentos` só com o título "Investimentos", para a aba não apontar para o vazio.

*(Checkpoint: QA de interface. A 390px, as quatro abas cabem sem transbordar e sem truncar rótulo — assertar `boundingBox()` das abas e `scrollWidth` do container, não screenshot. Confirmar que o item ativo acompanha a rota nos dois breakpoints, e que os outros cinco destinos seguem funcionando.)*

---

**Task 107. Schema: enums, o modelo Ativo e os movimentos**
✅ **Concluída** — commit `faafe7c`

`prisma/schema.prisma` e migration. Design §20.1. Sem UI.

- Enums `MercadoAtivo`, `EstrategiaAtivo`, `ProdutoAtivo`, `IndexadorAtivo`, `NaturezaMovimento` e `MotivoMovimento`.
- Modelo `Ativo`, com a relação `AtivosDaConta` em `Conta`.
- Modelo `LiquidacaoAtivo`: liquidação é **evento**, não coluna. Guarda `data`, `valorRecebido` e **`valorRemanescente`** — é este último que torna o rendimento calculável depois de um resgate parcial, e liquidação total é o caso em que ele é zero.
- Modelo `MovimentoInvestimento`, com `natureza` e `motivo` em campos separados e a relação `MovimentosDaConta`.
- Índices por `usuarioId`, `contaId` e `vencimento`.

As tabelas na mesma migration: nascem juntas, e separá-las deixaria a Task 108 sem metade da fórmula de saldo.

*(Emenda feita durante a implementação, com `Ativo` ainda vazia: a primeira versão guardava a liquidação como duas colunas anuláveis em `Ativo`, o que suportaria só liquidação total. Ao revisar como um resgate parcial se comporta numa corretora, ficou claro que o valor que segue rendendo é a base remanescente a partir da data do resgate — e sem esse campo o M30 não conseguiria corrigir uma posição parcialmente resgatada. Como a migration anterior já estava aplicada no banco de desenvolvimento, a correção entrou como uma segunda migration em vez de reescrever a primeira.)*

*(Checkpoint: lint + test + build; `npx prisma migrate status` sincronizado. Sem Playwright — não há tela. Nenhum dado existente é tocado: a tabela nasce vazia.)*

---

**Task 108. Cálculo de saldos e agrupamento**
✅ **Concluída** — commit `c9eeeb6`

`lib/investimentos.js` e `lib/investimentos.test.js`, ambos novos. Design §20.2. Sem UI.

- `saldoInvestido`, `saldoEmConta`, `patrimonio` e a função de agrupamento por chave (`estrategia` ou `mercado`), mais o percentual sobre o patrimônio.
- **Saldo investido é a soma da base atual de cada posição viva** — `valorRemanescente` do último evento de liquidação, ou `valorAquisicao` quando não houve nenhum. Não é mais "soma do valor de aquisição dos não liquidados": essa forma quebra depois de um resgate parcial.
- Uma posição está **viva** quando não tem liquidação alguma, ou quando a última tem remanescente maior que zero. Uma posição encerrada some da listagem (Requisitos §3.13.2).
- A fórmula do saldo em conta inclui os movimentos avulsos, somando os de natureza crédito e subtraindo os de débito.
- **A agregação roda no banco** (`groupBy`/`aggregate`), devolvendo uma linha por conta — não o histórico carregado na aplicação. É o ponto que responde à objeção de "consolidar toda a história a cada leitura" (Design §20.2).
- Testes cobrindo as duas sutilezas que a fórmula esconde: **a compra debita para sempre** (o somatório de aquisições inclui os já liquidados, senão o caixa reaparece na liquidação) e **vencido não liquidado continua investido** (a condição é `dataLiquidacao == null`, não o vencimento).
- Mais: conta sem ativo algum; liquidação com valor maior e menor que o de aquisição; grupos não somando 100% quando há dinheiro parado; e movimentos de crédito e débito alterando o saldo em conta nos dois sentidos.

*(Checkpoint: lint + test + build. Sem Playwright — função pura.)*

---

**Task 109. Rota `/investimentos`: resumo e disponível para investir**
✅ **Concluída** — commit `8169ab7`

`app/(protegido)/investimentos/`. Requisitos §3.13.3, Design §20.3.

- Server Component lendo contas, ativos e transações de investimento; `Decimal` convertido na fronteira.
- Card de resumo: linha única com divisor de 1px no desktop, **sempre** duas linhas sem divisor no mobile.
- Card "Disponível para investir": uma linha por conta, com saldo parado e os dois botões (ainda sem ação — as ações chegam nas Tasks 111 e 112).

*(Checkpoint: QA de interface nos dois breakpoints, assertando que o divisor existe só no desktop e que a quebra do mobile independe do tamanho dos números — testar com valor curto e com valor de 6 dígitos.)*

---

**Task 110. Detalhamento agrupado por estratégia ou mercado**
✅ **Concluída** — commit `0d308ee`

`investimentos-client.jsx`. Requisitos §3.13.3, Design §20.3.

- Alternância "Por estratégia" / "Por mercado", com **estratégia como padrão**.
- Cards de grupo recolhidos, com percentual e nome à esquerda e valor bruto à direita.
- Expandido: uma seção por conta com posição no grupo, e a tabela Produto / Vencimento / Taxa / Saldo bruto.
- Card **"Disponível em conta"** ao final, quando houver saldo parado: mesmo formato, sem controle de expandir. É ele que faz os percentuais fecharem 100% do patrimônio.
- Posição vencida com destaque e marcação "Vencido" (o botão Liquidar entra na Task 112).

*(Checkpoint: QA de interface. Cenário com duas contas dentro da mesma estratégia, para provar o sub-agrupamento; um ativo vencido, para o destaque; e conferir que **os percentuais de todos os cards somam 100%**, com o card de parado incluído. Assertar também que ele não tem gatilho de expandir, e que some quando o saldo parado é zero.)*

---

**Task 111. Compra de ativo**
✅ **Concluída** — commit `a95966b`

`lib/actions/investimentos.js` e o formulário. Requisitos §3.13.1 e §3.13.2, Design §20.4.

- `criarAtivo`, validando conta de investimento, indexador pertencente à estratégia e valor dentro do saldo em conta.
- Formulário com o indexador filtrado pela estratégia e o rótulo da taxa mudando junto — "110" significa coisas diferentes em `%CDI` e em `CDI+`.
- Revalida só `/investimentos`.

*(Checkpoint: QA de interface + confirmação no banco. Comprar debita o saldo em conta e credita o investido; uma compra acima do saldo é recusada com mensagem; e **nenhuma linha nova aparece em `/transacoes`** nem muda o Disponível do mês — asserção explícita, é a decisão mais fácil de quebrar sem perceber.)*

> **Renomeada depois (fora de SDD).** O vocabulário desta ação passou de "comprar" para "registrar": o ativo já foi comprado na corretora, e o app apenas registra o fato. `criarAtivo` → `registrarAtivo`, `ComprarAtivo` → `RegistrarAtivo`, `comprar-ativo.jsx` → `registrar-ativo.jsx`, e o botão/modal viraram "Registrar ativo". O texto acima fica como está por ser o registro do que foi entregue no commit `a95966b`; Requisitos §3.13 e Design §20 já falam o vocabulário novo.

---

**Task 112. Liquidação**
✅ **Concluída** — commit `950f0bd`

`liquidarAtivo` e o formulário. Requisitos §3.13.2, Design §20.4.

- Botão Liquidar na linha da posição, em destaque quando vencida.
- Formulário com data e **valor recebido informado pelo usuário**.
- Devolve ao saldo em conta daquela corretora; a posição sai do detalhamento.

*(Checkpoint: QA de interface + banco. Liquidar com valor maior que o de aquisição e conferir que o saldo em conta reflete o valor recebido, não o aplicado. Confirmar de novo que nada apareceu em `/transacoes`.)*

---

**Task 113. Registrar movimento avulso**
✅ **Concluída** — commit `3d0af18`

`lib/actions/investimentos.js`, o `DropdownMenu` na linha da conta e o formulário. Requisitos §3.13.3, Design §20.3 e §20.4.

- `registrarMovimento`, validando a conta, que o motivo pertence à natureza, e que um débito não excede o saldo em conta.
- Menu de mais ações na linha da conta, dentro do card "Disponível para investir" — `DropdownMenu` do shadcn, já instalado e em uso no menu do usuário.
- Formulário com natureza, motivo (filtrado pela natureza), data, valor e descrição opcional. Sem vínculo com ativo.
- Revalida só `/investimentos`.

*(Checkpoint: QA de interface + banco. Um crédito de cupom aumenta o saldo em conta e um débito de taxa diminui; um débito acima do saldo é recusado; cupom não aparece como opção quando a natureza é Débito. E, de novo, a asserção que mais importa: **nada aparece em `/transacoes`** e o Disponível do mês não muda.)*

---

**Task 114. Resgate volta a vincular a conta de investimento**
✅ **Concluída** — commit `4eb00c0`

`app/(protegido)/lancamento/lancamento-client.jsx` e `lib/actions/transacoes.js`. Requisitos §3.13.5.

Reabre a superfície removida na Task 86: uma entrada marcada como resgate volta a pedir a conta de investimento de origem. Sem isso o saldo em conta só cresce, e nenhuma conta fecha.

*(Checkpoint: QA de interface + banco — a transação nasce com `contaInvestimentoId` preenchido, e o saldo em conta da corretora cai no valor resgatado. Conferir que uma entrada comum, sem marcação de resgate, continua sem pedir conta de investimento.)*

---

#### Tasks de revisão (M29 reaberto)

**Task 115. Título "Carteira" acima do detalhamento**
✅ **Concluída** — commit `61abefa`

`app/(protegido)/investimentos/investimentos-client.jsx`. Requisitos §3.13.4, Design §20.3.

A tela hoje vai do card "Disponível para investir" direto para o toggle Estratégia/Mercado, sem nomear a seção que começa ali. Quem chega na página não tem como saber que os cards abaixo do toggle são um bloco só — e, com o resumo e o card de disponível acima, são três blocos visualmente equivalentes sem hierarquia declarada.

- Um `<h2>` com o texto **"Carteira"** dentro de `DetalhamentoInvestimentos`, **acima** do `ToggleVisao` e dentro do mesmo `flex flex-col gap-4` — o toggle continua logo abaixo, com a borda inferior atravessando a largura toda, preservando a metáfora de abas.
- Tipografia: reaproveita o padrão de título de seção que já existe em `visao-mensal-client.jsx` — `text-sm font-semibold uppercase tracking-wide`. Não inventar token novo.
- **"Carteira", não "Ativos"** (decisão do usuário, 26/08/2026): a seção termina no `CardParado` — "Disponível em conta" —, que não é ativo nenhum. "Ativos" contradiria o próprio conteúdo; "Carteira" cobre posição investida e dinheiro parado, que é exatamente o conjunto cujos percentuais fecham 100% do patrimônio.
- O título aparece **junto com a seção**: quando não há nem posição nem parado, o estado vazio ("Nenhuma posição ainda…") já explica o bloco sozinho, então o título fica fora desse caso.

*(Checkpoint: QA de interface. O título aparece acima do toggle nos dois viewports; trocar de Estratégia para Mercado não o altera; e o estado sem nenhuma posição continua mostrando só a mensagem de vazio.)*

---

**Task 125. Operação de investimento recusa data futura**
✅ **Concluída** — commit `67d1170`

`lib/datas.js`, `lib/actions/investimentos.js` e `lib/actions/transacoes.js`. Requisitos §3.13.5, Design §20.7.

**Bug encontrado no uso:** um aporte lançado para o dia seguinte já somava no saldo parado de hoje. A causa é que `/investimentos` é a única tela sem dimensão de tempo — ela mostra "agora" —, e nenhuma das cinco fontes do saldo filtrava data.

**Corrige na escrita, não na leitura.** Investimento é registro do que aconteceu; data futura é simulação e não pertence a este contexto. Com a trava, não sobra nada no futuro para filtrar, então nenhum cálculo muda.

- `ehFutura(data)` em `lib/datas.js` — pura, testável sem banco, cortando no **fim do dia corrente** (um lançamento de hoje é o caso normal).
- As cinco ações passam a recusar: `aportar`, `resgatar`, `registrarAtivo`, `liquidarAtivo`, `registrarMovimento`.
- **O sexto ponto é o que fecha o vazamento:** `validarTransacao` recusa data futura **quando `ehInvestimento`**. Sem isso, editar a data de um aporte em `/transacoes` recoloca o valor no futuro e a regra vira decorativa.
- **Transação comum continua aceitando data futura** — a Projeção depende disso. Uma despesa agendada é legítima.
- Registros anteriores não são alterados (decisão do usuário): existe um aporte real de 27/08 que deixa de ser futuro sozinho.
- **`max={hoje}` nos mesmos seis campos**, para o calendário nativo já não oferecer a data. Duas exceções: **`vencimento` não recebe** (é a data de vencimento do título, tem de ser futura), e em `/transacoes` o `max` é **condicional a `ehInvestimento`**.

*(Checkpoint: teste unitário de `ehFutura` — ontem, hoje de manhã, hoje 23h59, amanhã. QA de interface + banco: cada uma das cinco operações recusa amanhã com mensagem e **não grava nada**; todas aceitam hoje; editar um aporte em `/transacoes` para amanhã é recusado, mas uma **saída comum** para amanhã continua sendo aceita. Conferir o `max` lendo o atributo dos seis campos, e **asseverar que `#ativo-vencimento` NÃO o tem** — travar o vencimento por engano inutilizaria o cadastro de ativo, e é o erro mais fácil de cometer aqui.)*

---

### M30 — Rendimento pós-fixado: integração com o Banco Central ✅

**Status:** ✅ **concluído.** Requisitos §3.16, Design §23 e as tasks abaixo, todas commitadas.

**Task 130 acrescentada depois**, quando o usuário comparou com o extrato da corretora e a diferença apareceu.

Primeira chamada externa do projeto. Cobre as quatro variações de pós-fixado: %CDI, %Selic, CDI+ e Selic+.

**Medido contra a API em 26/08/2026**, e é o que molda o desenho: a série traz **só dias úteis** (sem necessidade de calendário de feriados), **atrasa pelo menos um dia** (o rendimento nunca está "em hoje"), e devolve **404 para intervalo sem dia útil** — que é sucesso com zero linhas, não erro. Um ano custa 0,15s; cinco anos, 7,7s.

**As decisões que estavam em aberto foram resolvidas por um mecanismo só.** Guardar a série no banco cobre o cache e o comportamento quando o BC cai — o cálculo roda com o que há. Não existe "último resultado salvo": o resultado é derivado da série, e é a série que se guarda.

**A tela não mostra até quando o valor vale** (decisão revista pelo usuário depois de a versão com rótulo ter sido aprovada). Limitação aceita: com o BC fora do ar, o número para de subir em silêncio.

**Ordem:** a Task 126 é pura e não depende de nada. Vai primeiro de propósito — é a matemática do marco, e prová-la isolada antes de haver schema, rede ou tela é o que impede um erro de fórmula de se esconder atrás de um bug de integração.

---

**Task 126. O cálculo do rendimento, puro**
✅ **Concluída** — commit `ab40a38`

`lib/rendimento.js` e `lib/rendimento.test.js`. Requisitos §3.16, Design §23.3.

Sem `db` e sem `fetch`: recebe a lista de taxas já carregada. Mesmo desenho de `lib/fatura.js`.

- Produtório com a **convenção ANBIMA**: `Π (1 + taxa_do_dia × percentual)`, e **não** `(1 + taxa)^percentual`.
- Spread proporcional a 252 dias úteis: `Π [ (1 + taxa) × (1 + spread)^(1/252) ]`.
- Base é **`baseAtual(ativo)`**, não `valorAquisicao` — o remanescente da última liquidação.
- Corte em **`min(último dia publicado, vencimento)`**: vencido não rende.
- Conta os dias com `data > dataAquisicao` e `data <= corte`.

*(Checkpoint: só teste unitário — não há UI. Casos: um dia; um ano contra número conferido à mão; percentual de 100% batendo com o CDI puro; vencimento no meio da série truncando o resultado; ativo adquirido depois do último dia publicado rendendo zero; e lista de taxas vazia devolvendo a base intacta, que é o caminho de quando o BC nunca respondeu.)*

---

**Task 127. Tabela da série diária**
✅ **Concluída** — commit `452ad3e`

`prisma/schema.prisma` e migration. Design §23.1.

Revisão feita a pedido do usuário antes de implementar: o levantamento dos seis indexadores mostrou que **o IPCA não cabe na mesma tabela** que CDI e Selic — mensal contra diário, % ao mês contra % ao dia, dois meses de atraso contra um dia. São **duas tabelas**, e o M30 só precisa da diária.

- Enum `SerieDiaria` com **apenas `CDI` e `SELIC`**. O IPCA não entra aqui: ele vai para `IndiceMensal` no M31, cuja forma já está desenhada no Design §23.1 para o marco seguinte não reabrir a discussão.
- `TaxaDiaria` com **chave composta `@@id([serie, data])`** — o par é a identidade, e a PK dá de graça a garantia de não duplicar um dia.
- **Sem `usuarioId`:** taxa de mercado é dado público. É a primeira tabela do projeto que não pertence a ninguém, e isso é deliberado.
- `@db.Date`, não `DateTime` cheio — a série tem granularidade de dia, e guardar hora convidaria o bug de fuso.

*(Checkpoint: sem UI, sem Playwright. Conferir no banco que a PK composta existe e recusa duplicata, e que a coluna é `date`.)*

---

**Task 128. Cliente do BC e sincronização de lacunas**
✅ **Concluída** — commit `e2af5d3`

`lib/bc.js` e `lib/actions/investimentos.js`. Design §23.2.

- Busca por intervalo, com **timeout**, parseando as duas armadilhas: data em `dd/MM/yyyy` (não ISO) e valor em **string**.
- **404 é sucesso com zero linhas.** Tratar como erro quebraria a tela todo sábado.
- Qualquer outra falha **não propaga**: registra e segue com o que a tabela tem.
- Sincroniza as **duas bordas** — o que falta no fim e o que falta no começo —, sem assumir que o guardado é contíguo.
- Janela: da aquisição mais antiga entre as posições vivas até hoje.

*(Checkpoint: teste do parse e do 404 com resposta simulada. Contra a API real, uma vez: sincronizar, conferir as linhas no banco, e **sincronizar de novo conferindo que a segunda chamada não busca nada** — é o que prova que o "só o que falta" funciona. Simular falha apontando para host inválido e verificar que a página ainda renderiza.)*

---

**Task 129. A tela mostra o valor corrigido**
✅ **Concluída** — commit `42b93b6`

`app/(protegido)/investimentos/`. Requisitos §3.16.2, Design §23.4.

- O corrigido substitui o custo em **quatro lugares**: coluna de saldo bruto, total do grupo, investido da conta e patrimônio. Percentuais passam a ser sobre corrigidos.
- `saldoEmConta` **não muda** — caixa é caixa. Só `saldoInvestido` passa a somar corrigido.
- Pré-fixado e IPCA+ seguem no custo, **sem marcação** (decisão do usuário, Requisitos §3.16.5).

*(Checkpoint: QA de interface + conferência de número. Um ativo pós-fixado conhecido tem seu valor corrigido conferido contra o cálculo feito à parte; a soma das linhas bate com o total do grupo e com o patrimônio. **Asserção explícita de que o Disponível da Visão mensal não mudou** — rendimento não é caixa, e é a decisão mais fácil de quebrar sem perceber.)*

---

**Task 130. O dia da aquisição rende**
✅ **Concluída** — commit `89d35ea`

`lib/rendimento.js`. Design §23.3.

**Achado contra o extrato real**, não em teste sintético. A Task 126 excluía o dia da compra e o Design chamava isso de "aproximação de ±1 dia". Não era: numa posição de 87 dias úteis, o app dizia R$ 5.248,88 e a corretora, R$ 5.251,92.

- `taxasAplicaveis` passa de `t.dia > dataAquisicao` para `t.dia >= dataAquisicao`.
- Efeito medido nas posições reais: +R$ 3,05, +R$ 2,35, +R$ 5,68 e +R$ 0,01. Uma posição adquirida num domingo não muda — não há taxa naquele dia, e a regra lida com isso sozinha.
- **A ponta do vencimento não muda.** A convenção de mercado sugere `< vencimento`, mas nenhuma posição real venceu ainda para conferir. Fica registrado no Design como não verificado.

*(Checkpoint: teste unitário — o dia da aquisição passa a contar, e uma aquisição em dia sem taxa continua rendendo zero naquele dia. Reconferir na tela que a posição do Topázio mostra R$ 5.251,92, o número do extrato.)*

---

### M31 — Rendimento pré-fixado ✅

**Status:** ✅ **concluído.** Requisitos §3.17, Design §24. Depende do M30.

**Separado do IPCA+** (decisão do usuário, 26/08/2026): eram duas coisas de tamanhos muito diferentes num marco só. O pré-fixado é fórmula pura, sem tabela nem integração nova, e tem posição real para conferir. O IPCA+ virou o **M36** — traz tabela mensal, migration, defasagem de dois meses, e nenhuma posição real para validar.

**Sem integração nova**, mas com uma dependência que não é óbvia: a série do CDI passa a ser usada como **calendário de dias úteis**. O pré-fixado não precisa dela para a taxa; precisa para saber quantos dias contar.

---

**Task 131. O fator pré-fixado**
✅ **Concluída** — commit `5c99beb`

`lib/rendimento.js` e seus testes. Design §24.1.

- `parametrosDoIndexador` passa a devolver `{ prefixado }` para `PREFIXADO`.
- `fatorAcumulado` ganha o terceiro modo: `(1 + taxa) ** (taxas.length / 252)`. Os dois modos existentes consomem os **valores** das taxas; este consome só a **quantidade** — a lista entra como calendário.
- `taxasAplicaveis` **não muda**: o recorte por aquisição e vencimento é o mesmo, e é ele que define quantos dias contam.

*(Checkpoint: teste unitário. 252 dias a 15% devolvem exatamente 15%; meia janela devolve a raiz; zero dias devolvem a base; o vencimento trunca a contagem. E um teste de que o pré-fixado **ignora os valores** das taxas — alimentar a mesma janela com taxas absurdas não pode mudar o resultado.)*

---

**Task 132. A tela corrige o pré-fixado**
✅ **Concluída** — commit `5c99beb`

`lib/rendimento.js` (o mapa) e QA. Design §24.2.

- `SERIE_DO_INDEXADOR.PREFIXADO` passa de `null` para `"CDI"`, com comentário explicando que ali o CDI é **calendário, não taxa** — é o tipo de coisa que alguém devolve para `null` sem entender.
- `page.jsx` não muda: `corrigirPosicoes` já sincroniza a série que o mapa indicar.

*(Checkpoint: QA de interface conferindo contra o extrato real. A **LCA do BTG a 15% a.a.** é o teste mais limpo do marco — isenta de IR e sem mercado secundário para pessoa física, então bruto = líquido e curva = mercado. A prévia calculada em 26/08 dava R$ 5.388,73. Conferir também que uma carteira com pré-fixado sincroniza o CDI mesmo sem nenhuma posição pós-fixada.)*

- **Pré-fixado:** `(1 + taxa)^(du/252)`, usando o mesmo calendário implícito da série do M30.
- **IPCA+:** série SGS **433**, mensal.

O ponto difícil é a **defasagem**: o IPCA sai com cerca de dez dias de atraso, e o mercado
usa o índice defasado (15 dias ou um mês, conforme o papel). Enquanto o índice do mês não
sai, um IPCA+ não tem valor exato — vai exigir uma convenção explícita na spec e um aviso
na tela de que o número é provisório.

---

### M36 — Rendimento IPCA+ ✅

**Status:** ✅ **concluído.** Requisitos §3.19, Design §29. Depende do M30.

Sexto e último indexador. **Único que consulta duas fontes:** o índice mensal para a inflação e a série do CDI como calendário de dias úteis para o spread.

**Duas particularidades que nenhum outro indexador tem:** o valor pode **cair** (IPCA negativo em 12 dos últimos 139 meses), e o mês da aquisição conta inteiro, o que **rompe o piso conservador** válido no resto do app.

Nenhuma posição real para conferir: nasce validado só por teste.

---

**Task 142. O fator IPCA+, puro**
✅ **Concluída** — commit `d3a7605`

`lib/rendimento.js` e testes. Design §29.3.

- `valorCorrigido` ganha um terceiro argumento, `indices`. É o único indexador que precisa de duas listas.
- `indicesAplicaveis` recorta do **primeiro dia do mês da aquisição** até o vencimento.
- `fator = Π(1 + ipca) × (1 + spread) ** (taxas.length / 252)`.
- **Sem piso.** Deflação derruba o valor, e um `Math.max` acidental aqui seria invisível.

*(Checkpoint: só teste unitário. Um mês fechado a 0,5% rende 0,5%; **um mês negativo derruba o valor abaixo da base**; o mês da compra conta inteiro mesmo com aquisição no dia 28; sem índice nenhum rende só o spread; e o vencimento trunca os meses.)*

---

**Task 143. Tabela `IndiceMensal`**
✅ **Concluída** — commit `d3a7605`

`prisma/schema.prisma` e migration. Design §29.1.

- Enum `SerieMensal` com `IPCA`, e o modelo com `@@id([serie, mes])`.
- Campo **`mes`**, não `data` — o nome carrega a granularidade.
- Sem `usuarioId`, como `TaxaDiaria`.

*(Checkpoint: sem UI. Conferir no banco a PK composta e a coluna `date`.)*

---

**Task 144. Sincronização e a tela**
✅ **Concluída** — commit `d3a7605`

`lib/bc.js`, `lib/actions/investimentos.js`, `lib/rendimento.js` e `page.jsx`. Design §29.2 e §29.4.

- `SGS.IPCA = 433` — **`buscarSerie` não muda**: o payload da 433 tem a mesma forma da 12.
- `sincronizarIndice` reusa `lacunas` e grava em `IndiceMensal`.
- `SERIE_DO_INDEXADOR.IPCA_MAIS` vira `"CDI"` (calendário) e entra `SERIE_MENSAL_DO_INDEXADOR`.
- `corrigirPosicoes` sincroniza os índices só quando alguma posição é IPCA+.

*(Checkpoint: integração contra a API real, sincronizando e conferindo que a segunda passada não rebusca o miolo. QA de interface com uma posição IPCA+ criada no banco: valor corrigido conferido contra cálculo à parte, e **o Disponível da Visão mensal intacto**. Conferir que uma carteira sem IPCA+ não dispara chamada nenhuma à série 433.)*

---

### M32 — Rendimento bruto e líquido ✅

> **Defeito achado pelo usuário em 27/08/2026 — corrigido no M37.** No mobile a tabela transborda: precisa de **391px** num container de **284px**, e a coluna Líquido termina **160px além** da borda visível — só se chega nela arrastando a tabela. Esconder Taxa não bastou, porque a coluna Líquido carrega o botão Liquidar e ocupa 153px. A correção é o **M37**, que troca a tabela por cartões no mobile.
>
> O QA da Task 134 não pegou porque asseverava `document.documentElement.scrollWidth`, que só enxerga rolagem de página — o `overflow-x-auto` do container absorve o excesso. Armadilha registrada no CLAUDE.md.

**Status:** ✅ **concluído.** O defeito de layout acima foi para o M37. Requisitos §3.18, Design §25. Depende do M31.

Bruto não é o que se recebe. Nas quatro conferências contra a corretora foi preciso calcular o imposto à mão toda vez, só para saber **qual** número do extrato comparar — é essa fricção que o marco elimina.

É o primeiro cálculo do app que ramifica por **produto**, não por estratégia: CDB e Tesouro pagam IR regressivo e IOF; **LCI e LCA são isentos dos dois**.

**A armadilha do marco:** rendimento conta dias **úteis**, imposto conta dias **corridos**. Um CDB de sexta a segunda tem 1 dia útil e 3 corridos.

---

**Task 133. `lib/tributos.js`, puro**
✅ **Concluída** — commit `63f0e5d`

`lib/tributos.js` e seus testes. Design §25.1 a §25.4.

Fica fora de `lib/rendimento.js` de propósito: rendimento é indexador e dias úteis, tributo é produto e dias corridos — dois eixos que não devem ramificar no mesmo arquivo.

- Tabela de IR por dias corridos e tabela literal de IOF com as 30 alíquotas. O IOF vai como array, não como fórmula: é tabela legal, e `(30−n)/30` erra em quase todos os dias.
- **Ordem legal:** IOF sobre o rendimento, IR sobre o que sobrou. Ela define a **repartição** entre os dois, não o total — os dois sentidos dão `R(a + b − ab)`.
- LCI e LCA saem antes de qualquer conta.
- Os dias corridos vão até a **data de corte do rendimento**, não até hoje — assim as duas contagens terminam no mesmo ponto.

*(Checkpoint: só teste unitário. As quatro faixas de IR nas bordas (180, 181, 360, 361, 720, 721); IOF no dia 1, no 15, no 29 e no 30, este zerado; a ordem provada — o total é o mesmo nos dois sentidos, mas a repartição entre IR e IOF muda; LCI e LCA devolvendo líquido igual ao bruto; e **rendimento zero não gerando imposto negativo**, que é o caso de uma posição comprada hoje.)*

---

**Task 134. A coluna Líquido**
✅ **Concluída** — commit `a37b7c1`

`app/(protegido)/investimentos/`. Requisitos §3.18.4, Design §25.5.

- Coluna **"Líquido"** ao lado de "Saldo bruto".
- No mobile, **Taxa** é escondida com `hidden sm:table-cell` — é a coluna menos consultada, porque a taxa é fixa e conhecida, enquanto o valor muda todo dia.
- **Nenhum total muda.** Grupo, conta, investido e patrimônio seguem no bruto, e os percentuais continuam sobre a mesma base.

*(Checkpoint: QA de interface nos dois viewports, com conferência contra as posições reais. O CDB do Topázio mostra bruto e líquido com a diferença do IR de 22,5%; a **LCA do BTG mostra os dois números iguais**, que é a prova visível da isenção; a coluna Taxa some a 390px e aparece a partir de `sm`; e **nenhum total se moveu** — asserção explícita, porque é a decisão mais fácil de quebrar sem perceber.)*
### M33 — Liquidação parcial ✅

**Status:** ✅ **concluído.** Requisitos §3.22, Design §28. Depende do M30 e do M32.

**Sem migration.** O schema comporta desde a Task 107 — o que faltava era a funcionalidade.

**A mudança de fato é o cálculo, não o formulário:** hoje o rendimento é sempre ancorado na aquisição, e com resgate parcial isso passa a estar errado.

---

**Task 140. A âncora do rendimento passa a ser o último evento**
✅ **Concluída** — commit `b253aff`

`lib/investimentos.js`, `lib/rendimento.test.js` e `page.jsx`. Requisitos §3.22.3 e §3.22.4, Design §28.1 e §28.2.

Vem antes do formulário de propósito: é a correção de cálculo, e dá para provar sem UI nenhuma usando um evento inserido direto no banco.

- `dataBase(ativo)` em `lib/investimentos.js`, par de `baseAtual` — mesma fonte para **quanto** rende e **desde quando**. Sem coluna nova: a data está na linha do evento, que a página já carrega.
- **`ultimaLiquidacao` passa a desempatar por `criadoEm`.** Ordenar só por `data` bastava com um evento por posição; como evento repetível, dois resgates no mesmo dia deixariam a ordem indefinida e o remanescente escolhido seria arbitrário.
- `page.jsx` passa `dataBase` a `valorCorrigido`.
- **`tributos()` continua recebendo `dataAquisicao`.** É o erro mais provável do marco: as duas chamadas ficam a poucas linhas uma da outra, e usar a mesma data reduziria a alíquota indevidamente.

*(Checkpoint: teste unitário, incluindo **dois eventos no mesmo dia** — o mais recente por `criadoEm` é que vale. Uma posição com evento rende sobre o remanescente **e a partir da data dele** — alimentar a série inteira dá o mesmo que alimentar só o trecho posterior. E o teste que separa as âncoras: posição de três anos com resgate recente mantém IR de 15% **e IOF zero** — ancorar no evento dispararia o IOF de 93% e quase sextuplicaria o imposto.)*

---

**Task 141. O formulário aceita remanescente**
✅ **Concluída** — commit `b253aff`

`liquidar-ativo.jsx` e `lib/actions/investimentos.js`. Requisitos §3.22.1 e §3.22.2, Design §28.3.

- Campo **"Saldo remanescente"**, zero por padrão. Em branco encerra a posição, como hoje.
- **Os dois valores são informados**, não derivados: o recebido é líquido e o remanescente é bruto (Requisitos §3.22.1).
- `liquidarAtivo` grava o remanescente em vez do zero fixo, e valida `>= 0` e `< baseAtual`.
- A trava de "já foi liquidada" fica, agora significando o que sempre quis dizer.

*(Checkpoint: QA de interface + banco. Um resgate parcial mantém a posição na listagem, com a coluna mostrando o remanescente; um segundo resgate sobre a mesma posição funciona — é o "evento repetível" que nunca foi exercitado; zerar encerra e a posição some; e remanescente igual ou maior que a base é recusado com mensagem. Conferir que um resgate parcial **não muda o saldo em conta pelo remanescente**, só pelo recebido.)*

O schema já comporta desde a Task 107: `LiquidacaoAtivo` é um evento com `data`, `valorRecebido` e `valorRemanescente`, e liquidação total é o caso em que o remanescente é zero. O que falta é a funcionalidade — **hoje o modelo suporta e nenhum marco constrói**, lacuna identificada pelo usuário ao revisar as tasks.

**Por que depois do M30, e não antes.** No M29 um resgate parcial seria só dois números digitados — "tirei R$ 5.000, sobraram R$ 5.500" — sem o app calcular nada. É com o rendimento do M30 que o remanescente vira base de cálculo e a funcionalidade se paga. Construir antes significaria fazer o formulário duas vezes: uma sem cálculo, outra com.

Escopo previsto:

- O formulário de liquidação ganha o campo de **saldo remanescente**, e deixa de assumir zero.
- Liquidar deixa de ser um botão que encerra a posição e passa a ser um **evento repetível** — a posição continua na listagem enquanto o remanescente for maior que zero.
- A listagem passa a exibir a **base atual** no lugar do valor de aquisição para posições com eventos (o cálculo já nasce assim na Task 108; aqui ele deixa de ser um caso que nunca acontece).
- O rendimento passa a ser calculado **por trechos**: base do último evento corrigida a partir da data dele.

**Interação com o M32:** o IR de um resgate parcial é proporcional — cada parcela resgatada tem seu próprio prazo na tabela regressiva, contado da aplicação original. Se o M33 vier depois do M32, herda essa maquinaria pronta; se vier antes, o imposto do resgate parcial fica adiado junto com o resto do cálculo líquido.

**Fora de escopo também aqui:** a mecânica de **quantidade × preço unitário** do Tesouro Direto. Modelar em reais é uma aproximação que serve para acompanhar patrimônio, mas não reproduz um extrato que fala em títulos e PU.

---

### M34 — Movimentação de investimento concentrada em Investimentos ✅

**Status:** ✅ **concluído.** Requisitos §3.14, Design §21 e as sete tasks abaixo, todas commitadas.

A tela de Lançamento passa a ter responsabilidade declarada: dinheiro que entra vindo de fora e sai para fora do conjunto de contas do app. Aporte e resgate não são nem um nem outro — o dinheiro muda de conta dentro do próprio app — e migram para `/investimentos`.

**Desfaz duas decisões anteriores, conscientemente:** o Tipo "Investimento" da Task 86 (M22) e o vínculo de resgate da Task 114 (M29). Nenhuma estava errada quando foi tomada; o que mudou é que `/investimentos` passou a existir.

**Não depende do M30–M33** e pode ser feito antes deles. A numeração é identidade, não ordem.

**Ordem obrigatória:** a Task 118 (Aportar) tem de estar de pé **antes** da Task 121, que remove a única forma atual de lançar aporte. Inverter deixa o app sem meio de aportar entre um commit e outro.

---

**Task 116. `categoriaId` opcional na transação**
✅ **Concluída** — commit `2ba6620`

`prisma/schema.prisma`, migration e `lib/actions/transacoes.js`. Requisitos §3.14.2, Design §21.2.

- `categoriaId String?` com a relação opcional. **Migration só de schema — nenhum `UPDATE`**: os dois aportes existentes continuam em "Outros".
- A obrigatoriedade muda de lugar: `validarTransacao` passa a exigir categoria **exceto** quando `ehInvestimento` é verdadeiro. Um lançamento comum continua recusado sem categoria.

*(Checkpoint: teste unitário de `validarTransacao` nos dois ramos — comum sem categoria recusa, investimento sem categoria aceita. Sem UI ainda, então sem Playwright.)*

---

**Task 117. Categoria nula na leitura**
✅ **Concluída** — commit `1680b73`

`app/(protegido)/transacoes/transacoes-client.jsx`. Design §21.2.

Separada da 116 de propósito: uma é escrita, a outra é exibição, e é a exibição que quebra na cara do usuário.

**A auditoria encolheu a task.** `CategoriaComCor` já tinha guarda de nulo e já renderizava travessão — a afirmação contrária no Design §21.2 estava errada e foi corrigida. `detalhe-diario` e a célula da tabela herdam essa guarda, e o filtro por `filterFn: "equals"` trata nulo corretamente.

- Resta o modal de edição: `form.categoriaId` caía para `""`, então o `<select>` aparecia **em branco** ao editar um aporte. O campo passa a sumir quando `form.ehInvestimento` é verdadeiro.

*(Checkpoint: QA de interface. O caminho real é um **resgate na lista de Entradas** da Visão mensal, cujo detalhe diário renderiza a categoria. Criar um resgate sem categoria via script e conferir que a Visão mensal e `/transacoes` renderizam sem erro — este é o teste que a Task 116 sozinha não faz.)*

---

**Task 118. Aportar em Investimentos**
✅ **Concluída** — commit `239a161`

`lib/actions/investimentos.js` e um formulário novo. Requisitos §3.14.3, Design §21.3.

- `aportar({ contaInvestimentoId, contaCorrenteId, valor, data })` grava `Transacao` com `tipo: "SAIDA"`, `ehInvestimento: true`, `categoriaId: null`.
- **Revalida `/investimentos`, `/visao-mensal` e `/transacoes`** — ao contrário de todas as outras ações do arquivo, esta cria transação. A divergência é deliberada e está registrada no Design §20.4.
- A página passa a carregar as contas correntes; o formulário pede origem, valor e data, com a conta de investimento vindo da linha.

*(Checkpoint: QA de interface + banco. A transação nasce com `ehInvestimento: true`, `categoriaId` nulo e o par de contas correto; o saldo parado da corretora sobe; e **o Disponível do mês cai** no valor aportado — asserção explícita, é o que prova que o modelo não mudou.)*

---

**Task 119. Resgatar em Investimentos**
✅ **Concluída** — commit `2499e7c`

`lib/actions/investimentos.js` e formulário. Requisitos §3.14.3, Design §21.3.

- `resgatar(...)` grava `tipo: "ENTRADA"`, mesma dupla de contas no sentido inverso, `categoriaId: null`. Recusa valor acima do saldo em conta, via `saldoParadoDe`.
- Mesma revalidação tripla da 118.

*(Checkpoint: QA de interface + banco. O saldo parado cai; a entrada aparece na Visão mensal com a tag Resgate; e um resgate acima do saldo é recusado com mensagem.)*

---

**Task 120. Card "Contas de investimento"**
✅ **Concluída** — commit `dc26c21`

`app/(protegido)/investimentos/page.jsx`. Requisitos §3.14.4, Design §21.4.

Depois de 118 e 119 de propósito: remodelar o card antes obrigaria a mexer nele duas vezes.

- Rótulo passa a **"Contas de investimento"**.
- Dois saldos por linha: investido em `--investimento`, parado em `--entrada`. "Parado em conta" a partir de `sm`, "Parado" abaixo.
- `Aportar` (primária) e `Registrar ativo` visíveis; `Resgatar` e `Registrar movimento` no `DropdownMenu` que já existe.
- Mobile: linha em `flex-col`, saldos dividindo a largura, botões em linha cheia com o `⋯` fixo.

*(Checkpoint: QA de interface nos dois viewports. Medir a linha a 390px: se `Registrar ativo` não couber, trocar por ícone `Plus` com `aria-label` — **não** abreviar o rótulo. Conferir que o menu abre com os dois itens.)*

---

**Task 121. Lançamento perde o Tipo Investimento e o resgate**
✅ **Concluída** — commit `da81fb8`

`app/(protegido)/lancamento/lancamento-client.jsx`. Requisitos §3.14.6, Design §21.5. **Reverte a Task 114** e o Tipo criado na Task 86.

- `TIPOS` volta a Entrada e Saída. Saem `ehResgate`, `contaInvestimentoId` do formulário, o filtro `contasInvestimento` e o mapeamento `INVESTIMENTO → SAIDA`.
- Nada fica no lugar: sem ponteiro, sem atalho.
- `validarTransacao` **mantém** o suporte a `ehInvestimento` — as ações novas passam por ele.

*(Checkpoint: QA de interface. O toggle tem dois Tipos e **cabe a 390px** sem o aperto que a Task 89 consertou; nenhum caminho da tela grava `ehInvestimento: true`; e um lançamento comum continua exigindo categoria.)*

---

**Task 122. Transações perde o checkbox "É investimento"**
✅ **Concluída** — commit `e47265c`

`app/(protegido)/transacoes/transacoes-client.jsx`. Requisitos §3.14.5, Design §21.6.

- Some o checkbox que converte saída comum em aporte.
- O `<select>` de conta de investimento **fica**, agora condicionado a `transacao.ehInvestimento` em vez do estado do checkbox — dá para corrigir a corretora de um aporte, não para criar um.
- Editar e apagar continuam funcionando para aporte e resgate.

*(Checkpoint: QA de interface + banco. Editar o valor de um aporte existente altera a linha e o saldo da corretora; e **nenhum caminho da tela transforma uma saída comum em aporte** — asserção explícita, é o objetivo da task.)*

---

### M35 — Parcelamento com controle fundido ao Valor ✅

**Status:** ✅ **concluído.** Requisitos §3.15, Design §22.

**Mock normativo:** https://claude.ai/code/artifact/a2c1a106-f737-4d78-b041-dfd457e488fe
Traz os **seis estados** (repouso, parcelado, foco, aberto, "Outro", valor longo), uma tabela de **medidas** com as classes exatas, e as **regras** da interface. Quem implementar deve abrir o mock antes de escrever CSS — ele é a fonte, não este texto.

Nasce de feedback de uso real: lançar saída parcelada no crédito é pouco intuitivo. Substitui o stepper `− 1x +` da Task 85 (M22) por um dropdown fundido ao campo, com **"À vista"** como rótulo padrão.

**Nenhuma Server Action é tocada** e nenhuma regra muda — `criarTransacaoParcelada` recebe o mesmo `numeroParcelas` de sempre. É mudança de controle, não de comportamento.

> **Reordenação do histórico (26/08/2026).** Este marco foi construído numa branch a partir de `56b4d2c` — o commit que fecha o M28 — para poder ir a produção **antes** do M29. Os 27 commits de M29 e M34 foram então rebaseados por cima dele, o que **reescreveu todos os seus hashes**: a Task 106, por exemplo, era `3d488da` e passou a ser `290eb93`. Os hashes registrados nas tasks acima já apontam para os commits novos. Se você encontrar um hash de sete dígitos que o `git show` não resolve, ele é de antes desta reordenação.

---

**Task 123. `CampoValor` troca `extra` por `prefixo`**
✅ **Concluída** — commit `86319fe`

`components/campo-valor.jsx`. Design §22.1.

Separada da 124 porque `CampoValor` é usado em **9 lugares** e as outras 8 telas não podem regredir — é a task de risco do marco, e o risco é de regressão silenciosa, não de bug visível.

- `extra` (slot absoluto dentro do campo, com `pr-24` no input) **sai**; `prefixo` (irmão flex, `flex-none`, `border-r border-input`) entra. Só `/lancamento` passava `extra`, então não fica consumidor órfão.
- O contêiner vira `flex h-9 rounded-md border border-input overflow-hidden`, e o input perde borda e anel próprios (`border-0 focus-visible:ring-0`).
- **O anel de foco sobe para o contêiner** via `focus-within:ring-1 ring-ring`. Sem isso o anel envolve só a metade direita e a costura quebra.
- Sem `prefixo`, renderiza **idêntico a hoje**.

*(Checkpoint: QA de interface nas telas que usam `CampoValor` **sem** prefixo — `/valores-padrao`, `/projecao` e o modal de edição de `/transacoes` bastam como amostra. Medir `boundingBox()` do campo antes e depois: altura, largura e posição não podem mudar. Conferir que o anel de foco aparece ao focar o input.)*

---

**Task 124. Dropdown de parcelas com "À vista"**
✅ **Concluída** — commit `40a546e`

`app/(protegido)/lancamento/lancamento-client.jsx`. Requisitos §3.15, Design §22.2 e §22.3.

Vai inteira, com o "Outro…" junto: sem ele o app perderia a capacidade de lançar acima de 12x entre um commit e outro — hoje o stepper vai até 99.

- `DropdownMenu`, **não `Select`** — o typeahead e o `Esc` do `Select` brigam com o campo livre de "Outro". O QA da Task 112 já esbarrou nisso.
- Lista: `À vista` · separador · `2x` a `12x` roláveis · separador · `Outro…`. "À vista" fora da área rolável, para o caminho de volta ser sempre alcançável.
- Cada opção mostra **o total da compra** naquele número de vezes (`valorCentavos * n`). Com valor zero, só o número de parcelas.
- **O gatilho nunca exibe `1x`** — é "À vista". É o ponto da mudança.
- Saem `BOTAO_PARCELA` e `ajustarParcelas`. Rótulo alternado, legenda do total, `numeroParcelas`, `podeParcelar` e `ehParcelado` ficam **como estão**.

*(Checkpoint: QA de interface nos dois viewports, conferindo contra o mock. O gatilho diz "À vista" em repouso e "12x" após escolher; o rótulo vira "Valor da parcela" e a legenda mostra o total; "Outro" aceita 18 e o gatilho passa a "18x"; escolher "À vista" volta o rótulo para "Valor" e some a legenda. No banco: uma compra 12x cria 12 parcelas com o mesmo `numeroParcelas` de antes — a prova de que nenhuma regra mudou. Medir a 390px que o grupo não estoura a largura com um valor de cinco dígitos.)*

---

### M37 — Posições em cartões no mobile ✅

**Status:** ✅ **concluído.** Requisitos §3.20, Design §26.

**Corrige o defeito aberto no M32:** a tabela pedia 391px num container de 284px, com a coluna Líquido terminando 160px além da borda. Esconder Taxa não bastou.

**Mock normativo:** https://claude.ai/code/artifact/4733c21c-1997-4938-bdbc-1996dddbaa4c — traz o cabeçalho antes e depois, o grupo expandido, a posição vencida e o menu aberto.

**O desktop não muda.** É divergência responsiva deliberada: card e tabela a partir de `sm`, título com divisor e cartões abaixo.

---

**Task 135. A seção externa perde o card no mobile**
✅ **Concluída** — commit `f86c32d`

`app/(protegido)/investimentos/investimentos-client.jsx`. Requisitos §3.20.2, Design §26.2.

- `CardGrupo` e `CardParado` mantêm o card **a partir de `sm`** e viram título com `border-b` abaixo dele.
- **`CardParado` acompanha** (decisão do usuário): sem isso, o "Disponível em conta" seria o único card sobrando na lista.
- Fonte do cabeçalho reduzida no mobile. O `truncate` do nome **fica** — encolher a fonte adia o corte, não o elimina.

*(Checkpoint: QA de interface nos dois viewports. A 390px não há borda de card nos grupos nem no parado, e há divisor entre eles; a partir de `sm` o card volta com o mesmo aspecto de hoje. Medir que a altura do cabeçalho diminuiu no mobile e que o nome longo ainda trunca em vez de vazar.)*

---

**Task 136. As posições viram cartões no mobile**
✅ **Concluída** — commit `f86c32d`

`investimentos-client.jsx` e `liquidar-ativo.jsx`. Requisitos §3.20.3 a §3.20.5, Design §26.1, §26.3 e §26.4.

- **Duas árvores por classe**, `hidden sm:block` e `sm:hidden` — nunca detecção de breakpoint em JS, que quebraria na renderização do servidor.
- Cartão: título com emissor e produto, `DropdownMenu` à direita, e quatro linhas de rótulo e valor. **Bruto e Líquido com o mesmo peso.**
- **`LiquidarAtivo` vira controlado** — ganha `aberto`/`onAbertoMudou` opcionais, mantendo o comportamento atual quando não os recebe. Mesmo arranjo de `MenuDaConta`.
- Vencido: selo no título, data em vermelho, cartão com borda e fundo de alerta.
- A regra que escondia a coluna Taxa no mobile **some**: abaixo de `sm` não há mais tabela.

*(Checkpoint: QA de interface. **A asserção que faltou na Task 134:** medir o container com `overflow-x-auto` — `scrollWidth <= clientWidth` — e não só a página. Conferir que a 390px nenhum valor fica fora da borda; que os quatro rótulos aparecem em cada cartão; que o menu abre e liquida; que a posição vencida traz o selo no título; e que **a partir de `sm` a tabela volta intacta**, com as cinco colunas. Usar `:visible` em todos os locators — os dados existem duas vezes no DOM.)*

---

### M38 — Ação da posição por hover e vocabulário ✅

**Status:** ✅ **concluído.** A Task 139 foi acrescentada depois, quando o usuário testou em dev. Requisitos §3.21, Design §27.

**Mock normativo:** https://claude.ai/code/artifact/d250b26d-9046-4267-bf48-912f04472a03

---

**Task 137. Ação por hover, com pista e foco**
✅ **Concluída** — commit `1fd7fe0`

`investimentos-client.jsx`. Requisitos §3.21.1 a §3.21.3, Design §27.1.

- Sexta coluna sem cabeçalho, largura mínima, **sempre presente** — o botão nunca desloca dado.
- Pista `⋯` em `opacity-40`, que some quando o botão aparece. Vermelha e mais forte na posição vencida.
- **Revelação por `group-hover` E `group-focus-within`.** Sem o segundo, tabular leva o foco a um botão invisível.
- Só no desktop: o mobile já tem o menu de três pontos do M37.

*(Checkpoint: QA de interface. Em repouso a pista está visível e o botão não; com o cursor na linha, inverte. **Medir que a largura das colunas de valor não muda** entre os dois estados — é o ponto da coluna dedicada. E tabular até o botão revela ele, o que se verifica por `document.activeElement` e opacidade computada.)*

---

**Task 138. "Liquidar" só para vencido**
✅ **Concluída** — commit `1fd7fe0`

`lib/ativos.js`, `investimentos-client.jsx` e `liquidar-ativo.jsx`. Requisitos §3.21.4, Design §27.2.

- Uma constante em `lib/ativos.js`: vencido → "Liquidar", em aberto → "Resgatar". Quatro pontos de uso — botão do desktop, item de menu do mobile, título do modal e rótulo do campo de data.
- **A Server Action não muda:** é `liquidarAtivo` nos dois casos.
- Colisão com o "Resgatar" da conta aceita conscientemente (Requisitos §3.21.4).

*(Checkpoint: QA de interface nos dois viewports. Uma posição em aberto diz "Resgatar" no controle e no título do modal; a vencida diz "Liquidar" nos dois. Conferir que **o menu de conta continua com o seu próprio "Resgatar"**, que é outra operação — é a colisão aceita, e o QA registra que ela existe.)*

---

**Task 139. Contraste do controle, e o `/NN` que não funcionava**
✅ **Concluída** — commit `6fcefff`

`app/globals.css`, `tailwind.config.js`, `liquidar-ativo.jsx` e `investimentos-client.jsx`.

**Dois defeitos relatados pelo usuário**, e um terceiro achado ao investigá-los.

1. **"Resgatar" não tem contraste.** A variante `ghost` não desenha fundo, então o botão revelado no hover lê como texto solto e se mistura com o valor Líquido ao lado. Ganha fundo e borda próprios.
2. **Nenhum dos dois muda ao ser apontado.** O "Liquidar" traz `hover:bg-saida-credito`, que é a **mesma cor do estado de repouso** — anula o realce em vez de criá-lo. Os dois passam a ter um estado visível de cursor sobre o botão.
3. **O modificador `/NN` não gera CSS neste projeto.** Os tokens guardam hexadecimal (`--saida-credito:#FB7185`) e o Tailwind 3 só aplica opacidade sobre variáveis que guardam canais. A classe é descartada em silêncio: `.bg-destructive\/10` **não existe** no CSS compilado. São **7 usos inertes**, e é por isso que a posição vencida aparece sem fundo e o selo "Vencido" sem pílula.

**A correção é cirúrgica, não estrutural** (decisão do usuário): tokens dedicados para os poucos tons translúcidos necessários, em vez de converter os ~40 tokens do `globals.css` para canais — o que seria refatoração do design system e arrastaria as specs que os documentam como hexadecimal.

*(Checkpoint: QA de interface. Ler o **CSS compilado** e confirmar que as classes novas existem — foi a ausência delas que revelou o defeito, e é a única verificação que o pega. Na tela: o botão em repouso tem fundo distinto do da linha; apontado, muda de novo; a linha vencida tem fundo; o selo tem pílula. Medir por `getComputedStyle`, comparando as cores dos três estados entre si.)*

---

### M39 — Defasagem e pro rata no IPCA+ ✅

**Status:** ✅ **concluído.** Requisitos §3.23, Design §30.

**Corrige um erro de 0,8%** encontrado ao conferir um CDB do BMG contra a corretora: R$ 7.412,03 no extrato contra R$ 7.351,58 no app. O M36 aplica meses de calendário inteiros; um título indexado ao IPCA acumula em **janelas do dia 15**, com o índice **defasado** e distribuído **pro rata por dias úteis**.

A convenção reproduzida bate com **R$ 1,77** de resíduo, que é a projeção ANBIMA da janela aberta — fora de escopo, como a marcação a mercado.

---

**Task 145. A defasagem vira campo do ativo**
✅ **Concluída** — commit `59a1cef`

`prisma/schema.prisma`, migration e `registrar-ativo.jsx`. Requisitos §3.23.3, Design §30.1.

- `defasagemMeses Int @default(2)` no `Ativo`. `Int` com default, não `Int?`: um nulo obrigaria toda leitura a decidir o que fazer com a ausência.
- O formulário mostra o campo **só quando a estratégia é Inflação**, com 2 sugerido e ajuda dizendo que a corretora costuma chamar de "M-2".
- `registrarAtivo` valida `>= 0`.

*(Checkpoint: QA de interface. O campo aparece ao escolher Inflação e some nas demais estratégias; um ativo IPCA+ nasce com o valor informado; e o **BMG existente ficou com 2** pela migration.)*

---

**Task 146. O fator por janelas defasadas**
✅ **Concluída** — commit `59a1cef`

`lib/rendimento.js` e testes. Design §30.2.

Substitui `fatorInflacao`. Recebe a série mensal inteira e as datas, porque o recorte agora depende de janelas móveis.

- Janelas `[15/M, 15/M+1)`; cada uma aplica o IPCA de `M − defasagemMeses`.
- **Pro rata por dias úteis**, com a série do CDI como calendário — mesmo uso do pré-fixado.
- **A primeira janela conta a partir da aquisição**, não do dia 15: foi isso que fechou a conta.
- Sem piso, vencimento truncando, spread inalterado.

*(Checkpoint: teste unitário reproduzindo **o caso real do BMG** — R$ 7.000 a IPCA+8,92% comprado em 08/04, com os IPCAs de fev a jul, resultando em R$ 7.413,80 ± 0,05. Mais: defasagem 0 usa o mês da própria janela; janela integralmente vivida dá o fator cheio; e um mês sem índice publicado não quebra.)*

---

**Task 147. A tela usa a defasagem do título**
✅ **Concluída** — commit `59a1cef`

`page.jsx` e `lib/rendimento.js`. Design §30.2.

- `valorCorrigido` repassa `defasagemMeses` e o calendário.
- A janela de sincronização do índice recua `defasagemMeses` meses — senão faltam os meses antigos que a defasagem exige.

*(Checkpoint: QA contra o ativo real do BMG, conferindo R$ 7.412,03 ± R$ 2. Conferir que os outros cinco indexadores não se moveram e que o Disponível segue intacto.)*

---

### M40 — Projeção ANBIMA do IPCA e defasagem M0 ✅

**Status:** ✅ **concluído.** Requisitos §3.24, Design §31.

**Corrige um título que não rende.** Um CDB com defasagem **M0** aponta hoje para um mês futuro, nunca acha o índice e rende **só o spread, em silêncio** — um IPCA+ que se comporta como pré-fixado. A correção é de uma linha, mas expõe o problema real: M0 depende sempre do índice do mês corrente, que o Banco Central só publica no mês seguinte.

Daí a **quarta fonte externa** do projeto, e a primeira **sem contrato de API**: a página pública de VNA da ANBIMA, que traz a projeção do IPCA do mês aberto. Toda a arquitetura do marco é organizada em torno de uma restrição do usuário — **falhar em ler a ANBIMA não pode comprometer o cálculo**; no máximo um pequeno ícone de atenção ao lado do valor bruto.

Conferido contra dois títulos do Banco Fibra: **+R$ 0,23** e **−R$ 0,63** em R$ 5.000.

---

**Task 148. M0 aplica o mês da própria janela**
✅ **Concluída** — commit `1ab41ab`

`lib/rendimento.js` e testes. Requisitos §3.24.1, Design §31.1.

Uma linha, e a mais urgente do marco — hoje qualquer M0 cadastrado rende errado sem nenhum sinal.

- `-(defasagemMeses - 1)` vira `-Math.max(defasagemMeses - 1, 0)`.
- Comentário registrando que o mapa rótulo→deslocamento foi ajustado em dois pontos (0 e 2) e que defasagem 1 é extrapolação.

*(Checkpoint: teste unitário com defasagem 0 aplicando o IPCA do próprio mês da janela, e defasagem 2 continuando no mês anterior. Um teste de regressão fixando que o caso do BMG não se move.)*

---

**Task 149. A janela da compra volta a contar pro rata**
✅ **Concluída** — commits `7984ae2` (a unificação decidida) e `e542ae2` (a correção, depois do checkpoint reprovar)

`lib/rendimento.js` e testes. Requisitos §3.24.5, Design §31.1.

**A unificação foi decidida, implementada e reprovada no checkpoint.** A leitura nova do BMG, em 01/09, mostrou que a exceção do §30.2 é real — só não é geral. A regra final é **assimétrica** (Requisitos §3.24.5):

- **Defasagem 0**: primeira janela é a que contém a compra — `dia < 15 ? mês anterior : mês da compra` — e a contagem começa no dia da compra.
- **Defasagem ≥ 1**: primeira janela é a primeira posterior à compra — o ramo do M39, preservado.
- `de = max(início da janela, aquisição)` dentro do laço; o denominador segue sendo a janela inteira.

*(Checkpoint: **cumprido**. Os três extratos, todos lidos em 01/09, com calendário real do CDI e agosto a −0,28%: BMG +R$ 1,52, Fibra 1 +R$ 1,92, Fibra 2 +R$ 1,05. O par de testes que fixa a assimetria usa a mesma compra e o mesmo corte, mudando só a defasagem.)*

---

**Task 150. A tabela da projeção**
✅ **Concluída** — commit `ced23eb`

`prisma/schema.prisma` e migration. Design §31.2.

- `ProjecaoIndice` com `@@id([serie, mes])`, `valor`, `fechado`, `capturadoEm`.
- **Separada de `IndiceMensal`**, e o comentário do schema diz por quê: uma linha projetada ali dentro fecharia a lacuna e o índice real do mês nunca mais seria buscado.

*(Checkpoint: `npx prisma migrate dev` sem reset e sem tocar em `IndiceMensal`. Conferir no banco que as linhas de IPCA existentes seguem intactas — a migration é aditiva.)*

---

**Task 151. O leitor da página da ANBIMA**
✅ **Concluída** — commit `39e9df9`

`lib/anbima.js` e testes. Requisitos §3.24.4, Design §31.3.

- `extrairProjecao(html)` **pura**, e `buscarProjecaoIPCA()` fazendo a rede. Mesmo contrato do `lib/bc.js`: `{ projecao }` ou `{ erro }`, **nunca lança**, timeout de 15s.
- Decodificação **ISO-8859-1** — a página não é UTF-8.
- Âncora no **código Selic `760199`** (NTN-B), não em posição de coluna: a mesma tabela tem NTN-C e LFT.
- Validação no parse: número converte, `|valor| <= 5`, marca em `{F, P}`, data `dd/mm/aaaa`. Qualquer desvio vira `{ erro }`.
- Mês de referência derivado da data de validade: `dia >= 15 ? mês dela : mês anterior`.

*(Checkpoint: testes contra **fixture salva** do HTML real, sem rede — extrai −0,28%, marca P, mês agosto/2026. Mais os caminhos de falha, que são o ponto da task: HTML vazio, HTML sem o bloco da NTN-B, valor absurdo, data quebrada — **nenhum deles lança**, todos devolvem `{ erro }`.)*

---

**Task 152. A sincronização da projeção**
✅ **Concluída** — commit `90e4135`

`lib/actions/investimentos.js`. Requisitos §3.24.6, Design §31.4.

- `sincronizarProjecao(serie)`: linha guardada com menos de 12h devolve sem tocar a rede.
- Sucesso faz upsert sobrescrevendo o mês; erro faz `console.error` e devolve o guardado, que pode ser `null`.
- `next: { revalidate: 3600 }` no fetch.
- **Recuo de 30min após falha, não previsto no Design §31.4.** O cache de 12h se apoia em `capturadoEm`, e uma falha não atualiza esse campo — com a ANBIMA fora do ar, o cache nunca fecharia e **cada render pagaria o timeout inteiro**. Carimbar `capturadoEm` na falha resolveria, mas faria a linha mentir sobre quando o valor foi lido, e é esse campo que decide se o dado está fresco. O recuo é estado de processo: reinício zera, cada instância tem o seu, e está documentado como proteção contra o caso comum, não garantia distribuída.

*(Checkpoint: com o banco vazio da tabela, uma chamada grava a projeção; a segunda seguida não emite requisição. **Com a URL trocada para um host inválido, a chamada devolve o valor guardado e a página carrega normalmente** — é o requisito do marco, e é aqui que ele se verifica.)*

---

**Task 153. As janelas viram um valor de retorno**
✅ **Concluída** — commit `ef45278`

`lib/rendimento.js` e testes. Design §31.6.

- `janelasDeInflacao(...)` extraída do laço; `fatorInflacao` vira um reduce sobre ela; `inflacaoIncompleta(...)` responde se alguma janela ficou sem índice.
- `valorCorrigido` **não muda de assinatura** — nenhum teste existente é reescrito.
- `corrigirPosicoes` funde a projeção nos índices, com **o publicado ganhando sempre**, e passa `incompleto` para o cliente ao lado de `valor` e `liquido`.

*(Checkpoint: teste unitário — janela sem índice nenhum marca incompleto; janela servida pela projeção **não** marca; posição não indexada à inflação nunca marca. E que `fatorInflacao` devolve exatamente o mesmo número de antes da extração, para os casos do BMG e dos Fibra.)*

---

**Task 154. O ícone de atenção ao lado do Bruto**
✅ **Concluída** — commit `e719b05`

`app/globals.css`, `tailwind.config.js`, `investimentos-client.jsx`, `page.jsx` e `lib/rendimento.js`. Requisitos §3.24.7, Design §31.7.

**Mock publicado e aprovado antes de codar.**

- Token `--atencao: #FBBF24`, novo — os `--alerta-*` existentes são vermelhos e significam erro. Alias de um hexadecimal já presente na paleta, pela mesma razão da régua do Design §14.4.
- `TriangleAlert` `h-3.5 w-3.5 shrink-0` antes do número, nas **duas árvores**: `<td>` do Bruto no desktop e `LinhaDado` no cartão do mobile.
- `title` e `aria-label` iguais, nomeando o mês que faltou.

- **`mesesSemIndice()` não estava previsto.** O aviso nomeia o mês, e `inflacaoIncompleta` só devolvia um booleano. A função nova devolve a lista de meses do índice que faltaram, e o predicado passa a ser derivado dela — os testes da Task 153 seguem válidos.

*(Checkpoint: **cumprido**, doze verificações. Com a projeção lida, nenhum ícone e o M0 em R$ 5.154,31; com o mês corrente ausente, ícone só no M0. O aviso diz "Índice de agosto não obtido"; a cor computada é `rgb(251, 191, 36)`; mobile a 390px sem transbordo, medido no container; nenhum `pageerror`.)*

**Duas coisas que o QA corrigiu:**

1. **Apagar a linha da `ProjecaoIndice` não simula a ANBIMA fora do ar** — a action simplesmente busca de novo, e a primeira versão do roteiro mediu o estado errado sem perceber. O estado real é ter uma captura **recente de um mês que não serve**: o cache de 12h devolve ela sem tocar a rede, e o mês corrente segue ausente.

2. **A coluna alarga**, de 142,0px para 164,5px. O Design §31.7, o mock e o comentário do código diziam que não. A propriedade que o `inline-flex` de fato garante — e que passou a ser medida — é o alinhamento **entre as linhas**: a coluna alarga inteira, e a borda direita dos números continua a mesma na linha com aviso e na sem.

---

### M41 — Redesenho da Visão mensal: cinco blocos novos ✅

**Status:** ✅ **concluído.** Requisitos §3.25, Design §32.

**Mock normativo:** https://claude.ai/artifact/53KDwndrFL8P7rrPJj37u5 (artboards Computador e Celular)

**A tela tem de sair igual ao mock.** O Design §32 traz todas as medidas, cores e textos, e o §32.9 os números medidos nele. Nos checkpoints abaixo, layout se prova por `boundingBox()` e `getComputedStyle()` contra essas tabelas, nas larguras de **1280, 800 e 390 px**, não por impressão visual.

**A ordem das tasks mantém a tela funcionando.** Cada uma troca um bloco antigo pelo novo; os que ainda não foram trocados ficam abaixo (Design §32.7). A 155 e a 156 vêm primeiro; a 159 depende da 158, e a 160, da 159. A 161 e a 162 dependem da 158, que cria a linha de lançamento usada pelas duas. A 163 é a última.

| Task | Bloco antigo que sai |
|---|---|
| 156 | Título e três cards de resumo |
| 157 | Seletor em pílula |
| 158 | Saídas no débito |
| 161 | Saídas no crédito |
| 162 | Entradas |
| 163 | Investimentos |

**O que o mock não mostra** está em tabelas no Design: §32.8 (Tasks 156 a 159), §32.10 (161) e §32.11 (162). Ler antes de começar cada uma.

---

**Task 155. Fonte Geist, paleta verde e tokens do redesenho**

✅ **Concluída** — commit `f70d295`

`app/globals.css`, `tailwind.config.js`, `app/layout.jsx`, `app/manifest.js`, `scripts/gera-icones.mjs`, os ícones de `public/` e os 13 arquivos com `text-destructive`. Design §16.1, §19.2 e §32.1.

- `body` passa a usar a Geist, que hoje é carregada e nunca aplicada (o CSS declara Arial).
- **Os neutros cinza viram verde-escuros**, com os valores da tabela do §16.1. As cores com significado não mudam.
- Tokens novos do §32.1, com o mapeamento no Tailwind.
- Cor da barra do navegador e da abertura do app instalado acompanham.
- **Ícone com fundo em degradê verde, luz de cima**, no lugar da cor lisa. Cores e método no Design §19.2.
- `text-destructive` vira `text-texto-alerta` em todo o app, inclusive nos `hover:` das lixeiras. `--destructive` e o botão de excluir não mudam. **Não** confundir com `text-destructive-foreground`, que fica.
- **Atinge o app inteiro.** É task separada para que uma quebra em outra tela apareça aqui, e não misturada ao redesenho.

*(Checkpoint — fonte: `getComputedStyle(document.body).fontFamily` começa pela Geist. Nas 10 telas — Login, Visão mensal, Transações, Projeção, Investimentos, Lançamento, Contas, Categorias, Valores padrão e Usuários —, a 1280 e 390 px, nada transborda: medir `scrollWidth > clientWidth` no documento **e** em cada contêiner `overflow-x-auto`, comparando com o estado anterior à troca. Atenção à tabela de Investimentos e aos indicadores da Projeção no celular, que já trabalham no limite da largura.*

*Cores: `grep` não acha mais `#131316`, `#1B1B1F`, `#232328`, `#2E2E34`, `#32323A`, `#8C8C96`, `#F4F4F5` nem `#DEDEE1` em `app/`, `components/`, `lib/` e `scripts/`. Restam `#A1A1AA` só em `--categoria-cinza` e nos `--chart-*`, sem uso. Nenhum `text-destructive` além do `-foreground`, e `.text-texto-alerta` existe no CSS compilado. Nas 10 telas, varrer os textos visíveis e calcular o contraste contra o fundo efetivo: nenhum abaixo de 4,5, fora os desabilitados. Conferir também com uma janela, um menu e uma lista de seleção abertos, e com uma mensagem de erro na tela. Realce de cursor visível nos botões `outline`, `secondary` e `ghost`. `/manifest.webmanifest` e a meta `theme-color` com `#060C09`.*

*Ícones: nos três PNGs, a coluna da esquerda vai de `#224635` no topo a `#08110C` na base, passando por `#13291F` a 45% da altura (tolerância de 2 níveis); alfa 255 em todos os pixels; recorte igual ao de antes no log do script. Os dois vãos entre os braços e o corpo mostram o degradê, e os olhos continuam pretos. Screenshot do ícone e de Transações, Projeção e Investimentos, porque a paleta só foi vista pelo usuário na Visão mensal.)*

---

**Task 156. Bloco principal: Disponível, barra e legenda**

✅ **Concluída** — commit `1d6dce7`

`lib/barra-mes.js` (novo, com testes), componente novo em `components/visao-mensal/`, `visao-mensal-client.jsx`, `page.jsx`, `loading.jsx` e `error.jsx`. Requisitos §3.25.1 e §3.25.2, Design §32.2 a §32.5 e §32.7.

- Função pura da barra e testes: com sobra, déficit, partes zeradas, tudo zero, Já gasto negativo e resíduo de ponto flutuante (disponível de −0,001 não é déficit).
- Contêiner novo: 1120 de largura máxima, com o padding do §32.2. Saem o título e os três cards.
- Valor, frase, barra e legenda nas variantes de computador e celular. O **seletor atual fica provisoriamente** no topo do bloco; a Task 157 o troca.
- O bloco principal sai do `key={mes-ano}`; o restante permanece nele (§32.5).
- `loading.jsx` e `error.jsx` acompanham o contêiner novo.

*(Checkpoint: Vitest cobre a função, incluindo os dois cenários do fim do §32.9. Na tela, em 1280, 800 e 390 px: posição e largura do bloco, tamanho da fonte do valor, altura da barra e colunas da legenda batem com o §32.9. Soma das larguras dos segmentos mais os espaços = largura da barra. As quatro partes da legenda somam as Entradas num mês sem déficit; num mês em déficit, não há segmento Livre, o marcador existe e a frase muda de texto e de cor. Fundo computado do segmento Previsto contém `repeating-linear-gradient`. Trocar de mês pela seta **não** recria a barra — guardar uma referência ao nó antes e comparar depois. Screenshot do bloco nas duas variantes, por ser layout novo.)*

---

**Task 157. Seletor de mês: faixa, grade e linha do celular**

✅ **Concluída** — commit `48b1a92`

`components/visao-mensal/seletor-periodo.jsx`. Requisitos §3.25.2, Design §32.3 (partes 1 e 2) e §32.4.

- Faixa com 5 meses a partir de 1001 px e 3 entre 768 e 1000 px. Vizinhos clicáveis, mês exibido ao centro com o ano.
- Grade no `Popover` do computador e no `Sheet` do celular, com "Ir para o mês atual".
- Celular: seta, nome do mês, seta. O nome abre a grade. O arrasto lateral continua.
- `useNavegacaoPeriodo` é reaproveitado sem mudança. Remover a pílula e os tokens `--periodo-bg` e `--periodo-hover`, que só ela usa. **`--periodo-fg` fica**: a Projeção o usa nas barras simuladas.

*(Checkpoint: a 1280 px, 5 meses visíveis, com larguras do §32.9; a 800, 3; a 390, a faixa não está visível. Clicar no vizinho mais distante muda a URL para o mês certo **atravessando a virada de ano** nos dois sentidos. Na grade: trocar de ano, escolher um mês, "Ir para o mês atual", fechar com Escape e clicando fora. Exatamente um `<h1>` acessível por largura. Tabular até um vizinho mostra o contorno de foco. No celular, tocar no nome abre o `Sheet`, e o arrasto ainda troca o mês.)*

---

**Task 158. Saídas no débito: bloco e listas**

✅ **Concluída** — commit `72f3f89`

Componentes novos em `components/visao-mensal/` (o bloco e a linha de lançamento), `lib/datas.js` (com teste) e `visao-mensal-client.jsx`. Requisitos §3.25.3, Design §32.6 (tudo, menos o formulário) e §32.8.

- Logo abaixo do principal: contas a pagar à mostra; "N resolvidas" e "N outras saídas" recolhidas.
- A linha inteira da conta é o botão. Ela abre o **formulário atual**, movido sem mudança de comportamento; a Task 159 o redesenha.
- **Linha de lançamento** como componente próprio, reutilizada pelas Tasks 161, 162 e 163, e `formatarDiaMes`, que preserva a correção de data da Task 81.
- O bloco antigo de Saídas no débito sai por inteiro.
- Os casos do §32.8: mês encerrado, nenhuma despesa cadastrada, nenhuma saída.

*(Checkpoint: Vitest cobre `formatarDiaMes` com uma data à meia-noite UTC e outra à meia-noite de São Paulo — as duas mostram o mesmo dia. Na tela, com despesas e saídas criadas pelo QA: contadores e somas do cabeçalho, das resolvidas e das outras saídas batem com o banco, no singular e no plural. Alturas do §32.9; linhas de 50 px, sem borda entre as contas a pagar. Pagar uma conta a leva para as resolvidas e **não** a faz aparecer em outras saídas. Um aporte e uma despesa padrão no crédito não aparecem. Todas resolvidas → "Tudo resolvido neste mês." e nenhum contador. Sem despesa padrão → nem contador nem essa frase. Mês passado com pendente → "não registrado" e "N não registradas". O Disponível é o mesmo de antes da task.)*

---

**Task 159. Saídas no débito: formulário de pagamento**

✅ **Concluída** — commit `09f50f5`

O componente da Task 158 e `components/campo-valor.jsx`. Requisitos §3.25.3, Design §32.6 (formulário) e §32.8.

- Campos, botões, avisos e textos exatamente como no §32.6: "Marcar como paga" no lugar de "Consolidar".
- 4 campos numa linha a partir de 1001 px; 2 por linha abaixo disso.
- "Apagar lançamento" e "Desfazer" confirmam no próprio botão. O `window.confirm` fica só ao zerar o valor de uma conta já paga.
- `CampoValor` ganha props opcionais de classe; sem elas nada muda nas outras telas.
- As Server Actions não mudam.

*(Checkpoint: os quatro campos com 44 px de altura e as larguras do §32.9 nas três janelas, todos com o mesmo fundo, borda e tamanho de fonte. Fluxo completo com uma despesa **criada pelo QA**, conferindo no banco a cada passo: pagar com valor alterado; editar; apagar em dois toques, sendo que um só não apaga; resolver com R$ 0,00 sem criar lançamento; desfazer. Os três erros aparecem com `role="alert"`. Abrir uma segunda linha fecha a primeira; trocar de mês fecha o formulário. A 390 px, "Cancelar" e "Salvar" na mesma linha ao editar uma conta paga. O campo Valor de `/lancamento` e `/valores-padrao` mede o mesmo que antes. Screenshot do formulário a 1280 e a 390 px.)*

---

**Task 160. Última conta usada vem preenchida**

✅ **Concluída** — commit `827e138`

`page.jsx` e o formulário da Task 159. Requisitos §3.25.3, Design §32.6 ("Última conta usada").

- Uma consulta a mais no `Promise.all` da página. Sem mudança de schema.
- Ordem do valor inicial: conta do lançamento, última conta usada naquela despesa, única conta corrente, vazio. Extrair como função pura, com testes.

*(Checkpoint: Vitest cobre as quatro situações, mais a de a última conta não existir mais entre as contas correntes. Na tela, com duas contas e uma despesa de QA: paga num mês com a conta B, ela vem com a conta B no mês seguinte; resolver um mês posterior com R$ 0,00 não muda isso; uma despesa nunca paga vem com "Selecione".)*

---

**Task 161. Bloco Faturas**

✅ **Concluída** — commit `369eb3e`

Função pura em `lib/` (com testes), componente novo em `components/visao-mensal/`, `visao-mensal-client.jsx` e `loading.jsx`. Requisitos §3.25.4, Design §32.10.

- Entra logo abaixo do bloco novo de Saídas no débito e **substitui Saídas no crédito**. As compras usam a linha de lançamento da Task 158.
- Uma linha por cartão, em ordem de vencimento, que abre as compras. Só leitura: nenhuma ação sobre a fatura.
- Linha "Ainda previsto em gastos recorrentes" no lugar de "Estimado restante", com o mesmo valor. `comporMes` não muda.
- Remover a alternância "Por dia / Por cartão" e o código que só ela e o bloco antigo usavam. O bloco antigo de Entradas continua usando `BlocoPorDia` até a Task 162.

*(Checkpoint: Vitest cobre a ordem dos cartões, o vencimento limitado ao fim do mês (dia 31 em fevereiro), a ordem cronológica das compras e o estorno abatendo o total. Na tela, com dois cartões e compras criados pelo QA: medidas do §32.10 em 1280, 800 e 390 px; soma dos cartões = total do cabeçalho; previsto do bloco + contas a pagar do débito = Previsto do bloco principal, e resolvidas + outras saídas + total de Faturas = Já gasto. "vence em" e "venceu em" corretos num mês futuro e num passado. Parcela mostra "X de Y"; estorno, sinal negativo na cor `--entrada`. Os dois cartões abertos ao mesmo tempo, e ambos fechados ao trocar de mês. A 390 px, a linha de previsto ocupa uma linha só com um valor na casa dos milhares. Mês futuro sem compras mostra só o previsto; mês com faturas fechadas não mostra a linha. O Disponível é o mesmo de antes da task. Screenshot do bloco com um cartão aberto, a 1280 e a 390 px.)*

---

**Task 162. Bloco Entradas**

✅ **Concluída** — commit `76d5662`

Componente novo em `components/visao-mensal/`, `lib/consolidacao.js` e `visao-mensal-client.jsx`. Requisitos §3.25.5, Design §32.11.

- Receitas padrão à mostra, com o ajuste do mês no formulário novo; "N outras entradas" recolhida.
- Regras do ajuste sem mudança: abre zerado, só salva acima de zero, "Usar padrão" remove. As Server Actions não mudam.
- `buscarEntradas` passa a incluir a categoria.
- O bloco antigo de Entradas sai, e com ele `BlocoPorDia` e o detalhe por dia.

*(Checkpoint: com receitas padrão e entradas criadas pelo QA, medidas do §32.11 nas três larguras. Total do cabeçalho = frase do bloco principal = receitas + outras entradas. Ajustar uma receita **criada pelo QA**: conferir no banco que só o mês exibido mudou, que "ajustada" aparece, que o Disponível acompanha e que o mês seguinte segue com o padrão; "Usar padrão" apaga o ajuste. "Salvar" desabilitado em zero. Um resgate aparece com o texto próprio; um estorno não aparece. A 390 px, "Usar padrão" na linha de cima, "Cancelar" e "Salvar" juntos embaixo. Screenshot com o formulário aberto, a 1280 e a 390 px.)*

---

**Task 163. Bloco Investimentos e limpeza final**

✅ **Concluída** — commit `f8bee23`

*(Reescrita antes de começar: a versão original punha os aportes atrás do item "Investido" da legenda. Ver o descarte em Requisitos §3.25.6.)*

Componente novo em `components/visao-mensal/`, `lib/consolidacao.js`, `page.jsx`, `visao-mensal-client.jsx` e `loading.jsx`. Requisitos §3.25.6, Design §32.12 e §32.13.

- Bloco novo no fim da tela, com um aporte por linha, sempre à mostra. Só consulta. O bloco principal não muda.
- `buscarInvestimentos` devolve os aportes um a um, com conta e data.
- O bloco antigo de Investimentos sai. Remover tudo o que o §32.13 lista e as consultas por dia. Conferir com `grep` que cada nome removido não tem mais uso: o build não acusa import nem identificador ausente.
- O esqueleto de carregamento passa a refletir os cinco blocos finais.

*(Checkpoint: com aportes criados pelo QA, dois deles na mesma conta: soma das linhas = total do cabeçalho = Investido da legenda = o total de antes da task; ordem de data. Medidas do §32.12 nas três larguras, com e sem aportes. Resgate e saída comum não aparecem no bloco. Nenhum botão no bloco nem na legenda. Conferência da tela inteira nas três larguras: cinco blocos na ordem, 20 px entre eles, sem transbordo e sem erro em `page.on("pageerror")` ao abrir todas as listas. Disponível de três meses — passado, atual e futuro — igual ao que a tela mostrava antes do M41. Screenshot da tela completa a 1280 e a 390 px, para comparar com o mock.)*

---

### M42 — Ajustes de layout da Visão mensal ✅

**Status:** ✅ **concluído.** Requisitos §3.25, §3.25.3, §3.25.4, Design §32.6, §32.9 a §32.12.

Ajustes pedidos pelo usuário depois de ver o M41 pronto, avaliados no mesmo mock (versão `1798561533-43b8`). Vale a mesma regra do M41: layout se prova por medida, contra as tabelas do Design, em 1280, 800 e 390 px.

O valor do Disponível também mudou neste marco (46 a 60 px no computador, peso 700), sem task própria, a pedido do usuário: commit `ace0a6a`.

---

**Task 164. Cabeçalho padronizado; total e subtítulo em Saídas no débito**

✅ **Concluída** — commit `c0fe5cb`

`components/visao-mensal/` (`bloco.jsx`, `saidas-debito.jsx`, `faturas.jsx`, `entradas.jsx`), `visao-mensal-client.jsx` e `loading.jsx`. Requisitos §3.25 e §3.25.3, Design §32.6 e §32.10 a §32.12.

- Divisória sob o título nos quatro blocos, como parte do cabeçalho comum.
- Sem divisória entre cartões em Faturas; a linha do cartão passa a 64,8 de altura.
- A primeira parte de um bloco não repete a divisória do cabeçalho.
- Saídas no débito mostra no cabeçalho o total do que já saiu (sem as contas a pagar) e, acima das contas a pagar, o subtítulo "3 a pagar · R$ 720,00".
- Mensagens de bloco vazio com o padding novo; o esqueleto de carregamento acompanha as alturas.
- Nenhuma consulta, cálculo ou Server Action muda.

*(Checkpoint: cabeçalho de 43,4 com borda inferior `--border` nos quatro blocos e as alturas novas do §32.9 a §32.12 nas três larguras. Com dados criados pelo QA: total do débito = resolvidas + outras = `composicaoDebito.real`; total do débito + total de Faturas = Já gasto; a pagar + previsto de Faturas = Previsto. Pagar uma conta soma o valor pago ao total e a tira do subtítulo; resolver com R$ 0,00 só a tira do subtítulo. Mês encerrado com pendentes: "N não registradas" sem valor, e o total sem elas. Tudo pago: "Tudo resolvido neste mês." no lugar do subtítulo. Só outras saídas, só outras entradas e só previsto: uma divisória, não duas. Disponível igual ao de antes. Screenshot da tela a 1280 e a 390 px.)*

---

**Task 165. Data da compra e tag de parcela em Faturas**

✅ **Concluída** — commit `01a8fe5`

`components/visao-mensal/linha-lancamento.jsx` e `faturas.jsx`. Requisitos §3.25.4, Design §32.6 e §32.10.

- Toda compra mostra a data da compra. Na parcela, é a da compra original, com a tag "5 de 10" antes dela.
- Tag e data não se separam quando a linha quebra.
- Nenhuma consulta, cálculo ou ordenação muda.

*(Checkpoint: com dados criados pelo QA, uma parcela mostra descrição, tag e data nessa ordem, com a mesma data em dois meses seguidos e o número da parcela avançando; compra à vista sem tag. Linha de 33,6 com e sem tag nas três larguras. A 390 px, com descrição longa, tag e data na mesma linha e nada além da largura do bloco. "Resgate de investimento" em Entradas segue quebrando normalmente. Screenshot do bloco a 390 px.)*

---

### M43 — Redesenho de Transações ✅

**Status:** ✅ **concluído.** Requisitos §3.26, Design §33.

Lista legível no celular, um mês por vez, com a busca em todos os meses. Mock na versão `1798562978-bb7a`. Vale a mesma regra do M41: layout se prova por medida, contra o Design §33.6, em 1280, 800 e 390 px.

---

**Task 166. Regras da lista e seletor de mês reutilizável**

✅ **Concluída** — commit `4da589e`

`lib/lista-transacoes.js` com testes, `components/visao-mensal/seletor-periodo.jsx`, `components/deslize-mes.js` (extraído de `visao-mensal-client.jsx`). Design §33.1 e §33.3.

- `filtrarTransacoes`, `montarMes`, `montarBusca` e `somarPorTipo`.
- `SeletorPeriodo` aceita `onIrPara`; sem ele, nada muda.
- `useSwipeMes` e `classeAnimacaoSwipe` saem da Visão mensal sem alteração.

*(Checkpoint: testes cobrindo acento e maiúscula, primeira parcela × demais, ordem no mesmo dia, data gravada à meia-noite UTC, virada de ano, só meses futuros e soma sem resíduo de centavos. Visão mensal: setas, grade e arraste funcionando como antes.)*

---

**Task 167. Tela nova: busca, filtros, mês e lista**

✅ **Concluída** — commit `74165b9`

`app/(protegido)/transacoes/` (`page.jsx`, `transacoes-client.jsx`, `filtros.jsx`, `lista.jsx`, `loading.jsx`; o detalhe atual vai para `detalhe-transacao.jsx`, sem alteração). Requisitos §3.26.1 a §3.26.3, Design §33.1 a §33.4, §33.6 e §33.7.

- Um mês por vez, abrindo no atual, com arraste no celular.
- Busca em todos os meses, com os futuros recolhidos; filtros por conta e categoria.
- Lista até 1000 px e tabela a partir de 1001.
- Remove a tabela antiga, a paginação, `components/ui/table.jsx` e `@tanstack/react-table`.

*(Checkpoint: medidas do §33.6 nas três larguras; a 390 px, valor visível em todas as linhas e nada transborda, nem dentro do card. Com dados criados pelo QA: só o mês de referência exibido; parcelas anteriores no grupo próprio; busca sem acento, separada por mês, futuros recolhidos, e limpar volta ao mês; filtros no mês e na busca; soma igual à do banco; mensagens de vazio; editar e apagar preservam mês, busca e filtros. No build de produção, a rota é dinâmica. Screenshot a 390 e a 1280 px.)*

---

**Task 168. Detalhe da transação**

✅ **Concluída** — commit `bffd38c`

`app/(protegido)/transacoes/detalhe-transacao.jsx`. Requisitos §3.26.2, Design §33.5.

- Preso à base no celular e centralizado no computador, com a aparência dos formulários da Visão mensal.
- Mesmos campos, ordem e regras. O foco volta à linha que abriu.

*(Checkpoint: nas duas larguras, posição, alturas de 44 e nada fora da tela, com rolagem interna quando não couber. Com dados criados pelo QA e conferidos no banco: editar um lançamento comum; numa parcela, conta, data e tipo ausentes, e "Aplicar às parcelas restantes"; aporte sem categoria e com conta de investimento; apagar comum, só uma parcela e as restantes. Foco de volta à linha após fechar. Screenshot a 390 px.)*

---

### M44 — Redesenho da Projeção ✅

**Status:** ✅ **concluído.** Requisitos §3.27, Design §34.

Leva à Projeção a linguagem visual das telas já redesenhadas. Mock na versão `1798565251-6768`. Vale a mesma regra do M41: layout se prova por medida, contra o Design §34.6, em 1280, 800 e 390 px.

---

**Task 169. Contêiner, cards de mês e valor abreviado**

✅ **Concluída** — commit `e2c5ffe`

Requisitos §3.27.1, Design §34.1 a §34.3.

- `formatarReaisCurto` em `lib/moeda.js`, com testes.
- Contêiner, `<h1>` só para leitores de tela, cards de mês e `loading.jsx`.
- O gráfico e o formulário mudam só na Task 170.

*(Checkpoint: testes de `formatarReaisCurto`, inclusive 999,99, 999,995, 1.000, negativo e zero. Com banco descartável: medidas dos cards nas três larguras, indicadores numa linha a 390 px com os três acima de R$ 10.000, mês sem investimento sem o indicador, `aria-label` por extenso, clique levando ao mês certo, foco visível, nada além da largura da tela. A 800 px a sobra lateral vem do formulário antigo e só some na Task 170, que repete esta verificação inteira.)*

---

**Task 170. Gráfico só no computador e formulário de simulação**

✅ **Concluída** — commit `335df5b`

Requisitos §3.27.2 e §3.27.3, Design §34.4 e §34.5.

- Gráfico em bloco, ausente abaixo de `md`.
- Formulário com os campos de 44, recolhível no celular, com resumo e "Limpar".

*(Checkpoint: nas três larguras, medidas do Design §34.6; a 390 px, gráfico fora da tela e sem aviso do Recharts no console; simular recolhe o formulário e leva o foco ao título; meses afetados com o valor novo e o "antes" corretos, e os demais iguais; parcelas além da janela contadas certo; "Limpar" restaura tudo; nenhuma transação criada no banco; cores das barras e balão; sem cartão, a mensagem. Screenshot a 1280 e a 390 px.)*

---

### M45 — Símbolo de crédito e débito ✅

**Status:** ✅ **concluído.** Requisitos §3.28, Design §35.

---

**Task 171. Ícone de crédito e débito nas contas e nos títulos da Visão mensal**

✅ **Concluída** — commit `0c247e5`

`lib/contas.js`, `app/(protegido)/transacoes/` (`lista.jsx`, `filtros.jsx`), `lancamento-client.jsx`, `valores-padrao-client.jsx`, `components/visao-mensal/` (`bloco.jsx` e os quatro blocos). Requisitos §3.28, Design §35.

- Trocar a carteira pelo cifrão na fonte única e ligar a ela Nova transação e Valores padrão.
- Ícone na lista, na tabela e no filtro de conta de Transações; modalidade por extenso na etiqueta do filtro ativo e nos rótulos de leitor de tela.
- Ícone colorido no título dos quatro blocos da Visão mensal (Design §35.4).
- Nenhuma regra, consulta ou texto de exclusão muda.

*(Checkpoint: com banco descartável e uma conta corrente e um cartão de mesmo nome: ícone certo em cada linha, a 390, 800 e 1280 px, com linhas de 55,2 e 44 como antes; filtrar por cada uma das duas traz só os lançamentos dela, com a etiqueta certa; nome longo com reticências na tabela e dentro do card na lista; `aria-label` com a modalidade. O mesmo ícone no detalhe, em Contas, em Nova transação e em Valores padrão, na lista e no campo Meio. Carteira só no menu. Na Visão mensal, os quatro ícones com a cor certa, cabeçalhos de 43,4 e totais na mesma posição. Screenshot só de Valores padrão, que não tem mock.)*

---

### M46 — Redesenho de Investimentos ✅

**Status:** ✅ **concluído.** Requisitos §3.29, Design §36.

Leva a Investimentos a linguagem visual das telas já redesenhadas. Mock na versão `1798573533-7c41`. Vale a mesma regra do M41: layout se prova por medida, contra o Design §36.7, em 1280, 800 e 390 px.

---

**Task 172. Contêiner, patrimônio e contas de investimento**

✅ **Concluída** — commit `1c16809`

`app/(protegido)/investimentos/` (`page.jsx`, `patrimonio.jsx`, `contas.jsx`), `components/visao-mensal/bloco.jsx`. Requisitos §3.29.1 e §3.29.2, Design §36.1 a §36.3.

- Contêiner, `<h1>` só para leitores de tela, patrimônio com barra e legenda, e contas no `Bloco`.
- O menu da conta e os formulários mudam na Task 173, e a Carteira, na 174.

*(Checkpoint: com banco descartável, medidas do Design §36.7 para os dois primeiros blocos nas três larguras; barra proporcional; parado zero, conta de nome longo e nenhuma conta cadastrada; valores iguais aos do banco.)*

---

**Task 173. Menu da conta e formulários de investimento**

✅ **Concluída** — commit `4903be7`

`components/janela.jsx`, `app/(protegido)/transacoes/detalhe-transacao.jsx`, `app/(protegido)/investimentos/` (`campos.jsx`, `usar-envio.js`, `movimentar-conta.jsx`, `registrar-ativo.jsx`, `menu-da-conta.jsx`). Requisitos §3.29.2 e §3.29.4, Design §36.3 e §36.6.

- `components/janela.jsx`, usada também pelo detalhe da transação, que não muda de aparência.
- Menu da conta na base da tela no celular e suspenso no computador.
- Aportar, resgatar, registrar ativo e registrar movimento na janela nova, com campos e botões de 44 e uma só versão dos botões de opção. Encerrar posição muda na Task 174, com o detalhe que o abre.
- Mesmas Server Actions, sem alteração.

*(Checkpoint: menu com os dois ícones nas duas formas e foco de volta ao botão; detalhe da transação com a mesma posição e as mesmas medidas de antes. Nas três larguras, campos de 44 dentro da janela, data em linha inteira no celular e janela inteira alcançável por rolagem. Com registros criados pelo QA e conferidos no banco: aportar, resgatar, registrar ativo nas três estratégias, movimento de crédito e de débito. Indexador e motivo acompanham a estratégia e a natureza; erro da ação aparece e os campos permanecem; reabrir começa limpo; data futura recusada. Screenshot de Registrar ativo a 390 px.)*

---

**Task 174. Carteira, detalhe da posição e carregamento**

✅ **Concluída** — commit `fb1a542`

`app/(protegido)/investimentos/` (`carteira.jsx`, `posicao.jsx`, `detalhe-posicao.jsx`, `encerrar-posicao.jsx`, `loading.jsx`; saem `investimentos-client.jsx` e `liquidar-ativo.jsx`). Requisitos §3.29.3, Design §36.1, §36.4, §36.5 e §36.8.

- Agrupamento, grupos, cards e tabela; detalhe com a ação; "Disponível em conta" sai.
- Formulário de encerrar posição, com o valor recebido preenchido com o líquido.
- `loading.jsx` e remoção do código antigo.

*(Checkpoint: medidas do Design §36.7 nas três larguras; página sem rolagem lateral, nada além da borda dos cards e nenhum controle abaixo de 44. Grupos por estratégia e por mercado, com somas iguais ao Investido e percentuais certos; "1 vencido" com o grupo fechado; vencida com Liquidar e as demais com Resgatar; aviso de índice no card, na linha e no detalhe; carteira vazia. Abrir pelo teclado, Voltar, Fechar e Esc, com o foco de volta à linha. Encerrar parcial e totalmente, conferindo o banco e a tela. `loading.jsx` com as alturas da tela pronta. Screenshot a 390, 800 e 1280 px.)*

---

### M47 — Puxar para atualizar ✅

**Status:** ✅ **concluído.** Requisitos §3.30, Design §37.

---

**Task 175. Gesto, atualização ao voltar e mascote**

✅ **Concluída** — commit `aa648c0`

`components/atualizar-ao-puxar.jsx`, `components/mascote.jsx`, `lib/gesto-puxar.js`, `app/(protegido)/layout.jsx`. Requisitos §3.30, Design §37.

- Gesto de puxar e atualização ao voltar do segundo plano, só abaixo de 768 px.
- Mascote em SVG animado, no espaço do gesto e no cabeçalho.
- Teste de conexão antes de atualizar, com aviso no gesto.

*(Checkpoint: testes das funções puras. No build de produção, com banco descartável e toque simulado a 390 px: lançamento criado direto no banco aparece ao puxar; puxão curto e puxão no meio da rolagem não atualizam; arraste lateral troca de mês e puxão que termina de lado não; mês, busca, filtro, grupo recolhido e texto digitado preservados. Voltar depois de 1 minuto atualiza sem mover a tela, e antes disso, com janela aberta ou com campo em foco, não. Sem rede, aviso e a mesma tela. Com um build novo no servidor, a página recarrega na versão nova. A 800 e 1280 px, nada acontece. Medidas do mascote nas duas posições e com movimento reduzido. No iPhone, o usuário confere depois do deploy.)*

---

### M48 — Receita padrão vira lançamento ✅

**Status:** concluído. Requisitos §3.31, Design §38.

**Deploy em duas partes:** as Tasks 176 a 178 sobem juntas; a 179, num push posterior.

---

**Task 176. Schema, rotina de lançamento e composição do mês**

✅ **Concluída** — commit `f73beee`

`prisma/schema.prisma` e migration, `lib/receita-padrao.js`, `lib/lancar-receitas.js`, `lib/projecao.js`, `lib/consolidacao.js`, `lib/actions/valores-padrao.js` (só o nome do model), `page.jsx` de Visão mensal, Transações e Projeção. Requisitos §3.31.2, Design §38.1 a §38.4.

- Colunas novas, `ConsolidacaoValorPadrao`, regras puras com testes, rotina nas três páginas e `comporMes` com um só conjunto de consolidações.

*(Checkpoint: testes de `mesesALancar` (início passado, atual e futuro; com e sem fim; virada de ano; mês com registro; incompleta), de `valeNoMes`, de `dataDoLancamento` (31 em fevereiro, comum e bissexto) e de `comporMes` (previsão, lançada, não recebida, fora da vigência, incompleta em mês passado e futuro, uma receita até fevereiro e outra desde março), com os testes de despesa intactos. Em banco descartável, com receitas completadas direto no banco: cada uma das três páginas lança; abrir de novo não duplica; 10 aberturas simultâneas geram um lançamento por mês; meses atrasados preenchidos; mês com registro pulado; total de Entradas idêntico antes e depois; falha da rotina não derruba a página. Pagar, zerar e apagar despesa padrão como antes. Migration aplicada sobre dados existentes sem alterar nenhuma linha.)*

---

**Task 177. Ajustar um mês, na Visão mensal e em Transações**

✅ **Concluída** — commit `efa5304`

`app/(protegido)/visao-mensal/page.jsx`, `components/visao-mensal/entradas.jsx`, `components/visao-mensal/formulario-receita.jsx`, `lib/actions/valores-padrao.js`, `lib/actions/transacoes.js`, `app/(protegido)/transacoes/` (`page.jsx`, `detalhe-transacao.jsx`). Requisitos §3.31.4, Design §38.5.

- As quatro situações da linha, com a ação à esquerda de cada uma, e o rótulo no detalhe da transação.

*(Checkpoint: a 1280, 800 e 390 px, linhas nas medidas do Design §32.11. Conferido no banco: ajustar mês futuro cria registro e lançamento, e a chegada do mês não cria outro; "Voltar à previsão" apaga os dois; "Não recebi" mantém o registro, e reabrir o app não lança; valor novo em "não recebida" recria. Os mesmos efeitos ao apagar por Transações. Lançamento nunca aparece duas vezes; movido de mês, aparece no destino e não duplica. Apagar um lançamento comum e uma parcela como antes.)*

---

**Task 178. Cadastro de receita padrão com conta, dia, categoria e vigência**

✅ **Concluída** — commit `ca8ef06`

`app/(protegido)/valores-padrao/` (`page.jsx`, `valores-padrao-client.jsx`), `lib/actions/valores-padrao.js`, `lib/actions/contas.js`. Requisitos §3.31.1, §3.31.3 e §3.31.5, Design §38.6.

- Campos novos, "Definir até quando vale", aviso nas incompletas, "Encerradas", opção de atualizar o mês atual, confirmações e mensagens de exclusão.

*(Checkpoint: com registros criados pelo QA e conferidos no banco: receita nova com início atual, passado e futuro; sem fim e com fim; completar uma antiga. Aumento em março, com a antiga até fevereiro e a nova desde março, somando uma vez por mês na Projeção. Mudar o valor com a opção desmarcada não altera nenhum lançamento, e marcada altera só o do mês atual. Definir o fim apaga só lançamentos futuros posteriores. Lixeira encerra com meses lançados e apaga sem eles; reabrir uma encerrada. Conta de cartão, dia 0 e 32 e fim antes do início recusados pela ação. Conta e categoria em uso não são apagadas. Despesas inalteradas. A 390 px, campos dentro do card.)*

---

**Task 179. Remover a tabela de ajustes de receita**

✅ **Concluída** — commit `5b5862f`

`prisma/schema.prisma` e migration. Design §38.1.

- `DROP TABLE "ConsolidacaoReceitaPadrao"`. Só depois de as Tasks 176 a 178 estarem no ar, e **depois de conferir se há linhas em produção**: havendo ajustes, o usuário decide antes. **Decidido:** ele não quer guardar nenhum, e a tabela sai sem essa conferência.

*(Checkpoint: nenhuma referência ao model no código; migration aplicada em banco descartável; lint, testes e build.)*

---

### M49 — Famílias ✅

**Status:** concluído. Requisitos §3.32, Design §39.

**Deploy em duas partes:** as Tasks 180 a 184 sobem juntas, e o app continua com uma família só; a 185, num push posterior, libera a criação de outras.

---

**Task 180. Schema: família e chaves compostas**

✅ **Concluída** — commit `c87d366`

`prisma/schema.prisma` e migration. Design §39.2 e §39.3.

- `Familia`, `familiaId` com `DEFAULT 'familia-principal'` nas nove tabelas, chaves compostas e categoria única por família.

*(Checkpoint: migration aplicada numa cópia do banco local, com contagem, soma e conteúdo das demais colunas idênticos antes e depois, e sem diferença para o schema. A versão anterior do código lê e grava depois da migration. O banco recusa lançamento, valor padrão, ativo, movimento e liquidação apontando para outra família. Testes, lint e build.)*

---

**Task 181. Acesso por família e leituras**

✅ **Concluída** — commit `32eed9b`

`lib/familia.js`, `lib/sessao.js`, `lib/series.js`, `lib/consolidacao.js`, `lib/lancar-receitas.js` e as páginas de `app/(protegido)/`. Design §39.4 e §39.5.

- Extensão, `obterAcesso`, `acessoDaPagina`, páginas e funções de leitura usando o acesso, séries fora de `lib/actions/investimentos.js`, testes da extensão e do schema.

*(Checkpoint: em banco descartável com duas famílias de dados parecidos e valores inconfundíveis, abrir as oito telas de dados com cada uma: nada da outra aparece, nem em totais, busca, filtros, listas de conta e categoria ou HTML da página. Contas, Categorias e Lançamento dinâmicas no relatório do build. A rotina de receitas lança só as da família que abriu. Com uma família só, todas as telas com os mesmos números de antes, comparadas numa cópia do banco local. Sessão aberta antes da mudança continua válida.)*

---

**Task 182. Gravações por família**

✅ **Concluída** — commit `2473abb`

`lib/actions/` (`transacoes.js`, `contas.js`, `categorias.js`, `valores-padrao.js`, `investimentos.js`) e `.eslintrc.json`. Design §39.4 e §39.5.

- Ações usando o acesso, e a regra de lint que proíbe `@/lib/db` fora da lista.

*(Checkpoint: **cada** Server Action chamada pela família A com ids da B, alterando a requisição: recusada, com o banco da B idêntico antes e depois. `familiaId` forjado não tem efeito. As mesmas ações com dados próprios funcionam como antes, nos fluxos de lançar, parcelar, editar, apagar, pagar despesa, ajustar receita, aportar, resgatar, registrar e liquidar. Duas famílias com a categoria "Mercado"; nome repetido na mesma família recusado. Um `import` de `@/lib/db` fora da lista faz o lint falhar.)*

---

**Task 183. Trocar a própria senha e login sem diferenciar caixa**

✅ **Concluída** — commit `8727cfd`

`lib/actions/usuarios.js`, `lib/auth.js`, `components/navegacao/menu-usuario.jsx` e a janela nova. Requisitos §3.32.3, Design §39.6.

- "Trocar senha" no menu, para todos, e e-mail sem diferença de maiúsculas no login.

*(Checkpoint, só com usuários criados pelo QA: troca com a senha atual certa, e o login aceita só a nova; atual errada, nova curta e repetição diferente recusadas; cinco erros bloqueiam. A ação não altera outro usuário. Login com o e-mail em maiúsculas. A 390 px, janela dentro da tela.)*

---

**Task 184. Remover o endpoint de teste do MCP**

✅ **Concluída** — commit `9dd5c23`

`app/api/mcp-teste/route.js` e `middleware.js`. Design §39.7.

*(Checkpoint: `/api/mcp-teste` sem sessão redireciona para o login; ícones e manifesto continuam abertos; login e telas funcionando.)*

---

**Task 185. Tela de famílias e fim do valor padrão de `familiaId`**

✅ **Concluída** — commit `48da43b`

`prisma/schema.prisma` e migration, `app/(protegido)/usuarios/`, `lib/actions/usuarios.js`, `lib/categorias.js`, `components/navegacao/menu-usuario.jsx`. Requisitos §3.32.2, Design §39.3 e §39.6. **Só depois de as Tasks 180 a 184 estarem no ar.**

- `DROP DEFAULT` nas nove tabelas, tela "Famílias", criação de família com categorias e primeira pessoa, e "Adicionar pessoa".

*(Checkpoint: gravação sem `familiaId` recusada pelo banco. Criar família pela tela, entrar com a pessoa nova e percorrer todas as telas vazias, sem erro; cadastrar conta, lançar, receber salário e registrar um ativo, com a primeira família idêntica antes e depois. E-mail repetido não deixa família vazia. Segunda pessoa na família vê o que a primeira lançou. Quem não é administrador não abre a tela nem chama as ações. Sair e entrar com outra família no mesmo navegador não mostra nada da anterior, nem voltando a página. A 1280 e 390 px.)*


---

### M50 — Navegação no celular ✅

**Task 186. Barra flutuante, botões do topo e seus menus**

✅ **Concluída** — commit `cc19be9`

`components/navegacao/`, `components/atualizar-ao-puxar.jsx`, `app/(protegido)/layout.jsx`, a primeira linha das telas de `app/(protegido)/`, `components/visao-mensal/seletor-periodo.jsx`, `app/globals.css` e `tailwind.config.js`. Requisitos §3.33.1, §3.33.2 e §3.33.4; Design §40.1 a §40.3 e §40.5.

- Barra com Mês, Projeção e Investir, "+", engrenagem e usuário. Saem o cabeçalho, as abas e a folha "Ajustes".
- Título ou mês na linha dos botões em todas as telas; novo espaço no fim do conteúdo.
- Mascote automático e aviso de falta de internet acima da barra.
- A barra ainda não encolhe.

*(Checkpoint: a 360, 375 e 390 px, título e mês entre os botões sem encostar neles, também com "Todos os meses" e o mês de nome mais longo; nenhum controle sob a barra com cada tela rolada até o fim. Todos os destinos alcançáveis, item ou engrenagem marcados na tela certa, "Famílias" só para o administrador. Trocar senha abre pelo menu e devolve o foco ao botão. Puxar para atualizar, automático e sem internet continuam. Com transparência reduzida, menus opacos. A 1280 px, telas iguais às de antes.)*

---

**Task 187. Encolher a barra ao rolar**

✅ **Concluída** — commit `ca57d78`

`lib/recolher-menu.js` com testes e `components/navegacao/menus-celular.jsx`. Requisitos §3.33.3; Design §40.4.

- Encolhe ao descer; volta ao subir, no topo, ao toque, ao trocar de tela e ao receber foco.
- Os botões do topo ficam.

*(Checkpoint: cada forma de voltar, uma a uma; tocar no círculo não navega; fora das três telas, o círculo mostra a última visitada; rolar além do fim não abre a barra; página curta nunca encolhe; recolher um bloco até a página caber na tela traz a barra. Encolhida, um toque no meio da faixa inferior chega ao conteúdo. Com "Reduzir movimento", sem animação. O usuário confere no iPhone, com o app instalado, a lista do Design §40.6 antes de o marco fechar.)*

---

**Task 188. Mesmos grupos na barra lateral do computador**

✅ **Concluída** — commit `fb9d962`

`components/navegacao/`. Requisitos §3.33.5, Design §40.7.

- Transações desce para depois da divisória; Famílias sai do menu do usuário e vai para o fim do mesmo grupo.

*(Checkpoint: a 768 e 1280 px, ordem dos itens e lugar da divisória; item marcado em cada tela, inclusive Transações e Famílias; Famílias só para o administrador; menu do usuário com Trocar senha e Sair. No celular, nada muda.)*

---

### M51 — Troca de mês imediata ✅

**Task 189. Mês na hora e esqueleto na Visão mensal**

✅ **Concluída** — commit `89c49aa`

`app/(protegido)/visao-mensal/`, `components/visao-mensal/` (`seletor-periodo.jsx`, `bloco-principal.jsx`, `esqueleto.jsx`) e `app/(protegido)/transacoes/transacoes-client.jsx`, que usava o mesmo hook. Requisitos §3.34, Design §41.

*(Checkpoint, com a resposta do servidor atrasada de propósito: mês trocado antes dos dados pelas setas, arrasto, faixa e grade; três toques rápidos avançam três meses, com uma só entrada no histórico; ir e voltar durante a espera termina no mês certo. Resposta rápida não mostra esqueleto. Esqueleto na mesma altura e posição da tela pronta, foco mantido na seta. Valores finais iguais aos de abrir o mês direto. Transações continua trocando de mês. A 390 e 1280 px.)*

---

### M52 — Tela de login ✅

**Task 190. Login em duas metades, com o mascote do ícone**

✅ **Concluída** — commit `345b3cf`

`app/(auth)/login/` e `scripts/gera-icones.mjs`. Requisitos §3.35, Design §42.

*(Checkpoint: imagens carregam sem sessão; ícones do app gerados pelo script continuam idênticos. Entrada certa leva à Visão mensal, errada mostra o erro e mantém os campos. Mostrar e ocultar a senha sem perder o valor nem o foco; olhos fechados só com a senha oculta em foco. Topo recolhe ao focar, e o toque em "Entrar" com um campo em foco funciona. "Entrar" acima do teclado a 390 px. Sem rolagem lateral a 320, 360, 390, 768 e 1280 px. Sem animação com `prefers-reduced-motion`. Chromium e WebKit.)*

---

### M53 — Primeiro acesso ✅

Requisitos §3.36, Design §43. As tasks sobem juntas ou em ordem: a 191 e a 192 não mudam nada na tela.

---

**Task 191. Schema e senha provisória**

✅ **Concluída** — commit `c932318`

`prisma/schema.prisma` e migration, `lib/actions/usuarios.js`. Design §43.1 e §43.4.

- Quatro colunas em `Usuario`, quem já existe marcado como concluído, e a senha provisória nas ações atuais.

*(Checkpoint: migration numa cópia do banco local, com as demais colunas idênticas antes e depois e sem diferença para o schema; a versão anterior do código lê e grava depois dela. Criar pessoa, criar família e redefinir a senha de outra pessoa marcam como provisória; o administrador mudar a própria e `trocarSenha` não. Sem mudança em nenhuma tela.)*

---

**Task 192. Área verde do login como componente**

✅ **Concluída** — commit `8adfcbb`

`components/painel-marca/`, `app/(auth)/login/` e `scripts/gera-icones.mjs`. Design §43.5.

*(Checkpoint: login idêntico antes e depois, comparado por imagem a 390 e 1280 px, com campo em foco e com erro; o roteiro do M52 passa inteiro em Chromium e WebKit; imagens e ícones gerados iguais aos atuais.)*

---

**Task 193. Assistente**

✅ **Concluída** — commit `b5e6a22`

`app/(assistente)/primeiro-acesso/`, `lib/sessao.js`, `lib/primeiro-acesso.js` e testes, `lib/actions/primeiro-acesso.js`, `contas.js` e `valores-padrao.js`, `app/(protegido)/usuarios/familias-client.jsx`. Requisitos §3.36.1 a §3.36.3, Design §43.2, §43.3 e §43.5.

- Desvio das páginas, as três situações, rascunho, gravação no fim e o aviso na tela Famílias.

*(Checkpoint, em banco descartável: família nova do início ao fim, com cada linha conferida no banco e o disponível certo na Visão mensal; o mesmo pulando receita e gastos. Família com conta e senha redefinida veem só as etapas delas. Voltar e alterar tudo grava a última versão, uma vez só; dois toques em "Concluir" não duplicam; fechar em cada etapa e abrir de novo retoma nela. Toda página protegida desvia; quem já usava não é desviado. `criarSenha` recusada fora do primeiro acesso e com a senha recebida; a antiga deixa de entrar. Rascunho sem senha, e dados forjados recusados. Nada criado em outra família. Criar e editar conta e valor padrão nas telas atuais como antes. A 320, 390, 768 e 1280 px, em Chromium e WebKit, botão acima do teclado a 390 px, sem animação com `prefers-reduced-motion`.)*

---

**Task 194. Primeiros passos**

✅ **Concluída** — commit `19b4dce`

`components/visao-mensal/primeiros-passos.jsx`, `bloco-principal.jsx`, `app/(protegido)/visao-mensal/` e `lib/actions/primeiro-acesso.js`. Requisitos §3.36.4, Design §43.6.

*(Checkpoint: cada item some ao ser feito na tela de destino, e a contagem acompanha; dispensar e completar não voltam, nem em outro aparelho. Só no mês atual. Instruções diferentes no iPhone e no Android; item ausente no computador e feito no app instalado. Sem receita, a frase do disponível muda. Quem já usava o app e quem entrou numa família com dados não veem o bloco, e a página deles não faz as consultas a mais. A 390 e 1280 px.)*

---

### M54 — Ajustes do primeiro acesso ✅

Requisitos §3.36, Design §43. Ajustes pedidos depois do primeiro uso do M53. As três tasks são independentes e só a 196 tem migration.

---

**Task 195. Assistente: cartão em etapa própria e gastos no crédito**

✅ **Concluída** — commit `9b22407`

`lib/primeiro-acesso.js` e testes, `lib/actions/primeiro-acesso.js` e `app/(assistente)/primeiro-acesso/`. Requisitos §3.36.1, Design §43.2, §43.3 e §43.5.

- Texto novo da conta, etapa do cartão com "Não uso cartão", escolha de débito ou crédito por gasto, e Streaming e Academia nas sugestões.

*(Checkpoint: os dois caminhos completos, com e sem cartão, conferidos no banco: tipo, meio, categoria e valor de cada gasto. Com cartão, o gasto no crédito entra no previsto da fatura. Voltar e trocar para "Não uso cartão" passa os gastos para débito, inclusive chamando a ação direto com um gasto no crédito. Continuar sem nome e com dia inválido mostram o erro no campo. Fechar e reabrir em cada etapa retoma nela. Senha provisória e família já em uso como antes. A 320, 390 e 1280 px, em Chromium e WebKit.)*

---

**Task 196. Primeiros passos nas três telas**

✅ **Concluída** — commit `72d4d8f`

`prisma/schema.prisma` e migration, `components/primeiros-passos/`, páginas de Visão mensal, Projeção e Investimentos, e `lib/actions/primeiro-acesso.js`. Requisitos §3.36.4, Design §43.1 e §43.6.

- Itens feitos visíveis e contados, bloco recolhível, cartão fora da lista, instalação gravada na conta da pessoa e "Fechar" ao completar.

*(Checkpoint: migration numa cópia do banco local, com as demais colunas idênticas e a versão anterior lendo e gravando depois dela. Cada item marcado ao ser feito e a contagem certa nas três telas, em meses passados e futuros, sem piscar na troca de mês. Recolhido numa tela, recolhido nas outras e depois de recarregar, já no HTML do servidor. Aberto como instalado no celular, grava uma vez e aparece feito no navegador; no computador, não grava. Completar não retira o bloco; "Fechar" e "Dispensar" retiram das três telas e de outro aparelho. Quem já usava o app não vê o bloco, e as páginas dele não fazem consultas a mais. A 390 e 1280 px, em Chromium e WebKit.)*

---

**Task 197. Lançamento sem conta cadastrada**

✅ **Concluída** — commit `d625461`

`app/(protegido)/lancamento/`, `app/(protegido)/contas/` e `lib/actions/contas.js`. Requisitos §3.36.7, Design §43.7.

- Aviso com link para o cadastro, volta com a conta escolhida, e Débito como início para quem não tem cartão.

*(Checkpoint: sem cartão, abre em Débito; em Crédito, o aviso aparece e "Lançar" fica desabilitado. Ida e volta com cartão e com conta corrente, criando e cancelando, e um lançamento gravado na conta nova. Entrada com o mesmo aviso. `nova` e `conta` inválidos ignorados, inclusive o id de uma conta de outra família. Com contas dos dois tipos, Lançamento e Contas como hoje. A 390 e 1280 px, em Chromium e WebKit.)*

---

### M55 — Navegação imediata e ajustes do primeiro uso ✅

Requisitos §3.35, §3.36 e §3.37, Design §42.3, §43.7 e §44. As três tasks são independentes e nenhuma tem migration.

---

**Task 198. Navegação imediata**

✅ **Concluída** — commit `1e2467d`

`components/navegacao/`, `app/(protegido)/layout.jsx` e os links internos. Requisitos §3.37, Design §44.

*(Checkpoint: com 1,5 s de atraso no servidor, menu marcado em menos de 100 ms e esqueleto em menos de 300 ms para todos os destinos, com o app recém-aberto, aberto há 6 min e depois de gravar; em `next dev` também. Tela guardada não mostra esqueleto. Dois toques seguidos levam ao último. Voltar, abrir em nova aba, teclado e leitor de tela como antes. Celular e computador, em Chromium e WebKit.)*

---

**Task 199. Login no iPhone com o teclado aberto**

✅ **Concluída** — commit `3d62681`

`components/painel-marca/painel-marca.jsx`. Requisitos §3.35, Design §42.3.

*(Checkpoint: no simulador do iPhone, antes e depois, no navegador: nome, campo e botão à vista ao focar o email e a senha, e ao trocar de um para o outro. No assistente, o campo em foco fica à vista em todas as etapas, inclusive no último de vários gastos.)*

---

**Task 200. Textos do assistente e link em Investir**

✅ **Concluída** — commit `4bb3385`

`app/(assistente)/primeiro-acesso/assistente.jsx`, `app/(protegido)/investimentos/contas.jsx` e `app/(protegido)/contas/`. Requisitos §3.36.1 e §3.36.7, Design §43.7.

*(Checkpoint: textos iguais aos da spec; ida e volta de Investir criando e cancelando; Lançamento e Contas como antes.)*

---

## Resumo de rastreabilidade

| Marco | Resolve |
|---|---|
| M1 | Requisitos não funcionais (spec-01 §4) |
| M2 | Escopo item 1 (Autenticação) |
| M3 | Design §4–5 (algoritmos) |
| M4 | Escopo item 5 (Conta polimórfica) |
| M5 | Escopo itens 2, 3, 6, 8 (lançamento, edição, investimento, parcelamento) |
| M6 | Escopo itens 7, 9 (Visão geral, tabela) |
| M7 | Escopo item 10 (navegação principal, ação global, wizard de Contas) e alterações de escopo da Visão geral |
| M8 | Escopo item 11 (transação recorrente — saída) |
| M9 | Publicação (spec-01 §4) |
| M10 | Escopo itens 1, 10 (redirecionamento pós-login, menu do usuário) |
| M11 | Escopo item 11 (transação recorrente — entrada) |
| M12 | Escopo item 9 (redesenho da tela `/transacoes`) |
| M13 | Escopo item 7 (swipe de mês na Visão geral, mobile) |
| M14 | Requisitos não funcionais — segurança (spec-01 §4) e correção do achado do Design §17 |
| M15 | Requisitos não funcionais — tema escuro (spec-01 §4) |
| M16 | Escopo itens 12, 13, 14 (valores padrão, projeção de 12 meses, simulação) |
| M17 | Escopo item 10 (navegação agrupada em Dados e Ajustes) |
| M18 | Escopo item 12 revisado — consolidação de despesa padrão no débito e acompanhamento de pagamentos (spec-01 §3.5 revisado e §3.9) |
| M19 | Escopo item 2 revisado — formulário de lançamento mantém Tipo/Conta/Data ao salvar |
| M20 | Correção — agrupamento por dia na Visão mensal herdava horário de lançamento antigo |
| M21 | Escopo item 7 revisado — cada seção da Visão mensal em card, e acompanhamento de fatura por cartão em Saídas no crédito |
| M22 | Escopo itens 2, 6, 8, 11 revisados — redução de fricção no lançamento (Tipo/Meio/Conta/Categoria em toggles e chips, parcelas integradas ao Valor), Tipo Investimento, e remoção completa de Recorrência |
| M23 | Requisitos não funcionais — tema escuro (spec-01 §4), complementando o M15: widgets nativos do navegador coerentes com o tema |
| M24 | Correção — toggle de Tipo estourava a largura da coluna no mobile após ganhar a terceira opção na Task 86 |
| M25 | Escopo item 4 revisado — categorias deixam de ser lista fixa em código e viram entidade gerenciável pelo usuário, com cor e desativação (spec-01 §3.10) |
| M26 | Requisitos não funcionais — instalação na tela inicial do iPhone (spec-01 §4), sem offline e sem push |
| M27 | Escopo item 2 revisado — estorno no crédito (spec-01 §3.11), com os ajustes decorrentes na Visão mensal (§3.1), na tabela de transações (§3.3) e na regra do teto de despesa padrão no crédito (§3.5) |
| M28 | Escopo item 13 revisado — percentual do disponível em relação às Entradas, na Projeção (spec-01 §3.12) |
| M29 | Escopo item 6.1 — detalhamento de investimentos: ativos, saldo em conta e saldo investido (spec-01 §3.13) |
| M30 | Escopo item 6.1 revisado — rendimento pós-fixado das posições, via séries do Banco Central (spec-01 §3.16). Primeira integração externa do projeto |
| M31 | Escopo item 6.1 revisado — rendimento pré-fixado, com a série do CDI reusada como calendário de dias úteis (spec-01 §3.17) |
| M32 | Escopo item 6.1 revisado — rendimento líquido de IR e IOF ao lado do bruto, ramificando por produto (spec-01 §3.18) |
| M33 | Escopo item 6.1 revisado — liquidação vira evento repetível, e o rendimento passa a ser calculado por trechos a partir do último evento (spec-01 §3.22) |
| M34 | Escopo item 2 revisado — Lançamento passa a cobrir só dinheiro que entra de fora e sai para fora; aporte e resgate migram para `/investimentos` (spec-01 §3.14). Reverte a Task 86 (Tipo Investimento) e a Task 114 (resgate no lançamento) |
| M35 | Escopo item 8 revisado — parcelamento deixa de ser um stepper embutido e vira dropdown fundido ao campo Valor, com "À vista" como padrão (spec-01 §3.15). Substitui o controle criado na Task 85 |
| M36 | Escopo item 6.1 revisado — rendimento IPCA+, com índice mensal e a série do CDI como calendário do spread (spec-01 §3.19) |
| M37 | Correção — a tabela de posições transbordava no mobile depois da coluna Líquido; vira cartões empilhados abaixo de `sm` (spec-01 §3.20) |
| M38 | Escopo item 6.1 revisado — ação da posição revelada por hover, com pista permanente, e rótulo dependente do vencimento (spec-01 §3.21) |
| M39 | Correção — o IPCA+ passa a acumular em janelas do dia 15, com o índice defasado por título e pro rata por dias úteis (spec-01 §3.23) |
| M40 | Escopo item 6.1 revisado — defasagem M0 corrigida e projeção ANBIMA do IPCA como quarta fonte externa, com degradação silenciosa e ícone de atenção na ausência do índice (spec-01 §3.24). Revoga a exceção da janela da compra criada na Task 146 |
| M41 | Escopo item 7 revisado — redesenho da Visão mensal: bloco principal (seletor de mês, Disponível, barra de composição), Saídas no débito com contas a pagar e última conta usada, Faturas por cartão, Entradas com ajuste do mês e Investimentos com os aportes (spec-01 §3.25). Substitui os três cards e os quatro blocos recolhidos. A Task 155 também troca a fonte e a paleta do app inteiro (spec-01 §4) |
| M42 | Ajustes de layout da Visão mensal após o M41: cabeçalho com título, total e divisória igual nos quatro blocos, subtítulo de contas a pagar em Saídas no débito, e data da compra com tag de parcela em Faturas (spec-01 §3.25, §3.25.3, §3.25.4) |
| M43 | Escopo item 9 revisado — redesenho de Transações: um mês por vez com o seletor da Visão mensal, lista no celular e tabela no computador, busca em todos os meses, filtros por conta e categoria e soma do que foi encontrado (spec-01 §3.26). Substitui a tabela paginada dos M5 e M12 |
| M44 | Escopo itens 13 e 14 revisados — redesenho da Projeção: cards de mês na linguagem visual do M41, valores abreviados no celular, gráfico só no computador e formulário de simulação recolhível no celular (spec-01 §3.27) |
| M45 | Escopo itens 5 e 9 revisados — símbolo único de crédito e débito em Transações, no detalhe, em Contas, em Nova transação e em Valores padrão, e ícones nos títulos da Visão mensal (spec-01 §3.28) |
| M46 | Escopo item 6.1 revisado — redesenho de Investimentos: patrimônio com barra, contas e carteira na linguagem visual do M41, detalhe da posição e formulários com a aparência da edição de transação (spec-01 §3.29) |
| M47 | Requisitos não funcionais — uso instalado no iPhone (spec-01 §4), complementando o M26: puxar para atualizar e atualização ao voltar para o app (spec-01 §3.30) |
| M48 | Escopo item 12 revisado — receita padrão vira lançamento no mês atual e fica como previsão nos futuros, com conta, dia, categoria, início e fim opcional, no mesmo mecanismo das despesas padrão (spec-01 §3.31). Revoga a limitação de reescrever meses passados, aceita na §3.5, e substitui o ajuste do §3.8 |
| M49 | Requisitos §2 revisado — o app atende várias famílias, isoladas entre si, criadas só pelo administrador, com categorias próprias e troca da própria senha (spec-01 §3.32). Revoga a decisão de não isolar dados (Design §9 e §17.7) |
| M50 | Escopo item 10 revisado — navegação no celular: barra flutuante e translúcida com Mês, Projeção e Investir, que encolhe ao rolar, e configurações e usuário em botões no topo (spec-01 §3.33). Substitui a navegação mobile do M17 |
| M51 | Escopo item 7 revisado — a troca de mês na Visão mensal responde no toque, com esqueleto enquanto os dados chegam (spec-01 §3.34) |
| M52 | Escopo item 1 revisado — tela de login com a identidade do app: duas metades, mascote do ícone, mostrar senha e orientação para quem a esqueceu (spec-01 §3.35) |
| M53 | Requisitos §3.32 e Escopo item 1 revisados — primeiro acesso: senha própria obrigatória, assistente para conta, receita e gastos recorrentes, e lista de primeiros passos (spec-01 §3.36) |
| M54 | Requisitos §3.36 revisado — cartão em etapa própria e gastos no crédito no assistente, Primeiros passos nas três telas do menu, e Lançamento que leva ao cadastro da conta que falta |
| M55 | Requisitos §3.35 a §3.37 — navegação que responde no toque, login no iPhone com o teclado aberto, textos do assistente e cadastro de conta a partir de Investir |
