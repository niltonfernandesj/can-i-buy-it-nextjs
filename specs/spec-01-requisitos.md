# Spec — Requisitos: App de Finanças Pessoais (Familiar)

**Fase:** 1/3 — Requisitos
**Status:** Rascunho para revisão
**Próxima fase:** Design técnico

---

## 1. Visão geral

Aplicação web para acompanhamento de finanças pessoais de uso familiar, substituindo uma planilha do Google Sheets atualmente usada para esse fim. Cada membro da família lança suas próprias transações, mas todos enxergam os mesmos dados (visão compartilhada). Desde o M49 o app atende **várias famílias**, cada uma isolada das outras (§3.32).

## 2. Usuários

> **Revisado no M49 (§3.32):** onde esta seção diz "todos os usuários", leia "todos da mesma família". Uma família não vê nem altera nada de outra.

- Uso familiar, por algumas famílias convidadas (não é um produto aberto ao público).
- Cada pessoa tem login próprio (email + senha).
- **Não há cadastro público.** Não existe rota de autoatendimento: novos usuários são criados **por um administrador**, de dentro da aplicação, numa tela restrita a ele.
- **Administrador** é um usuário marcado como tal. Além de tudo que um usuário comum faz, ele pode criar e editar usuários. Não há exclusão de usuários — revogar acesso é trocar a senha, o que preserva a autoria dos lançamentos já feitos.
- Todos os usuários autenticados veem os mesmos dados financeiros (não há dados privados por usuário no MVP).

> **Por que essas duas últimas regras são inseparáveis:** como qualquer sessão autenticada enxerga e altera todos os dados financeiros da família, **quem pode se cadastrar é quem pode ver tudo**. Um cadastro aberto transformaria o compartilhamento intencional numa exposição pública. A ausência de isolamento por usuário só é aceitável enquanto a criação de contas for controlada.

## 3. Escopo do MVP

### Dentro do escopo
1. **Autenticação e gestão de usuários**
   - Login por email + senha. **Sem rota de cadastro público** — ver seção 2.
   - Sessão autenticada obrigatória para acessar qualquer dado.
   - Após um login bem-sucedido, o usuário é redirecionado para a Visão mensal (`/visao-mensal`).
   - Tentativas de login são limitadas por taxa, para inviabilizar força bruta e uso de credenciais vazadas.
   - Uma tela de **gestão de usuários**, acessível apenas ao administrador, permite criar novos usuários e editar os existentes (nome e senha). A tela deve deixar explícito que qualquer usuário criado ali passa a enxergar e editar todos os dados financeiros da família.
   - O administrador não pode retirar a própria condição de administrador nem alterar o próprio e-mail por essa tela — do contrário perderia o acesso sem caminho de volta pela aplicação.
2. **Lançamento manual de transações**
   - Tela para registrar transações de **entrada** (receita) e **saída** (despesa).
   - Campos: valor, data, descrição, tipo, categoria.
   - Transações são atribuídas ao usuário que as criou, mas visíveis a todos.
   - Após salvar um lançamento com sucesso, o formulário limpa a maioria dos campos, mas mantém **Tipo, Conta, Categoria e Data** preenchidos — os campos mais prováveis de se repetir entre lançamentos consecutivos (ex.: registrar várias compras seguidas no mesmo cartão, no mesmo dia, na mesma categoria — revisado, Task 80 e Task 85).
   - **Tipo (revisado — Task 86):** o usuário escolhe entre três opções — **Entrada**, **Saída** ou **Investimento** — pra reduzir a fricção de marcar um aporte, hoje uma marcação secundária (checkbox) sobre Saída. A escolha de Tipo continua determinando internamente se a transação é uma entrada ou uma saída (seção 6, abaixo) — "Investimento" nesta tela sempre corresponde a uma saída (aporte); não há opção equivalente pra resgate, que continua sendo lançado como uma Entrada comum (seção 6).
   - **Entrada no crédito — estorno (M27):** a combinação Tipo = Entrada + Meio = Crédito passa a ser permitida, e representa um **estorno** (devolução, cancelamento de cobrança, crédito concedido pelo banco). Não é receita: abate da fatura do cartão. Ver especificação detalhada na seção 3.11 abaixo.
3. **Edição e exclusão**
   - Qualquer transação já lançada pode ser editada ou apagada livremente (sem histórico de alterações no MVP).
4. **Categorias** (revisado — M25)
   - ~~Lista fixa de categorias, definida no código.~~ Passa a ser **entidade no banco, gerenciada pelo usuário** numa tela própria (§3.10), no mesmo contexto de configuração de Contas e Valores padrão.
   - Cada categoria tem **nome** e **cor**, escolhida numa paleta fixa do tema (não um seletor livre — ver §3.10).
   - Categoria pode ser **desativada**: deixa de ser oferecida em novos lançamentos, mas continua válida e exibida normalmente nos lançamentos que já a usam. É o caminho para aposentar uma categoria sem perder histórico.
   - **Exclusão é bloqueada** enquanto houver transação ou valor padrão usando a categoria. Só categorias sem uso algum podem ser excluídas.
   - Um nível só — sem subcategorias.
   - As 7 categorias que existiam em código (Mercado, Lazer, Saúde, Transporte, Moradia, Salário, Outros) passam a ser linhas comuns da nova tabela, **preservando a categorização de todo o histórico** (ver Design §18.2). A partir daí são editáveis e desativáveis como qualquer outra.
   - Sem sugestão automática de categoria (segue fora do escopo).
5. **Conta (entidade polimórfica)**
   - Toda transação (entrada ou saída) é vinculada a uma **Conta**.
   - Uma Conta tem um **tipo**: Conta corrente, Cartão de crédito ou Conta de investimento.
   - Cada tipo tem atributos próprios: Cartão de crédito tem dia de fechamento e dia de vencimento; Conta corrente e Conta de investimento não têm atributos extras no MVP (apenas nome/apelido).
   - A distinção **débito/crédito** (antes um campo separado) agora é **deduzida do tipo da conta**: saída vinculada a Conta corrente = débito; saída vinculada a Cartão de crédito = crédito.
   - CRUD simples para as contas: nome/apelido, tipo, e atributos específicos do tipo.
   - A criação de uma conta acontece direto no formulário específico do tipo — o usuário inicia a criação a partir da seção daquele tipo (Contas correntes, Cartões de crédito ou Contas de investimento), que já define o tipo, sem uma etapa separada de escolha (revisado — Task 75; a versão original desta seção previa uma etapa de escolha de tipo antes do formulário, substituída por decisão do usuário visando consistência com a tela de Valores padrão).
   - Contas são compartilhadas entre os membros da família, assim como as transações.
6. **Marcação de investimento (aporte/resgate)**
   - Uma transação pode ser marcada como **investimento**, indicando que representa um aporte, e não um gasto comum.
   - Aporte: saída vinculada à Conta corrente, marcada como investimento, referenciando a Conta de investimento de destino. **Lançado escolhendo Tipo = Investimento (revisado — Task 86)** — deixa de existir como uma marcação secundária (checkbox) sobre uma saída comum; ao escolher esse Tipo, a tela pede diretamente a Conta de origem (a conta corrente) e a Conta de destino (a conta de investimento).
   - Resgate: uma entrada comum, vinda de uma conta de investimento — **sem marcação nem conta de investimento vinculada na tela de lançamento (revisado — Task 86)**. A capacidade de vincular uma entrada a uma conta de investimento de origem existe no modelo de dados mas não tem mais superfície de uso — na prática, o usuário registra um resgate como qualquer outra Entrada.
6.1 **Detalhamento de investimentos (M29)**
   - A conta de investimento deixa de ser um saldo único e passa a ter **saldo em conta** (dinheiro parado na corretora) e **saldo investido** (dentro de ativos).
   - Nasce a entidade **Ativo**: uma posição de renda fixa dentro de uma conta de investimento.
   - Uma área própria, `/investimentos`, consolida patrimônio, saldos e posições.
   - Ver especificação detalhada na seção 3.13 abaixo.
7. **Visão mensal (tela de acompanhamento financeiro mensal)**
   - Resumo mensal: disponível do mês e a composição das entradas em já gasto, previsto, investido e livre (revisado — M41, §3.25; antes, três cards de entradas, saídas e disponível).
   - Sem gráficos ou análises visuais no MVP — foco em acompanhamento operacional e consulta das movimentações consolidadas do período.
   - Ver especificação detalhada na seção 3.1 abaixo.
8. **Parcelamento de compras no crédito**
   - Ao lançar uma saída no crédito, o usuário pode definir quantidade de parcelas e valor da parcela.
   - **Integrado ao campo Valor (revisado — Task 85):** a quantidade de parcelas deixa de ser uma marcação secundária (checkbox "Parcelado") com campos próprios — vira um controle sempre visível junto do campo Valor (só quando a conta escolhida é Cartão de crédito), começando em 1 (uma parcela = compra não parcelada, comportamento padrão). A partir de 2, o próprio campo Valor passa a significar "valor de cada parcela", e uma legenda mostra o total da compra calculado a partir do valor e da quantidade informados.
   - Ver especificação detalhada na seção 3.2 abaixo.
9. **Tela de listagem de transações (tabela)**
   - Visualização tabular de todas as transações lançadas, uma linha por registro.
   - Ver especificação detalhada na seção 3.3 abaixo.
10. **Navegação principal**
    - A aplicação possui oito áreas, organizadas em **dois grupos semânticos**:
      - **Dados** — Visão mensal, Projeção e Investimentos.
      - **Ajustes** — Transações, Contas, Categorias, Valores padrão e, só para o administrador, Famílias (revisado — M50).
    - **No mobile (revisado — M50):** uma barra flutuante embaixo com Mês, Projeção e Investir, o botão de nova transação ao lado e, no topo, configurações à esquerda e usuário à direita. Ver a seção 3.33.
    - **No desktop**, a barra lateral exibe todos os destinos simultaneamente, com os dois grupos separados apenas por um **divisor** (sem rótulos de grupo).
    - Uma ação global "+ Nova transação" fica acessível a partir de qualquer área, abrindo diretamente o formulário completo de lançamento (sem etapa de pré-seleção de tipo).
    - Um menu do usuário logado, acessível a partir de qualquer área, exibe o nome do usuário autenticado e permite fazer logoff da aplicação, redirecionando para a tela de login.
11. ~~**Transação recorrente**~~ — **removido (Task 87).** A funcionalidade descrita originalmente na seção 3.4 (saída recorrente no débito ou crédito; entrada recorrente só em conta corrente) sai da aplicação por completo — schema, backend e tela de lançamento. No débito, já era redundante com despesa padrão (seção 3.5, que oferece conferência mensal de verdade, sem exigir comprometer valor/prazo de antemão) e receita padrão (mesma seção, pro lado da entrada). No crédito, era usada principalmente pra assinaturas — sem substituto imediato até que uma futura funcionalidade de gestão de assinaturas exista; até lá, uma assinatura no crédito volta a ser lançada manualmente, mês a mês, sem nenhum rastro de que é recorrente. Ver seção 3.4 (abaixo) e Design §5/§8.2.4 pro detalhe do que sai.
12. **Valores padrão**
    - O usuário mantém duas listas de valores mensais: **receitas padrão**, que entram integralmente em todo mês (renda perpétua, sem data de término), e **despesas padrão**, que estimam o gasto corrente dos meses ainda não realizados.
    - Ver especificação detalhada na seção 3.5 abaixo.
13. **Projeção de 12 meses**
    - Tela dedicada que consolida os 12 meses seguintes, combinando lançamentos reais, compromissos já assumidos (parcelas e recorrências) e os valores padrão.
    - Ver especificação detalhada na seção 3.6 abaixo.
14. **Simulação de compra**
    - Na tela de Projeção, o usuário simula uma compra parcelada no crédito e vê o impacto imediato nos 12 meses.
    - Ver especificação detalhada na seção 3.7 abaixo.

### 3.1 Especificação — Visão mensal

> **Revisada pelo M41 (§3.25).** O topo da tela — seletor de mês e resumo — e a posição das despesas padrão do débito passam a seguir o §3.25. Os quatro blocos descritos abaixo dão lugar aos do §3.25, e o agrupamento por dia deixa de existir. **Continuam valendo** as regras do que entra em cada um, a regra de mês de referência e a dos valores negativos.

- A tela deve permitir **filtrar por mês/ano de referência**.
- **No mobile**, além dos botões de seta e do seletor de mês/ano, o usuário pode trocar de mês arrastando horizontalmente (swipe) em qualquer ponto da tela: deslizar para a esquerda avança para o próximo mês, para a direita volta ao mês anterior.
- Ao trocar de mês via swipe, a tela deve exibir uma transição visual (fade + slide na direção do gesto) entre o conteúdo do mês anterior e o do novo mês carregado, dando feedback imediato ao usuário.
- Os dados devem ser exibidos em **quatro blocos consolidados e separados**, nesta ordem de exibição:
  1. **Entradas (receitas)** — inclui entradas regulares e resgates de investimento, rotulados de forma distinta (ex: tag "Resgate de investimento") para não se confundirem com renda regular. **Somente entradas no débito** (revisado — M27): uma entrada vinculada a Cartão de crédito é um estorno e não aparece aqui, nem como linha, nem no total do bloco (seção 3.11).
  2. **Investimentos** — total bruto aportado no mês, **separado por Conta de investimento** (não inclui resgates, que aparecem no bloco Entradas).
  3. **Saídas no débito** — saídas vinculadas a Conta corrente, **exceto** as marcadas como investimento (aportes não contam como gasto).
  4. **Saídas no crédito** — saídas vinculadas a Cartão de crédito, **menos os estornos** do mês de referência (revisado — M27), que aparecem dentro deste bloco com valor negativo (seção 3.11).
- Cada um dos quatro blocos é exibido como um **card independente** — borda e cantos arredondados, mesmo tratamento visual dos cards do resumo financeiro do mês (revisado, Task 82; substitui o layout anterior de seções abertas separadas só por divisores sutis).
- Nos blocos 1, 2 e 3, as transações são **agrupadas e exibidas por dia** dentro do mês filtrado.
- Quando aplicável (ver seção 3.5), os **valores padrão** entram nos blocos Entradas, Saídas no débito e Saídas no crédito como uma linha própria, **visualmente distinta dos lançamentos reais**. A distinção não é a mesma nos três blocos — segue a diferença de natureza da seção 3.5:
  - Em **Saídas no débito** e **Saídas no crédito**, a linha representa uma **estimativa** (teto ainda não consumido) — o tratamento visual deve comunicar incerteza, e a linha vem **depois** dos lançamentos reais do dia.
  - Em **Entradas**, a linha representa a **receita padrão**, um valor **garantido, não uma estimativa** (seção 3.5) — o tratamento visual não pode sugerir incerteza que não existe, e a linha vem **antes** dos lançamentos reais do dia, como base sobre a qual as entradas pontuais somam.
- **Regra de mês de referência:**
  - Para **Entradas**, **Saídas no débito** e **Investimentos**: o mês de referência é o mês da própria data da transação.
  - Para **Saídas no crédito**: o mês de referência é o **mês do vencimento da fatura** à qual a compra foi atribuída — não o mês da data da compra. Como o fechamento do cartão pode cair antes do fim do mês, uma compra feita, por exemplo, em fins de um mês pode cair na fatura (e portanto no mês de referência) do mês seguinte.
  - A atribuição de uma compra no crédito à fatura correta é calculada a partir da **data da compra** e do **dia de fechamento** do cartão vinculado (algoritmo exato a ser detalhado na fase de Design).
  - Dentro do bloco "Saídas no crédito" de um mês de referência filtrado, os gastos são **agrupados pelo dia da compra original**, mas **exibidos dentro do mês de referência da fatura** à qual foram atribuídos — não no mês da data da compra.
  - **Racional:** o objetivo da tela é mostrar, para um mês filtrado, o que de fato precisa ser pago naquele mês (valor da fatura), e não o que foi gasto no crédito naquele mês. Por isso a filtragem/agrupamento por mês segue sempre o mês de referência (vencimento da fatura), mesmo que o agrupamento por dia dentro do bloco use a data original da compra.
- **Alternância de visão no bloco Saídas no crédito (Task 83; removida pelo M41, §3.25.4 — fica só a organização por cartão):** o usuário pode alternar entre **por dia** (padrão, comportamento acima, inalterado) e **por cartão** — nesta segunda opção, os lançamentos do mês de referência aparecem organizados em subgrupos, um por cartão de crédito com movimentação naquele mês (cartões sem lançamento no período não aparecem), cada subgrupo com um **total próprio em destaque** e a lista de seus lançamentos (descrição, data da compra, valor) em ordem cronológica crescente — sem agrupar por dia dentro do subgrupo. Existe pra apoiar a **conferência manual** dos lançamentos registrados no app contra o valor mostrado pelo banco na fatura de um cartão específico. A linha de estimativa ("Estimado restante") não muda entre as duas visões.
- **Tag de parcela no crédito (Task 84):** um lançamento que pertence a um parcelamento exibe a mesma tag já usada em `/transacoes` ("X de X") ao lado da descrição — tanto no detalhamento por dia (dentro do popover/sheet do dia) quanto na visão por cartão.
- **Valores negativos (M27):** com estornos, um agregado desta tela pode ficar negativo — o total de um dia, o total de um cartão, o total do bloco Saídas no crédito, o card de resumo Saídas. Em **qualquer** desses casos o valor é exibido com sinal negativo e em verde (a mesma cor de entrada), a mesma regra aplicada ao estorno individual. Não há arredondamento para zero nem inversão de sinal em nenhum nível de agregação.
- **Exceção — o card Disponível** continua na cor padrão quando negativo. Ele não é um agregado de saída: negativo ali significa **déficit no mês**, contra o usuário, o oposto do que o verde comunica nos demais. (Ajuste feito durante a implementação; a decisão original dizia "todos os agregados", sem separar esse caso.)

### 3.2 Especificação — Lançamento de compras parceladas no crédito

- Aplica-se apenas a saídas vinculadas a uma **Conta do tipo Cartão de crédito**.
- Na tela de lançamento, o usuário informa **quantidade de parcelas** (N ≥ 1) e **valor da parcela** (valor uniforme aplicado a cada uma das N parcelas — não há suporte a parcelas de valores diferentes entre si no MVP).
- Ao salvar, o sistema cria **N transações**, uma por parcela, todas compartilhando a mesma **data da compra** mas com **data efetiva** distinta, conforme a regra:
  - **Parcela 1:** data efetiva = data da compra.
  - **Parcelas 2 a N:** data efetiva = primeiro dia do range da fatura seguinte à fatura da parcela anterior (ou seja, o dia de abertura da próxima fatura do cartão — dia de fechamento + 1). Na prática, cada parcela subsequente "cai" no mês de referência imediatamente seguinte ao da parcela anterior.
  - O **mês de referência** de cada parcela é calculado normalmente a partir da sua data efetiva, usando a mesma regra de fechamento/vencimento da conta (cartão) descrita na seção 3.1 — ou seja, não há uma regra de cálculo separada, a data efetiva é que "direciona" a parcela para a fatura correta.
- Cada parcela deve registrar sua posição no parcelamento (ex: "2/6") e todas as parcelas de uma mesma compra compartilham um identificador de grupo, para permitir localizá-las e operar sobre o conjunto.
- Na Visão mensal (3.1), cada parcela aparece no bloco "Saídas no crédito" do seu respectivo mês de referência, agrupada pelo **dia da compra original** (não pelo dia de abertura da fatura usado no cálculo).
- **Edição e exclusão de parcelas:**
  - Por padrão, editar ou apagar uma parcela afeta **apenas aquela parcela** isoladamente.
  - Tanto na edição quanto na exclusão, o usuário deve ter a opção adicional de propagar a ação para **todas as parcelas restantes** (as de data efetiva futura em relação à parcela selecionada) — ex: apagar as restantes ao cancelar uma compra, ou editar o valor das restantes se o valor da parcela mudou.

### 3.3 Especificação — Tela de listagem de transações (tabela)

> **Revisada pelo M43 (§3.26).** Mudam a apresentação, a data exibida, a ordem, os filtros por mês e ano e a paginação. Continuam valendo os indicadores de parcela, investimento e estorno e o detalhe com editar e apagar.

- Exibe todas as transações lançadas, uma linha por registro, com as seguintes colunas visíveis:
  1. Data efetiva
  2. Descrição
  3. Categoria
  4. Conta (nome/apelido)
  5. Valor
- **Data efetiva**, não Data da compra: é a data que determina o mês/fatura em que a transação realmente é cobrada. Numa compra parcelada, a Data da compra é a mesma em todas as parcelas — só a Data efetiva distingue quando cada parcela ocorre.
- Cada linha usa **indicadores visuais compactos** (sem coluna própria) para comunicar, quando aplicável: tipo (entrada/saída), parcela ("X de X"), marcação de investimento e **estorno (M27)**. ~~Recorrência ("X de X")~~ — **removido (Task 87)**, junto com a funcionalidade em si.
- **Indicador de estorno (M27):** um estorno é uma entrada como qualquer outra nesta tela — mesmo sinal "+", mesma cor —, o que o tornaria indistinguível de um salário sem uma marcação própria. Por isso ele recebe indicador, **diferente da Visão mensal**, onde o valor negativo em verde já o distingue sozinho. O valor continua exibido com sinal "+", coerente com o tipo do registro: esta tela lista transações, não compõe a fatura.
- Clicar em qualquer ponto da linha abre um **modal com o detalhe completo do registro** — todas as informações hoje em colunas (Tipo, Data do lançamento, Mês de referência **por extenso**, Parcela, É investimento, Conta de investimento vinculada) — e as ações de **editar e apagar**, reaproveitando as regras já definidas nas seções 2.3 (edição/exclusão livre) e 3.2 (parcelas: apagar isolada vs. apagar as restantes).
- **Filtros:** uma busca geral por descrição, mais filtros específicos por Conta, Categoria e Mês/Ano de referência — substitui o filtro por coluna individual usado até então.
- Deve haver **paginação ou scroll** conforme o volume de dados crescer (detalhe de implementação, a definir no Design).

### 3.4 ~~Especificação — Lançamento de transação recorrente~~ (removida — Task 87)

Esta seção descrevia a funcionalidade de transação recorrente (saída no débito ou crédito; entrada só em conta corrente; N ocorrências geradas de uma vez, com posição "X de N" e propagação de edição/exclusão às ocorrências futuras — mesmo mecanismo do parcelamento, seção 3.2, mas um grupo distinto). O texto original é preservado no histórico do repositório; ver o motivo da remoção no item 11 (seção 3, acima) e o detalhe técnico do que sai em Design §5/§8.2.4.

### 3.5 Especificação — Valores padrão

- O usuário mantém **duas listas** de valores esperados por mês:
  - **Receitas padrão** — ex.: "Salário: R$ 8.000".
  - **Despesas padrão** — ex.: "Alimentação: R$ 1.000", "Combustível: R$ 200".
