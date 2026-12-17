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

## Next

- [ ] **RT-012** Adicionar lembretes locais opcionais via Web Notification API (quando o app estiver aberto) para avisar o início do próximo bloco sem depender exclusivamente do Google Agenda.
- [ ] **RT-013** Permitir múltiplos perfis de rotina (ex.: "Semana normal", "Semana de entrevistas", "Feriado") alternáveis em um toque na aba Rotina.
- [ ] **RT-014** Criar folha de estilo `@media print` dedicada para exportar/imprimir relatório mensal consolidado (rotina, candidaturas, Uber e estudo) em PDF direto do navegador.
- [ ] **RT-015** Adicionar suíte E2E opcional com Playwright (`microsoft/playwright`) para validar fluxos interativos em viewport mobile (`390x844`) e desktop (`1280x800`) no CI.
