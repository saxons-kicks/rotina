# Roadmap e Backlog — Rotina

Este documento concentra as correções concluídas e o backlog priorizado do **Rotina**, integrado ao **Forge Workbench** (`forge-workbench resume`, `forge-workbench handoff plan` e `forge-workbench validate`).

> **Princípios inegociáveis:** HTML/CSS/JS puro (sem build, sem dependências externas), 100% offline-first (`localStorage`), repositório público sem dados pessoais e sem automação de envio/login em plataformas de vagas.

## Concluído

### Fase 1 — Auditoria e correções de bugs (P0–P2)
- [x] **RT-001** Corrigir parsing monetário pt-BR (`num()`), limpeza/formatação de pretensão CLT/PJ, preservação de `C#` e placeholders seguros em `buildMail()`, sanitização de protocolo de URLs (`safeUrl`), migrações unificadas em `normalizeState()`, `save()` com `try/catch`, fallback de categoria em `views.rotina()`, re-render ao mudar status de candidatura, confirmação ao excluir estudo, blocos que cruzam meia-noite, `.ics` com UID estável, `sw.js` com chaves normalizadas e `scripts/vagas.mjs` com timeout, entidades HTML e deduplicação preservando IDs de query string.

### Fase 2 — Expansão guiada pelo Forge Workbench (catálogo público e skills)
- [x] **RT-002** Integrar `package.json` sem dependências (`npm test`), workflow de CI (`.github/workflows/ci.yml`) com testes automatizados, checagem de sintaxe e auditoria de privacidade do repositório público.
- [x] **RT-003** Implementar tema Claro / Escuro / Sistema com `meta[name="theme-color"]` dinâmico e contraste WCAG AA (>= 4.5:1) verificado nos dois temas (inspiração: `AChecker`, `ASES`, `flawless-ui-ux`).
- [x] **RT-004** Substituir alertas intrusivos por toasts não-bloqueantes (`aria-live="polite"`) com ação **Desfazer (Undo)** para triagem de vagas e exclusões rápidas (inspiração: `elie222/inbox-zero`, `emilkowalski/skills`).
- [x] **RT-005** Reforçar acessibilidade mobile/teclado: link "Pular para o conteúdo", `prefers-reduced-motion`, navegação completa por teclado e alvos de toque confortáveis.
- [x] **RT-006** Expandir aba **Vagas**: busca textual, filtros por compatibilidade e fonte no feed, botão "Ver todas" (hoje há 56+ vagas), restauração de vagas ignoradas, atalho direto para montar e-mail quando `applyEmail` existe, filtros de status em Minhas Candidaturas, edição de candidaturas e exportação CSV.
- [x] **RT-007** Expandir aba **Uber**: edição de registros existentes, gráfico de barras SVG puro dos últimos 7 dias (líquido vs meta diária), médias líquidas do mês (R$/h e R$/km) e exportação CSV segura para Excel/Sheets (inspiração: `appsmithorg/appsmith`, `ConvertCSV`).
- [x] **RT-008** Expandir aba **Estudo**: timer offline (Pomodoro 25/45/60 min ou cronômetro livre baseado em timestamps), barras de progresso por trilha (`[QA]`, `[Dev]`, `[IA]`, `[PROJETO]`, `[Inglês]`) e edição de sessões registradas.
- [x] **RT-009** Adicionar mapa visual de consistência dos últimos 14 dias na aba **Hoje** e resumo prévio de contagem ao restaurar backup na aba **Eu** (inspiração: `laurent22/joplin`).
- [x] **RT-010** Refinar robô de vagas (`scripts/vagas.mjs`): eliminar falso positivo do verbo `"ia"` na detecção de `IA / LLM`, ampliar cobertura de `remotive` (`category=qa` e `Remote` isolado) e adicionar relatório de saúde das fontes no resumo diário.
- [x] **RT-011** Suíte de testes abrangente (`tests/rotina.test.mjs`) cobrindo lógica pura, segurança/CSV, contraste WCAG nos dois temas, privacidade do repositório e renderização DOM das 6 abas.