- Cada item tem **descrição livre** e **valor**. Itens de despesa indicam ainda se são **crédito ou débito**; itens de receita não têm essa distinção (assume-se Conta corrente).
- Os itens **não são vinculados a uma conta específica** nem a uma categoria — são estimativas difusas, não lançamentos.
- A mesma lista vale para **todos os meses projetados** por padrão; a única exceção é a **consolidação mensal de receita padrão** (seção 3.8), que ajusta um item específico de receita só para um mês, sem alterar a lista em si nem os demais meses. Despesa padrão não tem exceção por mês — o teto consumido pelo real (abaixo) já dá a flexibilidade mês a mês que a receita, puramente aditiva, não tem.
- Os valores são **informados pelo usuário**. O sistema não os calcula a partir do histórico de lançamentos.
- Valores padrão **não geram transações**: não aparecem na tela de Transações, não podem ser editados como lançamento e não possuem data.

> **Receitas padrão revisadas pelo M48 (§3.31)**, que prevalece: até o mês atual elas são lançamentos, e só os meses futuros são previsão. As regras de despesa não mudam.

As duas listas **não seguem a mesma regra** — receita padrão é um lançamento perpétuo, despesa padrão é uma estimativa com teto.

**Receitas padrão — valor cheio, sempre:**

- Uma receita padrão entra **integralmente em todo mês**, sem teto e sem ser consumida por nada. Ela não é uma estimativa: é a renda mensal do usuário, declarada uma vez e válida indefinidamente.
- **Entradas reais somam por cima**, sem descontar. Uma receita pontual (bônus, 13º, freelance) é um ganho adicional àquele mês, não parte da renda padrão.
- **Consequência operacional:** a mesma renda não deve existir nos dois lugares. Ao adotar receitas padrão, o usuário deixa de lançar entradas recorrentes para aquela renda — do contrário, os meses em que ambas existirem contarão o valor duas vezes.
- ~~**Limitação aceita:** alterar o valor de uma receita padrão muda também os meses já passados.~~ **Resolvida pelo M48 (§3.31):** o uso mostrou que reescrever o passado a cada mudança de salário é um problema real.

**As duas despesas padrão não seguem mais a mesma regra** (revisado — Task 78): **crédito continua sendo um teto consumido pelo real**; **débito passa a ser uma previsão fixa por item**, resolvida individualmente via consolidação (seção 3.9). A divergência não é arbitrária — ela acompanha como o dinheiro sai em cada meio: no crédito os gastos pingam ao longo do mês, difusos, e a fatura fecha num total só (um teto que o real vai comendo descreve isso bem); no débito, as despesas padrão são contas nominais que se paga uma a uma (aluguel, internet, mercado), e o que o usuário quer saber é *quais já pagou*, não *quanto sobrou de um teto agregado*.

**Despesas padrão no crédito — teto consumido pelo real (inalterado):**

- Uma despesa padrão no crédito funciona como **teto esperado**, que os lançamentos reais vão consumindo. O valor projetado é `máx(0, total padrão do crédito − real já lançado que consome)`.
- Se o real ultrapassar a estimativa, **vale o real** — a estimativa apenas deixa de somar.
- **Consomem a estimativa:** gastos avulsos e **ocorrências de recorrência** — ambos representam o gasto corrente e previsível que a tabela modela.
- **Não consomem, somam por cima:** **parcelas**. Uma parcela é o compromisso pontual de uma compra específica, não parte do gasto do dia a dia — é exatamente o que o usuário quer ver somado à sua média.
- **Estorno não devolve teto (M27).** Um estorno abate o **real** do crédito, mas **não** entra no cálculo da estimativa: o teto continua sendo consumido pelo valor bruto dos gastos que o consomem, como se o estorno não existisse. Decisão explícita do usuário entre as duas alternativas: a rejeitada tratava o estorno como um avulso negativo, devolvendo teto e mantendo o total do mês inalterado enquanto a fatura não fechasse. Consequência da regra adotada: **estornar reduz o total do mês imediatamente**, mesmo com a fatura aberta.
- A estimativa vale até o **fechamento mais tardio** entre os cartões cadastrados para aquele mês de referência. Depois disso a fatura está fechada, todos os gastos já ocorreram, e só o real vale.

**Despesas padrão no débito — previsão fixa por item (revisado — Task 78):**

- Cada item de despesa padrão no débito entra no mês pelo **seu valor cheio**, individualmente — não há teto agregado.
- **Nenhum lançamento consome esses valores.** Gastos avulsos, ocorrências de recorrência e parcelas no débito **somam por cima**, como qualquer despesa. (Antes desta revisão, avulsos e recorrências consumiam o teto do débito.)
- Um item deixa de ser previsão e passa a valer pelo real quando é **consolidado** (seção 3.9) — aí ele sai da previsão e o lançamento correspondente entra como real.
- A previsão dos itens ainda não consolidados vale até o **fim do mês** de referência. Em meses já encerrados, um item não consolidado não soma nada (mas continua visível como não registrado — seção 3.9).

Em ambos os meios, a composição de despesas de cada mês degrada naturalmente com o tempo: **meses passados** nunca somam previsão; o **mês corrente** exibe uma composição de real e previsto; **meses futuros** são majoritariamente previstos, somados às parcelas já comprometidas.

### 3.6 Especificação — Projeção de 12 meses

> **Apresentação revisada pelo M44 (§3.27)**, que prevalece. O cálculo, a janela de 12 meses e o link de cada mês não mudam.

- Tela dedicada, **separada da Visão mensal**, que consolida os **12 meses seguintes** a partir do mês atual (janela deslizante).
- Para cada mês projetado, exibe o consolidado de entradas, saídas, investimentos e disponível, calculado a partir de três fontes somadas:
  1. **Lançamentos reais** já existentes naquele mês de referência.
  2. **Compromissos já assumidos** — parcelas e ocorrências de recorrência que caem naquele mês.
  3. **Valores padrão**, aplicando a regra do teto descrita na seção 3.5.
- Cada card de mês resume **Entradas**, **Saídas** e **Investimentos** como ícone colorido + valor consolidado (sem rótulo em texto) e destaca o **Disponível** do mês — a Projeção é um resumo rápido de doze meses, não o lugar do detalhe. A distinção entre real e estimado, exigida na Visão mensal (3.1), **não aparece neste nível de resumo**; o grau de confiança de cada valor é visto ao entrar no mês (clique leva à Visão mensal, que mantém a distinção completa).
- A Visão mensal (3.1) **continua existindo e não é substituída** — permanece como o detalhe de um único mês.
- Ao lado do valor **Disponível** de cada mês, um rótulo discreto mostra **quanto ele representa das Entradas do mês**, colorido por faixa (M28). Ver especificação detalhada na seção 3.12 abaixo.
- Cada mês da lista funciona como **link** para a Visão mensal filtrada naquele mês/ano — a Projeção é um resumo de doze meses, o detalhe de cada um continua na Visão mensal.

### 3.7 Especificação — Simulação de compra

- Disponível **apenas** na tela de Projeção (3.6).
- O usuário informa: **cartão de crédito**, **data da compra**, **valor** e **quantidade de parcelas**. Não há campo de descrição.
- Aplica-se **somente a compras no crédito** — não há simulação de gasto no débito.
- Ao simular, os números dos 12 meses são recalculados como se a compra existisse, distribuindo as parcelas pelos meses de referência conforme as mesmas regras de fechamento de fatura e parcelamento já definidas (seções 3.1 e 3.2).
- A simulação é **efêmera**: não é persistida, não gera transações e é descartada ao sair da tela.
- O sistema **não emite veredito** ("pode comprar" / "não pode") nem aplica reserva mínima — apenas apresenta os números recalculados, deixando a conclusão com o usuário.

### 3.8 Especificação — Consolidação mensal de receita padrão

> **Revisada pelo M48 (§3.31).** Ajustar um mês passa a criar o lançamento daquele mês, em vez de guardar um valor substituto.

Resolve uma limitação da seção 3.5: como receita padrão é sempre o valor cheio em todo mês, não havia como representar um mês com renda **menor** que o padrão sem editar o item pra todos os meses (passados e futuros), e uma renda **maior** exigia calcular a diferença manualmente pra lançar como entrada real — pouco intuitivo.

- Cada item de **receita padrão** (não despesa) pode ser **consolidado** para um mês específico — um valor que substitui, só naquele mês, o valor genérico do item.
- A consolidação é **por item**, não pelo total agregado de receita padrão do mês — cada linha da lista de receitas padrão tem seu próprio ajuste, independente dos outros itens.
- Editada diretamente na **Visão mensal**, no bloco Entradas — não existe tela separada de gestão dessas exceções, e a lista de Valores padrão (seção 3.5) não é afetada nem exibe essas exceções.
- Uma vez consolidado, o valor substitui o valor genérico daquele item **só para aquele mês**; entradas reais lançadas no mês continuam somando por cima, sem mudança na regra da seção 3.5 (o problema da renda maior que o padrão, citado acima, **continua** exigindo lançar a diferença — fora do escopo desta consolidação).
- Vale tanto para **meses futuros** (planejamento) quanto para **meses já fechados** (correção retroativa) — mesmo mecanismo para os dois casos.
- Uma consolidação é **permanente até ser editada ou removida** — não expira quando o mês fecha (diferente da estimativa de despesa, seção 3.5).
- Remover uma consolidação faz o mês voltar a usar o valor genérico do item.

### 3.9 Especificação — Consolidação de despesa padrão no débito

> **Revisada pelo M41 (§3.25.3).** As regras abaixo continuam valendo. Mudam o comportamento da lista e o formulário, em que a conta passa a vir preenchida com a última usada para aquela despesa.

Complementa a seção 3.5: além de prever o gasto, o usuário precisa **registrar que pagou** cada despesa padrão do débito e **acompanhar o que ainda falta pagar** no mês. Diferente da consolidação de receita (3.8), que só ajusta um valor, aqui a consolidação **gera um lançamento real**.

- Aplica-se **somente a despesas padrão no débito**. Despesas no crédito seguem o modelo de teto (3.5) e não são consolidáveis — a fatura já agrega os gastos do cartão.
- Consolidar um item significa: informar **valor, data, conta corrente e categoria**, e o sistema cria a **transação real** correspondente naquele mês. O item deixa de contar como previsão e passa a contar pelo lançamento.
- A **categoria vem pré-preenchida** a partir do item de despesa padrão, que passa a ter categoria própria (seção 3.5 — o item continua sem conta vinculada; a conta é escolhida na hora de consolidar).
- A data informada precisa cair **dentro do mês exibido** — é ela que determina em qual mês o lançamento entra.
- O usuário acompanha, no mesmo lugar, **quais itens já foram pagos e quais continuam pendentes** naquele mês.
- Um item consolidado pode ser **editado** (alterando o lançamento) ou ter o **lançamento apagado**, voltando a aparecer como pendente.
- **Consolidar com valor zero** é permitido e significa "neste mês não precisei pagar": o item conta como resolvido, mas **nenhum lançamento é criado**.
- Apagar o lançamento por qualquer caminho (inclusive pela tela de Transações) faz o item **voltar a pendente** automaticamente — não existe item marcado como pago sem o lançamento por trás.
- Em **meses já encerrados** os itens pendentes continuam visíveis, sinalizando um possível registro esquecido, mas **não somam** ao total do mês (coerente com 3.5).
- Apagar um item de despesa padrão **não apaga** os lançamentos já gerados por ele — o dinheiro foi gasto de fato; os lançamentos apenas deixam de estar vinculados ao item.

### 3.10 Especificação — Gestão de categorias (M25)

Resolve o item 4 revisado. Tela própria em `/categorias`, no mesmo agrupamento de navegação de Contas e Valores padrão.

- **Listagem** de todas as categorias, mostrando nome, cor e se está ativa. As inativas aparecem visualmente distintas, sem sumir da lista.
- **Criar** uma categoria exige nome e cor. O nome é único — duas categorias não podem ter o mesmo nome, para não gerar ambiguidade na hora de escolher.
- **Editar** permite trocar nome e cor. Renomear vale para todo o histórico, já que os lançamentos referenciam a categoria, não o texto.
- **Desativar / reativar** é a forma de aposentar uma categoria sem perder histórico:
  - uma categoria inativa **não é oferecida** ao lançar ou editar uma transação, nem ao definir um valor padrão;
  - os lançamentos que já a usam **continuam exibindo-a normalmente**, inclusive no filtro por categoria da tela de Transações — do contrário o histórico ficaria inconsultável;
  - a exceção é a transação que já está gravada com uma categoria inativa: ao editá-la, a categoria atual continua selecionável, para que salvar sem mexer na categoria não force uma troca.
- **Excluir** só é permitido quando a categoria **não tem nenhum uso** — nenhuma transação e nenhum valor padrão apontando para ela. Havendo uso, a exclusão é bloqueada com uma mensagem que explica o motivo e aponta o caminho: desativar.
- **Cor** vem de uma **paleta fixa** definida no tema, não de um seletor livre. Motivo: cores arbitrárias sobre o fundo escuro produzem combinações ilegíveis, e a paleta do app perderia coerência (ver Design §16 e §18.4).
- A cor é usada para **identificação visual rápida** nas listagens de transação — não carrega significado próprio (não indica receita/despesa nem gravidade).

### 3.11 Especificação — Estorno no crédito (M27)

Um **estorno** é dinheiro que volta para o cartão de crédito: devolução de produto, cancelamento de cobrança, crédito concedido pelo banco, cashback lançado na fatura. Antes desta especificação não havia como registrá-lo — a tela de lançamento forçava toda Entrada para o débito, e lançar a devolução como uma entrada em conta corrente inflava a renda do mês e deixava a fatura maior do que ela de fato era.

**O que é, no modelo de dados:** uma transação de tipo **Entrada** vinculada a uma **Conta do tipo Cartão de crédito**. Não há tipo novo, campo novo nem marcação secundária — a combinação Entrada + cartão *é* o estorno. Todo estorno tem descrição, categoria, valor e data como qualquer lançamento; o valor é informado **positivo**, e o sinal negativo é dado pelo tipo, exatamente como no resto da aplicação.

**Lançamento:**
- Na tela de Lançamento, escolher Tipo = Entrada passa a oferecer os dois Meios (Crédito e Débito), em vez de forçar Débito.
- Com Meio = Crédito, as contas oferecidas são os cartões de crédito.
- **Não existe estorno parcelado.** O controle de parcelas, hoje visível sempre que o Meio é Crédito, some quando o Tipo é Entrada.
- Nada na tela nomeia "estorno": a combinação já é autoexplicativa pra quem lança.

**Mês de referência:** o mesmo cálculo de qualquer lançamento no cartão (seção 3.1) — a partir da data do estorno e do dia de fechamento do cartão. Consequência aceita e desejada: um estorno registrado depois do fechamento entra na fatura **seguinte**, que é o comportamento real do banco.

**Efeito nos totais (Visão mensal e Projeção):**
- O estorno **não** entra em Entradas. Se entrasse ali *e* abatesse do crédito, o mesmo valor seria contado duas vezes e o Disponível do mês subiria pelo dobro do estorno.
- O estorno **abate das Saídas no crédito** do seu mês de referência, reduzindo o valor real do bloco.
- O estorno **não devolve teto** de despesa padrão no crédito (seção 3.5).
- Um estorno maior que os gastos do período é permitido: o total do bloco fica negativo e o Disponível do mês aumenta na mesma medida.

**Exibição na Visão mensal:**
- **Visão por dia:** o estorno subtrai do total do dia em que ocorreu, e aparece no detalhamento (popover/sheet) com sinal negativo e em verde.
- **Visão por cartão:** o estorno é listado junto ao cartão a que está vinculado, em ordem cronológica como os demais lançamentos, também com valor negativo e em verde; o total do cartão já vem líquido.
- **Sem tag própria** em nenhuma das duas visões — o valor negativo em verde já distingue o estorno de um gasto. (Em `/transacoes` a regra é outra, seção 3.3.)
- Agregados negativos seguem a regra da seção 3.1: sinal e cor verde em qualquer nível.

**Cancelamento de compra parcelada não é estorno.** Quando o parcelamento inteiro é cancelado, o caminho continua sendo apagar as parcelas ("apagar esta e as restantes", seção 3.2) — não lançar um estorno por cima. O estorno existe para a devolução em que a cobrança original permanece na fatura e o crédito entra ao lado dela.

**Estorno não é valor padrão.** Não há estorno recorrente nem item de estorno na lista de valores padrão (seção 3.5) — é sempre um lançamento pontual.

### 3.12 Especificação — Percentual do disponível na Projeção (M28)

Na tela de Projeção, o valor **Disponível** de cada mês é um número absoluto, e sozinho não diz se aquele mês é folgado ou apertado — R$ 3.000 de sobra significa coisas opostas para quem ganha R$ 6.000 e para quem ganha R$ 40.000. O rótulo traduz o valor em **proporção da renda daquele mês**.

- **O que é:** ao lado do valor Disponível, um texto menor e de menos destaque com o percentual que o Disponível representa das **Entradas** do mês.
- **Formato:** só o número e o símbolo — `31%`. Sem casas decimais (é um indicador de faixa, não uma medida precisa) e sem complemento textual, **em todos os viewports** (decisão do usuário sobre a alternativa "31% das entradas", comparada em mock).
- **Base do cálculo:** o **total de Entradas** do mês — o mesmo número já exibido no indicador de Entradas do card, incluindo a receita padrão. Entradas no crédito (estornos, §3.11) já não fazem parte desse total.
- **Escopo:** só a Projeção. A Visão mensal também tem um card Disponível, mas fica fora deste marco.

**Régua de cores** — um degradê do verde ao vermelho, em cinco faixas:

| Percentual | Tratamento |
|---|---|
| 40% ou mais | Verde, com destaque |
| 25% a 40% | Verde-lima, sem destaque |
| 10% a 25% | Amarelo |
| 5% a 10% | Vermelho |
| Abaixo de 5% | Vermelho, com destaque |

- Os limites são **inclusivos no piso**: exatamente 40% já é a primeira faixa, exatamente 25% é a segunda, e assim por diante.
- A faixa é decidida pelo **percentual já arredondado**, o mesmo que aparece na tela. Classificar pelo valor exato criaria contradição visível na fronteira: 39,65% é exibido como `40%`, e a régua diz que 40% é verde com destaque — pintar de verde-lima faria a cor desmentir o número. (Ajuste feito durante a implementação, ao ver o caso acontecer num mês real.)
- "Com destaque" nas duas pontas é **peso da fonte**, não um sexto tom — o degradê tem cinco cores, e as extremidades ganham reforço tipográfico.

**Casos de borda:**

- **Entradas iguais a zero:** o rótulo **não aparece**. Acontece de verdade — um mês sem receita padrão e sem entrada lançada — e a divisão não teria resultado definido. O valor Disponível continua exibido normalmente.
- **Disponível negativo:** o percentual é negativo e cai na última faixa, com destaque. Desde o M44 usa o mesmo vermelho do valor ao lado (texto de alerta), em vez do vermelho da régua, que vale de 0% a 5%.
- **Percentual acima de 100%:** possível quando as saídas do mês são negativas (mês dominado por estornos, §3.11). Entra na primeira faixa como qualquer valor acima de 40%.
- **Simulação ativa (§3.7):** o card destaca o valor simulado e mostra o anterior embaixo (§3.27.2), e o percentual acompanha o **valor simulado** — o número que passa a valer. Não são exibidos dois percentuais.

### 3.13 Especificação — Detalhamento de investimentos (M29)

Hoje a conta de investimento tem só um nome, e o app sabe apenas **quanto foi aportado nela**. Não sabe se o dinheiro foi aplicado em alguma coisa, em quê, nem quanto ainda está parado. Esta seção cobre a **primeira fatia** do detalhamento — modelo, cadastro e as duas operações novas. **Rendimento não entra aqui**: enquanto vivo, um ativo vale o que custou. O cálculo por indexador vem nos marcos seguintes (M30 a M32).

#### 3.13.1 Modelo

Cada conta de investimento passa a ter **dois saldos**:

- **Saldo em conta** — dinheiro que chegou por aporte e ainda não foi aplicado. Não rende nada (decisão do usuário).
- **Saldo investido** — a soma das posições vivas naquela conta.

E quatro fluxos, dois deles novos:

| Fluxo | De → Para | Natureza |
|---|---|---|
| Aporte | Conta corrente → saldo em conta | Transação (já existe) |
| **Registro de ativo** | Saldo em conta → saldo investido | **Novo — não é transação** |
| **Liquidação do ativo** | Saldo investido → saldo em conta | **Novo — não é transação** |
| Resgate | Saldo em conta → conta corrente | Transação (existe; o vínculo com a conta volta nesta fatia) |
| **Movimento avulso** | Entra ou sai do saldo em conta | **Novo — não é transação** |

**Registro de ativo e liquidação não são transações** (decisão do usuário): são movimentos internos da corretora. Não aparecem em `/transacoes`, não têm categoria, e **não afetam Entradas, Saídas nem o Disponível de mês nenhum**. Só aporte e resgate cruzam a fronteira com a conta corrente, e esses já são transações.

**Integridade:** o registro de um ativo não pode exceder o saldo em conta daquela corretora, e um resgate também não. É a mesma classe de trava que já impede um aporte sem conta de destino.

#### 3.13.2 O ativo

Um ativo é uma posição de **renda fixa** dentro de uma conta de investimento, com:

| Campo | Regra |
|---|---|
| Conta | Uma conta de investimento existente |
| Mercado | Só **Renda fixa** nesta fase; o campo existe para abrir espaço depois |
| Estratégia | **Pós-fixado**, **Pré-fixado** ou **Inflação** |
| Produto | CDB, LCA, LCI ou Tesouro Direto |
| Emissor | Texto livre |
| Indexador | **Restrito pela estratégia:** pós-fixado oferece %CDI, %Selic, CDI+ e Selic+; pré-fixado, só % fixo a.a.; inflação, só IPCA+ |
| Taxa | O modificador do indexador. O significado muda com ele — em `%CDI`, "110" é *110% do CDI*; em `CDI+`, "2" é *2% a.a. acima do CDI* |
| Data de aquisição, Valor de aquisição, Vencimento | |

**Liquidação parcial está fora desta fatia** — nesta fatia, um ativo é liquidado inteiro. O **modelo**, porém, já a comporta: uma liquidação é um evento com data, valor recebido e **saldo remanescente**, e a liquidação total é simplesmente aquela em que o remanescente é zero.

O saldo remanescente não é enfeite: depois de um resgate parcial, `valor de aquisição × correção desde a aquisição` deixa de valer, porque a base encolheu e o trecho seguinte começa noutra data. Como o fator de correção é multiplicativo, quebrar o intervalo no dia do resgate é exato — a posição passa a valer *base nova × correção desde aquele evento*. Sem esse campo, o rendimento de uma posição parcialmente resgatada seria incalculável.

