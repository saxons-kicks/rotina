# Rotina

App offline (PWA) de rotina e disciplina para a fase de recomeço: blocos do dia, candidaturas,
ganhos do Uber, trilha de estudo QA → Dev, diário de humor e backup.

Não depende de servidor nem de IA: é HTML/CSS/JS puro e os dados ficam no aparelho (localStorage).

## Abas
- **Hoje**: blocos do dia (toque para marcar), % cumprido, sequência 🔥, humor, botão *Dia difícil?*
  (deixa só o essencial).
- **Rotina**: editar blocos por dia da semana e exportar `.ics` para o Google Agenda (lembretes).
- **Vagas**: registrar candidaturas e o status de cada uma.
- **Uber**: ganho bruto, gastos, horas e km, com líquido/hora e meta semanal calculada a partir das contas do mês.
- **Estudo**: sessões de estudo e trilha QA → SDET → Dev.
- **Eu**: diário, metas, backup/restauração.

## Rodar no PC
```powershell
python -m http.server 8765 --directory C:\projetos\rotina
```
Abra http://localhost:8765

## Testes automatizados
```powershell
npm test
```
Roda a suíte sem dependências (`node --test`) cobrindo regras do PWA, segurança, contraste WCAG nos temas claro/escuro, privacidade e lógica do robô de vagas.

## Backlog e continuidade
- `docs/ROADMAP.md`: backlog priorizado e entregas concluídas, integrado ao Forge Workbench.

## Colocar no celular (GitHub Pages, grátis)
1. Crie um repositório público `rotina` no GitHub e envie estes arquivos.
2. Settings → Pages → Branch `main` / root → Save.
3. Abra `https://SEU-USUARIO.github.io/rotina/` no Chrome do celular → menu ⋮ → **Instalar app**.
Depois de aberto uma vez, funciona sem internet.

## Atualizar o app
Edite os arquivos, troque `VERSION` em `sw.js` (ex.: `rotina-v2`) e envie de novo.

## Robô de vagas
`.github/workflows/vagas.yml` roda `scripts/vagas.mjs` às 10h (só coleta) e às 18h (coleta + resumo por e-mail), horário do Ceará.
Ele busca vagas remotas de QA na Gupy, InHire (~480 empresas; lista de empresas vinda do projeto vonrondow/busca-vagas-gupy-inhire), Himalayas, Remotive, Jobicy e qa-brasil/vagas, salva em
`vagas.json` (lido pela aba **Vagas** do app) e às 18h abre uma **issue** com as vagas do dia ordenadas por compatibilidade com o perfil (o GitHub manda por e-mail). Os pontos de cada habilidade ficam em SKILLS no script.

- Rodar na hora: GitHub → aba **Actions** → *Robô de vagas* → **Run workflow**.
- Mudar palavras-chave ou filtros: edite o bloco CONFIGURAÇÃO no topo de `scripts/vagas.mjs`.
- O GitHub pausa agendamentos após 60 dias sem atividade no repositório; se acontecer, clique em *Enable workflow* na aba Actions.

## Backup
Os dados ficam só no aparelho. Na aba **Eu → Exportar backup** toda semana; guarde o `.json` no Drive/e-mail.

## Para IAs e para o futuro
- `AGENTS.md` / `GEMINI.md`: instruções para agentes de IA trabalharem neste projeto.
- Contexto pessoal, currículos e backlog de melhorias: repositório privado `saxons-kicks/carreira` (`CONTEXTO.md`).