### Fase 3 — Perfis, lembretes, relatório PDF, funil e robustez (`rotina-v10`)
- [x] **RT-012** Lembretes locais opcionais via Web Notification API + bip suave via Web Audio API (opt-in, sem dependências) para início de blocos da rotina e conclusão do Timer de Estudo (inspiração: `PeonPing/peon-ping`).
- [x] **RT-013** Múltiplos perfis de rotina na aba **Rotina** (`Padrão`, `Foco em Entrevistas`, `Feriado / Folga` + criar/duplicar/excluir perfis personalizados) alternáveis em um toque mantendo compatibilidade com `S.blocks` e `.ics`.
- [x] **RT-014** Relatório mensal consolidado imprimível em PDF (`@media print`) na aba **Eu**, reunindo rotina, funil de candidaturas, Uber (bruto/gastos/líquido/h/km) e estudo (inspiração: `Stirling-Tools/Stirling-PDF`, `storytold/pdfcraft`).
- [x] **RT-016** Corrigir bugs de borda descobertos na revisão: destaque indevido de blocos noturnos antes do horário (`isBlockNow`), loop ao retomar Pomodoro já concluído, sanitização item-a-item de `jobs`/`uber`/`study`/`roadmap` + datas inválidas em `normalizeState()`/`parseKey()`, e ocultação automática da vaga do feed após `mailopen`.
- [x] **RT-017** Funil visual de candidaturas (pipeline por status + taxa de resposta + filtro por clique) na aba **Vagas** (inspiração: `BloopAI/vibe-kanban`).
- [x] **RT-018** Filtros por status (`Todos`, `Pendentes`, `Concluídos`) e por trilha (`[QA]`, `[Dev]`, `[IA]`, `[Projetos]`, `[Inglês]`) na aba **Estudo** (inspiração: `jwasham/coding-interview-university`).
- [x] **RT-019** Indicador de status `Offline` no topo (`online`/`offline`) e atalhos de teclado globais (`1`–`6` para abas, `/` para focar busca em Vagas).
- [x] **RT-020** Deduplicação secundária por `(título + empresa)` normalizados em `scripts/vagas.mjs` (mantendo a entrada mais completa entre fontes) + bloco `stats` no `vagas.json`.
- [x] **RT-021** Expansão da suíte de testes (`tests/rotina.test.mjs`) com 26 testes cobrindo regressões da Fase 3, oracle de contraste WCAG AA (claro/escuro), privacidade, simulação DOM das 6 abas e smoke test HTTP local.

### Fase 4 — Flashcards de entrevista, analytics 6 meses, perfis portáteis e auditoria estática (`rotina-v11`)
- [x] **RT-022** Exportar e importar perfis de rotina isolados (`.json` leve, sem dados pessoais) + detector automático de sobreposição de horários (`findBlockOverlaps()`) na aba **Rotina** (inspiração: `JSON Formatter`).
- [x] **RT-023** Comparativo mês a mês (últimos 6 meses) na aba **Uber** com alternância `7 dias` / `6 meses` em gráfico SVG puro (líquido mensal vs contas do mês + média R$/h) (inspiração: `metabase/metabase`, `grafana/grafana`, `plausible/analytics`).
- [x] **RT-024** Modo **Revisão de Entrevista** na aba **Estudo**: 18 flashcards offline de QA/SDET/C#/Playwright/API/SQL/IA com filtro por tema, resposta-guia expansível, anotações pessoais STAR salvas no aparelho, status de domínio e adição de perguntas próprias (inspiração: `jwasham/coding-interview-university`, `donnemartin/system-design-primer`, `bregman-arie/devops-exercises`).
- [x] **RT-025** Correções e robustez: impedir domínios de webmail (`gmail`, `outlook`, `hotmail`, `yahoo`, `icloud`, etc.) como nome da empresa em `buildMail()`, `streak(refDate)` determinístico, proteção contra duplicação acidental ao clicar `Me candidatei`, extração de empresa em títulos do `qa-brasil` (`@ Empresa` / `| Empresa`), `EMAIL_IGNORE` reforçado e resumo de fontes (`feed.stats`) na aba **Vagas**.
- [x] **RT-026** Suíte de testes expandida (`tests/rotina.test.mjs`) com regressões da Fase 4 e checagem de auditoria estática de segurança (`eval`, `new Function`, protocolos inseguros, privacidade) (inspiração: `analysis-tools-dev/static-analysis`).