**Uma posição totalmente liquidada sai da listagem.** A tela mostra as posições vivas — o que ainda rende. O histórico de posições encerradas fica para depois (ver seção 7).

**Ativo vencido** (vencimento no passado, ainda não liquidado): **continua contando no saldo investido** pelo seu valor, e ganha destaque visual mais a ação de liquidar. A alternativa — tirá-lo do total no dia do vencimento — faria o patrimônio cair sozinho num dia em que nada aconteceu. Ele **para de render** a partir do vencimento, mas isso só passa a ter efeito quando o rendimento existir (M30+).

**Na liquidação o usuário informa o valor recebido.** É um dado conhecido — ele viu o número na corretora —, não uma estimativa. A partir do M30 esse campo vem pré-preenchido pelo cálculo, e continua editável.

#### 3.13.3 Movimentos avulsos da corretora

Nem todo dinheiro que entra ou sai do saldo em conta vem de aporte, resgate, registro de ativo ou liquidação. Com **Tesouro Direto** na lista de produtos, dois casos deixam de ser exóticos e viram rotina: o **cupom semestral** (Tesouro IPCA+ e Prefixado com juros) e a **taxa de custódia da B3**, cobrada semestralmente sobre posições acima de R$ 10 mil. Nos dois, o dinheiro se move **sem que nenhuma posição seja registrada ou liquidada**.

Sem uma forma de registrar isso, em até seis meses o saldo do app deixa de bater com o da corretora, e a única saída seria lançar um aporte falso para compensar — exatamente a gambiarra que corromperia a derivação em que o saldo se apoia.

Um **movimento avulso** tem:

| Campo | Regra |
|---|---|
| Conta | A conta de investimento afetada |
| **Natureza** | **Crédito** (entra) ou **Débito** (sai) — é ela que dá o sinal na soma |
| **Motivo** | Cupom, Taxa, Corretagem ou Ajuste — **restrito pela natureza**: cupom só existe como crédito; taxa e corretagem, só como débito; ajuste serve aos dois |
| Data | |
| Valor | Sempre positivo; o sinal vem da natureza, como em toda a aplicação |
| Descrição | Opcional |

**Natureza e motivo são campos separados**, e não um enum único combinando os dois: a natureza dá o sinal e o motivo descreve, então um motivo novo não multiplica as opções.

**O movimento é sempre da conta, nunca de uma posição.** Não há vínculo com um ativo específico — decisão do usuário: no M29 esse vínculo seria gravado e nunca lido, já que não existe rendimento nem relatório por ativo que o consumisse.

**Transferência entre corretoras não ganha operação própria** (decisão do usuário). Quem precisar registra **dois ajustes** — um débito numa conta, um crédito na outra —, sem amarração entre eles. O motivo `Ajuste` é, também, a válvula de escape para qualquer movimento que não previmos.

#### 3.13.4 A tela `/investimentos`

> **Revisada pelo M46 (§3.29).** Continuam valendo o que cada número soma, o percentual sobre o patrimônio, os dois agrupamentos e o destaque de vencido. Mudam a aparência, o card "Disponível em conta", que sai da carteira, e onde fica a ação de cada posição.

Título: **Investimentos**.

**Card de resumo**, no topo:
- **Desktop:** linha única — **Patrimônio** em destaque, separador de 1px, **Investido** e **Parado em conta**.
- **Mobile:** **sempre** em duas linhas — Patrimônio em destaque acima; Investido e Parado em conta abaixo. **O separador de 1px não existe no mobile.** A quebra é fixa, não depende do tamanho dos números.
- **Patrimônio** = investido + parado, somando todas as contas de investimento. **Não inclui conta corrente** — é o que está na corretora.

**Card "Disponível para investir"**, entre o resumo e o detalhamento: uma linha por conta de investimento, com o saldo parado e as ações **Registrar ativo** e **Resgatar**. Existe porque as duas ações são **por conta**, e no detalhamento a conta virou uma seção aninhada dentro do grupo — um botão de registro ali dentro sugeriria, erradamente, que o ativo herda a estratégia do grupo. O card também responde "de onde eu invisto" e "o que ainda não foi alocado" no mesmo lugar.

As duas ações frequentes de cada linha ficam visíveis; um **menu de mais ações** guarda o que é raro — é dele que sai **Registrar movimento**. A escolha do lugar tem motivo: esse card é o único que fala do caixa da corretora, e todo movimento avulso mexe nesse caixa. Como a conta já está escolhida na linha, o formulário nasce com um campo a menos.

**Detalhamento**, sob o título de seção **"Carteira"**, agrupado por **Estratégia** ou **Mercado**, à escolha do usuário. O título nomeia o bloco que começa ali — sem ele, o resumo, o card de disponível e o detalhamento ficam como três blocos visualmente equivalentes, sem hierarquia declarada. É **"Carteira"**, e não "Ativos", porque a seção termina no card "Disponível em conta", que não é ativo: "Carteira" cobre posição investida e dinheiro parado, que é exatamente o conjunto cujos percentuais fecham 100% do patrimônio. **Estratégia é o padrão** (por mercado, hoje, existe um card só). A estrutura é idêntica nas duas visões — só o critério de agrupamento muda.

Cada grupo é um **card recolhido**:
- À esquerda: **percentual de participação no patrimônio** e o nome do grupo.
- À direita: **valor bruto investido** no grupo.
- O percentual é sobre o **patrimônio**, não sobre o investido.
- **O dinheiro parado fecha a conta.** Depois de todos os grupos, quando houver saldo em conta, aparece um card **"Disponível em conta"** com o mesmo formato — percentual e nome à esquerda, valor à direita — mas **não expansível**: não tem posições dentro, então não tem o que abrir. Com ele, os cards somam **100% do patrimônio**, e a visão passa a ser uma alocação completa da carteira em vez de uma soma que não fecha.
- O card só existe quando há saldo parado. Zerado, ele não aparece.

Ao expandir, uma **seção por conta** que tenha posição naquele grupo:
- Título da seção: nome da conta e ícone à esquerda; à direita, o valor investido **daquela conta naquele grupo**.
- Tabela de posições: **Produto** (emissor em destaque, produto como subtítulo), **Vencimento**, **Taxa** e **Saldo bruto**.
- **Nesta fatia, saldo bruto = valor de aquisição.** No M30 a coluna passa a mostrar o valor corrigido.
- Uma posição vencida aparece destacada, com marcação "Vencido" e o botão **Liquidar** na própria linha.

#### 3.13.5 Operação de investimento não aceita data futura

**Investimento é registro do que aconteceu, não agendamento.** Aporte, resgate, registro de ativo, liquidação e movimento avulso passam a **recusar data futura**.

A regra nasce de um bug encontrado no uso: um aporte lançado para o dia seguinte já somava no saldo parado de hoje. Havia dois caminhos — filtrar o futuro na leitura, ou impedir que ele exista. **O segundo é mais simples e mais honesto:** a tela de Investimentos mostra "agora", e um lançamento com data futura é uma simulação, que não pertence a este contexto.

**As cinco operações, sem exceção.** Filtrar só uma parte seria pior que o bug: excluir um aporte futuro mas continuar debitando a compra de ativo feita com aquele dinheiro deixaria o saldo **negativo**.

**A tela de transações também fecha.** Editar a data de um aporte já existente para o futuro contornaria a regra, então `validarTransacao` passa a recusar data futura **quando `ehInvestimento` é verdadeiro**. Um lançamento comum continua aceitando data futura — a Projeção depende disso, e uma despesa agendada é legítima.

**Hoje conta.** O corte é o fim do dia corrente, não o instante atual: lançar algo com a data de hoje é o caso normal.

**Registros anteriores à regra não são alterados** (decisão do usuário). A validação vale para o que entra a partir daqui.

#### 3.13.6 Navegação

A área entra no grupo **Dados**, e os rótulos passam a **divergir por breakpoint**:

- **Desktop:** a barra lateral mantém a estrutura atual e ganha um sexto destino, **"Investimentos"**.
- **Mobile:** as abas do grupo Dados passam a ter **ícone + rótulo curto**. A aba nova chama-se **"Investir"**, e **"Visão mensal" passa a "Mês"** — com quatro abas dividindo a largura por igual, é o único outro rótulo que não cabe. "Transações" e "Projeção" continuam inteiros.

#### 3.13.7 Resgate volta a ter conta de origem

O resgate é uma entrada em conta corrente vinda de uma conta de investimento. A Task 86 removeu esse vínculo da tela de lançamento, e sem ele **nenhuma conta por conta fecha** — o saldo em conta ficaria sempre crescente. A tela de lançamento volta a pedir a conta de investimento de origem quando a entrada é um resgate.
### 3.14 Especificação — Movimentação de investimento concentrada em Investimentos (M34)

**A tela de Lançamento passa a ter uma responsabilidade declarada:** registrar dinheiro que **entra vindo de fora** e que **sai para fora** do conjunto de contas do app. Aporte e resgate não são nem uma coisa nem outra — o dinheiro apenas muda de conta dentro do próprio app —, então saem de lá e passam a ser lançados em `/investimentos`, junto das demais operações de investimento.

Isso desfaz duas decisões anteriores, conscientemente: o Tipo "Investimento" criado na Task 86 (M22) e o vínculo de resgate reaberto na Task 114 (M29). Nenhuma das duas estava errada quando foi tomada — o que mudou é a existência de `/investimentos`, que não havia.

#### 3.14.1 O que **não** muda: o modelo

Aporte e resgate continuam sendo `Transacao`, com `ehInvestimento` e a conta de investimento vinculada. **O Disponível continua subtraindo o aporte** e continua somando o resgate em Entradas.

Isso não é inércia: aporte e resgate passam no critério que separa transação de movimento interno (§3.13.1) — *isso muda quanto a família pode gastar neste mês?* Sim. Investir compromete dinheiro do mês. A mudança é de **onde se lança**, não de **o que se grava**, e nenhum número da Visão mensal ou da Projeção muda de valor.

A contradição de vocabulário — um aporte é gravado como `SAIDA` sem ser "saída para fora" — fica registrada e aceita. Modelá-lo como transferência de verdade seria mais correto, e mexeria em `comporMes`, na consolidação e na Projeção; é marco próprio, não parte deste.

#### 3.14.2 Categoria deixa de ser obrigatória

Aporte e resgate não têm categoria: investir não é uma despesa de consumo, e resgatar não é uma receita. Hoje o campo é obrigatório e vinha sendo preenchido com "Outros" por obrigação, não por significado.

`categoriaId` passa a ser **opcional** na transação. O efeito é só de escrita e exibição — **nenhum relatório muda**, porque todo agrupamento por categoria já exclui `ehInvestimento`. Um lançamento comum (entrada ou saída) continua **exigindo** categoria: a opcionalidade vale exclusivamente para aporte e resgate.

**As transações já existentes não são alteradas.** Os dois aportes atuais continuam em "Outros". Mexer em dado financeiro real para corrigir estética de histórico é risco sem retorno; a partir da mudança, os novos nascem sem categoria.

#### 3.14.3 As duas operações em Investimentos

**Aportar** e **Resgatar** nascem no card de contas de investimento. As duas cruzam a fronteira com a conta corrente — são as únicas de `/investimentos` que fazem isso — então pedem um campo que a tela não tinha: a **conta corrente** de origem (no aporte) ou de destino (no resgate). A conta de investimento vem da própria linha.

Travas, as mesmas que já valem para as demais operações da tela: um resgate não pode exceder o saldo em conta da corretora, e o aporte exige uma conta corrente escolhida.

#### 3.14.4 O card passa a se chamar "Contas de investimento"

> **Revisado pelo M46 (§3.29.2).** As quatro ações e a divisão entre visíveis e menu continuam; Aportar e Registrar ativo passam a ter o mesmo peso.

Deixa de ser só "o que sobrou para investir" e passa a resumir a conta: **valor investido** e **parado em conta**, lado a lado, por linha.

Quatro ações por conta, com hierarquia por frequência:
- **Visíveis:** **Aportar** (primária) e **Registrar ativo** — as duas do dia a dia.
- **No menu de mais ações:** **Resgatar** e **Registrar movimento** — resgate acontece no vencimento ou numa necessidade; cupom e taxa, duas vezes por ano por posição. Precisam ser **acháveis**, não rápidas.

Assimetria aceita: Resgatar é o inverso de Aportar e não tem o mesmo peso visual. A frequência real justifica; quem procurar "o contrário de aportar" ao lado dele não vai achar.

#### 3.14.5 A porta lateral em Transações

O modal de edição de `/transacoes` tem hoje um checkbox "É investimento" que **converte uma saída comum em aporte** — uma terceira porta de criação para a mesma responsabilidade. O checkbox sai.

**Editar e apagar continuam em `/transacoes`**, inclusive para aporte e resgate: corrigir valor ou data de um lançamento é responsabilidade da tela de transações, não da de investimentos. O que deixa de existir é criar ou converter por lá. Consequência aceita: uma saída lançada por engano como comum não vira aporte por edição — apaga-se e lança-se de novo em `/investimentos`.

#### 3.14.6 O que fica no lugar em Lançamento

Nada. O toggle de Tipo volta a ter **dois** valores, Entrada e Saída, e some o checkbox de resgate. De brinde, resolve o aperto de largura no mobile que a Task 89 teve de consertar quando o terceiro Tipo entrou.

Sem ponteiro e sem atalho: usuário único, aprendizado de uma vez só, e um aviso de transição vira entulho em duas semanas.

### 3.15 Especificação — Parcelamento com controle fundido ao Valor (M35)

**Origem:** feedback de uso real — a esposa do usuário relatou que lançar uma saída parcelada no crédito é pouco intuitivo. O controle atual é um stepper `− 1x +` embutido dentro do campo Valor, criado na Task 85 (M22).

**Mock aprovado:** https://claude.ai/code/artifact/a2c1a106-f737-4d78-b041-dfd457e488fe — estados, medidas e regras. É a referência visual normativa deste marco.

#### 3.15.1 O que está errado hoje

Quatro problemas, encontrados na análise do código:

1. **O `1x` não anuncia nada.** Um número solto, em cinza, do tamanho de um ícone, encostado na borda do campo — lê-se como enfeite. Nada ali diz que dá para parcelar.
2. **O stepper não escala.** Chegar a 12x custa **onze toques**. Stepper serve para faixas de 1 a 5, não de 1 a 99.
3. **O campo muda de significado.** Em 1x o rótulo é "Valor"; a partir de 2x, "Valor da parcela".
4. **O controle disputa espaço com o número.** Sobreposto à direita do input, cuja reserva de `pr-24` é fixa enquanto o valor digitado cresce justamente naquela direção.

#### 3.15.2 A solução

**Controle e campo viram um retângulo só** — mesma altura, borda externa compartilhada, um fio de 1px separando as metades. O controle fica **à esquerda**, e a leitura da esquerda para a direita forma a frase: *12x · R$ 300,00*.

O botão é um **dropdown** cujo rótulo padrão é **"À vista"**. Esse rótulo é o centro da mudança: ele nomeia o estado na língua de quem compra e, por contraste, revela que existe a outra opção. **O botão nunca exibe `1x`** — é exatamente o rótulo que a mudança existe para eliminar.

A lista traz **À vista**, depois **2x a 12x**, depois **Outro…**, que abre um campo numérico livre no próprio menu para os casos raros (18x, 24x). Cada opção mostra **quanto a compra fica no total** naquele número de vezes, calculado a partir do valor já digitado — responde "em quantas eu ponho?" no instante da decisão.

#### 3.15.3 O que **não** muda

O rótulo continua alternando entre "Valor" e "Valor da parcela", e a **legenda com o total permanece abaixo do campo**, como já é hoje. O valor digitado segue sendo o **da parcela**.

Consequência aceita e consciente: quem conhece a compra pelo total ainda divide de cabeça antes de digitar. Inverter o campo para "Valor da compra" foi considerado e descartado — resolveria isso, mas obrigaria a decidir onde vai o centavo quando o total não divide exato (R$ 100 em 3x). Fica disponível como marco futuro se o atrito persistir.

O controle **só existe em Saída no crédito**, a mesma condição do stepper de hoje.

#### 3.15.4 O que fundir resolve de quebra

Duas coisas somem sem precisar de solução:

- **A reserva de padding calculada à mão.** O botão passa a ser irmão flex do campo: ocupa o que precisa, o campo fica com o resto. Nenhuma medida mágica atrelada ao rótulo mais largo.
- **A colisão com valores longos.** Sem sobreposição, o campo encolhe e o número continua legível, seja R$ 9 ou R$ 90.000.

> **Superado pelo M34 (§3.14).** O vínculo continua existindo, mas não na tela de lançamento: resgate passa a ser lançado em `/investimentos`. O problema que esta seção resolveu — o saldo em conta que só cresce — segue resolvido, por outra porta.

### 3.16 Especificação — Rendimento pós-fixado (M30)

Primeira integração externa do projeto. Até aqui, um ativo vivo vale o que custou; a partir daqui, o pós-fixado vale **o que rendeu**.

#### 3.16.1 As séries de todos os indexadores

Levantamento dos **seis indexadores** do app, feito contra a API em 26/08/2026 — não só os deste marco, para o schema nascer reaproveitável:

| Indexador | Série SGS | Frequência | Unidade | Marco |
|---|---|---|---|---|
| `PERCENTUAL_CDI`, `CDI_MAIS` | **12** | diária (dias úteis) | % ao dia | M30 |
| `PERCENTUAL_SELIC`, `SELIC_MAIS` | **11** | diária (dias úteis) | % ao dia | M30 |
| `IPCA_MAIS` | **433** | **mensal** | **% ao mês** | M31 |
| `PREFIXADO` | — | não usa série | — | M31 |

**O IPCA é incompatível com as diárias em três eixos**, e é por isso que não divide tabela com elas:

1. **Frequência.** Vem uma vez por mês, datado no dia 1º do mês de referência.
2. **Unidade.** `0.67` é 0,67% **ao mês**; `0.051660` do CDI é 0,0516% **ao dia**. Um produtório que misturasse as duas erraria por ordens de grandeza.
3. **Atraso.** Em 26/08 o último IPCA publicado era o de **julho** — quase dois meses. O CDI atrasa um dia.

**Pré-fixado não consulta nada** — é `(1 + taxa)^(dias úteis/252)`, calculado da própria taxa do papel.

#### 3.16.2 A fonte no M30

Séries **12** (CDI) e **11** (Selic), ambas em **% ao dia**. Três características que moldam o resto:

- **Só dias úteis.** Fim de semana e feriado não aparecem na série. Não é preciso manter calendário de feriados: o rendimento é o produtório dos fatores que a série devolver.
- **A série atrasa.** No dia 26/08 o último ponto publicado era 25/08. **O rendimento nunca está "em hoje"** — é sempre até o último dia útil publicado.
- **Intervalo sem dia útil devolve 404**, não lista vazia. Pedir um fim de semana é indistinguível, pelo status, de erro real.

Velocidade: um ano custa 0,15s e 11KB; cinco anos custam 7,7s. A busca é **por série, não por ativo** — todas as posições em %CDI leem a mesma série.

#### 3.16.3 O que a tela passa a mostrar

**O valor corrigido substitui o custo em todo lugar:** na coluna de saldo bruto de cada posição, no total de cada grupo, no investido de cada conta e no patrimônio. Os percentuais de composição passam a ser calculados sobre valores corrigidos.

Consequência aceita: **o patrimônio passa a subir sozinho**, sem lançamento nenhum. É o comportamento esperado de uma carteira.

**O rendimento não é dinheiro em caixa.** Não entra em Entradas, não muda o Disponível, não aparece na Visão mensal nem na Projeção. Só vira caixa na liquidação, que já é uma operação com valor informado.

#### 3.16.4 Ativo vencido não rende

Já decidido no M29 e agora com efeito: o vencido **continua contando no saldo**, mas a correção **para na data de vencimento**. Um título que venceu há dois meses vale hoje o que valia no dia em que venceu.

#### 3.16.5 Quando o Banco Central não responde

As séries passadas **nunca mudam**, então ficam guardadas no banco e só o intervalo que falta é buscado. Com isso, a indisponibilidade do BC deixa de ser um caso especial: o cálculo roda com o que a tabela já tem, e o valor exibido fica simplesmente mais antigo.

Não existe "último resultado salvo" — o resultado é derivado da série, que é o que se guarda. Um mecanismo só cobre o cache e o comportamento em falha.

**A tela não indica até quando o valor vale** (decisão do usuário, revista em 26/08/2026 depois de a versão com rótulo ter sido aprovada). Limitação conhecida e aceita: se o BC ficar fora do ar por vários dias, o número para de subir **em silêncio**, sem nada na tela explicando por quê. Também não se distingue disso um feriado prolongado, em que a série legitimamente não avança.

#### 3.16.6 O app segue a curva do papel, não o mercado

**Decisão registrada em 26/08/2026, ao conferir um Tesouro Selic contra o extrato.**

O app calcula quanto a posição rende **se levada até o vencimento pela taxa contratada** — a *curva do papel*. O Tesouro Direto mostra por quanto o título seria vendido **hoje**, o que depende da taxa de mercado corrente. São perguntas diferentes, e as respostas divergem.

**Nos CDBs isso não aparece**, e por isso as duas conferências anteriores bateram até o centavo: CDB não tem mercado secundário para pessoa física, então curva e mercado são o mesmo número. O Tesouro tem.

**Medido:** um Tesouro Selic 2031 comprado a Selic + 0,10% mostrava R$ 10.817,95 no extrato contra R$ 10.821,40 no app — 0,03%. A conta reversa mostra que o ágio de mercado passou de 0,100% para 0,107% a.a., sete pontos-base.

**Por que 0,03% não mede o risco.** Numa LFT o efeito é mínimo — é para isso que ela existe. O mesmo mecanismo num **Tesouro Prefixado ou IPCA+ longo** produz oscilações de vários pontos percentuais. O M31 herda esta decisão sabendo disso: se a divergência incomodar, a saída é buscar as taxas do arquivo de transparência do Tesouro, que é integração externa nova e marco próprio.

**A escolha é deliberada:** para um controle de patrimônio familiar, "quanto isto vale se eu levar ao vencimento" é a pergunta mais útil, e é estável — não oscila com o humor do mercado.

#### 3.16.7 Pré-fixado e IPCA+ continuam sem rendimento

Só o pós-fixado rende no M30. Uma posição pré-fixada ou IPCA+ continua mostrando o valor de aquisição, **sem marcação nenhuma** (decisão do usuário).

Limitação conhecida e aceita: com posições dos dois tipos na mesma tabela, uma rendendo e outra não, a diferença pode ser lida como defeito. Resolve-se sozinha no M31.

### 3.17 Especificação — Rendimento pré-fixado (M31)

Segunda fatia do rendimento. **Não traz integração nova** — o pré-fixado não consulta taxa nenhuma: a taxa está no próprio papel.

#### 3.17.1 A fórmula

```
valor = base × (1 + taxa) ^ (dias úteis / 252)
```

`taxa` é a contratada, ao ano. Uma LCA a 15% a.a. rende 15% em 252 dias úteis, proporcionalmente menos em menos tempo.

#### 3.17.2 A série do CDI vira calendário

Aqui está a sutileza: o pré-fixado **não precisa da API para a taxa, mas precisa para o calendário**. `dias úteis` exige saber quais dias são úteis, e o app não tem tabela de feriados — decisão tomada no M30, quando se descobriu que a série do BC já vem só com dias úteis.

**A própria série 12 é a lista de dias úteis.** O app a reutiliza como calendário, ignorando os valores. Consequências:

- Uma carteira só de pré-fixados ainda sincroniza o CDI, agora só para contar dias.
- O pré-fixado herda a mesma defasagem de um dia do CDI, o que é coerente: todas as posições passam a estar corrigidas até a mesma data.

#### 3.17.3 O que não muda

Contagem a partir da aquisição **inclusive** e parada no vencimento, como no M30 (§3.16). Curva do papel, não marcação a mercado (§3.16.6) — e no pré-fixado essa distinção é **maior**, porque um prefixado longo oscila muito no mercado secundário. Para LCI e LCA, que não têm mercado secundário para pessoa física, curva e mercado coincidem.

### 3.18 Especificação — Rendimento bruto e líquido (M32)

O app mostra o valor bruto desde o M30. **Bruto não é o que se recebe:** um CDB paga IR sobre o rendimento, e nos primeiros trinta dias paga IOF também. A diferença é material — num CDB de 87 dias com R$ 250 de rendimento, são R$ 56 de IR.

Isso não é hipótese: nas conferências contra a corretora foi preciso calcular o imposto à mão toda vez, só para saber **qual** número do extrato comparar.

#### 3.18.1 Ramifica por produto, não por estratégia

É o primeiro cálculo do app que depende do **produto**:

| Produto | IR | IOF |
|---|---|---|
| CDB, Tesouro Direto | regressivo, 22,5% a 15% | primeiros 30 dias |
| **LCI, LCA** | **isento** | **isento** |

A isenção de LCI e LCA é o que tornou aquelas duas conferências tão limpas — bruto e líquido são o mesmo número.

#### 3.18.2 As duas contagens de dias não são a mesma

**O rendimento conta dias úteis; o imposto conta dias corridos.** Um CDB comprado numa sexta e resgatado na segunda rendeu um dia útil, mas já tem três dias corridos para efeito de IOF. Misturar as duas é o erro mais fácil deste marco.

Faixas de IR por dias **corridos**: até 180 → 22,5%; 181 a 360 → 20%; 361 a 720 → 17,5%; acima de 720 → 15%.

#### 3.18.3 A ordem, e o que ela de fato muda

**IOF primeiro, sobre o rendimento; IR depois, sobre o que sobrou.** É a ordem legal.

**Ela não altera o valor líquido** — descoberto ao implementar, contrariando o que esta seção afirmava antes. As duas ordens dão `R(a + b − ab)`, e um teste comprova. O que muda é a **repartição** entre os dois tributos: na ordem legal, um rendimento de R$ 100 em 10 dias vira R$ 66,00 de IOF e R$ 7,65 de IR; invertida, R$ 51,15 e R$ 22,50.

Como o app exibe os dois separadamente, a ordem importa para o que se lê — não para o número final.

#### 3.18.4 Onde aparece

**Uma coluna nova, "Líquido", ao lado de "Saldo bruto"** na tabela de posições — é onde a comparação com o extrato acontece.

~~No mobile a tabela passa a esconder **Taxa**.~~ **Superado pelo M37 (§3.20):** esconder uma coluna não resolveu — a tabela seguia transbordando. No mobile não há mais tabela, e a Taxa volta a aparecer sempre, como linha do cartão.

**Os totais seguem no bruto** — grupo, conta, investido e patrimônio. Patrimônio continua significando uma coisa só, e os percentuais de composição não mudam de base.

#### 3.18.5 Líquido é depois de imposto, e nada mais

A **taxa de custódia da B3** não entra. Ela já sai do caixa da corretora como movimento avulso quando é cobrada (§3.13.3); descontá-la aqui a contaria duas vezes no patrimônio.

### 3.19 Especificação — Rendimento IPCA+ (M36)

Sexto e último indexador. Separado do M31 porque é de outra natureza: traz tabela nova, migration e uma defasagem que não se resolve esperando.

#### 3.19.1 A fonte, e por que ele precisa de duas

**Série 433**, mensal, sempre datada no dia 1º do mês de referência, valor em **% ao mês**. Vai para a tabela **`IndiceMensal`**, separada de `TaxaDiaria` — a forma está em Design §23.1.

O IPCA+ é o único indexador que consulta **duas fontes**: o índice mensal para a inflação, e a **série do CDI como calendário de dias úteis** para o spread — o mesmo uso que o pré-fixado faz (§3.17.2).

```
valor = base × Π(1 + IPCA do mês) × (1 + spread)^(dias úteis / 252)
```

#### 3.19.2 Só meses fechados, e o mês da compra conta inteiro

O IPCA de julho era o último publicado em 26/08: quase dois meses de defasagem. **Nada é projetado** — os meses em aberto rendem apenas o spread.

**O mês da aquisição conta inteiro** (decisão do usuário). Uma compra no dia 28 recebe o índice dos 28 dias que não viveu.

**Isso rompe o princípio de piso conservador** que vale para todo o resto do cálculo: é o único ponto do app em que o valor exibido pode ficar **acima** do real. A defasagem de dois meses puxa para o outro lado e tende a compensar, mas as duas distorções não se cancelam por construção — apenas se somam com sinais opostos.

#### 3.19.3 Uma posição pode encolher

**O IPCA fica negativo com frequência:** 12 dos últimos 139 meses. Nesses meses o fator fica abaixo de 1 e a posição **vale menos que no mês anterior**.

É o primeiro indexador do app em que isso acontece — todos os outros só sobem. **Sem piso no valor aplicado** (decisão do usuário): o valor recua, porque é o que acontece de verdade com o título.

Limitação conhecida: a tela não tem histórico nem indicação de variação, então uma queda aparece sem explicação nenhuma.

#### 3.19.4 Nunca vai bater com o extrato

Duas razões independentes, ambas já registradas: a **defasagem** de dois meses (§3.19.2) e a **marcação a mercado** (§3.16.6), que num IPCA+ longo é grande. Diferente de todos os outros indexadores, aqui a divergência é esperada.

**Sem posição real para conferir.** O usuário não tem nenhum IPCA+ hoje, então este marco nasce validado só por teste.

### 3.20 Especificação — Posições em cartões no mobile (M37)

> **Revisada pelo M46 (§3.29.3).** Os cards continuam no celular e passam a valer até 1000 px. O menu de três pontos de cada posição e a linha "Disponível em conta" saem.

**Origem: defeito de uso.** Com a coluna Líquido do M32, a tabela de posições passou a pedir **391px** num container de **284px** — a coluna Líquido termina 160px além da borda visível, e só se chega nela arrastando a tabela para o lado. Esconder a coluna Taxa não bastou.

**Mock aprovado:** https://claude.ai/code/artifact/4733c21c-1997-4938-bdbc-1996dddbaa4c

#### 3.20.1 O desktop não muda

A tabela continua exatamente como está a partir de `sm`. Tudo abaixo vale só para o mobile — é **divergência responsiva deliberada**, não um layout substituindo o outro.

#### 3.20.2 A seção externa perde o card

Estratégia, Mercado e **Disponível em conta** deixam de ser cards no mobile e viram **título com divisor** e o mesmo controle de expansão. A lista fica homogênea: o "Disponível em conta" acompanha, ainda que não tenha o que expandir.

O cabeçalho também **reduz a fonte** — com valores de seis dígitos ele já encostava nas bordas.

Sobram duas caixas aninhadas em vez de três: título do grupo → seção da conta → cartão da posição.

#### 3.20.3 Cada posição vira um cartão

- **Título:** emissor e produto, como já aparece hoje.
- **Abaixo:** uma linha de rótulo e valor para cada coluna do desktop — Vencimento, Taxa, Bruto e Líquido. **Bruto e Líquido com o mesmo peso**, sem destaque entre eles.
- **O controle de liquidação** sai da linha de valor e vai para um **menu de três pontos**, à direita do título.

**A seção por conta continua**, com o nome da corretora e o total dela acima dos cartões.

#### 3.20.4 A posição vencida

O selo **"Vencido"** sai de junto da data e sobe para o **título**, ao lado do emissor — num cartão, o estado da posição é informação de cabeçalho. A data mantém a cor de alerta, e o cartão ganha borda além do fundo avermelhado: sem as linhas vizinhas de uma tabela, só o fundo ficaria fraco.

#### 3.20.5 O menu terá um item só

Liquidar é a única ação que existe numa posição hoje — não há editar nem apagar ativo (lacuna conhecida do M29). O menu nasce com uma opção, e é escolha consciente: a estrutura fica pronta para quando as outras existirem.

### 3.21 Especificação — Ação da posição por hover e vocabulário (M38)

> **Revisada pelo M46 (§3.29.3).** O botão revelado por hover e a pista `⋯` saem: a linha inteira abre o detalhe, onde está a ação. O vocabulário do §3.21.4 continua.

**Mock aprovado:** https://claude.ai/code/artifact/d250b26d-9046-4267-bf48-912f04472a03

#### 3.21.1 A ação sai da linha e volta no hover

No desktop, o botão de liquidação fica hoje **sempre visível** dentro da coluna Líquido, empurrando o valor para a esquerda e repetindo em toda linha. Ele passa a aparecer **só quando o cursor está na linha**.

**Numa coluna própria, não sobreposto ao valor.** A coluna tem largura mínima e existe sempre, então o botão nunca desloca dado nenhum — nem ao aparecer, nem ao sumir. Cobrir justamente a coluna que a pessoa está lendo seria troca ruim.

#### 3.21.2 Uma pista permanente anuncia a ação

Só mudar o fundo da linha no hover diz "esta linha está sob o cursor" — não diz que existe ação. Fica um **`⋯` em baixa opacidade sempre visível** na coluna de ação, que **some quando o botão ocupa o lugar dele**. Anuncia sem competir com os números, e reusa o vocabulário de "mais ações" que a tela já tem no card de contas.

**Na posição vencida a pista é vermelha e mais forte:** ali a ação não é opcional.

#### 3.21.3 Hover não existe no teclado

Um controle revelado só por `:hover` **desaparece para quem navega por Tab** — o botão continua no DOM e continua focável, então a tecla chega nele, mas invisível. A revelação responde também ao **foco dentro da linha**, e sem isso a mudança melhoraria a tela para o mouse e a quebraria para o teclado.

#### 3.21.4 "Liquidar" só para vencido

O rótulo passa a depender do estado, no desktop e no mobile:

| Estado | Rótulo |
|---|---|
| Vencido | **Liquidar** |
| Em aberto | **Resgatar** |

O título do modal e o rótulo do campo de data acompanham. **A operação é a mesma** — só o nome muda.

**Colisão de vocabulário, aceita conscientemente** (decisão do usuário): "Resgatar" já nomeia outra operação na mesma tela — tirar dinheiro **parado** da corretora para a conta corrente (§3.14.3). São objetos diferentes, em menus diferentes, e o título do modal desfaz a dúvida. Fica registrado que quem clicar em "Resgatar" numa posição esperando o dinheiro cair na conta corrente vai se enganar: o valor sai do ativo e fica **parado na corretora**.

### 3.22 Especificação — Liquidação parcial (M33)

O schema comporta desde a Task 107: `LiquidacaoAtivo` é um **evento** com `data`, `valorRecebido` e `valorRemanescente`, e liquidação total é o caso em que o remanescente é zero. Até aqui esse caso nunca acontecia — toda liquidação nascia com zero.

#### 3.22.1 Dois números, e nenhum deriva do outro

O **valor recebido** é **líquido**: IR e IOF já foram retidos na fonte. O **remanescente** é **bruto**: é a base que continua rendendo.

Por isso os dois são informados, lidos do extrato. Não dá para calcular um a partir do outro sem estimar o imposto retido — e uma estimativa erraria a base de cálculo de todo o rendimento futuro, acumulando erro a cada evento.

#### 3.22.2 Liquidar vira evento repetível

O formulário ganha o campo **saldo remanescente**, **zero por padrão**. Deixar em branco encerra a posição, como hoje; preencher a mantém viva. Quem só faz resgate total não percebe diferença.

A posição continua na listagem enquanto o remanescente for maior que zero, e a coluna passa a mostrar a **base atual** — que o cálculo já produz desde a Task 108, num caminho que até agora nunca era exercitado.

#### 3.22.3 O rendimento passa a ser calculado por trechos

**Esta é a mudança de fato.** Hoje o rendimento é sempre ancorado na data de aquisição. Com um resgate parcial isso passa a estar **errado**: a base remanescente rende a partir da **data do evento**, não da compra.

Como o fator de correção é multiplicativo — `fator(t0→t2) = fator(t0→t1) × fator(t1→t2)` —, quebrar o intervalo no dia do resgate é exato. A posição vale `remanescente × correção desde aquele dia`.

#### 3.22.4 Duas âncoras diferentes, e é fácil confundir

| Cálculo | Ancora em | Por quê |
|---|---|---|
| **Rendimento** | data do último evento | a base mudou ali; antes disso ela nem existia |
| **Imposto** | data de **aquisição** | o dinheiro está aplicado desde a compra, e é esse prazo que a tabela regressiva mede |

Usar a mesma data nos dois seria o erro natural, e o efeito é **maior do que parece**: ancorar o imposto no evento faz a posição parecer **recém-comprada**, o que dispara o **IOF dos primeiros 30 dias**. Medido: uma posição de três anos com resgate parcial há dois dias pagaria R$ 945 de imposto em vez de R$ 150 — o imposto quase sextuplica, e o líquido despenca.

#### 3.22.5 Sem histórico visível por enquanto

Uma posição com resgates anteriores não indica isso na tela (decisão do usuário). A base atual já aparece na coluna. Limitação aceita: meses depois, um rendimento aparentemente baixo não terá explicação visível.

**Fora de escopo:** a mecânica de **quantidade × preço unitário** do Tesouro Direto. Modelar em reais serve para acompanhar patrimônio, mas não reproduz um extrato que fala em títulos e PU.

### 3.23 Especificação — Defasagem e pro rata no IPCA+ (M39)

**Origem: conferência com a corretora.** Um CDB do BMG a IPCA + 8,92% mostrava R$ 7.412,03 no extrato contra R$ 7.351,58 no app — **0,8% de diferença**, uma ordem de grandeza acima de qualquer divergência anterior.

A corretora informa, para esse título, "defasagem **M-2**" e vínculo à "projeção ANBIMA".

#### 3.23.1 O que o app faz de errado

O M36 aplica **meses de calendário inteiros**, do mês da compra em diante: abril, maio, junho, julho. Isso não corresponde a como um título indexado ao IPCA acumula.

#### 3.23.2 Como funciona de verdade

O índice acumula em **janelas do dia 15 ao dia 15**, e cada janela aplica o IPCA de **N meses antes**, distribuído **pro rata por dias úteis**:

```
15/04→15/05   IPCA de março    0,88%   20/20 dias úteis
15/05→15/06   IPCA de abril    0,67%   20/20
15/06→15/07   IPCA de maio     0,58%   22/22
15/07→15/08   IPCA de junho    0,16%   23/23
15/08→hoje    IPCA de julho    0,07%   11/21   ← parcial
```

Reproduzido: **R$ 7.413,80** contra os R$ 7.412,03 do extrato — **R$ 1,77**, ou 0,024%.

**A janela em que a compra cai não conta.** O acúmulo começa no primeiro dia 15 posterior à aquisição — descoberto ao ajustar contra o extrato, e não deduzido da norma.

#### 3.23.3 A defasagem é do título, não uma constante

**Decisão do usuário:** M-2 é o padrão de mercado, mas **não é universal**. A defasagem passa a ser um **campo do ativo**, informado no registro, com **2 como valor sugerido**.

Registros anteriores recebem 2 na migração — é o que o único IPCA+ existente de fato usa.

#### 3.23.4 O resíduo é a projeção ANBIMA

Os R$ 1,77 que sobram são a janela aberta: a corretora não usa o IPCA de julho publicado (0,07%), e sim a **projeção que a ANBIMA divulga** para o período corrente. Esse número não está em série nenhuma do Banco Central.

Fica **fora de escopo**, pela mesma razão da marcação a mercado (§3.16.6): exigiria outra fonte externa. A diferença cai de 0,8% para 0,02%, e o que resta é conhecido.

#### 3.23.5 O que isso corrige na decisão do M36

A escolha de "só meses fechados, mês da compra conta inteiro" (§3.19.2) foi tomada **sem esta informação**. Ela não era uma simplificação conservadora: erra 0,8% para menos neste caso, e o sinal do erro se inverte conforme o IPCA se move. Esta seção a substitui.

### 3.24 Especificação — Projeção ANBIMA do IPCA e defasagem M0 (M40)

**Origem: dois CDBs do Banco Fibra com defasagem M0.** A corretora mostra "M0" explicitamente no título — não é caso raro nem erro de cadastro. O app mostrava para eles apenas o spread, sem nenhuma marcação.

#### 3.24.1 O defeito: M0 aponta para um mês que não existe

O M39 escolhe o mês do índice com `mês da janela − (defasagem − 1)`. Com defasagem 2 isso dá o mês anterior, que é o certo. Com **defasagem 0 dá o mês seguinte**: cada janela aplica o IPCA do mês **posterior** a ela.

O sintoma tem duas metades. Nas janelas antigas, o índice existe e está **errado** — um mês adiantado. Nas recentes, o mês apontado ainda não foi publicado, a janela é **descartada em silêncio**, e o título simplesmente para de corrigir.

**Medido em 01/09/2026** no CDB do Fibra:

| | |
|---|---|
| App hoje | R$ 5.126,20 |
| Só o spread, sem índice nenhum | R$ 5.122,61 |
| Extrato | R$ 5.152,39 |

Os R$ 3,59 que ele rendeu acima do spread vieram do mês errado, e faltam R$ 26,19. Na prática é um pré-fixado com nome de IPCA+. A correção vale independentemente de tudo o mais nesta seção.

#### 3.24.2 Como o M0 acumula

A janela `[15/M, 15/M+1)` aplica o IPCA **do próprio mês M**. É a convenção da NTN-B: no dia 15 o VNA incorpora o índice fechado do mês anterior e passa a acumular, pro rata, a **projeção do mês corrente**.

Daí sai a consequência que decide este marco: **um título M0 depende sempre de um índice ainda não publicado.** O IPCA de agosto sai por volta de 10 de setembro, e a janela 15/08→15/09 precisa dele desde 15/08. Sem projeção, um M0 passa um mês inteiro parado no spread — exatamente o sintoma que originou a investigação.

#### 3.24.3 A conferência

Dois títulos, saldos lidos no mesmo dia:

| | Emissão | Taxa | Aplicado | Extrato |
|---|---|---|---|---|
| Fibra 1 | 19/05/2026 | IPCA + 8,60% | R$ 5.000,00 | R$ 5.152,39 |
| Fibra 2 | 24/07/2026 | IPCA + 8,75% | R$ 5.000,00 | R$ 5.039,81 |

O Fibra 2 estava **abaixo do spread puro** — só um índice negativo explicaria. Resolver cada título isoladamente para o IPCA de agosto deu **−0,325%** e **−0,294%**, e um único valor fecha os dois. A deflação em agosto foi deduzida dos extratos, antes de qualquer consulta.

#### 3.24.4 A fonte: a página de VNA da ANBIMA

**A API oficial não serve.** O portal de desenvolvedores da ANBIMA tem endpoint de projeção de IPCA e IGP-M, com cadastro gratuito e sandbox, mas o acesso de produção depende de contato comercial (`anbimafeed@anbima.com.br`). Não é uma chave que se pega e usa.

**A página pública serve.** `https://www.anbima.com.br/informacoes/vna/vna.asp` responde 200 sem autenticação, em 14KB de HTML, e traz na tabela da NTN-B:

```
Código Selic 760199 | VNA 4.736,099925 | IPCA −0,28 | P | Válido a partir de 27/08/2026
```

`P` é "Projeção do Comitê de Acompanhamento Macroeconômico"; `F`, índice fechado. A marca é publicada junto com o número, então dá para saber o que se está lendo.

**A validação.** Com os −0,28% reais no lugar dos −0,325% deduzidos, e corte em 29/08:

| | Extrato | Modelo | Diferença |
|---|---|---|---|
| Fibra 1 | R$ 5.152,39 | R$ 5.152,62 | **+R$ 0,23** |
| Fibra 2 | R$ 5.039,81 | R$ 5.039,18 | **−R$ 0,63** |

Dois títulos, duas datas de emissão, duas taxas, um único número lido de fonte pública.

#### 3.24.5 A janela da compra conta no M0 e não conta nas demais

**Decisão do usuário, 01/09/2026: unificar a regra.** A implementação seguiu, o checkpoint pediu uma leitura nova do extrato do BMG em data conhecida — e **essa leitura reprovou a unificação**. O registro abaixo é o que a medição mostrou, não o que a decisão previa.

**A hipótese.** O M39 registrou que "a janela em que a compra cai é ignorada" (§3.23.2), fitado a um caso. O M40 supôs que isso fosse **artefato do mês que faltava**: o fit tinha sido feito sem o índice do mês corrente, e ignorar a primeira janela podia estar compensando, por acaso, a última que sumia.

**O teste.** Os três extratos, todos lidos em **01/09/2026** — a mesma data, o que elimina a incerteza que antes impedia o BMG de decidir. Calendário real do CDI, agosto pela projeção da ANBIMA:

| | Extrato | Ignorando a janela | Contando pro rata |
|---|---|---|---|
| BMG (M-2) | R$ 7.412,03 | **+R$ 1,52** | +R$ 13,28 |
| Fibra 1 (M0) | R$ 5.152,39 | −R$ 24,84 | **+R$ 1,92** |
| Fibra 2 (M0) | R$ 5.039,81 | −R$ 1,40 | **+R$ 1,05** |

**Os dois extremos decidem em sentidos opostos, e nenhum cabe em ruído.** A hipótese estava errada: a exceção do M39 é real. O que ela não é, é geral — ela vale para os papéis **com** defasagem.

Uma nota sobre a evidência que enganou: a projeção de agosto **não entra no cálculo do BMG**. Um M-2 na janela aberta de 15/08 aplica o IPCA de **julho**, já publicado. O número que fazia o BMG parecer favorecer a unificação vinha de comparações com datas de corte diferentes entre si, não do índice novo — erro meu, corrigido aqui.