### Fase 5 — Ritmo diário do Uber, diário Markdown, atalhos/ajuda, networking manual e diagnóstico (`rotina-v12`)
- [x] **RT-027** Calculadora dinâmica de ritmo diário na aba **Uber** (`uberGoalPace()` + `bestUberDayOfWeek()`): quanto falta na semana e no mês dividido pelos dias restantes + destaque do melhor dia da semana pelo histórico líquido (inspiração: `OpenBB`, `metabase/metabase`).
- [x] **RT-028** Exportação do diário (humor, vitórias e gratidão) em **Markdown (`.md`)** na aba **Eu** para arquivamento pessoal fora do navegador (inspiração: `laurent22/joplin`).
- [x] **RT-029** Modal acessível de atalhos de teclado (`?` para abrir/fechar, `Escape` para fechar modal ou cancelar qualquer formulário em edição, `t` para alternar tema) (inspiração: `excalidraw/excalidraw`, `flawless-ui-ux`).
- [x] **RT-030** Painel de **Diagnóstico local** na aba **Eu** (`storageDiagnostics()`): uso aproximado do `localStorage` em KB, contagem de registros e limpeza isolada do cache do feed sem afetar dados pessoais.
- [x] **RT-031** Cartão recolhível de **mensagens manuais de networking para LinkedIn** na aba **Vagas** (pedido de indicação, abordagem de recrutador e agradecimento pós-entrevista — 100% copia-e-cola, zero envio automático; inspiração: `sergebulaev/linkedin-skills`).
- [x] **RT-032** Corrigir bugs encontrados na Fase 5 (`BUG-15`: sobreposições aninhadas em `findBlockOverlaps()`; `BUG-16`: `feedmail` preservando `j.company` quando o e-mail é webmail) + expandir suíte de testes (`tests/rotina.test.mjs`) e subir Service Worker para `rotina-v12`.

### Fase 6 — Quiz de revisão rápida, filtro por categoria em Hoje, comparativo 4 semanas e instalação PWA (`rotina-v13`)
- [x] **RT-033** Modo **Revisão Rápida (5 perguntas)** nos flashcards de entrevista com priorização das não dominadas, placar final e 4 novos flashcards de Segurança QA / OWASP (total: 22 flashcards offline; inspiração: `microsoft/Security-101`, `zaproxy/zaproxy`).
- [x] **RT-034** Filtro rápido por categoria na aba **Hoje** (`Todos` ou categoria específica) preservando o cálculo real de `% do dia cumprido` e `streak()`.
- [x] **RT-035** Comparativo das **últimas 4 semanas** (`last4WeeksSummary()` + deltas semana a semana) disponível na Revisão da Semana de domingo (aba **Hoje**) e no histórico recolhível da aba **Eu**.
- [x] **RT-036** Prompt nativo **"📲 Instalar app"** via `beforeinstallprompt`, correção de validação/normalização de horários `HH:MM` em `sanitizeBlocks()`/`exportICSContent()` (`BUG-17`), trim de `mailDraft.to` em `mailopen` (`BUG-18`), expansão de testes e Service Worker `rotina-v13`.

### Fase 7 — Duplicar bloco, próximo bloco ao vivo, tags nas candidaturas e correções de QA (`rotina-v14`)
- [x] **RT-037** Duplicação rápida de bloco na aba **Rotina** (`duplicateBlock()` + botão `Duplicar` no editor de bloco para criar variações sem redigitar título e dias).
- [x] **RT-038** Cartão compacto de **bloco atual / próximo bloco** com contagem regressiva (`currentAndNextBlock()` + formatação `em X min` / `termina em X min`) na aba **Hoje**, respeitando modo dia difícil e atualizado ao vivo pelo `tick()`.
- [x] **RT-039** **Tags livres nas candidaturas** (`parseJobTags()`, chips de filtro clicáveis em **Vagas → Minhas candidaturas**, extração automática de `#tags` nas anotações e coluna `Tags` no CSV; inspiração: `makeplane/plane`, `opf/openproject`, `BloopAI/vibe-kanban`).
- [x] **RT-040** Corrigir `BUG-19` (`CATS[ck].n` nos chips de categoria da aba **Hoje**) e `BUG-20` (rejeitar campos obrigatórios preenchidos apenas com espaços em bloco/vaga/estudo/trilha), expandir testes automatizados e subir Service Worker para `rotina-v14`.
- [x] **RT-044** Corrigir `BUG-21` no botão **🔄 Atualizar vagas** (`loadFeed()`/`feedreload`): consultar todas as URLs em paralelo com timeout, escolher sempre o `vagas.json` mais recente via `pickNewestFeed()` (protegendo contra cache de CDN), exibir estado de carregamento (`⏳`), toast honesto (novas vagas vs já na última coleta vs offline) e link direto para executar o robô manualmente no GitHub Actions (`rotina-v15`).