**A regra, então, é assimétrica**, e `defasagemMeses` é o único sinal observável de qual convenção o papel segue:

- **Defasagem 0** — o acúmulo começa na janela que **contém** a compra, a partir do dia da compra.
- **Defasagem ≥ 1** — o acúmulo começa na primeira janela que abre **depois** da compra.

**A leitura é contratual, e é hipótese.** No M0, que segue a convenção da NTN-B, o preço pago já embute o VNA acumulado e o comprador acumula do dia da compra em diante. Num CDB com defasagem, o emissor aplica a correção só a partir do aniversário seguinte. Nada disso foi lido em norma — o que está medido é o **comportamento**, em dois pontos, e é assim que deve ser tratado.

#### 3.24.6 Quando a ANBIMA não responde

**Requisito central deste marco, e a razão de ele ser pequeno.** Não há contrato de API: a página pode mudar de layout, sair do ar ou responder devagar, e nada disso é aviso prévio.

- **O cálculo nunca depende da leitura ter dado certo.** Falha na ANBIMA equivale a "o índice daquele mês não existe", que é situação que o cálculo já trata desde o M36: a janela é ignorada e o valor simplesmente não avança nela.
- **Nenhuma exceção sobe para a tela.** O leitor devolve resultado ou erro, como `buscarSerie` faz com o Banco Central (§3.16.5) — nunca lança.
- **O que já foi capturado continua valendo.** A projeção fica guardada; uma falha hoje usa a leitura de ontem.
- **O índice publicado sempre ganha da projeção.** Quando o BC publica o mês, ele substitui a projeção no cálculo, sem depender de limpeza.

#### 3.24.7 O ícone de atenção

**Decisão do usuário.** Quando o dado não pôde ser recuperado por completo, um **pequeno ícone de atenção ao lado do valor de rendimento bruto** da posição afetada — na tabela do desktop e no cartão do mobile.

O ícone marca **ausência, não provisoriedade.** Aparece quando alguma janela do título ficou sem índice nenhum, publicado ou projetado, e por isso não rendeu o que deveria. **Não** aparece só por o valor vir da projeção: a projeção é o dado correto para o mês aberto, não um substituto pior.

É por posição, não global: um M-2 costuma atravessar uma falha da ANBIMA sem perder nada, porque a janela aberta dele usa um mês já publicado. Marcar a tela inteira mentiria sobre os títulos que estão certos.

Isso não reabre a decisão do §3.16.5 de não indicar até quando o valor vale. Atraso normal da série do Banco Central continua sem marcação — o que se sinaliza aqui é um dado que **deveria existir e não foi obtido**, não um dado que ainda não chegou.

#### 3.24.8 Fora de escopo

- **Histórico de projeções.** Guarda-se a leitura corrente de cada mês, sobrescrita a cada captura. A ANBIMA revisa a projeção ao longo do mês e o app acompanha o valor vigente, sem registrar o caminho.
- **VNA como atalho.** A mesma página publica o VNA da NTN-B, que é o número-índice acumulado do IPCA. Com série histórica dele, o fator de correção entre duas datas seria uma divisão — dispensando janelas, pro rata e contagem de dias úteis. A página só publica o valor corrente, então isso exigiria acumular leituras ao longo de meses antes de servir para qualquer coisa. Fica anotado, não feito.
- **IGP-M.** A mesma tabela traz a projeção do IGP-M para a NTN-C. O app não tem indexador de IGP-M.

### 3.25 Especificação — Redesenho da Visão mensal: cinco blocos novos (M41)

**Origem: revisão de layout com o usuário, em mock interativo.** Aprovada por inteiro em 29/12/2026; no mesmo dia, durante a implementação, os aportes saíram da legenda e ganharam bloco próprio (§3.25.6). A tela abria com um título, três cards de resumo e quatro blocos recolhidos. Para saber "quanto ainda posso gastar" era preciso comparar cards; para saber "o que falta pagar" era preciso abrir um bloco de saídas.

O redesenho dá à tela uma ordem de perguntas: **quanto sobra → o que sai no débito → o que vem nas faturas → o que entra → o que foi investido**.

A tela passa a ter **cinco blocos**, nesta ordem, empilhados e na largura toda do conteúdo:

1. **Bloco principal** — mês, Disponível, composição das entradas (§3.25.2)
2. **Saídas no débito** — contas a pagar e outras saídas (§3.25.3)
3. **Faturas** — o crédito, por cartão (§3.25.4)
4. **Entradas** — receitas padrão e outras entradas (§3.25.5)
5. **Investimentos** — aportes do mês (§3.25.6)

Débito e Faturas formam um par: um bloco para cada meio de pagamento. Todo valor do bloco principal pode ser explicado por algum dos outros quatro.

**Os quatro blocos abaixo do principal têm o mesmo cabeçalho (M42):** título à esquerda, total do bloco à direita e uma divisória embaixo. Dentro do bloco, outra divisória só aparece quando muda o **tipo** de informação — nunca entre itens iguais (contas, cartões, receitas, aportes).

**O mock é normativo para o layout.** As medidas, cores e textos exatos estão no Design §32. Divergência entre a tela e o mock é defeito. O que o mock não mostra está listado no Design §32.8, §32.10 e §32.11.

#### 3.25.1 O que sai da tela

- O título **"Visão mensal"** — a navegação já diz onde o usuário está.
- Os **três cards de resumo** (Entradas, Saídas, Disponível). O bloco principal os substitui.
- O **seletor em pílula roxa**.
- Os **quatro blocos recolhidos** (Entradas, Investimentos, Saídas no débito e Saídas no crédito), substituídos pelos novos.
- O **agrupamento por dia** e a janela de detalhe do dia, em todos os blocos. As listas passam a ser simples, em ordem de data, com o dia em cada linha.

#### 3.25.2 Bloco principal

Um bloco único reúne, nesta ordem: **seletor de mês**, **Disponível**, **barra de composição** e **legenda**.

**Seletor de mês**

- **No computador**, uma faixa ocupa toda a largura do bloco: o mês exibido no centro, com o ano, e os meses vizinhos dos dois lados. Clicar num vizinho vai direto a ele. Setas nas pontas avançam e voltam um mês; um botão de calendário abre a grade de meses.
- **No celular**, uma linha com seta, nome do mês e seta. Tocar no nome do mês abre a grade. O arrasto lateral (§3.1) continua.
- A **grade** permite trocar de ano, escolher qualquer mês e voltar ao mês atual com **"Ir para o mês atual"**.
- O seletor tem de deixar **claro que dá para transitar entre meses** sem ser chamativo — critério do usuário, que recusou uma versão chamativa demais (pílula roxa) e uma discreta demais (o mês embutido em "Disponível em dezembro").

**Disponível**

- É o maior número da tela. Abaixo dele, a frase **"de R$ X que entram no mês"**, em que X é o total de Entradas.
- Em déficit, o valor aparece com sinal negativo, **na cor padrão** (a exceção do §3.1 continua valendo), e a frase vira **"As saídas passam das entradas, de R$ X"**, na cor de alerta.

**Barra de composição e legenda**

- A barra mostra para onde vão as entradas do mês, em quatro partes, nesta ordem:

| Parte | O que soma |
|---|---|
| **Já gasto** | saídas reais no débito + saídas reais no crédito (líquidas de estorno) |
| **Previsto** | despesas padrão do débito ainda pendentes + estimativa restante do crédito |
| **Investido** | aportes do mês |
| **Livre** | o Disponível; zero quando o mês está em déficit |

- **As quatro partes somam as Entradas** sempre que não há déficit. É a mesma conta do Disponível, só que desenhada.
- Em **déficit**, não há parte Livre e um **marcador vertical** mostra onde as entradas acabam: o que está à direita dele é o que falta.
- **Previsto é hachurado**, não só de outra cor — a distinção entre real e estimado não pode depender apenas de cor (Design §16.2).
- A **legenda mostra sempre as quatro partes**, com valor, mesmo as zeradas.
- **Livre é verde**, por decisão do usuário, ainda que verde seja também a cor de entrada no resto do app.
- **Média de gasto por dia foi descartada.** Uma compra no crédito feita depois do fechamento cai no mês seguinte, então "R$ X por dia até o fim do mês" seria uma conta errada.

#### 3.25.3 Bloco "Saídas no débito"

Reúne **tudo o que sai no débito** no mês, em três partes: contas a pagar, resolvidas e outras saídas. As contas a pagar ficam **sempre visíveis, sem precisar abrir**; as outras duas partes ficam recolhidas. As regras de negócio do §3.9 não mudam: muda como a lista se comporta e a conta que vem preenchida.

**Contas a pagar e resolvidas**

- **Só despesas padrão no débito.** Nada do crédito entra aqui, nem como item nem como fatura: não há caso de uso em que o usuário precise se lembrar de pagar uma despesa padrão que já vem na fatura.
- **O cabeçalho mostra só o que já saiu (revisado — M42)**: resolvidas mais outras saídas. É a mesma regra de Faturas (§3.25.4): o total do título é o que já aconteceu, e o que falta fica identificado à parte. Com isso, os totais de Saídas no débito e de Faturas somam o **Já gasto** do bloco principal, e contas a pagar mais "Ainda previsto em gastos recorrentes" somam o **Previsto**. Incluir no total o que falta pagar foi avaliado e descartado por quebrar essa consistência.
- **Um subtítulo abre a lista de contas a pagar (revisado — M42)**, com quantas faltam e quanto somam: **"3 a pagar · R$ 720,00"**, no mesmo formato das outras duas partes. Antes, essa informação ocupava o lugar do total no cabeçalho.
- **Pendentes primeiro**, na ordem de cadastro. **Resolvidas ficam recolhidas** atrás de uma linha "2 resolvidas · R$ 2.230,00", que abre a lista.
- Havendo despesas padrão e nenhuma pendente, o bloco diz **"Tudo resolvido neste mês."**
- A **linha inteira** é o alvo do toque. Tocar numa pendente abre o formulário de pagamento logo abaixo; tocar numa resolvida **abre o mesmo formulário preenchido**, para corrigir. Tocar nunca desfaz direto.
- Só um formulário fica aberto por vez. Tocar de novo na mesma linha fecha.

**Formulário** — mesmos campos e regras do §3.9, nesta ordem:

| Campo | Pendente vem com | Resolvida vem com |
|---|---|---|
| Valor | o valor registrado na despesa padrão | o valor lançado (se foi R$ 0,00, o da despesa padrão) |
| Data | hoje, se o mês exibido é o atual; senão, dia 1 do mês exibido | a data do lançamento |
| Conta | **a última conta usada para pagar aquela despesa** | a conta do lançamento |
| Categoria | a da despesa padrão | a mesma regra de hoje |

- **Última conta usada (novo).** Vale por despesa: a Energia lembra a conta da Energia. Meses resolvidos com R$ 0,00 não contam, porque não tiveram conta. Se a despesa nunca foi paga, o campo vem vazio ("Selecione") — exceto se houver **uma única conta corrente** cadastrada, que então já vem escolhida.
- O botão principal chama-se **"Marcar como paga"** na pendente (no lugar de "Consolidar") e **"Salvar"** na resolvida.
- **Valor zero** continua significando "neste mês não precisei pagar". Um aviso no formulário explica isso; não há botão separado para essa ação.
- **Apagar o lançamento** pede confirmação **no próprio botão**: o primeiro toque troca o texto para "Confirmar: voltar a pendente", o segundo executa.

**Outras saídas**

- As saídas no débito que não vêm de despesa padrão ficam atrás de uma linha **"2 outras saídas · R$ 218,90"**, recolhida, abaixo das resolvidas. Ela some se não houver nenhuma.
- Aberta, lista cada saída em ordem de data: cor da categoria, descrição, data e valor. É **só consulta** — editar continua sendo em Transações.
- **Não se misturam às resolvidas**, embora as duas sejam dinheiro que já saiu: misturadas, o usuário perderia a visão de quais contas do mês já foram pagas, e linhas parecidas teriam comportamentos diferentes (uma abre formulário, a outra não).
- Aportes não aparecem aqui (§3.1, sem mudança).

#### 3.25.4 Bloco "Faturas"

**Substitui o bloco Saídas no crédito** e fica logo abaixo de Saídas no débito.

**Serve para conferir**, não para agir: o usuário compara cada fatura do app com a do banco. Nenhuma fatura é marcada como paga.

- **Uma linha por cartão** com lançamento no mês, com nome, vencimento ("vence em 10/12" ou, se já passou, "venceu em 10/12") e total. Ordem de vencimento.
- Tocar na linha abre as compras daquela fatura, da mais antiga para a mais nova: cor da categoria, descrição, **data da compra** e valor. Numa **parcela**, a data é a da compra original, a mesma em todas as parcelas, e uma tag "5 de 10" vem antes dela **(revisado — M42)**. Mais de um cartão pode ficar aberto ao mesmo tempo.
- O total no cabeçalho do bloco soma **só o que já foi lançado** — é a soma das linhas dos cartões.
- Estornos seguem o §3.11: entram na lista do cartão, negativos e em verde, e o total já vem líquido.
- No fim, separada por um tracejado, a linha **"Ainda previsto em gastos recorrentes"** mostra quanto das despesas padrão do crédito ainda deve entrar nas faturas do mês. É o antigo "Estimado restante", com o mesmo cálculo. Some quando não há mais nada a prever.

**Por que a linha de previsto fica.** Ela é a parte do crédito dentro do **Previsto** do bloco principal. Sem ela, esse valor não apareceria em nenhum outro lugar da tela. E é a visão que o usuário quer: quanto ainda vai entrar nas próximas faturas com gastos recorrentes.

**A regra do §3.5 não muda: parcelas continuam somando por cima.** Foi reavaliada nesta revisão e mantida pelo usuário: parcelamentos variam, e o que interessa é prever os gastos recorrentes separados deles.

**O que foi avaliado e descartado:**

- **Visão por dia** e a alternância "Por dia / Por cartão" (Task 83) — saem.
- **Mostrar se a fatura está aberta ou fechada** — "ainda não", por decisão do usuário.
- **Teto de gastos no crédito**, com barra e aviso ao ultrapassar. Definir quanto se deveria gastar depende de quanto se quer fazer sobrar no mês, uma análise que extrapola um bloco de conferência. Pode voltar como assunto próprio.
- **"R$ X de R$ Y"** na linha de previsto — não coube bem no celular.

#### 3.25.5 Bloco "Entradas"

Mesma lógica do débito: o que é esperado fica à mostra, o resto fica recolhido.

- O cabeçalho mostra o **total de Entradas do mês** — o mesmo valor da frase do bloco principal.
- **Receitas padrão sempre visíveis**, uma por linha, na ordem de cadastro, com o valor que vale naquele mês.
- **Ajuste do mês (§3.8).** Tocar na linha, marcada por um lápis, abre um campo **"Valor neste mês"**, com a nota "Vale só para este mês. O valor padrão não muda." O campo **começa zerado**, para o usuário digitar o valor novo direto, e "Salvar" só habilita com valor maior que zero — as duas regras já valem hoje.
- Uma receita com ajuste mostra **"ajustada"** ao lado do nome, e o formulário oferece **"Usar padrão (R$ 6.200,00)"**, que remove o ajuste.
- **Revisado pelo M48 (§3.31.4):** o lápis passa a criar ou alterar o lançamento do mês; "ajustada" e "Usar padrão" saem.
- As demais entradas ficam atrás de **"1 outra entrada · R$ 640,00"**, recolhida, em ordem de data e só para consulta. Some se não houver nenhuma.
- **Resgates de investimento** ficam entre as outras entradas, identificados pelo texto "resgate de investimento" (§3.1, sem mudança na regra). Estornos não aparecem aqui (§3.11).

#### 3.25.6 Bloco "Investimentos"

**Substitui o bloco Investimentos antigo**, com o visual dos outros, e fica por último, depois de Entradas.

- O cabeçalho mostra o total aportado no mês — o mesmo valor de "Investido" na legenda do bloco principal.
- **Um aporte por linha, sempre à mostra**: conta de investimento, data e valor, em ordem de data. São poucos por mês; recolhê-los custaria um toque sem ganhar espaço.
- É **só consulta**: editar é em Transações, e o acompanhamento de investimentos continua na tela própria (`/investimentos`). Aqui interessa só quanto saiu do mês.
- Sem aportes, o bloco continua na tela e diz **"Nenhum aporte neste mês."**
- Resgates não aparecem aqui: são entradas (§3.25.5).

**O que foi avaliado e descartado:** tornar "Investido" tocável na legenda, abrindo a lista ali mesmo. Seria o único item tocável da legenda e poderia passar despercebido, e "Investido" seria a única parte da legenda, além do Livre, sem um bloco que a explicasse.

#### 3.25.7 Fora de escopo

- **Vencimento das contas.** Decisão do usuário: "não vamos lidar com vencimento por enquanto". Sem data de vencimento, sem ordenação por urgência, sem alerta de atraso, sem mudança de schema.
- **Teto de gastos no crédito** (§3.25.4).
- **Lembrete de despesa padrão no crédito.**
- **Mudanças na navegação** (barra lateral, abas, barra inferior). No mock elas são ilustrativas.

### Fora do escopo (fases futuras)
- Upload/importação de CSV de fatura de cartão de crédito (lançamento de saídas no crédito continua manual no MVP).
- Sugestão automática de categoria (regras ou IA).
- Controle de orçamento (limite por categoria).
- **Subcategorias** — a hierarquia de categorias tem um nível só (item 4, §3.10).
- **Ícone por categoria** — a identificação visual é feita só por nome e cor (§3.10).
- **Tipo atribuído à categoria** (marcar uma categoria como de receita ou de despesa, restringindo onde ela aparece) — qualquer categoria pode ser usada em qualquer lançamento.
- Entrada recorrente marcada como investimento (resgate recorrente) — só saída recorrente pode ser aporte.
- Recorrência "sem data de término" — a quantidade de meses é sempre definida pelo usuário no lançamento. (A necessidade de projetar valores indefinidamente é atendida pelos **valores padrão** da seção 3.5, que são um mecanismo distinto e não geram transações.)
- Veredito automático da simulação ("pode comprar" / "não pode") e reserva mínima configurável.
- Salvar e comparar múltiplos cenários de simulação.
- Simulação de compra à vista no débito — a simulação cobre apenas o crédito.
- Converter uma simulação em lançamento real.
- Vincular valores padrão a uma conta específica ou a uma categoria.
- Exceções mensais nos valores padrão **de despesa** (ex.: um teto diferente só em dezembro) — receita padrão ganhou esse mecanismo na seção 3.8 (a dor descrita ali é específica de receita, puramente aditiva; despesa já tem flexibilidade mês a mês via teto consumido pelo real).
- Cálculo automático dos valores padrão a partir do histórico de lançamentos.
- Alternância entre tema claro e escuro — a aplicação adota tema escuro único.
- Dados privados por usuário / permissões diferenciadas.
- Histórico de alterações (auditoria) em transações.
- Multi-moeda (assume-se BRL único).
- Limite de crédito, bandeira ou outras informações avançadas do cartão.
- Parcelas de valores diferentes entre si numa mesma compra parcelada (assume-se valor uniforme por parcela).

### 3.26 Especificação — Redesenho de Transações (M43)

Motivada pelo uso no celular. Medido a 390 px antes da mudança: a tabela pedia 499 px num espaço de 324, com a coluna Valor inteira fora da tela; cinco filtros empilhados empurravam a lista para 469 px do topo; e a ordem por data efetiva decrescente abria a lista nas parcelas mais distantes no futuro, também no computador.

**O que a tela responde:** "o que foi lançado neste mês?" e "quando foi aquela compra?".

#### 3.26.1 Um mês por vez

- A tela abre no **mês atual** e mostra um mês de referência por vez, com o mesmo seletor da Visão mensal: setas, grade de meses e, no celular, arraste lateral. **Sem paginação** e sem os filtros de mês e ano.
- O mês é o **de referência**, o mesmo da Visão mensal: uma compra de 21/11 que vence em dezembro aparece em dezembro.
- **Data exibida: a da compra**, em dia e mês, como em Faturas (§3.25.4). Revoga a escolha da data efetiva do §3.3: com um mês por vez e a tag "5 de 10", ela não é mais necessária para distinguir as parcelas.
- **Ordem:** da data mais recente para a mais antiga. No mesmo dia, o lançado por último vem primeiro.
- **Parcelas de compras anteriores:** da segunda parcela em diante, ficam num grupo próprio no fim do mês, com esse título, para uma compra de julho não se misturar às de dezembro. A primeira parcela fica entre os lançamentos do mês.

#### 3.26.2 Cada lançamento

- No celular e em janelas estreitas, uma **lista**: cor da categoria, descrição, indicadores, data, categoria, conta e valor, **sem rolagem lateral**. Em janelas largas, uma **tabela** com Data, Descrição, Categoria, Conta e Valor.
- **Indicadores:** parcela ("5 de 10"), "Aporte" ou "Resgate" e "Estorno", com as regras do §3.3.
- **Valor:** entrada com "+" e em verde; saída **sem sinal**, na cor do texto.
- **Crédito ou débito:** um ícone antes do nome da conta diz a modalidade (§3.28).
- Tocar em qualquer ponto abre o detalhe para editar ou apagar. **Os campos e as regras do detalhe não mudam**; no celular, ele abre a partir da base da tela.

#### 3.26.3 Busca e filtros

- A **busca fica acima do seletor de mês**, porque vale para **todos os meses**. Procura na descrição, sem diferenciar maiúsculas nem acentos. O texto do campo é "Buscar" em qualquer largura.
- Durante a busca, o título "Todos os meses" ocupa o lugar do seletor, e os resultados aparecem **separados por mês**: do atual para trás. Os futuros ficam recolhidos em "Próximos meses · N"; se só houver futuros, já aparecem abertos. Limpar a busca volta ao mês em que se estava.
- **Filtros por conta e categoria**, um de cada, valem para o mês exibido ou, durante a busca, para todos os meses. No celular ficam atrás do botão "Filtros", e os ativos viram etiquetas removíveis com um toque. No computador são dois campos ao lado da busca.
- O filtro de conta não oferece **contas de investimento**: nenhum lançamento tem uma delas como conta principal, e o filtro sempre daria vazio. O de categoria inclui as inativas (§3.10).
- A tela mostra **quantos lançamentos** há. Com busca ou filtro ativo, mostra também a **soma das saídas e das entradas** encontradas, pelo tipo do lançamento: um aporte soma como saída e um estorno como entrada. Sem filtro a soma não aparece: a composição do mês é papel da Visão mensal.
- Sem resultado, a mensagem diz o motivo: mês vazio, filtros ou busca.

### 3.27 Especificação — Redesenho da Projeção (M44)

Leva à Projeção a linguagem visual da Visão mensal (§3.25) e de Transações (§3.26). **Nenhum cálculo muda.** Dois defeitos, medidos antes da mudança, saem junto: a 800 px a página ficava 182 px mais larga que a tela, com parte do conteúdo sob o menu; e, com simulação, o sinal de menos se separava do valor na quebra de linha.

#### 3.27.1 Os meses

- **Um card por mês**, como já era, agora sem borda e sem sombra. Tabela e bloco único com linhas foram vistos em mock e recusados pelo usuário.
- Cada card mostra mês e ano, **Disponível** com o percentual (§3.12) e, por **ícone**, Entradas, Saídas e Investimentos, no celular e no computador. Rótulos em texto também foram vistos e recusados.
- **Investimentos só aparece quando há valor** no mês. Substitui o "R$ 0,00" que mantinha os três alinhados.
- **No celular, os três valores são abreviados a partir de R$ 1.000**, com uma casa decimal: "R$ 10,5k". Abaixo disso, por extenso: "R$ 800,00". Garante que os três caibam numa linha. O Disponível **nunca** é abreviado, e o valor exato dos demais está na Visão mensal, a um toque.
- Leitores de tela recebem os nomes e os valores por extenso, sem abreviação.

#### 3.27.2 Simulação

- **Computador:** o formulário fica sempre aberto. **Celular:** fica recolhido em "Simular compra" e se recolhe de novo ao simular, para os meses ficarem perto.
- Depois de simular, um resumo mostra a compra ("R$ 3.000,00 em 3x no Nubank"), quantas parcelas caem nos 12 meses e a ação "Limpar".
- Nos meses afetados, o valor simulado ocupa o lugar do Disponível, com o anterior embaixo: "antes R$ 579,60". Substitui a notação "antes → depois".
- Continuam valendo as regras do §3.7, inclusive não emitir veredito.

#### 3.27.3 Gráfico

- **Só no computador.** No celular sai: sem eixo de valores ele informava pouco e empurrava os meses para baixo. Uma versão com o mês mais apertado em destaque também foi vista em mock e recusada. Sem ele, a primeira tela mostra quase cinco meses, em vez de dois.
- A perda aceita: no celular, comparar os 12 meses exige rolar a lista.
- No computador, continua sendo só leitura: a barra mostra o valor do mês ao passar o cursor e não navega.

### 3.28 Especificação — Símbolo de crédito e débito (M45)

Em Transações não dava para saber se um lançamento foi no crédito ou no débito, e piorava com contas de mesmo nome nas duas modalidades ("Nubank" conta e "Nubank" cartão): a lista e o filtro as mostravam idênticas.

- **Um símbolo para cada modalidade, igual no app inteiro:** cifrão num círculo para débito, cartão para crédito. A carteira deixa de significar débito e fica só no menu "Contas", que representa todas.
- **Transações:** o ícone vem antes do nome da conta em todas as linhas e nas opções do filtro de conta. A etiqueta do filtro ativo diz por extenso: "Nubank (crédito)".
- **Detalhe da transação, Contas e Nova transação:** o débito troca a carteira pelo cifrão.
- **Valores padrão:** o ícone acompanha as palavras "Débito" e "Crédito", na lista e no campo Meio.
- **Visão mensal:** cada um dos quatro blocos ganha um ícone antes do título: cifrão em Saídas no débito, cartão em Faturas, seta para baixo em Entradas e porquinho em Investimentos, os dois últimos iguais aos da Projeção. Os dois de saída usam a cor do "Já gasto" da legenda, porque os totais deles somam esse valor; Entradas é verde e Investimentos, azul. Nas demais telas o cifrão e o cartão ficam na cor do texto.
- Leitores de tela recebem a modalidade por extenso onde só há ícone.
- **Não muda onde só cabe uma modalidade** e o contexto já a diz: formulário de pagamento da Visão mensal, simulação da Projeção, e Aportar e Resgatar. O aviso de apagar conta também não muda.

Vistos em mock e recusados: carteira, nota de dinheiro, a modalidade em texto, marcar só o crédito, separar o mês em grupos e, nos títulos da Visão mensal, os quatro ícones em cinza ou só os de saída em cinza.

### 3.29 Especificação — Redesenho de Investimentos (M46)

Leva a Investimentos a linguagem visual das outras telas do grupo Dados (§3.25 a §3.27). **Nenhum cálculo nem regra de negócio muda.** Um defeito medido antes sai junto: a 800 px a página pedia 901 e rolava para o lado.

#### 3.29.1 Patrimônio

- O patrimônio abre a tela, em destaque, com uma barra que o divide em **Investido** (azul) e **Parado em conta** (verde), e a legenda com os dois valores.
- Sem dinheiro parado, a barra é toda azul e a legenda mostra R$ 0,00.
- O valor parado aparece no topo e em cada conta. **Sai da Carteira** o "Disponível em conta", que o repetia. Perda aceita: os percentuais da Carteira continuam sobre o patrimônio e, havendo dinheiro parado, já não somam 100%.

#### 3.29.2 Contas de investimento

- Uma parte por conta, com Investido, Parado e as ações **Aportar**, **Registrar ativo** e o menu de mais ações, com **Resgatar para a conta corrente** e **Registrar movimento**, cada um com seu ícone.
- O cabeçalho diz quantas contas há.
- "Para a conta corrente" desfaz a colisão com o "Resgatar" da posição, aceita no §3.21.4.

#### 3.29.3 Carteira

- Continuam a escolha **Por estratégia / Por mercado**, os grupos recolhidos e as posições reunidas por conta dentro de cada grupo.
- O grupo mostra nome, percentual do patrimônio e valor bruto. **Havendo posição vencida, diz quantas mesmo fechado**: "1 vencido".
- **Celular e telas até 1000 px:** um card por posição, com Vencimento, Taxa, Bruto e Líquido. **A partir de 1001 px:** um card por conta, com a tabela dentro.
- **O card ou a linha inteira abre o detalhe da posição**: líquido, bruto, aplicado, taxa, compra e vencimento, o aviso de índice por extenso, quando houver, e a ação Liquidar ou Resgatar. Substitui o menu do celular e o botão que só surgia com o cursor.
- Continuam o destaque de vencido e o ícone de aviso de índice.

#### 3.29.4 Formulários

- Aportar, resgatar, registrar ativo, registrar movimento e encerrar posição têm a aparência da edição de transação: abrem da base da tela no celular e centralizados no computador. Mesmos campos e regras.
- **Valor recebido vem preenchido com o líquido calculado** e continua editável. Estava previsto no §3.13.2 e não tinha sido feito.
- Fechar um formulário descarta o que foi digitado.

Vistos em mock e recusados: posições em linhas simples, retirar a escolha de agrupamento, menu sem ícones e a legenda "valor bruto, antes dos impostos".

### 3.30 Especificação — Puxar para atualizar (M47)

Instalado na tela inicial do iPhone, o app não tem o "puxar para atualizar" do navegador. Quem o reabre vê os dados de quando saiu, e um lançamento feito em outro celular só aparece ao trocar de tela.

**Só no celular (abaixo de 768 px), em todas as telas internas:**

- **Gesto:** com a tela no topo, puxar para baixo abre um espaço em que aparece o mascote; soltar depois do ponto de disparo atualiza, soltar antes não faz nada. As notas na mão dele se abrem em leque até esse ponto, e ele pula enquanto os dados chegam.
- **Automático:** ao voltar para o app depois de **1 minuto ou mais** em segundo plano, os dados são buscados de novo. A tela não se mexe: o mascote aparece pequeno, logo acima da barra inferior (até o M50, no cabeçalho).
- **Só os dados mudam.** Mês, busca, filtros, grupos abertos, posição da tela e o que está digitado continuam como estavam. A exceção é a primeira atualização depois de uma versão nova do app: a página recarrega inteira para trazê-la.
- O automático **não dispara** com uma janela aberta nem com o cursor num campo, justamente por essa exceção.
- **Sem conexão**, o gesto avisa "Sem internet. Os valores são da última atualização." e nada muda. No automático, silêncio.
- O arraste lateral que troca de mês continua: a direção inicial do dedo decide entre os dois.
- A animação dura pelo menos 0,8 segundo, para ser vista. Com "Reduzir movimento", o mascote fica parado.

Vistos em mock e recusados: ícone giratório e o indicador descendo por cima do conteúdo.

### 3.31 Especificação — Receita padrão vira lançamento (M48)

Hoje uma receita padrão é uma regra sem data que vale para todos os meses. Quando o salário muda, os meses passados mudam junto; apagá-la a tira do passado, e cadastrar uma nova a coloca em meses em que ela não existia.

| Mês | O que a receita padrão é |
|---|---|
| Passados e atual | Um **lançamento** real, com data, conta e categoria |
| Futuros | **Previsão**, pelo valor cadastrado, ou lançamento, se o mês foi ajustado |

É o mesmo mecanismo das despesas padrão no débito (§3.9). Muda quem dispara: a despesa vira lançamento quando o usuário paga, e a receita, quando o app é aberto no mês.

**Fluxo ilustrado, aprovado pelo usuário:** https://claude.ai/artifact/2yBW2xmWCd7KiUeWzie65n (versão `1798583919-7d52`). Onde ele mostra "encerrada", vale hoje "vale até".

#### 3.31.1 O cadastro

Receita padrão ganha:

- **Conta** — só contas correntes. Obrigatória.
- **Dia do mês** — de 1 a 31; nos meses mais curtos, o último dia. Obrigatório.
- **Categoria** — todo lançamento tem uma. Obrigatória.
- **A partir de** (mês e ano) — vem com o mês atual. Pode ser futuro, para um salário que ainda vai começar, ou passado, e então os meses desde lá são lançados. Só é editável enquanto não houver mês lançado.
- **Vale até** (mês e ano) — **opcional**. O padrão é não ter fim.

Uma conta corrente ou categoria usada por uma receita padrão não pode ser apagada.

#### 3.31.2 O lançamento automático

- Na primeira vez que alguém abre a Visão mensal, Transações ou a Projeção num mês novo, o app cria o lançamento de cada receita padrão que vale naquele mês. O salário entra já no dia 1º, com a data do dia cadastrado, como hoje já entra no total.
- Meses em que ninguém abriu o app são preenchidos na volta.
- **Cada mês é lançado uma única vez**, mesmo com duas pessoas abrindo juntas ou se a data do lançamento for mudada para outro mês.
- Criado, é um lançamento comum: aparece em Transações, na busca e nos filtros, e pode ser editado.

#### 3.31.3 Mudar, prever um aumento e encerrar

- **Mudar** o cadastro vale para os meses ainda não lançados. O que já foi lançado não muda.
- Se o mês atual já foi lançado, o formulário oferece **"Atualizar também o lançamento de dezembro (R$ 6.200,00)"**, **desmarcado**.
- **Aumento combinado para março:** a receita atual ganha "Vale até" fevereiro, e uma nova é cadastrada "A partir de" março.
- **Encerrar** é preencher "Vale até". O ícone de lixeira faz isso com o mês atual, avisando: "Os próximos meses deixam de contar com ela. Os lançamentos já feitos continuam." Uma receita sem nenhum mês lançado é apagada de fato.
- Lançamentos de **meses futuros** posteriores ao "Vale até" são apagados ao salvar, e o formulário avisa antes. Os do mês atual e dos passados ficam.
- Receitas cujo fim já passou ficam em **"Encerradas"**, recolhida no fim da lista, e podem ser reabertas tirando o "Vale até".

#### 3.31.4 Ajustar um mês

Pela linha da receita no bloco Entradas da Visão mensal:

| Situação | O que o lápis faz | Ação à esquerda |
|---|---|---|
| Lançada, mês atual ou passado | Altera o valor do lançamento | — |
| Lançada, mês futuro | Altera o valor do lançamento | "Voltar à previsão (R$ 7.000,00)" |
| Previsão, mês futuro | **Cria o lançamento** daquele mês com o valor digitado | — |
| Não recebida | Cria o lançamento com o valor digitado | Em mês futuro, "Voltar à previsão (R$ 7.000,00)" |

- **Salvar com R$ 0,00 é "não recebi"**, como nas despesas: apaga o lançamento, com confirmação, e mantém o mês resolvido, que não volta sozinho. A linha fica com "não recebida" e sem somar. Vale também para mês futuro, como uma licença sem salário. O campo abre com o valor atual, para o zero nunca vir de um toque distraído.
- Em **Transações**, apagar esse lançamento tem o mesmo efeito, e o botão muda de nome: "Não recebi neste mês" no mês atual e nos passados, "Voltar à previsão" nos futuros.
- Um mês já ajustado mantém seu valor quando o cadastro muda.
- Se a data do lançamento for levada para outro mês, ele soma no mês da data e aparece lá entre as "outras entradas".

#### 3.31.5 Receitas já cadastradas

- Não têm conta nem dia. Até serem editadas, contam como previsão no mês atual e nos futuros, sem lápis, com o aviso **"Falta informar conta e dia"** em Valores padrão.
- **Nos meses passados elas deixam de contar**, e o Disponível deles cai. Aceito pelo usuário: esses meses não têm informação de valor para ele. Quem quiser recuperá-los escolhe um "A partir de" no passado ao completar o cadastro.
- Ajustes de mês feitos antes do M48 não são migrados.

#### 3.31.6 Fora do escopo

- **Despesas padrão com início e fim.**
- **Confirmar o recebimento.** O app presume que o salário caiu.

Considerados e recusados: entrada recorrente em Nova transação, com 12 meses criados à frente ou calculada sem gravar nada; e campos no lançamento indicando a receita de origem, que dariam ao app dois mecanismos para a mesma coisa.

---

### 3.32 Especificação — Famílias (M49)

O app passa a atender outras famílias, cada uma com seus próprios gastos e investimentos. Até aqui, quem entrava via e editava tudo.

**Família** é o grupo que divide os mesmos dados. Serve para um casal, uma casa inteira ou uma pessoa só. "Conta conjunta" foi descartado porque "conta" já é a conta bancária do app.

#### 3.32.1 As regras

- Toda pessoa pertence a **uma** família, e só a uma.
- Dentro da família nada muda: todos veem e editam tudo, inclusive o que o outro lançou.
- **Entre famílias, nada é visível nem alterável**: contas, lançamentos, categorias, valores padrão, investimentos, totais. Vale para a tela e para chamadas feitas por fora dela.
- **Categorias são de cada família.** Renomear, desativar ou apagar uma não afeta as outras. Duas famílias podem ter "Mercado"; a mesma família, não.
- Taxas e índices do mercado (CDI, Selic, IPCA) continuam comuns: são dados públicos.
- Tudo o que já existe fica com a primeira família, sem mudança de valor em nenhuma tela.

#### 3.32.2 Quem cria famílias e acessos

- **Só o administrador**, na tela que hoje é a de usuários e passa a se chamar **"Famílias"**. Continua sem cadastro público.
- A tela lista as famílias, cada uma com suas pessoas. **"Nova família"** pede o nome da família e nome, e-mail e senha da primeira pessoa. **"Adicionar pessoa"** cria outro acesso na mesma família. Dá para renomear a família e, como hoje, editar o nome e trocar a senha de uma pessoa.
- Antes de criar um acesso, a tela avisa: "Esta pessoa vai ver e editar todos os dados da família **X**, e nada das outras."
- Uma família nova começa com sete categorias: Mercado, Lazer, Saúde, Transporte, Moradia, Salário e Outros. Começa sem contas, lançamentos ou valores padrão.
- O administrador **não vê pelo app** os dados das outras famílias, nem totais. Quem tem acesso direto ao banco continua podendo consultá-los, e isso deve ser dito a quem receber um acesso.

#### 3.32.3 Trocar a própria senha

- Todos ganham **"Trocar senha"** no menu do usuário: senha atual, nova e repetição da nova, com o mínimo de 6 caracteres de hoje.
- Sem isso, o administrador saberia a senha de todos para sempre. Ele define uma senha provisória e pede a troca. **Desde o M53, o app exige a troca** (§3.36.3).
- O login passa a ignorar maiúsculas e minúsculas no e-mail. Hoje "Ana@…" não entra se o cadastro é "ana@…".

#### 3.32.4 Fora do escopo

- **Uma pessoa em duas famílias** e troca de família dentro do app.
- **Dados privados dentro da família**, como uma conta que só um dos dois vê.
- **Convite por e-mail, cadastro próprio e "esqueci a senha"**: quem esquecer pede ao administrador.
- **Mover uma pessoa de família, apagar família ou pessoa e exportar os dados de uma família.**
- **Encerrar as sessões abertas ao trocar a senha**: valem por até 7 dias, como hoje (Design §17.5).

Considerados e recusados: um banco por família, uma cópia do app por família, um schema por família e compartilhamento conta a conta (Design §39.1).

### 3.33 Especificação — Navegação no celular (M50)

Hoje os menus ocupam até 180 px dos 844 da tela: cabeçalho só com o nome do usuário, abas e barra inferior. Passam a flutuar sobre o conteúdo, translúcidos, e a encolher durante a leitura. **Só no celular (abaixo de 768 px)**; no computador, a barra lateral continua e adota só a mesma divisão dos destinos (§3.33.5).

#### 3.33.1 Onde cada coisa fica

| Lugar | Conteúdo |
|---|---|
| Barra inferior | **Mês**, **Projeção** e **Investir**, com ícone e nome |
| Ao lado da barra | Botão redondo **"+"**, nova transação |
| Topo, à esquerda | Engrenagem: **Transações**, **Contas**, **Categorias**, **Valores padrão** e **Famílias** |
| Topo, à direita | Usuário: nome e e-mail, **Trocar senha** e **Sair** |

- **Transações sai da barra**: o histórico é consultado pouco. Continua sendo a única tela que corrige ou apaga um lançamento, agora a dois toques.
- **Famílias** continua aparecendo só para o administrador.
- As abas, o cabeçalho e a folha "Ajustes" deixam de existir.

#### 3.33.2 Os botões do topo

- Ficam na **mesma linha do mês ou do título da tela**, sem gastar altura.
- **Permanecem visíveis durante a rolagem.** O conteúdo passa por baixo deles.
- Cada um abre um menu logo abaixo de si. Tocar fora ou escolher um item fecha.
- Toda tela tem seu título nessa linha; na Visão mensal, o título é o mês. Os textos dos títulos são os de hoje.

#### 3.33.3 A barra ao rolar

- **Rolar para baixo encolhe** a barra até um círculo com o ícone da tela atual. O "+" diminui e continua no lugar.
- **Volta** ao rolar para cima, ao chegar ao topo, ao tocar no círculo e ao trocar de tela. O toque no círculo só abre a barra, sem navegar.
- Numa tela fora da barra, nenhum item fica marcado, e o círculo mostra a última das três visitadas (Mês, se nenhuma foi). Em Transações, Contas, Categorias, Valores padrão e Famílias, a engrenagem fica marcada.

#### 3.33.4 Aparência

- Vidro translúcido, com o conteúdo desfocado por trás; o menu aberto é mais opaco, porque tem texto para ler.
- Com "Reduzir transparência" no aparelho, ou sem suporte ao desfoque, os menus ficam opacos. Com "Reduzir movimento", mudam sem animação.
- O mascote da atualização automática e o aviso de falta de internet aparecem **logo acima da barra**, porque o centro do topo agora tem o mês.

#### 3.33.5 No computador

A barra lateral segue os mesmos grupos: antes da divisória, Visão mensal, Projeção e Investimentos; depois dela, Transações, Contas, Categorias, Valores padrão e Famílias, esta só para o administrador. Famílias sai do menu do usuário, que fica com Trocar senha e Sair.

Vistos em mock e recusados: barra que some por completo, item "Mais" na barra, pouca transparência e botões do topo que somem ao rolar. **Fora do escopo:** abrir um lançamento para edição direto da Visão mensal.

### 3.34 Especificação — Troca de mês imediata (M51)

Na Visão mensal, a tela inteira ficava parada, inclusive o nome do mês, até os dados do mês novo chegarem. Um segundo toque rápido na seta se perdia.

- **O mês exibido muda no instante** do toque na seta, do arrasto lateral ou da escolha na grade.
- **Toques seguidos contam todos**: três toques avançam três meses, e só o último é carregado na tela.
- Se os dados demoram, o Disponível, a barra e os blocos viram **esqueleto**. O seletor continua ativo. Um mês que chega em instantes não mostra esqueleto, para não piscar.
- No arrasto, o esqueleto desliza na direção do gesto; o conteúdo, ao chegar depois dele, não desliza de novo.
- Escolher o mês que já está na tela não faz nada.
- Vale no celular e no computador. Em Transações a troca já era imediata.

**Fora do escopo:** buscar antes os meses vizinhos, que encurtaria a espera e triplicaria as consultas por visita.

---

### 3.35 Especificação — Tela de login (M52)

Era o cartão padrão da biblioteca de componentes, sem nome, ícone nem mascote. Passa a ter a cara do app. **A forma de entrar não muda:** mesma validação, mesmo limite de tentativas (item 1), sem cadastro público e sem recuperação automática de senha (§3.32).

- **Duas metades.** No celular, a área verde fica em cima, com nome, frase e mascote, e o painel do formulário embaixo. A partir de 768 px, lado a lado, com a mesma largura.
- **Textos:** "Pode Comprá?" e "Bora ver se dá."
- **Fundo:** verde fechado, com a luz atrás do mascote e, por cima, as linhas entrelaçadas do fundo de uma cédula, bem fracas.
- **Mascote:** a arte do ícone, sem o fundo. Fecha os olhos enquanto a senha é digitada escondida e pula enquanto a entrada é verificada. Quem pede menos movimento no aparelho não vê animação.
- **Teclado aberto, no celular:** o topo encolhe, e o nome do app, o campo e o botão "Entrar" continuam visíveis.
- **Formulário:** Email, Senha com botão de mostrar e ocultar, "Entrar" e "Esqueceu a senha? Fale com o administrador."
- **Erro:** "Email ou senha inválidos." abaixo dos campos, que ficam marcados e mantêm o que foi digitado.

### 3.36 Especificação — Primeiro acesso (M53, revisado no M54)

Quem recebe um acesso cai hoje numa Visão mensal zerada, sem indicação de por onde começar. E continua com a senha que o administrador criou, porque nada pede a troca.

#### 3.36.1 O assistente

Abre no lugar do app até ser concluído, com o visual da tela de login (§3.35). São cinco etapas depois da abertura:

| Etapa | Título | O que pede | Pode pular? |
|---|---|---|---|
| Abertura | "Oi, {nome}!" | Nada: lista as cinco etapas | |
| 1. Senha | "Crie a sua senha" | Nova senha e repetição | Não |
| 2. Conta | "Onde cai o seu dinheiro?" | Nome da conta corrente | Não |
| 3. Cartão | "Você usa cartão de crédito?" | Nome do cartão, dia de fechamento e dia de vencimento | "Não uso cartão" |
| 4. Receita | "Você tem alguma receita recorrente?" | O que é ("Salário" já preenchido), valor e dia | "Fazer depois" |
| 5. Gastos | "Você tem gastos recorrentes?" | Um ou mais gastos, com nome e valor. Quem cadastrou cartão escolhe também débito ou crédito em cada um | "Fazer depois" |