### Fase 8 — Foco integrado ao bloco, 6 meses de estudo em SVG, checklist pré-entrevista e robustez (`rotina-v16`)
- [x] **RT-041** Atalho **"⏱️ Focar neste bloco"** na aba **Hoje** para iniciar o Timer de Estudo já calibrado com os minutos restantes do bloco ativo e abrir a aba **Estudo**.
- [x] **RT-042** Gráfico SVG comparativo dos **últimos 6 meses de estudo** (`studyLast6Months()` + `renderStudyMonthlySVG()`, minutos realizados vs meta mensal proporcional) na aba **Estudo** (inspiração: `plausible/analytics`, `arp242/goatcounter`, `apache/superset`).
- [x] **RT-043** **Checklist recolhível de pré-entrevista** (7 itens: áudio, câmera, link, CV/GitHub, casos STAR, perguntas para o time e foco) com persistência local e botão de reset na aba **Estudo → Revisão de Entrevista** (inspiração: `jwasham/coding-interview-university`, `donnemartin/system-design-primer`).
- [x] **RT-045** Corrigir `BUG-22` (`clearfeedcache` com feedback honesto offline + `isLocationOk()` na fonte `jobicy` em `scripts/vagas.mjs`) e `BUG-23` (`streak(refDate, state)` e `monthReport()` puros sem mutar `S` global), herdar tags iniciais de `skills` no `feedapply`, expandir testes e subir Service Worker para `rotina-v16`.

### Fase 9 — Folga que protege streak, CSV de estudo, pitch de 1 min e correções (`rotina-v17`)
- [x] **RT-046** **Dias de folga / férias planejados** (`S.restDays` + botão `🏖️ Folga` na aba **Hoje**): protege `streak()` sem inflar contagem, destaca o dia no heatmap de 14 dias (`.heat-cell.rest`) e silencia notificações/média semanal nesse dia.
- [x] **RT-047** Exportação do histórico de sessões de estudo em **CSV** (`buildStudyCSV()`, `rotina-estudo-AAAA-MM-DD.csv`) com BOM UTF-8, separador pt-BR e proteção contra formula injection na aba **Estudo** (inspiração: `coffeefuelbump/csv-data-summarizer-claude-skill`).
- [x] **RT-048** Cartão editável **"🎙️ Pitch pessoal (1 min sobre mim)"** salvo localmente (`S.pitch`) com contador de palavras, estimativa de tempo de fala (`estimateSpeechSec()`, 130 ppm) e botão copiar na aba **Estudo → Revisão de Entrevista** (inspiração: `jwasham/coding-interview-university`, `donnemartin/system-design-primer`).
- [x] **RT-049** Corrigir `BUG-24` (`views.estudo()` sem `/ 1 min` quando `studyWeekMin === 0` + `consistencyLast14(refDate, state)` puro) e `BUG-25` (`dueBlockNotifications()` e `weekSummaryFor()` respeitando `restDays`), expandir testes e subir Service Worker para `rotina-v17`.

### Fase 10 — Resumo semanal compartilhável, conversão por tag, restauração seletiva e polish (`rotina-v18`)
- [x] **RT-050** **Resumo semanal pronto para compartilhar** (`formatWeeklyShareText()`, cópia manual em um clique na Revisão da Semana de domingo em **Hoje** e no histórico de 4 semanas na aba **Eu**; inspiração: `pionxzh/chatgpt-exporter`).
- [x] **RT-051** **Estatísticas de conversão por tag de candidatura** (`tagConversionStats()`: total, taxa de retorno e entrevistas por `#tag`, clicáveis para filtrar em **Vagas**; inspiração: `plausible/analytics`, `arp242/goatcounter`).
- [x] **RT-052** **Restauração seletiva de backup** (`mergeBackupSections()` + painel de pré-visualização inline na aba **Eu** permitindo escolher quais módulos restaurar: Rotina, Vagas, Uber, Estudo, Diário/Metas; inspiração: `immich-app/immich`).
- [x] **RT-053** Corrigir `BUG-26` (limpar estados efêmeros de edição/quiz ao restaurar backup) e `BUG-27` (exibir delta de Uber líquido na Revisão da Semana de domingo), expandir testes e subir Service Worker para `rotina-v18`.

## Next

- [ ] **RT-015** Adicionar suíte E2E opcional com Playwright (`microsoft/playwright`) para validar fluxos interativos em viewport mobile (`390x844`) e desktop (`1280x800`) no CI.
- [ ] **RT-054** Campo opcional de nota por dia no histórico do Uber (ex.: "chuva", "feriado", "manutenção") exibido no histórico e exportado no CSV.
- [ ] **RT-055** Visualização de progresso semanal de candidaturas em barra na aba **Vagas** com meta semanal configurável.
- [ ] **RT-056** Modo compacto na aba **Hoje** para focar apenas nos blocos e progresso do dia.