- A abertura diz "Antes, cinco coisas rápidas:" e lista: "Criar a sua senha", "Cadastrar sua primeira conta bancária", "Cadastrar seu cartão de crédito, se usar", "Cadastrar seus rendimentos recorrentes" e "Cadastrar seus gastos recorrentes".
- **Senha:** mínimo de 6 caracteres e diferente da que a pessoa recebeu. A provisória não é pedida de novo.
- **Conta:** a frase é "Cadastre aqui embaixo a conta corrente que você usa no seu dia a dia."; no computador, onde o campo fica à direita, "aqui ao lado".
- **Cartão:** a frase é "O fechamento define em que fatura cai cada compra." Continuar sem nome mostra "Dê um nome para o cartão ou toque em “Não uso cartão”." O rodapé avisa: "Dá pra alterar esse cartão e cadastrar outros depois, em Contas."
- **Receita:** a frase é "Qualquer tipo de pagamento que caia todo mês, com previsibilidade."
- **Gastos:** as sugestões de um toque são Aluguel, Condomínio, Energia, Água, Internet, Streaming, Academia e Escola; "Outro" abre uma linha em branco.
- **Débito ou crédito:** é uma lista só, e cada gasto tem a sua escolha. Começa em Débito, menos Streaming e Academia, que começam em Crédito. A frase é "Os de todo mês, no débito ou no crédito."
- **Sem cartão, a escolha não aparece**, todos os gastos são no débito e a frase é "Os de todo mês, no débito, Pix ou dinheiro." Quem volta e diz que não usa cartão tem os gastos no crédito passados para débito.
- **Avisos:** "Você pode alterar ou cadastrar outras receitas recorrentes depois." e o equivalente para gastos.
- **Voltar** em todas as etapas, sem perder o que foi preenchido. De volta à senha, a tela diz que ela já está criada e só a troca se a pessoa preencher de novo.
- Quem fecha o app no meio **retoma de onde parou**, em qualquer aparelho.
- Conta, cartão, receita e gastos só passam a existir no fim, todos juntos. No "Tudo pronto!", a Visão mensal abre com o disponível calculado.
- **Categorias preenchidas pelo app**, e editáveis depois em Valores padrão: Salário para a receita; Moradia para aluguel, condomínio, energia, água e internet; Lazer para streaming; Saúde para academia; Outros para o restante.
- A receita vale a partir do mês atual, sem data de fim (§3.31). Os gastos são despesas padrão, no débito (§3.9) ou no crédito (§3.5).

#### 3.36.2 Quem entra numa família que já usa o app

Se a família já tem alguma conta, a pessoa vê só a abertura, que diz o nome da família e que todos veem e lançam juntos, e a etapa da senha.

#### 3.36.3 Senha provisória

- Toda senha definida pelo administrador para **outra** pessoa é provisória, na criação do acesso e na redefinição.
- Com senha provisória, a pessoa não usa o app antes de criar a sua. Na redefinição, vê só a etapa da senha.
- A tela Famílias avisa, junto do campo: "Provisória: a pessoa cria a própria senha ao entrar."

#### 3.36.4 Primeiros passos

Bloco para quem passou pelo assistente completo, nas três telas do menu principal: na Visão mensal, em qualquer mês, abaixo do disponível; em Projeção e Investimentos, no topo.

- Mostra **tudo, com o que já foi feito marcado**, e a contagem de feitos no cabeçalho ("2 de 5").

| Item | Enquanto falta | Depois de feito |
|---|---|---|
| Conta | (nasce feito, no assistente) | "Conta bancária" |
| Receita | "Cadastrar seus rendimentos recorrentes" | "Rendimentos recorrentes" |
| Gastos | "Cadastrar seus gastos recorrentes" | "Gastos recorrentes" |
| Lançamento | "Lançar o primeiro gasto" | "Primeiro gasto lançado" |
| Tela inicial, só no celular | "Colocar o app na tela inicial" | "App na tela inicial" |

- O que falta leva à tela onde se faz; o último abre as instruções do aparelho. O que está feito não é tocável.
- Cada item se marca sozinho, pelo que a família já tem cadastrado.
- **Cartão de crédito não é tarefa:** há quem não use.
- **App na tela inicial** fica feito na primeira vez que a pessoa abre o app pelo ícone, e daí em diante aparece feito também no navegador.
- **Recolhe** ao tocar no cabeçalho, que continua mostrando título e contagem. A escolha vale nas três telas e é lembrada no aparelho.
- **Não some sozinho.** Com tudo feito, mostra "Tudo pronto!", "Agora é só lançar os gastos do dia a dia." e o botão "Fechar". Antes disso, o botão é "Dispensar". Os dois retiram o bloco de vez, em todos os aparelhos.
- Enquanto faltar a receita, a linha abaixo do disponível diz "Falta dizer quanto entra no mês", no mês atual e nos seguintes.

#### 3.36.5 Quem já usa o app

Nada muda: não vê o assistente nem os primeiros passos, e a senha atual não é tratada como provisória.

#### 3.36.6 Fora do escopo

- Tutorial das telas, cadastro de investimentos no assistente e rever o assistente depois de concluído.
- Envio do acesso por e-mail e "esqueci a senha" (§3.32.4).

#### 3.36.7 Lançamento sem conta cadastrada (M54)

Vale para todos, e não só no primeiro acesso.

- Sem nenhuma conta do meio escolhido, o lugar da conta mostra "Você ainda não cadastrou um cartão de crédito." com o link **"Cadastrar cartão"**, ou "Você ainda não cadastrou uma conta corrente." com **"Cadastrar conta"**. "Lançar" fica desabilitado.
- O link abre Contas com o formulário certo já aberto. Ao criar, a pessoa volta ao Lançamento com a conta nova escolhida; ao cancelar, também volta.
- Para quem não tem cartão, o Lançamento abre em **Débito**. Para os demais, continua abrindo em Crédito.
- **Investir sem conta de investimento (M55):** o aviso ganha o link "Cadastrar conta de investimento", com a mesma ida e a volta para Investir.

### 3.37 Especificação — Navegação imediata (M55)

Tocar num destino do menu podia não mudar nada na tela até o servidor responder, e o app parecia travado. Acontecia com o app aberto há mais de cinco minutos, depois de gravar qualquer coisa e, sempre, nas telas sem esqueleto.

- **O menu marca o destino no instante do toque**, na barra do celular, no menu da engrenagem e na barra lateral.
- Se a tela demora, o **esqueleto do destino** ocupa o lugar do conteúdo. Uma tela que chega em instantes não mostra esqueleto, para não piscar.
- Vale para todos os links entre telas do app, e todas as telas têm esqueleto.
- Tocar em outro destino durante a espera troca o pedido: vale o último.

## 4. Requisitos não funcionais

- **Stack sugerida:** Next.js (full-stack) + banco de dados leve (SQLite via Prisma/Drizzle) + NextAuth (ou equivalente) para autenticação. A ser confirmado na fase de Design.
- **Hospedagem:** Vercel (plano hobby/gratuito).
- **Responsividade:** deve funcionar bem em desktop e mobile (uso familiar no dia a dia, provavelmente via celular).
- **Nome de exibição (M26):** a aplicação chama-se **"Pode Comprá?"**, com a forma abreviada **"Pó Comprá?"** para o rótulo sob o ícone na tela inicial (o iOS corta por volta de 12 caracteres; a abreviada tem 10 e cabe inteira, com a interrogação). O nome do repositório e do pacote **não** acompanham a mudança — renomear o repositório alteraria a URL do remote e a integração de deploy, risco desproporcional para um nome que ninguém vê.
- **Instalável como app (M26):** a aplicação pode ser adicionada à tela inicial do iPhone e, aberta dali, roda **sem a barra do navegador**, com ícone e nome próprios. Confirmado com o usuário que o uso é **só em iPhone**, por Safari e por Chrome (que no iOS roda sobre WebKit, então herda o mesmo comportamento).
  - **Sem funcionamento offline** — decisão explícita do usuário. Sem rede, a aplicação mostra o erro do navegador, como hoje. Motivo: guardar dado financeiro em cache no aparelho traz risco de exibir saldo desatualizado sem aviso e de deixar rastro no dispositivo, e o ganho não compensa para um app usado sempre com conexão.
  - **Sem notificações push** — não há caso de uso definido; a infraestrutura (chaves, inscrições, gatilho agendado) ficaria parada. Pode ser acrescentada depois sem refazer o que este marco entrega.
- **Tema visual:** a aplicação adota um **tema escuro único**, sem alternância claro/escuro e sem seguir a preferência do sistema. **Os fundos, as bordas e os textos neutros têm tom verde-escuro** (M41, Task 155; valores no Design §16.1), em todas as telas e no ícone do app; as cores com significado não mudam. Texto de erro usa um tom claro o bastante para ser lido sobre esse fundo. Todas as cores devem vir do sistema de tokens — incluindo as cores semânticas hoje cravadas na paleta clara (entradas, investimentos, saídas no débito, saídas no crédito e o destaque do seletor de período) — e o contraste de cada elemento sobre o novo fundo precisa ser revisado, não apenas herdado.
- **Segurança:** a aplicação hospeda dados financeiros reais de uma família numa URL pública. Portanto:
  - Nenhuma rota que crie usuários pode ser exposta (seção 2).
  - Toda Server Action verifica sessão antes de ler ou escrever.
  - Nenhuma leitura ou gravação alcança dados de outra família, e o banco recusa um registro que aponte para outra (§3.32.1).
  - Dependências com falhas conhecidas de severidade alta ou crítica são **avaliadas antes de publicar** — `npm audit` faz parte da revisão. "Tratar" nem sempre significa atualizar na hora: quando a única correção disponível exige um salto de major com esforço próprio (ex.: `next-auth` fixa só no Auth.js v5), a decisão consciente de adiar — registrada com o motivo em spec-02 §17.6 e o trabalho futuro em spec-01 §7 — conta como tratamento. O que não é aceitável é a falha ficar sem avaliação nenhuma.
  - Dados que dependem de regras de cálculo já aplicadas (ex.: `mesReferencia` derivado do fechamento do cartão) não podem ser invalidados por uma edição posterior da configuração que os originou.
  - Sessões têm duração limitada, proporcional ao risco de um token vazado.

## 5. Modelo de dados (preliminar — a refinar no Design)

**Usuário**
- id, nome, email, senha (hash)

**Transação**
- id, usuário_id (quem lançou), tipo (entrada/saída), valor, descrição, categoria
- conta_id — conta vinculada (obrigatório em toda transação, incluindo entradas)
- data_compra — data em que a transação/compra efetivamente ocorreu (igual para todas as parcelas de uma mesma compra)
- data_efetiva — data usada para calcular o mês de referência (ver regra na 3.1/3.2); igual a data_compra para entradas, débito e a 1ª parcela de crédito; calculada para parcelas 2+
- mês_referência (1–12) e ano_referência — calculados a partir de data_efetiva + regras de fechamento da conta (quando aplicável, ex: cartão de crédito). Juntos identificam de forma única o período (ex: mês 8 / ano 2026), evitando ambiguidade entre anos diferentes.
- numero_parcela, total_parcelas (opcional; null/1 quando não é compra parcelada)
- parcelamento_id (opcional; agrupa as N transações de uma mesma compra parcelada)
- numero_ocorrencia, total_ocorrencias (opcional; null quando não é uma transação recorrente)
- recorrencia_id (opcional; agrupa as N transações de uma mesma transação recorrente — mecanismo distinto de parcelamento_id)
- é_investimento (booleano; default false) — marca a transação como aporte (se saída) ou resgate (se entrada)
- conta_investimento_id (opcional; obrigatório quando é_investimento = true) — a conta de investimento envolvida na operação (destino do aporte ou origem do resgate)

**Conta (polimórfica)**
- id, usuário_id (dono/cadastrante), nome/apelido, **tipo** (conta_corrente | cartao_credito | conta_investimento)
- Atributos específicos por tipo:
  - `cartao_credito`: dia_fechamento, dia_vencimento
  - `conta_corrente`: nenhum atributo extra no MVP
  - `conta_investimento`: nenhum atributo extra no MVP
- A distinção débito/crédito de uma saída é deduzida do tipo da conta vinculada (conta_corrente → débito; cartao_credito → crédito).
- Padrão de modelagem polimórfica exato (single table com colunas nulas por tipo vs. tabela base + tabelas por tipo) — decisão de Design, sem impacto no comportamento observável.

**Categoria**
- Lista fixa (enum ou seed no banco), sem tabela de gestão via UI.

**Valor padrão**
- id, descrição, valor
- tipo (entrada | saída)
- meio (crédito | débito) — aplicável apenas quando tipo = saída; nulo para entradas
- conta, dia do mês, categoria, mês de início e mês de fim opcional — nas entradas (M48, §3.31)
- Nas despesas, não possui data nem conta vinculada: vale para todos os meses projetados e só gera transação ao ser paga (§3.9). É consumido pelos lançamentos reais conforme a regra do teto (seção 3.5), mas não é alterado por eles.

## 6. Critérios de aceite (MVP)

- [ ] Não existe rota de cadastro público na aplicação — nem por navegação, nem por URL direta.
- [ ] O administrador consegue criar um usuário pela tela de gestão, e esse usuário consegue fazer login em seguida.
- [ ] O administrador consegue alterar o nome e a senha de um usuário existente.
- [ ] Um usuário comum que acesse a URL da tela de gestão diretamente é bloqueado, e uma chamada direta às ações de criar/editar usuário também é rejeitada.
- [ ] O administrador não consegue remover a própria condição de administrador nem alterar o próprio e-mail.
- [ ] Após um número definido de tentativas de login malsucedidas, novas tentativas são bloqueadas temporariamente.
- [ ] Após um login bem-sucedido, o usuário é redirecionado para a Visão mensal.
- [ ] Um usuário logado consegue lançar uma transação de entrada e uma de saída, com categoria e conta vinculada.
- [ ] Um usuário consegue cadastrar, editar e apagar contas dos três tipos (Conta corrente, Cartão de crédito, Conta de investimento), com os campos específicos de cada tipo.
- [ ] Ao lançar uma saída, o débito/crédito é deduzido automaticamente da conta escolhida (Conta corrente = débito, Cartão de crédito = crédito), sem exigir escolha manual separada.
- [ ] Um usuário consegue marcar uma saída como aporte (investimento), referenciando a conta de investimento de destino.
- [ ] Um usuário consegue marcar uma entrada como resgate (investimento), referenciando a conta de investimento de origem.
- [ ] Um usuário consegue editar e apagar qualquer transação, independente de quem a criou.
- [ ] Todos os usuários da família veem as mesmas transações e contas ao logar.
- [ ] A Visão mensal permite filtrar por mês/ano de referência.
- [ ] A Visão mensal exibe quatro blocos separados, nesta ordem: Entradas, Investimentos, Saídas no débito e Saídas no crédito. *(substituído pelo M41: ver a ordem no fim desta lista)*
- [ ] Um aporte não aparece no bloco "Saídas no débito", aparecendo apenas no bloco "Investimentos", separado por conta de investimento.
- [ ] Um resgate aparece no bloco "Entradas", rotulado distintamente de uma entrada regular.
- [ ] Uma saída no crédito lançada em um mês, mas cuja fatura vence no mês seguinte (por causa do dia de fechamento do cartão), aparece corretamente no bloco de crédito do mês de referência correto.
- [ ] Ao lançar uma saída no crédito com N parcelas e um valor de parcela, o sistema cria N transações, cada uma no mês de referência correto (parcela 1 na fatura da data da compra, parcelas seguintes em faturas consecutivas subsequentes).
- [ ] As N parcelas de uma compra parcelada aparecem, cada uma em seu respectivo mês de referência, agrupadas pelo dia da compra original.
- [ ] É possível apagar uma parcela isolada sem afetar as demais.
- [ ] É possível apagar uma parcela e, na mesma ação, optar por apagar também todas as parcelas restantes daquela compra.
- [ ] É possível editar uma parcela isolada sem afetar as demais.
- [ ] É possível editar uma parcela e, na mesma ação, optar por propagar a alteração para todas as parcelas restantes daquela compra.
- [ ] Ao lançar uma transação recorrente (entrada ou saída) com N meses, o sistema cria N transações, cada uma no mês de referência correto.
- [ ] Uma entrada recorrente só pode ser vinculada a Conta corrente, nunca a Cartão de crédito.
- [ ] Não é possível marcar uma entrada recorrente como investimento (resgate).
- [ ] As N ocorrências de uma transação recorrente aparecem, cada uma em seu respectivo mês de referência.
- [ ] É possível apagar uma ocorrência recorrente isolada sem afetar as demais, ou apagar e propagar para as ocorrências futuras.
- [ ] É possível editar uma ocorrência recorrente isolada sem afetar as demais, ou editar e propagar para as ocorrências futuras.
- [ ] Não é possível marcar uma mesma saída como Parcelada e Recorrente simultaneamente.
- [ ] A Visão mensal mostra corretamente entradas, saídas e disponível do mês corrente.
- [ ] ~~A tela de listagem em tabela~~ (revisto pelo M43, critérios no fim desta seção) exibe as colunas Data efetiva, Descrição, Categoria, Conta e Valor, com indicadores visuais compactos para tipo/parcela/recorrência/investimento.
- [ ] Clicar em qualquer linha da tabela abre um modal com o detalhe completo do registro (Tipo, Data do lançamento, Mês de referência, Parcela, Recorrência, É investimento, Conta de investimento) e as ações de editar/apagar.
- [ ] ~~A tela permite buscar por descrição e filtrar por Conta, Categoria e Mês/Ano de referência.~~ (revisto pelo M43)
- [ ] A navegação principal apresenta dois grupos — Dados (Visão mensal, Projeção, Investimentos) e Ajustes (Transações, Contas, Categorias, Valores padrão e, só para o administrador, Famílias) — e uma ação global "+ Nova transação" acessível a partir de qualquer uma delas, abrindo o formulário completo sem etapas de pré-seleção.
- [ ] A criação de uma conta acontece direto a partir da seção do tipo desejado (Contas correntes, Cartões de crédito ou Contas de investimento), sem etapa separada de escolha de tipo.
- [ ] Um usuário logado consegue abrir o menu do usuário e fazer logoff, sendo redirecionado para a tela de login.
- [ ] O usuário consegue cadastrar, editar e apagar itens nas listas de receitas padrão e despesas padrão, informando descrição e valor.
- [ ] Um item de despesa padrão indica se é crédito ou débito; um item de receita padrão não pede essa informação.
- [ ] Valores padrão não aparecem na tela de Transações e não podem ser editados como lançamento. *(revisado pelo M48: as receitas aparecem como lançamento até o mês atual)*
- [ ] Uma receita padrão entra pelo valor cheio em todo mês exibido, sem ser consumida por lançamentos reais. *(revisado pelo M48: a partir do mês de início, e como lançamento até o mês atual)*
- [ ] Uma entrada real lançada num mês soma ao valor da receita padrão daquele mês, em vez de descontá-lo.
- [ ] Num mês futuro sem despesas reais, a projeção exibe a despesa padrão integral (crédito e débito).
- [ ] Num mês cuja fatura ainda está aberta, com gastos reais já lançados **no crédito**, a projeção exibe apenas a diferença entre a despesa padrão de crédito e o real já gasto.
- [ ] Quando o gasto real no crédito ultrapassa a despesa padrão de crédito, a projeção passa a exibir o valor real, sem somar a estimativa por cima.
- [ ] Ocorrências de recorrência de despesa **no crédito** consomem a despesa padrão de crédito; parcelas não a consomem e somam por cima.
- [ ] **No débito**, nenhum lançamento (avulso, recorrência ou parcela) consome a despesa padrão — os itens ainda não consolidados somam pelo valor cheio e os lançamentos somam por cima.
- [ ] Depois que a fatura mais tardia de um mês de referência fecha, a estimativa de crédito deixa de aparecer naquele mês.
- [ ] Num mês já encerrado, nenhuma estimativa é exibida — apenas lançamentos reais.
- [ ] A Visão mensal distingue visualmente a parcela estimada (despesa) da parcela real dos totais.
- [ ] Na Visão mensal, os itens de receita padrão aparecem antes dos lançamentos reais do bloco Entradas, um por item (rotulado pela própria descrição do item, não por um rótulo genérico "Receita padrão"), sem o estilo visual usado para estimativas de despesa, e sem divider entre os itens — só um divider separando o bloco de itens dos lançamentos reais.
- [ ] Cada item de receita padrão pode ser consolidado (ajustado) para o mês em exibição na Visão mensal, sem alterar o item na lista de Valores padrão nem os demais meses.
- [ ] Um item de receita padrão consolidado num mês mantém esse valor mesmo depois que o mês fecha, até ser editado ou removido — não expira sozinho.
- [ ] Remover a consolidação de um item num mês faz esse mês voltar a usar o valor genérico do item.
- [ ] Na Visão mensal, o bloco "Saídas no débito" lista as despesas padrão do débito no topo (antes dos lançamentos agrupados por dia), cada uma indicando se já foi paga ou está pendente. *(substituído pelo M41: as pendentes ficam sempre visíveis, sem abrir o bloco)*
- [ ] Consolidar uma despesa padrão do débito cria um lançamento real com o valor, a data, a conta corrente e a categoria informados — a categoria vem pré-preenchida a partir do item.
- [ ] Um lançamento gerado por consolidação não aparece no agrupamento por dia do bloco, apenas na linha do item (mas aparece normalmente na tela de Transações).
- [ ] Consolidar uma despesa padrão do débito com valor zero marca o item como resolvido sem criar lançamento algum.
- [ ] Editar um item já consolidado altera o lançamento vinculado; apagar o lançamento faz o item voltar a pendente.
- [ ] Apagar, na tela de Transações, um lançamento gerado por consolidação faz o item voltar a aparecer como pendente na Visão mensal.
- [ ] Num mês já encerrado, uma despesa padrão do débito não consolidada continua visível como não registrada, sem somar ao total do mês.
- [ ] Apagar um item de despesa padrão não apaga os lançamentos já gerados por ele.
- [ ] Despesas padrão no crédito não oferecem consolidação.
- [ ] Uma entrada real lançada num mês com item consolidado continua somando por cima do valor consolidado, sem descontá-lo.
- [ ] A tela de Projeção exibe os 12 meses seguintes ao mês atual; cada card resume Entradas, Saídas e Investimentos por ícone e valor consolidado, com o Disponível em destaque, rotulado "Disponível".
- [ ] No mobile, os indicadores do card de mês da Projeção cabem numa única linha, com valores a partir de R$ 1.000 abreviados ("R$ 10,5k"), e o Disponível aparece por extenso.
- [ ] Os cards da Projeção não distinguem real de estimado (diferente da Visão mensal) — esse detalhe fica a um clique, na Visão mensal do mês.
- [ ] O gráfico de barras do Disponível aparece no topo da Projeção só no desktop, com eixo Y e grade; passar o mouse numa barra mostra o valor do mês, e a barra não navega. No mobile não há gráfico.
- [ ] Meses recalculados pela simulação aparecem no gráfico com uma cor própria (nem a de positivo, nem a de negativo), e um indicador dessa cor só aparece quando há pelo menos um mês simulado — sem legenda permanente para positivo/negativo.
- [ ] Clicar num mês da lista da Projeção leva à Visão mensal filtrada naquele mês/ano.
- [ ] Na tela de Projeção, o usuário consegue simular uma compra informando cartão, data, valor e quantidade de parcelas, e vê os 12 meses recalculados.
- [ ] A simulação distribui as parcelas pelos meses de referência corretos, respeitando o dia de fechamento do cartão escolhido.
- [ ] A simulação não é persistida: ao sair e voltar à tela de Projeção, os números voltam ao estado sem simulação.
- [ ] A simulação não cria transações reais.
- [ ] No mobile, a barra inferior apresenta Mês, Projeção e Investir, a um toque uma da outra, e o botão de nova transação ao lado.
- [ ] No mobile, a engrenagem leva a Transações, Contas, Categorias e Valores padrão (e a Famílias, só para o administrador); o botão do usuário, a Trocar senha e Sair.
- [ ] Rolar para baixo encolhe a barra inferior; rolar para cima, chegar ao topo, tocar nela ou trocar de tela a traz de volta. Os botões do topo ficam sempre visíveis.
- [ ] No mobile, nenhum controle fica coberto pelos menus com a tela rolada até o fim, e o aviso de falta de internet não cobre a barra.
- [ ] No desktop, a barra lateral exibe todos os destinos, com os dois grupos separados por um divisor; o menu do usuário tem só Trocar senha e Sair.
- [ ] A aplicação é exibida em tema escuro, com todos os elementos legíveis sobre o novo fundo.
- [ ] A aplicação está publicada e acessível via Vercel.

Estorno no crédito (M27, seção 3.11):

- [ ] Na tela de Lançamento, escolher Tipo = Entrada oferece os dois Meios (Crédito e Débito), e escolher Crédito oferece os cartões de crédito como Conta.
- [ ] Com Tipo = Entrada, o controle de quantidade de parcelas não aparece, mesmo com Meio = Crédito.
- [ ] Um estorno lançado num cartão cai no mês de referência calculado pelo dia de fechamento daquele cartão, igual a uma compra na mesma data.
- [ ] Um estorno **não** aparece no bloco Entradas da Visão mensal — nem como linha, nem somado ao total do bloco.
- [ ] Um estorno reduz o total do bloco Saídas no crédito do seu mês de referência, no valor exato do estorno.
- [ ] Um estorno **não** altera o valor "Estimado restante" do bloco Saídas no crédito: a estimativa continua calculada sobre o valor bruto dos gastos que consomem o teto.
- [ ] O Disponível do mês aumenta exatamente o valor do estorno — não o dobro.
- [ ] Na visão "Por dia", o estorno subtrai do total do dia, e aparece no popover/sheet daquele dia com sinal negativo e em verde.
- [ ] Um dia cujo total fique negativo exibe o total com sinal negativo e em verde, tanto na linha do dia quanto no total dentro do popover/sheet.
- [ ] Na visão "Por cartão", o estorno aparece listado sob o cartão vinculado, em ordem cronológica, com valor negativo e em verde, e o total do cartão já vem líquido.
- [ ] Um total de cartão, de bloco Saídas no crédito ou do card de resumo Saídas que fique negativo é exibido com sinal negativo e em verde.
- [ ] O card Disponível negativo continua na cor padrão, sem verde — é déficit, não crédito a favor.
- [ ] Em `/transacoes`, um estorno exibe um indicador próprio ao lado da descrição, distinguindo-o de uma entrada comum.
- [ ] A Projeção reflete o estorno no mês de referência correto, pelas mesmas regras da Visão mensal.

Percentual do disponível na Projeção (M28, seção 3.12):

- [ ] Cada card de mês da Projeção exibe, ao lado do Disponível, o percentual que ele representa das Entradas do mês, no formato `31%`.
- [ ] O rótulo tem menos destaque que o valor: fonte menor e cor da faixa.
- [ ] Um mês com 40% ou mais sai em verde com destaque; entre 25% e 40%, verde-lima; entre 10% e 25%, amarelo; entre 5% e 10%, vermelho; abaixo de 5%, vermelho com destaque.
- [ ] Exatamente 40%, 25%, 10% e 5% caem na faixa superior de cada limite.
- [ ] Um mês com Entradas zeradas não exibe o rótulo, e o valor Disponível continua visível.
- [ ] Um mês com Disponível negativo exibe percentual negativo, em vermelho com destaque.
- [ ] Com uma simulação ativa, o percentual corresponde ao valor simulado (o segundo número), e há apenas um percentual na linha.

Detalhamento de investimentos (M29, seção 3.13):

- [ ] No desktop, a barra lateral exibe seis destinos, com "Investimentos" no grupo Dados.
- [ ] No mobile, o grupo Dados exibe quatro abas com ícone e rótulo curto: "Mês", "Transações", "Projeção" e "Investir", sem transbordar a 390px.
- [ ] A tela `/investimentos` exibe Patrimônio, Investido e Parado em conta, somando todas as contas de investimento e sem incluir conta corrente.
- [ ] No desktop o resumo fica numa linha só, com separador de 1px; no mobile quebra sempre em duas linhas, sem separador.
- [ ] O card "Disponível para investir" lista uma linha por conta de investimento, com o saldo parado e as ações Registrar ativo e Resgatar.
- [ ] O detalhamento abre agrupado por Estratégia, e o usuário consegue alternar para Mercado.
- [ ] Cada grupo aparece recolhido, com o percentual sobre o patrimônio e o nome à esquerda e o valor bruto à direita.
- [ ] Havendo saldo parado, um card "Disponível em conta" aparece depois dos grupos, sem controle de expandir, e os percentuais de todos os cards somam 100%.
- [ ] Com saldo parado zerado, esse card não aparece.
- [ ] Ao expandir um grupo, aparece uma seção por conta com posição nele, com a tabela Produto / Vencimento / Taxa / Saldo bruto.
- [ ] Registrar um ativo debita o saldo em conta da corretora escolhida e credita o saldo investido, sem criar transação alguma.
- [ ] Uma compra maior que o saldo em conta é recusada.
- [ ] O indexador oferecido é restrito pela estratégia escolhida.
- [ ] Um ativo com vencimento no passado aparece destacado, com a ação Liquidar, e continua contando no saldo investido.
- [ ] Liquidar um ativo devolve o valor informado ao saldo em conta daquela corretora, e a posição sai do detalhamento.
- [ ] Nem o registro de ativo nem a liquidação aparecem em `/transacoes`, e nenhuma das duas altera Entradas, Saídas ou Disponível de qualquer mês.
- [ ] O menu de mais ações da linha de cada conta oferece "Registrar movimento".
- [ ] Um movimento de crédito aumenta o saldo em conta daquela corretora; um de débito diminui.
- [ ] O motivo oferecido é restrito pela natureza: cupom só aparece em crédito; taxa e corretagem, só em débito; ajuste nos dois.
- [ ] Um movimento não aparece em `/transacoes` e não altera Entradas, Saídas nem Disponível de nenhum mês.
- [ ] Um movimento de débito maior que o saldo em conta é recusado.
- [ ] Na tela de lançamento, uma entrada marcada como resgate volta a pedir a conta de investimento de origem.

**Redesenho da Visão mensal (M41, §3.25)**

- [ ] A Visão mensal não exibe o título "Visão mensal", os três cards de resumo nem o seletor em pílula.
- [ ] A tela tem cinco blocos, nesta ordem: principal, Saídas no débito, Faturas, Entradas e Investimentos.
- [ ] No computador, os cinco blocos ocupam toda a largura do conteúdo, empilhados.
- [ ] No computador, clicar num mês vizinho da faixa vai direto a ele; o mês exibido fica no centro, com o ano.
- [ ] A grade de meses permite trocar de ano, escolher um mês e voltar ao mês atual, no computador e no celular.
- [ ] Sem déficit, Já gasto + Previsto + Investido + Livre é igual ao total de Entradas.
- [ ] Em déficit, a barra não tem parte Livre, o marcador aparece na posição das entradas e a legenda mostra Livre R$ 0,00.
- [ ] As quatro partes aparecem na legenda mesmo quando valem zero.
- [ ] Saídas no débito, Faturas, Entradas e Investimentos mostram, no cabeçalho, título, total e uma divisória embaixo, com a mesma aparência.
- [ ] Nenhum bloco tem divisória entre itens iguais, nem duas divisórias seguidas sem conteúdo entre elas.
- [ ] O total do cabeçalho de Saídas no débito é igual à soma de resolvidas e outras saídas, sem as contas a pagar; somado ao total de Faturas, é igual ao Já gasto do bloco principal.
- [ ] Havendo contas a pagar, um subtítulo acima delas mostra quantas são e quanto somam.
- [ ] Em Saídas no débito, as contas a pagar estão visíveis sem nenhum toque; resolvidas e outras saídas começam recolhidas.
- [ ] Havendo despesas padrão no débito e nenhuma pendente, o bloco exibe "Tudo resolvido neste mês."
- [ ] Ao pagar uma despesa que já foi paga em outro mês, a conta vem preenchida com a última usada para ela.
- [ ] Um mês resolvido com R$ 0,00 não altera a última conta usada.
- [ ] Apagar um lançamento exige dois toques no mesmo botão, sem janela do navegador.
- [ ] Resolvidas + outras saídas + total de Faturas é igual ao Já gasto do bloco principal.
- [ ] Uma saída gerada pelo pagamento de uma conta aparece só entre as resolvidas, nunca entre as outras saídas.
- [ ] Faturas mostra uma linha por cartão com lançamento no mês, em ordem de vencimento, e a soma delas é igual ao total do cabeçalho do bloco.
- [ ] Tocar num cartão lista suas compras em ordem cronológica, com a data da compra e, nas parcelas, também a tag com o número da parcela (ex.: "5 de 10").
- [ ] "Ainda previsto em gastos recorrentes" somado às contas a pagar do débito é igual ao Previsto do bloco principal, em mês não encerrado.
- [ ] A linha de previsto não aparece quando não há mais nada a prever no crédito.
- [ ] Não existe mais agrupamento por dia, alternância "Por dia / Por cartão" nem o bloco Saídas no crédito.
- [ ] O total de Entradas é igual ao valor da frase do bloco principal e à soma das receitas padrão com as outras entradas.
- [ ] Ajustar uma receita padrão muda só o mês exibido, e "Usar padrão" desfaz o ajuste.
- [ ] Um resgate aparece entre as outras entradas, identificado como tal.
- [ ] O bloco Investimentos lista os aportes do mês sem nenhum toque, e a soma deles é igual ao total do cabeçalho e ao Investido da legenda. Sem aportes, exibe "Nenhum aporte neste mês."
- [ ] Nenhum item da legenda do bloco principal é tocável.
- [ ] Transações abre no mês atual e mostra só os lançamentos cujo mês de referência é o exibido, sem paginação.
- [ ] A 390 px, descrição, data, categoria, conta e valor de cada lançamento ficam visíveis sem rolagem lateral.
- [ ] Parcelas da segunda em diante aparecem no grupo "Parcelas de compras anteriores", no fim do mês, com a data da compra original.
- [ ] A busca encontra lançamentos de qualquer mês, ignorando acentos e maiúsculas, separa os resultados por mês e recolhe os futuros. Limpá-la volta ao mês em que se estava.
- [ ] Os filtros de conta e categoria valem para o mês exibido e para a busca; cada etiqueta ativa sai com um toque.
- [ ] Com busca ou filtro ativo, a soma exibida é igual à soma dos lançamentos encontrados, separada em saídas e entradas.
- [ ] Editar ou apagar um lançamento mantém o mês, a busca e os filtros em que se estava.
- [ ] Em Transações, duas contas de mesmo nome, uma corrente e um cartão, são distinguíveis na lista, na tabela, no filtro e na etiqueta do filtro ativo.
- [ ] Débito e crédito têm o mesmo ícone em Transações, no detalhe, em Contas, em Nova transação e em Valores padrão.
- [ ] Os quatro blocos da Visão mensal têm ícone no título, com títulos e totais alinhados entre si.
- [ ] A Projeção não rola para o lado em 390, 800 e 1280 px, e nenhum valor se separa do seu sinal ou de "R$".
- [ ] Um mês sem investimento não exibe esse indicador; os nomes e valores completos chegam a leitores de tela.
- [ ] No mobile, "Simular compra" começa recolhido e se recolhe ao simular; o resumo da compra e "Limpar" ficam visíveis.
- [ ] Num mês afetado pela simulação, o valor simulado aparece em destaque, com "antes R$ X" embaixo; "Limpar" desfaz.
- [ ] Investimentos não rola para o lado em 390, 800 e 1280 px, e nenhum controle tem menos de 44 px de altura.
- [ ] Investido + Parado em conta é igual ao Patrimônio, e a soma dos grupos da Carteira é igual ao Investido.
- [ ] Um grupo recolhido com posição vencida informa quantas há.
- [ ] Tocar em qualquer ponto do card ou da linha de uma posição abre o detalhe; vencida oferece Liquidar, e as demais, Resgatar. Funciona também pelo teclado.
- [ ] Ao encerrar uma posição, o valor recebido vem com o líquido calculado e pode ser alterado.
- [ ] No celular, puxar a tela do topo e soltar depois do ponto de disparo traz lançamentos feitos em outro aparelho, mantendo mês, busca, filtros e grupos abertos.
- [ ] Voltar ao app depois de 1 minuto atualiza os dados sem mover a tela e sem apagar o que estava digitado.
- [ ] Sem conexão, a atualização não tira o usuário da tela.
- [ ] Mudar o valor de uma receita padrão não altera nenhum mês já lançado, salvo o atual, e só se o usuário marcar a opção.
- [ ] Abrir o app num mês novo cria um lançamento por receita padrão vigente, uma única vez, mesmo com duas pessoas abrindo juntas; meses sem uso são preenchidos.
- [ ] Um mês marcado como não recebido não volta a ser lançado sozinho.
- [ ] Ajustar um mês futuro cria o lançamento dele; quando o mês chega, não é criado outro.
- [ ] Sem "Vale até", a receita segue indefinidamente; com ele, nenhum mês posterior conta com ela.
- [ ] Uma receita até fevereiro e outra a partir de março somam uma única vez em cada mês.
- [ ] O total de Entradas do mês é o mesmo antes e depois de a receita virar lançamento.
- [ ] Na Visão mensal, o nome do mês muda no toque, antes dos dados; toques seguidos avançam um mês cada; o esqueleto só aparece se a resposta demorar, e nunca há valores de um mês sob o nome de outro depois dele.
- [ ] A tela mostra o nome, a frase e o mascote, em duas metades: empilhadas no celular e lado a lado no computador.
- [ ] O mascote aparece para quem ainda não entrou.
- [ ] O botão de mostrar a senha alterna entre mostrar e ocultar, sem perder o que foi digitado.
- [ ] Credenciais erradas mostram o erro junto dos campos, que mantêm os valores; credenciais certas levam à Visão mensal.
- [ ] Com um campo em uso no celular, o botão "Entrar" fica acima do teclado.
- [ ] Quem entra pela primeira vez passa pelo assistente antes de qualquer tela, e não sai dele sem criar a senha e, em família sem conta, a primeira conta.
- [ ] A senha recebida do administrador deixa de funcionar depois do primeiro acesso, e não é aceita como senha nova.
- [ ] Voltar entre as etapas, ou fechar o app e abrir de novo, não perde o que foi preenchido nem cria registro repetido.
- [ ] Concluído o assistente, a Visão mensal mostra o disponível com a receita e os gastos informados.
- [ ] Pular receita e gastos leva à Visão mensal, e os dois aparecem em Primeiros passos.
- [ ] Quem entra numa família com contas vê só a abertura e a senha.
- [ ] Quem diz que não usa cartão chega ao fim sem cartão e sem nenhum gasto no crédito, mesmo que tenha voltado para mudar a resposta.
- [ ] Um gasto recorrente no crédito informado no assistente entra no previsto da fatura, e não em Saídas no débito.
- [ ] Primeiros passos aparece nas três telas do menu principal, com os itens feitos marcados, e a contagem é a de feitos.
- [ ] Recolher Primeiros passos numa tela o mantém recolhido nas outras e ao abrir o app de novo.
- [ ] Primeiros passos só sai ao tocar em "Fechar" ou "Dispensar", e não volta.
- [ ] Depois de aberto uma vez pelo ícone, o app mostra a tarefa da tela inicial como feita também no navegador do celular.
- [ ] Sem cartão, o Lançamento abre em Débito; escolher Crédito leva ao cadastro do cartão e traz de volta com ele escolhido.
- [ ] Quem já usava o app antes do M53 não vê nada disso.
- [ ] Com o servidor lento, tocar num destino marca o menu na hora e mostra o esqueleto dele, em qualquer tela e mesmo depois de gravar algo.
- [ ] No iPhone, com o teclado aberto no login, o nome do app, o campo e "Entrar" ficam visíveis.
- [ ] Sem conta de investimento, Investir leva ao cadastro e traz de volta com a conta criada.

## 7. Perguntas em aberto / decisões futuras

*(Decisões técnicas como o algoritmo de mapeamento compra→fatura, a representação de mês/ano de referência e o padrão de polimorfismo de Conta foram resolvidas na fase de Design — ver spec-02-design.md, seção 9.)*

- Se `Conta de investimento` vai precisar de atributos próprios (instituição, tipo de investimento, rendimento) em fases futuras — fora do MVP por ora.
- Formato exato do CSV de fatura de cartão (a definir quando essa fase for priorizada).
- Se e como implementar categorização automática (regras vs. IA) numa fase 2.
- Se o histórico de alterações (quem editou o quê) será necessário conforme o uso familiar evoluir.
- **Atualização do Next.js (14 → 15+)** — resolveria os avisos de segurança da própria maquinaria de RSC/Server Actions (spec-02 §17.6), incluindo um diretamente relevante para esta arquitetura ("Unauthenticated disclosure of internal Server Function endpoints"). Exige trabalho dedicado: no Next 15 `searchParams`/`params` viram assíncronos, o que quebra `visao-mensal/page.jsx`, e pede QA completo em todas as rotas — não é um `npm audit fix --force`.
- **Migração do NextAuth para Auth.js v5 (next-auth 4 → 5)** — resolveria as falhas do `@auth/core` (spec-02 §17.6). A versão em uso (4.24.15) é a última da série 4.x; não há patch mais novo na mesma major esperando. Também exige trabalho dedicado e QA completo do fluxo de autenticação.
- **Ver posições de investimento já encerradas (decidido em 2026-08-25, adiado).** No M29, uma posição totalmente liquidada desaparece da listagem de `/investimentos`, que mostra só o que ainda rende. Falta um caminho para consultar o que já foi encerrado — seja uma tela própria, seja um filtro na listagem atual. **Onde encaixa:** junto do **extrato por conta**, que também está fora das fatias atuais e é uma das quatro coisas que a área deveria responder (§3.13). Uma posição encerrada é histórico, e as duas coisas resolvem a mesma necessidade — construir as duas juntas evita desenhar navegação de histórico duas vezes. O dado necessário já fica gravado desde o M29: a posição e seus eventos de liquidação continuam no banco, com data, valor recebido e saldo remanescente.
- **Swipe de mês na Visão mensal com arrasto contínuo (em espera — analisado em 2026-08-25, adiado pelo usuário).** Hoje a troca de mês por swipe (§3.1) tem atraso perceptível, por **duas causas independentes**: (1) `useSwipeMes` lê só `touchstart` e `touchend`, então nada se move enquanto o dedo arrasta — o gesto é morto; (2) a troca de `searchParams` **não remonta a árvore** (só atualiza props), então o `loading.jsx` não entra e não há skeleton nem spinner: o conteúdo do mês anterior **fica congelado na tela** até o servidor responder. **Medição feita na ocasião:** os dados não são o gargalo — as 11 consultas da Visão mensal levam 2–9ms no Postgres local, e três meses em paralelo, 28ms, com 180 transações no banco. Três caminhos foram comparados: **(A)** `touchmove` arrastando o painel atual mais `router.prefetch` dos vizinhos — barato, mas ao soltar o painel sai e revela o vazio, podendo piorar a percepção; **(B)** carrossel de três painéis (anterior/atual/seguinte) com os dados vindos do servidor, swipe virando `translateX` puro e a navegação disparada **depois** da animação, escondendo o round trip; **(C)** carregar uma janela de 12 meses de uma vez e navegar 100% no cliente, como a Projeção já faz — inviável sem transformar a página numa casca, já que ela é um Server Component dirigido por `searchParams`. **Direção escolhida antes do adiamento: (B)**, com o estado de blocos expandidos **compartilhado entre os três painéis** (expandir Investimentos e arrastar mantém Investimentos aberto no mês seguinte — mais simples que estado por painel, e remove a verruga atual de o swipe recolher tudo) e o scroll pertencendo à página, não a cada painel, o que dá a posição vertical compartilhada de graça. Pontos técnicos levantados: `preventDefault` não funciona no `onTouchMove` do React (listeners passivos) — o caminho é `touch-action: pan-y`; trava de eixo nos primeiros ~10px; painéis de alturas diferentes exigem clampar (ou reancorar) o scroll ao fim da transição; o `router.refresh()` das consolidações passa a reidratar três painéis; e o swipe de voltar do iOS compete na borda esquerda.
- **Modificador de opacidade do Tailwind (`/NN`) não funciona nos tokens do tema** — `tailwind.config.js` mapeia cada cor direto para `var(--token)` (hex puro), formato que não suporta a sintaxe `<alpha-value>` que o Tailwind precisa pra gerar `hover:bg-primary/90` e afins. Descoberto ao investigar o hover do card em `/projecao` (spec-03, task de hover): a classe simplesmente não gera CSS nenhum. Afeta hoje `Button` (variantes `default`, `destructive`, `secondary`), o pill do seletor de período e o link "Nova transação" — nenhum desses muda de cor no hover, mesmo a classe estando presente no DOM. Correção de raiz exige converter as variáveis de `globals.css` de hex para canais RGB/HSL espaçados e ajustar `tailwind.config.js` pro padrão `rgb(var(--token) / <alpha-value>)`, revalidando contraste depois — não priorizado ainda.
