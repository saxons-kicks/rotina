'use strict';
/* Rotina — PWA offline. Todos os dados ficam no aparelho (localStorage). */

const KEY = 'rotina.v1';
const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const CATS = {
  deus:      { n: 'Deus',      i: '🙏', c: '#a78bfa' },
  uber:      { n: 'Uber',      i: '🚗', c: '#fbbf24' },
  vagas:     { n: 'Vagas',     i: '📨', c: '#34d399' },
  estudo:    { n: 'Estudo',    i: '📚', c: '#22d3ee' },
  exercicio: { n: 'Exercício', i: '🏃', c: '#f87171' },
  esposa:    { n: 'Esposa',    i: '❤️', c: '#f472b6' },
  filha:     { n: 'Filha',     i: '🧸', c: '#fb923c' },
  familia:   { n: 'Família',   i: '🏠', c: '#facc15' },
  lazer:     { n: 'Videogame', i: '🎮', c: '#818cf8' },
  descanso:  { n: 'Descanso',  i: '😴', c: '#94a3b8' },
};
// No "modo dia difícil" só ficam estes (o mínimo para não afundar).
const ESSENTIAL = ['deus', 'uber', 'esposa', 'filha', 'familia', 'descanso'];
const JOB_STATUS = ['Enviado', 'Em análise', 'Entrevista', 'Teste técnico', 'Proposta', 'Recusado', 'Sem resposta'];
const MOODS = ['😞', '😕', '😐', '🙂', '😄'];
const PHRASES = [
  'Um dia de cada vez. Hoje só precisa ser feito, não perfeito.',
  'Demissão é um acontecimento, não a sua identidade.',
  'Cada currículo enviado é uma semente plantada.',
  'Sua filha não precisa de um pai perfeito. Precisa de um pai presente.',
  'Descansar também faz parte do plano.',
  'Você já atravessou fases difíceis antes. Esta também passa.',
  'Pequenas vitórias contam. Marque cada uma.',
  'Pedir ajuda é sinal de força, não de fraqueza.',
  'Disciplina é lembrar do que você quer quando a vontade some.',
  'O que depende de você hoje? Faça só isso.',
  'Constância vence intensidade.',
  'Você não está atrasado. Está recomeçando.',
];
const READINGS = ['Salmo 23', 'Salmo 46', 'Isaías 41:10', 'Filipenses 4:4-9', 'Mateus 6:25-34', 'Salmo 34',
  'Lamentações 3:21-26', '1 Pedro 5:6-7', 'Josué 1:9', 'Salmo 121', 'Romanos 8:28-39', 'Provérbios 3:5-6',
  'Salmo 37:1-7', '2 Coríntios 4:16-18', 'Salmo 42', 'Isaías 40:28-31', 'Mateus 11:28-30', 'Salmo 91'];

// Trilha v2: Quality Engineer que programa (C#/.NET com Balta) e usa IA — sem largar QA.
const ROADMAP_VERSION = 2;
const DEFAULT_ROADMAP = [
  '[QA] Revisar fundamentos ISTQB CTFL: técnicas de teste (partição, valor-limite, tabela de decisão, transição de estados)',
  '[QA] APIs a fundo: REST, GraphQL, códigos HTTP, autenticação, testes de contrato (Pact), Postman/Newman',
  '[Dev] C# e orientação a objetos — Balta (fundamentos)',
  '[Dev] Git e GitHub no dia a dia: perfil, README e commits frequentes',
  '[QA+Dev] Playwright com C#: testes E2E de um site real + GitHub Actions',
  '[PROJETO 1] Suíte de automação Playwright C# pública no GitHub, com README e relatório',
  '[Dev] ASP.NET Core: construir uma API REST — Balta',
  '[QA+Dev] Testar a própria API: xUnit, testes de integração e SQL Server',
  '[PROJETO 2] API .NET com testes automatizados rodando no pipeline',
  '[QA] Performance com k6 ou JMeter na sua API',
  '[QA] Segurança e acessibilidade básicas: OWASP Top 10 / API Security e WCAG',
  '[IA] Desenvolvimento assistido por IA (Copilot, Kiro, Claude): revisar e testar o código gerado',
  '[IA] Testar sistemas com IA: evals de LLM (promptfoo ou DeepEval), alucinação, regressão de prompts',
  '[PROJETO 3] Suíte de evals para um chatbot/feature com LLM, publicada no GitHub',
  '[QA] Shift-left e release seguro: critérios de aceite, métricas (bugs escapados, DORA), feature flags, canary',
  '[Inglês] 20 min por dia — vagas remotas de fora pagam em dólar/euro',
];
const DEFAULT_EMAIL = `Olá{saudacao}, tudo bem?

Vi a vaga de {vaga} e gostaria de me candidatar. Segue meu currículo em anexo.

Sou Analista de QA com mais de 4 anos de experiência em aplicações web, mobile e APIs REST. No meu último trabalho, no IAtec (plataforma de seguros da Igreja Adventista em 8 países da América do Sul), participava das plannings e reviews mapeando riscos e cenários críticos, planejava e executava testes funcionais, exploratórios e de regressão, automatizava com C# + Selenium integrado aos pipelines do Azure DevOps e validava dados direto no SQL Server. Também criei, com apoio de IA, ferramentas adotadas pelo time: uma extensão que deixou a daily mais objetiva e um script que reduziu a configuração do ambiente local de horas para minutos.

Antes disso, pela GFT, atuei em projetos da Serasa Experian, Banco BV e Supergasbras, com automação em Cypress, testes de API com Postman e testes de performance com JMeter.

{pretensao}Disponibilidade imediata.

Obrigado pela atenção!

Mateus Meneses{telefone}
linkedin.com/in/mateus-meneses-236355231
github.com/saxons-kicks`;
const DEFAULT_INTERVIEW_QA = [
  { id: 'iq1', topic: 'QA', q: 'Diferença entre partição de equivalência e análise de valor-limite?', a: 'Partição divide entradas em classes equivalentes para testar 1 representante por classe; valor-limite foca nas fronteiras (mínimo, mínimo-1, máximo, máximo+1), onde mais ocorrem erros off-by-one.' },
  { id: 'iq2', topic: 'QA', q: 'Como priorizar testes de regressão com prazo curto para release?', a: 'Análise baseada em risco: impacto no negócio × probabilidade de falha, fluxos críticos de receita/login/pagamento, áreas alteradas no diff e histórico de bugs em produção.' },
  { id: 'iq3', topic: 'QA', q: 'Como você escreve um bom relatório de bug?', a: 'Título objetivo, ambiente/build, pré-condições, passos mínimos reprodutíveis, resultado atual vs esperado, evidências (logs, HAR, vídeo/screenshot) e severidade/impacto.' },
  { id: 'iq4', topic: 'QA', q: 'O que é shift-left testing na prática?', a: 'Atuar desde o refinamento e planning: revisar critérios de aceite, levantar cenários de borda antes do código, parear com devs em testes de unidade/contrato e rodar testes no PR.' },
  { id: 'iq5', topic: 'Automação', q: 'Como evitar testes E2E flaky no Playwright ou Selenium?', a: 'Usar seletores semânticos (getByRole/data-testid), auto-wait/esperas explícitas (nunca sleep fixo), isolamento de dados por teste, controle de rede/relógio e retries apenas com trace/diagnóstico.' },
  { id: 'iq6', topic: 'Automação', q: 'Quando vale automatizar E2E vs teste de API vs teste unitário?', a: 'Pirâmide/troféu: regras puras em unitário (rápido e barato), contratos/regras de negócio em API/integração, e apenas jornadas críticas de ponta a ponta em E2E.' },
  { id: 'iq7', topic: 'Automação', q: 'Page Object Model (POM) vs Fixtures/App Actions: prós e contras?', a: 'POM encapsula locators e ações de tela reduzindo duplicação; combinado com fixtures (Playwright) e setup via API evita acoplamento exagerado e acelera a preparação do estado.' },
  { id: 'iq8', topic: 'Automação', q: 'Como estruturar uma suíte de automação para rodar rápido no CI?', a: 'Paralelismo com workers isolados, sharding, autenticação reutilizada via storageState, massa de dados criada via API, e separação de smoke tests (todo PR) vs regressão completa (nightly).' },
  { id: 'iq9', topic: 'C#/.NET', q: 'Diferença entre IEnumerable, IQueryable e List em C#?', a: 'IEnumerable itera em memória (execução adiada); IQueryable constrói árvore de expressão traduzida para SQL no banco; List materializa todos os itens em memória imediatamente.' },
  { id: 'iq10', topic: 'C#/.NET', q: 'Como funciona async/await em C# e por que evitar .Result/.Wait()?', a: 'async/await libera a thread enquanto aguarda I/O (HTTP, banco, Playwright); bloquear com .Result/.Wait() pode causar deadlock em contextos com SynchronizationContext e esgotar o thread pool.' },
  { id: 'iq11', topic: 'C#/.NET', q: 'Como testar uma API ASP.NET Core de forma integrada com xUnit?', a: 'Usando WebApplicationFactory<Program> para subir o pipeline HTTP em memória, HttpClient para requisições reais e banco isolado (container/Testcontainers ou transações revertidas).' },
  { id: 'iq12', topic: 'API & SQL', q: 'Diferença entre HTTP 400, 401, 403, 404, 409 e 422?', a: '400 sintaxe/payload malformado; 401 não autenticado; 403 autenticado mas sem permissão; 404 recurso inexistente; 409 conflito de estado/duplicidade; 422 payload válido sintaticamente mas falha regra de validação.' },
  { id: 'iq13', topic: 'API & SQL', q: 'O que é idempotência em APIs REST e como testar?', a: 'Repetir a mesma requisição (GET, PUT, DELETE ou POST com Idempotency-Key) produz o mesmo estado final sem efeitos duplicados (ex.: não cobrar duas vezes).' },
  { id: 'iq14', topic: 'API & SQL', q: 'Como validar integridade de dados no SQL Server após um fluxo web/API?', a: 'Conferir chaves estrangeiras, registros órfãos, tipos/precisão decimal (dinheiro), timezone UTC, soft delete e queries com JOIN/GROUP BY/HAVING comparando com o retorno da API.' },
  { id: 'iq15', topic: 'API & SQL', q: 'O que são testes de contrato (ex.: Pact) e quando ajudam?', a: 'Validam que o formato esperado pelo consumidor bate com o que o provedor entrega sem precisar subir todo o ambiente integrado, pegando quebras de schema ainda no CI.' },
  { id: 'iq16', topic: 'IA & CI/CD', q: 'Como testar uma feature que usa LLM (evals)?', a: 'Criar dataset de casos reais + bordas (alucinação, prompt injection, formato JSON), usar métricas determinísticas (schema/regex) + juiz/rubrica calibrada e rodar regressão a cada mudança de prompt ou modelo.' },
  { id: 'iq17', topic: 'IA & CI/CD', q: 'Quais métricas de qualidade realmente importam (DORA e bugs escapados)?', a: 'Frequência de deploy, lead time, taxa de falha de mudança (CFR), MTTR e taxa de bugs escapados em produção — sempre para melhorar o processo, nunca para punir pessoas.' },
  { id: 'iq18', topic: 'IA & CI/CD', q: 'Como você usa IA no dia a dia de QA sem abrir mão de rigor?', a: 'Acelerar geração de massa, revisão de critérios de aceite e rascunhos de automação/scripts, mas sempre revisando código, rodando oráculos determinísticos e verificando comportamento real.' },
  { id: 'iq19', topic: 'Segurança', q: 'Como testar vulnerabilidades BOLA/IDOR em APIs REST (OWASP API1)?', a: 'Autenticar com dois usuários/perfis distintos e tentar ler, alterar ou excluir recursos do usuário B usando o token do usuário A (trocando IDs na rota, query ou body), validando retorno 403/404 sem vazamento.' },
  { id: 'iq20', topic: 'Segurança', q: 'Quais cuidados testar para evitar XSS e links maliciosos (javascript:) no front-end?', a: 'Enviar payloads HTML/script em campos de texto e URLs com javascript:/data:, confirmar escape de saída (textContent/entidades HTML), validação estrita de protocolo (http/https/mailto) e cabeçalhos CSP.' },
  { id: 'iq21', topic: 'Segurança', q: 'Como testar SQL Injection e validar uso de queries parametrizadas?', a: 'Testar caracteres especiais, aspas e payloads clássicos em filtros, ordenação e busca; confirmar ausência de erro SQL exposto, uso de parâmetros/ORM seguro e menor privilégio na conexão do banco.' },
  { id: 'iq22', topic: 'Segurança', q: 'O que validar em autenticação JWT, expiração de sessão e políticas CORS?', a: 'Verificar assinatura válida (rejeitar alg=none ou token adulterado), expiração (exp), revogação/logout, escopos/roles no backend (nunca só na UI) e CORS restrito às origens autorizadas sem wildcard com credenciais.' },
];
const WEBMAIL_DOMAINS = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|uol|bol|terra|ig|globo|globomail|proton|protonmail|zoho|aol|gmx|mail)$/i;
const NETWORKING_TEMPLATES = [
  {
    id: 'net1',
    title: 'Pedido de indicação (ex-colega / contato)',
    text: 'Olá [Nome], tudo bem? Vi que está aberta a vaga de [Vaga] aí na [Empresa] e bate muito com minha experiência de +4 anos em QA (web, mobile, APIs REST, C#/Selenium, Cypress e SQL). Você consegue me indicar internamente ou me dizer quem está conduzindo o processo? Se puder, te mando meu CV agora. Muito obrigado!',
  },
  {
    id: 'net2',
    title: 'Abordagem de recrutador após candidatura',
    text: 'Olá [Nome], tudo bem? Acabei de me candidatar para a vaga de [Vaga] na [Empresa]. Tenho +4 anos em QA com automação (C#/Selenium, Cypress), testes de API (Postman/Rest Assured), SQL Server e CI/CD no Azure DevOps, com disponibilidade imediata. Fico à disposição para conversarmos!',
  },
  {
    id: 'net3',
    title: 'Agradecimento pós-entrevista',
    text: 'Olá [Nome], muito obrigado pela conversa de hoje sobre a vaga de [Vaga] na [Empresa]! Gostei bastante dos desafios de qualidade do time e saí ainda mais animado com a oportunidade de contribuir. Qualquer dúvida ou etapa adicional, conte comigo!',
  },
];
const PRE_INTERVIEW_CHECKLIST = [
  { id: 'pi1', text: 'Testar microfone, fone e conexão de internet' },
  { id: 'pi2', text: 'Conferir câmera, iluminação e fundo neutro' },
  { id: 'pi3', text: 'Abrir o link da chamada 5 min antes' },
  { id: 'pi4', text: 'Deixar CV, GitHub/portfólio e descrição da vaga abertos' },
  { id: 'pi5', text: 'Escolher 2 casos STAR reais (bug crítico, automação/CI ou API)' },
  { id: 'pi6', text: 'Separar 3 perguntas para o time (processo de QA, stack, desafios)' },
  { id: 'pi7', text: 'Água por perto e celular no silencioso' },
];

const EMAIL_VERSION = 2; // suba quando mudar o DEFAULT_EMAIL (troca o modelo salvo se ele não foi personalizado)

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isValidDateKey = k => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ''));
const parseKey = k => {
  if (!isValidDateKey(k)) return new Date(NaN);
  const [y, m, d] = String(k).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const normalizeTime = t => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? '').trim());
  if (!m) return '';
  const h = Number(m[1]), min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return '';
  return `${pad(h)}:${pad(min)}`;
};
const isValidTime = t => Boolean(normalizeTime(t));
const toMin = t => {
  const norm = normalizeTime(t);
  if (!norm) return NaN;
  const [h, m] = norm.split(':').map(Number);
  return h * 60 + m;
};
const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '').trim().replace(/^R\$\s*/i, '').replace(/\s+/g, '');
  if (!s) return 0;
  const hasDot = s.includes('.'), hasComma = s.includes(',');
  if (hasDot && hasComma) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};
const nonNeg = v => Math.max(0, num(v));
const safeUrl = (u, allowMailto = false) => {
  const s = String(u ?? '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    if (allowMailto && parsed.protocol === 'mailto:') return parsed.href;
  } catch { /* inválida */ }
  return '';
};
const normalizeInputUrl = u => {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return safeUrl(s, true);
  if (s.includes('@') && !s.includes('/')) return safeUrl('mailto:' + s, true);
  return safeUrl('https://' + s, false);
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayOfYear = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
const fmtDate = k => isValidDateKey(k) ? parseKey(k).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '—';
const blockDurationMin = (start, end) => {
  const s = toMin(start), e = toMin(end);
  if (!Number.isFinite(s) || !Number.isFinite(e) || s === e) return 0;
  return e > s ? e - s : (1440 - s + e);
};
const isBlockNow = (b, nm) => {
  const s = toMin(b.start), e = toMin(b.end);
  if (s === e) return false;
  return e > s ? (nm >= s && nm < e) : (nm >= s);
};
const isOvernightSpillover = (b, nm) => {
  const s = toMin(b.start), e = toMin(b.end);
  return e < s && nm < e;
};
function weekStart(d = new Date()) { // segunda-feira
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x;
}
const inWeek = (k, ws = weekStart()) => { if (!isValidDateKey(k)) return false; const d = parseKey(k); const e = new Date(ws); e.setDate(e.getDate() + 7); return d >= ws && d < e; };
const inMonth = (k, ref = new Date()) => { if (!isValidDateKey(k)) return false; const d = parseKey(k); return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear(); };

/* ---------- rotina sugerida ---------- */
function defaultBlocks() {
  const W = [1, 2, 3, 4, 5], MQ = [1, 2, 3, 4];
  let i = 0; const b = (start, end, cat, title, days) => ({ id: 'd' + (++i), start, end, cat, title, days });
  return [
    // Segunda a sexta
    b('05:30', '06:00', 'deus', 'Oração e leitura da Bíblia', [0, 1, 2, 3, 4, 5]),
    b('06:00', '09:30', 'uber', 'Uber — pico da manhã', W),
    b('09:30', '10:00', 'familia', 'Café com a família', W),
    b('10:00', '11:30', 'vagas', 'Candidaturas (meta do dia) + LinkedIn', W),
    b('11:30', '12:00', 'exercicio', 'Treino ou caminhada (30 min)', W),
    b('12:00', '13:00', 'familia', 'Almoço em família', W),
    b('13:00', '14:30', 'estudo', 'Estudo focado (celular longe)', W),
    b('14:30', '16:00', 'filha', 'Tempo com a filha + descanso', MQ),
    b('16:00', '20:00', 'uber', 'Uber — pico da tarde', MQ),
    b('20:00', '21:00', 'esposa', 'Tempo com a esposa (sem celular)', MQ),
    b('21:00', '22:00', 'lazer', 'Videogame (sem culpa)', MQ),
    b('22:00', '22:15', 'descanso', 'Planejar amanhã e dormir', [0, 1, 2, 3, 4]),
    // Sexta à tarde: preparação do sábado
    b('14:30', '16:30', 'uber', 'Uber — tarde', [5]),
    b('17:00', '17:30', 'familia', 'Casa pronta para o sábado', [5]),
    b('17:30', '19:00', 'deus', 'Culto familiar — início do sábado', [5]),
    b('19:00', '21:00', 'esposa', 'Noite com esposa e filha', [5]),
    // Sábado
    b('07:00', '07:30', 'deus', 'Oração e leitura', [6]),
    b('08:30', '12:00', 'deus', 'Igreja', [6]),
    b('12:00', '14:00', 'familia', 'Almoço em família', [6]),
    b('14:00', '17:30', 'filha', 'Passeio / descanso com esposa e filha', [6]),
    b('18:30', '23:30', 'uber', 'Uber — noite de sábado (alta demanda)', [6]),
    // Domingo
    b('07:00', '13:00', 'uber', 'Uber — domingo', [0]),
    b('13:00', '14:00', 'familia', 'Almoço em família', [0]),
    b('14:00', '16:00', 'descanso', 'Descanso', [0]),
    b('16:00', '17:00', 'vagas', 'Revisão da semana: vagas, gastos, metas', [0]),
    b('17:00', '20:00', 'uber', 'Uber — fim de tarde', [0]),
    b('20:30', '21:45', 'lazer', 'Videogame', [0]),
  ];
}

function interviewBlocks() {
  const W = [1, 2, 3, 4, 5];
  let i = 0; const b = (start, end, cat, title, days) => ({ id: 'ie' + (++i), start, end, cat, title, days });
  return [
    b('05:30', '06:00', 'deus', 'Oração e leitura da Bíblia', [0, 1, 2, 3, 4, 5]),
    b('06:00', '08:30', 'uber', 'Uber — pico da manhã (reduzido)', W),
    b('08:30', '09:00', 'familia', 'Café com a família', W),
    b('09:00', '11:00', 'vagas', 'Entrevistas, follow-ups e candidaturas prioritárias', W),
    b('11:00', '12:00', 'estudo', 'Simulado técnico (QA, API, SQL, C#, Playwright)', W),
    b('12:00', '13:00', 'familia', 'Almoço em família', W),
    b('13:00', '14:30', 'estudo', 'Revisão de portfólio e teste técnico', W),
    b('14:30', '16:00', 'filha', 'Tempo com a filha + descanso', W),
    b('16:00', '19:30', 'uber', 'Uber — pico da tarde', [1, 2, 3, 4]),
    b('20:00', '21:00', 'esposa', 'Tempo com a esposa (sem celular)', [1, 2, 3, 4]),
    b('21:30', '22:00', 'descanso', 'Preparar entrevistas de amanhã e dormir', [0, 1, 2, 3, 4]),
    b('07:00', '07:30', 'deus', 'Oração e leitura', [6]),
    b('08:30', '12:00', 'deus', 'Igreja', [6]),
    b('12:00', '14:00', 'familia', 'Almoço em família', [6]),
    b('18:30', '23:30', 'uber', 'Uber — noite de sábado', [6]),
    b('07:00', '12:00', 'uber', 'Uber — domingo', [0]),
    b('15:00', '16:30', 'vagas', 'Revisão da semana e agenda de entrevistas', [0]),
  ];
}
function holidayBlocks() {
  const ALL = [0, 1, 2, 3, 4, 5, 6];
  let i = 0; const b = (start, end, cat, title, days) => ({ id: 'fe' + (++i), start, end, cat, title, days });
  return [
    b('07:00', '07:30', 'deus', 'Oração e leitura', ALL),
    b('08:30', '09:30', 'familia', 'Café sem pressa em família', ALL),
    b('10:00', '11:30', 'filha', 'Passeio ou brincadeira com a filha', ALL),
    b('12:00', '14:00', 'familia', 'Almoço em família', ALL),
    b('14:00', '16:00', 'descanso', 'Descanso', ALL),
    b('16:30', '17:30', 'estudo', 'Leitura ou estudo leve (opcional)', ALL),
    b('19:30', '21:00', 'esposa', 'Noite em família', ALL),
    b('21:00', '22:00', 'lazer', 'Videogame / lazer', ALL),
  ];
}
function sanitizeBlocks(list) {
  return (Array.isArray(list) ? list : [])
    .filter(b => b && typeof b === 'object' && isValidTime(b.start) && isValidTime(b.end))
    .map(b => ({
      ...b,
      id: String(b.id || newId()),
      start: normalizeTime(b.start),
      end: normalizeTime(b.end),
      title: String(b.title ?? ''),
      cat: CATS[b.cat] ? b.cat : 'descanso',
      days: [...new Set((Array.isArray(b.days) ? b.days : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))],
    }));
}
function defaultProfiles(baseBlocks = defaultBlocks()) {
  return {
    padrao: { name: 'Padrão', blocks: baseBlocks.map(b => ({ ...b, days: [...b.days] })) },
    entrevistas: { name: 'Foco em Entrevistas', blocks: interviewBlocks() },
    feriado: { name: 'Feriado / Folga', blocks: holidayBlocks() },
  };
}
function switchRoutineProfile(state, profileId) {
  if (!state?.profiles?.[profileId]) return false;
  if (state.activeProfile && state.profiles[state.activeProfile]) {
    state.profiles[state.activeProfile].blocks = sanitizeBlocks(state.blocks);
  }
  state.activeProfile = profileId;
  state.blocks = sanitizeBlocks(state.profiles[profileId].blocks);
  return true;
}
function createRoutineProfile(state, name, cloneCurrent = true) {
  const cleanName = String(name || '').trim().slice(0, 40);
  if (!cleanName) return null;
  const id = 'p_' + newId();
  const src = cloneCurrent ? state.blocks : defaultBlocks();
  state.profiles[id] = { name: cleanName, blocks: sanitizeBlocks(src).map(b => ({ ...b, days: [...b.days] })) };
  switchRoutineProfile(state, id);
  return id;
}
function deleteRoutineProfile(state, profileId) {
  const ids = Object.keys(state?.profiles || {});
  if (ids.length <= 1 || !state.profiles[profileId] || profileId === 'padrao') return false;
  delete state.profiles[profileId];
  if (state.activeProfile === profileId) {
    const nextId = state.profiles.padrao ? 'padrao' : Object.keys(state.profiles)[0];
    state.activeProfile = nextId;
    state.blocks = sanitizeBlocks(state.profiles[nextId].blocks);
  }
  return true;
}
function duplicateBlock(state, blockId) {
  const src = (state?.blocks || []).find(b => b.id === blockId);
  if (!src) return null;
  const copy = {
    ...src,
    id: newId(),
    title: `${src.title} (cópia)`.slice(0, 80),
    days: [...src.days],
  };
  state.blocks.push(copy);
  if (state.activeProfile && state.profiles?.[state.activeProfile]) {
    state.profiles[state.activeProfile].blocks = sanitizeBlocks(state.blocks);
  }
  return copy;
}
function syncActiveProfile() {
  if (!S?.profiles) return;
  if (!S.activeProfile || !S.profiles[S.activeProfile]) S.activeProfile = 'padrao';
  if (S.profiles[S.activeProfile]) S.profiles[S.activeProfile].blocks = sanitizeBlocks(S.blocks);
}

function defaultTimer() {
  return { targetMin: 25, running: false, startedAt: null, elapsedSec: 0 };
}
function defaultState() {
  const blocks = defaultBlocks();
  return {
    v: 1,
    blocks,
    profiles: defaultProfiles(blocks),
    activeProfile: 'padrao',
    checks: {},        // { 'aaaa-mm-dd': { blockId: true } }
    minimal: {},       // { 'aaaa-mm-dd': true }
    restDays: {},      // { 'aaaa-mm-dd': true } — folga planejada que protege streak
    mood: {},          // { 'aaaa-mm-dd': { score: 0-4, win: '', grat: '' } }
    jobs: [],          // { id, date, company, role, link, status, notes }
    uber: [],          // { id, date, hours, gross, costs, km }
    study: [],         // { id, date, minutes, topic }
    roadmap: DEFAULT_ROADMAP.map((t, i) => ({ id: 'r' + i, text: t, done: false })),
    interviewNotes: {}, // { [questionId]: { note: '', mastered: false } }
    customQuestions: [], // { id, topic, q, a }
    preInterview: {},  // { [piId]: true }
    pitch: '',         // apresentação pessoal de 1 minuto (salva só no aparelho)
    settings: { monthlyBills: 0, jobsPerDay: 3, studyWeekMin: 450, threshold: 60, salaryCLT: 0, salaryPJ: 0, phone: '', emailTemplate: DEFAULT_EMAIL, emailV: EMAIL_VERSION, theme: 'system', notifyBlocks: false, soundAlerts: false },
    timer: defaultTimer(),
    roadmapV: ROADMAP_VERSION,
    feedHidden: {},    // vagas do robô já tratadas { id: true }
    lastBackup: null,
  };
}

let S;
function normalizeState(saved) {
  const base = defaultState();
  if (!saved || typeof saved !== 'object') return base;
  const st = Object.assign(base, saved);
  st.settings = Object.assign(defaultState().settings, saved.settings && typeof saved.settings === 'object' ? saved.settings : {});
  if (!['system', 'dark', 'light'].includes(st.settings.theme)) st.settings.theme = 'system';
  st.settings.notifyBlocks = Boolean(st.settings.notifyBlocks);
  st.settings.soundAlerts = Boolean(st.settings.soundAlerts);
  st.timer = Object.assign(defaultTimer(), saved.timer && typeof saved.timer === 'object' ? saved.timer : {});
  st.timer.targetMin = Math.max(0, Math.round(num(st.timer.targetMin)));
  st.timer.elapsedSec = Math.max(0, Math.round(num(st.timer.elapsedSec)));
  st.timer.running = Boolean(st.timer.running && Number.isFinite(st.timer.startedAt));
  if (!st.timer.running) st.timer.startedAt = null;
  st.blocks = Array.isArray(st.blocks) ? sanitizeBlocks(st.blocks) : defaultBlocks();
  const baseProfs = defaultProfiles(st.blocks);
  if (saved.profiles && typeof saved.profiles === 'object' && !Array.isArray(saved.profiles)) {
    const cleanProfs = {};
    for (const [pid, p] of Object.entries(saved.profiles)) {
      if (p && typeof p === 'object' && typeof p.name === 'string') {
        cleanProfs[pid] = { name: p.name.trim() || pid, blocks: sanitizeBlocks(p.blocks) };
      }
    }
    st.profiles = Object.keys(cleanProfs).length ? cleanProfs : baseProfs;
  } else {
    st.profiles = baseProfs;
  }
  if (!st.activeProfile || !st.profiles[st.activeProfile]) {
    st.activeProfile = st.profiles.padrao ? 'padrao' : Object.keys(st.profiles)[0];
  }
  st.profiles[st.activeProfile].blocks = sanitizeBlocks(st.blocks);
  if (!st.checks || typeof st.checks !== 'object' || Array.isArray(st.checks)) st.checks = {};
  if (!st.minimal || typeof st.minimal !== 'object' || Array.isArray(st.minimal)) st.minimal = {};
  if (!st.restDays || typeof st.restDays !== 'object' || Array.isArray(st.restDays)) {
    st.restDays = {};
  } else {
    const cleanRest = {};
    for (const [rk, rv] of Object.entries(st.restDays)) {
      if (isValidDateKey(rk) && rv) cleanRest[rk] = true;
    }
    st.restDays = cleanRest;
  }
  if (!st.mood || typeof st.mood !== 'object' || Array.isArray(st.mood)) st.mood = {};
  if (!st.feedHidden || typeof st.feedHidden !== 'object' || Array.isArray(st.feedHidden)) st.feedHidden = {};
  if (!st.interviewNotes || typeof st.interviewNotes !== 'object' || Array.isArray(st.interviewNotes)) st.interviewNotes = {};
  if (!st.preInterview || typeof st.preInterview !== 'object' || Array.isArray(st.preInterview)) st.preInterview = {};
  st.pitch = typeof st.pitch === 'string' ? st.pitch.slice(0, 4000) : '';
  st.customQuestions = (Array.isArray(st.customQuestions) ? st.customQuestions : [])
    .filter(q => q && typeof q === 'object' && String(q.q || '').trim())
    .map(q => ({
      id: String(q.id || 'cq_' + newId()),
      topic: String(q.topic || 'QA').trim() || 'QA',
      q: String(q.q).trim(),
      a: String(q.a || '').trim(),
    }));
  const fallbackDate = dkey();
  st.jobs = (Array.isArray(st.jobs) ? st.jobs : [])
    .filter(j => j && typeof j === 'object')
    .map(j => {
      const notes = String(j.notes ?? '');
      return {
        id: String(j.id || newId()),
        date: isValidDateKey(j.date) ? j.date : fallbackDate,
        company: String(j.company ?? '').trim(),
        role: String(j.role ?? '').trim(),
        link: safeUrl(j.link, true),
        status: JOB_STATUS.includes(j.status) ? j.status : 'Enviado',
        notes,
        tags: parseJobTags(j.tags, notes),
      };
    });
  st.uber = (Array.isArray(st.uber) ? st.uber : [])
    .filter(u => u && typeof u === 'object')
    .map(u => ({
      id: String(u.id || newId()),
      date: isValidDateKey(u.date) ? u.date : fallbackDate,
      hours: nonNeg(u.hours),
      gross: nonNeg(u.gross),
      costs: nonNeg(u.costs),
      km: nonNeg(u.km),
    }));
  st.study = (Array.isArray(st.study) ? st.study : [])
    .filter(s => s && typeof s === 'object')
    .map(s => ({
      id: String(s.id || newId()),
      date: isValidDateKey(s.date) ? s.date : fallbackDate,
      minutes: Math.round(nonNeg(s.minutes)),
      topic: String(s.topic ?? '').trim(),
    }));
  st.roadmap = Array.isArray(st.roadmap)
    ? st.roadmap.filter(r => r && typeof r === 'object').map(r => ({
      id: String(r.id || newId()),
      text: String(r.text ?? ''),
      done: Boolean(r.done),
    }))
    : defaultState().roadmap;
  if ((saved.roadmapV || 1) < ROADMAP_VERSION) { // troca a trilha antiga pela nova, mantendo itens que você criou
    const mine = st.roadmap.filter(r => r && !/^r\d+$/.test(r.id));
    st.roadmap = [...DEFAULT_ROADMAP.map((t, i) => ({ id: 'r' + i, text: t, done: false })), ...mine];
    st.roadmapV = ROADMAP_VERSION;
  }
  if ((saved.settings?.emailV || 1) < EMAIL_VERSION) {
    const t = st.settings.emailTemplate || '';
    const tel = t.match(/\(\d{2}\)\s?\d{4,5}-\d{4}/);
    if (tel && !st.settings.phone) st.settings.phone = tel[0];
    if (/Selenium integrado aos pipelines/.test(t)) st.settings.emailTemplate = DEFAULT_EMAIL; // não foi personalizado
    st.settings.emailV = EMAIL_VERSION;
  }
  return st;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    S = normalizeState(saved);
  } catch (e) { console.error(e); S = defaultState(); }
}
let saveWarned = false;
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    saveWarned = false;
  } catch (e) {
    console.error(e);
    if (!saveWarned && typeof alert === 'function') {
      saveWarned = true;
      alert('Não consegui salvar no aparelho (armazenamento cheio ou modo privado). Faça backup na aba Eu.');
    }
  }
}

/* ---------- regras ---------- */
function blocksFor(k, state = S) {
  const dow = parseKey(k).getDay();
  let l = (state.blocks || []).filter(b => b.days.includes(dow)).sort((a, b) => toMin(a.start) - toMin(b.start));
  if (state.minimal?.[k]) l = l.filter(b => ESSENTIAL.includes(b.cat));
  return l;
}
function completion(k, state = S) {
  const l = blocksFor(k, state); if (!l.length) return null;
  const c = state.checks?.[k] || {};
  return l.filter(b => c[b.id]).length / l.length;
}
function streak(refDate = new Date(), state = S) {
  const th = num(state?.settings?.threshold || 60) / 100;
  const d = new Date(refDate); d.setHours(0, 0, 0, 0);
  const todayKey = dkey(d);
  if (state?.restDays?.[todayKey] || !((completion(todayKey, state) ?? 0) >= th)) d.setDate(d.getDate() - 1); // hoje ainda está em andamento ou é folga
  let n = 0;
  for (let i = 0; i < 730; i++) {
    const dk = dkey(d);
    if (state?.restDays?.[dk]) { d.setDate(d.getDate() - 1); continue; }
    const c = completion(dk, state);
    if (c === null) { d.setDate(d.getDate() - 1); continue; }
    if (c >= th) { n++; d.setDate(d.getDate() - 1); } else break;
  }
  return n;
}
const jobsOn = k => S.jobs.filter(j => j.date === k).length;
const studyOn = k => S.study.filter(s => s.date === k).reduce((a, s) => a + num(s.minutes), 0);
const uberOn = k => S.uber.filter(u => u.date === k).reduce((a, u) => a + num(u.gross) - num(u.costs), 0);
const weeklyGoal = () => num(S.settings.monthlyBills) * 12 / 52;
function lowMoodStreak(now = new Date()) {
  const today = dkey(now);
  const ks = Object.keys(S.mood).filter(k => S.mood[k]?.score != null && k <= today).sort().slice(-3);
  if (ks.length !== 3 || !ks.every(k => S.mood[k].score <= 1)) return false;
  return daysAgo(ks[2], now) <= 2 && daysAgo(ks[0], now) <= 7;
}
function daysSinceBackup() {
  if (!S.lastBackup) return null;
  const t = new Date(S.lastBackup).getTime();
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 864e5));
}
const hasData = () => S.jobs.length || S.uber.length || S.study.length || Object.keys(S.checks).length;

/* ---------- vagas do robô (GitHub Actions → vagas.json) ---------- */
const FEED_URLS = ['https://raw.githubusercontent.com/saxons-kicks/rotina/main/vagas.json', 'vagas.json'];
let feed = (() => { try { return typeof localStorage !== 'undefined' ? (JSON.parse(localStorage.getItem('rotina.feed')) || null) : null; } catch { return null; } })();
let feedLoading = false;
function pickNewestFeed(current, candidates = [], feedHidden = {}) {
  const ts = d => {
    const t = Date.parse(d?.updatedAt || '');
    return Number.isFinite(t) ? t : 0;
  };
  const valid = (Array.isArray(candidates) ? candidates : []).filter(d => d && Array.isArray(d.jobs));
  if (!valid.length) return { ok: false, feed: current || null, changed: false, newCount: 0 };
  let best = valid[0];
  for (const cand of valid.slice(1)) {
    if (ts(cand) > ts(best)) best = cand;
  }
  const curTs = ts(current), bestTs = ts(best);
  if (current && Array.isArray(current.jobs) && curTs > bestTs) {
    return { ok: true, feed: current, changed: false, newCount: 0 };
  }
  const prevIds = new Set((current?.jobs || []).map(j => j.id));
  const newCount = best.jobs.filter(j => !prevIds.has(j.id) && !feedHidden?.[j.id]).length;
  const changed = !current || bestTs > curTs || newCount > 0 || best.jobs.length !== (current.jobs || []).length;
  return { ok: true, feed: best, changed, newCount };
}
function pruneFeedHidden(jobs) {
  if (!Array.isArray(jobs) || !jobs.length || !S?.feedHidden) return false;
  const active = new Set(jobs.map(j => j.id));
  let changed = false;
  for (const id of Object.keys(S.feedHidden)) {
    if (!active.has(id)) { delete S.feedHidden[id]; changed = true; }
  }
  return changed;
}
async function loadFeed() {
  if (feedLoading) return { ok: false, busy: true, changed: false, newCount: 0, updatedAt: feed?.updatedAt || null };
  feedLoading = true;
  if (tab === 'vagas') render();
  try {
    const settled = await Promise.allSettled(FEED_URLS.map(async u => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
      try {
        const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}) });
        if (!r.ok) return null;
        const d = await r.json();
        return d && Array.isArray(d.jobs) ? d : null;
      } finally {
        if (tid) clearTimeout(tid);
      }
    }));
    const valid = settled.filter(x => x.status === 'fulfilled' && x.value).map(x => x.value);
    const res = pickNewestFeed(feed, valid, S?.feedHidden);
    if (!res.ok) return { ok: false, changed: false, newCount: 0, updatedAt: feed?.updatedAt || null };
    feed = res.feed;
    try { localStorage.setItem('rotina.feed', JSON.stringify(feed)); } catch { /* ignora cota do feed */ }
    if (pruneFeedHidden(feed.jobs)) save();
    return { ok: true, changed: res.changed, newCount: res.newCount, updatedAt: feed?.updatedAt || null, total: feed.jobs.length };
  } finally {
    feedLoading = false;
    if (tab === 'vagas' || tab === 'hoje') render();
  }
}
/* ---------- follow-up e resumo semanal ---------- */
const daysAgo = (k, ref = new Date()) => {
  if (!isValidDateKey(k)) return 0;
  const a = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const [y, m, d] = k.split('-').map(Number);
  return Math.floor((a - Date.UTC(y, m - 1, d)) / 864e5);
};
const staleJob = j => ['Enviado', 'Em análise'].includes(j.status) && daysAgo(j.date) >= 7;
const followUpMail = j => {
  const base = safeUrl(j.link, true);
  if (!base.startsWith('mailto:')) return '';
  return `${base}?subject=${encodeURIComponent('Re: Candidatura - ' + j.role)}&body=${encodeURIComponent(
    `Olá, tudo bem?\n\nNo dia ${fmtDate(j.date)} enviei meu currículo para a vaga de ${j.role} e gostaria de saber se o processo seletivo ainda está em andamento. Continuo muito interessado na oportunidade.\n\nObrigado!\n\nMateus Meneses${S.settings.phone ? '\n' + S.settings.phone : ''}`)}`;
};
function weekSummaryFor(state = S, ref = new Date(), nowRef = ref) {
  const ws = weekStart(ref), today = dkey(nowRef), sum = (a, f) => a.reduce((t, x) => t + num(x[f]), 0);
  const uber = (state.uber || []).filter(u => inWeek(u.date, ws));
  const moods = Object.entries(state.mood || {}).filter(([k, m]) => inWeek(k, ws) && m?.score != null).map(([, m]) => m.score);
  const days = [...Array(7)].map((_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return dkey(d); })
    .filter(k => !state.restDays?.[k] && (k < today || (k === today && (completion(k, state) ?? 0) > 0)));
  const comps = days.map(k => completion(k, state)).filter(c => c !== null);
  const bills = num(state.settings?.monthlyBills);
  return {
    startKey: dkey(ws),
    jobs: (state.jobs || []).filter(j => inWeek(j.date, ws)).length,
    jobsGoal: num(state.settings?.jobsPerDay) * 5,
    uberNet: sum(uber, 'gross') - sum(uber, 'costs'),
    uberGoal: bills * 12 / 52,
    study: (state.study || []).filter(s => inWeek(s.date, ws)).reduce((a, s) => a + num(s.minutes), 0),
    studyGoal: num(state.settings?.studyWeekMin),
    mood: moods.length ? MOODS[Math.round(moods.reduce((a, b) => a + b, 0) / moods.length)] : '—',
    routine: comps.length ? Math.round(comps.reduce((a, b) => a + b, 0) / comps.length * 100) : 0,
  };
}
function weekSummary(ref = new Date()) {
  return weekSummaryFor(S, ref, ref);
}
function last4WeeksSummary(state = S, refDate = new Date()) {
  const out = [];
  for (let i = 3; i >= 0; i--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i * 7);
    const w = weekSummaryFor(state, d, refDate);
    out.push({
      label: i === 0 ? 'Atual' : fmtDate(w.startKey),
      startKey: w.startKey,
      jobs: w.jobs,
      uberNet: w.uberNet,
      study: w.study,
      routine: w.routine,
      mood: w.mood,
    });
  }
  return out;
}
function weekOverWeekDelta(weeks = []) {
  if (!Array.isArray(weeks) || weeks.length < 2) {
    return { jobs: 0, uberNet: 0, study: 0, routine: 0 };
  }
  const cur = weeks[weeks.length - 1], prev = weeks[weeks.length - 2];
  return {
    jobs: (cur.jobs || 0) - (prev.jobs || 0),
    uberNet: (cur.uberNet || 0) - (prev.uberNet || 0),
    study: (cur.study || 0) - (prev.study || 0),
    routine: (cur.routine || 0) - (prev.routine || 0),
  };
}
function fmtDelta(n, suffix = '') {
  if (!Number.isFinite(n) || n === 0) return '0' + suffix;
  return (n > 0 ? '+' : '') + n + suffix;
}
function formatWeeklyShareText(state = S, refDate = new Date()) {
  const w = weekSummaryFor(state, refDate, refDate);
  const delta = weekOverWeekDelta(last4WeeksSummary(state, refDate));
  const st = streak(refDate, state);
  const uberPct = w.uberGoal ? ` (${Math.round(w.uberNet / w.uberGoal * 100)}% da meta)` : '';
  return [
    `📋 Resumo da semana (${fmtDate(w.startKey)}) — Rotina`,
    `• Rotina: ${w.routine}% (${fmtDelta(delta.routine, '%')} vs sem. ant.) · 🔥 ${st} dia(s) seguido(s)`,
    `• Candidaturas: ${w.jobs}/${w.jobsGoal} (${fmtDelta(delta.jobs)})`,
    `• Estudo: ${w.study}/${w.studyGoal} min (${fmtDelta(delta.study, ' min')})`,
    `• Uber líquido: ${money(w.uberNet).replace(',00', '')}${uberPct}`,
    `• Humor médio: ${w.mood}`,
  ].join('\n');
}

/* ---------- candidatura por e-mail (posts do LinkedIn) ---------- */
let mailDraft = null;
function formatPretensao(settings) {
  const clt = nonNeg(settings.salaryCLT), pj = nonNeg(settings.salaryPJ);
  if (!clt && !pj) return '';
  const fmtMoney = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const parts = [];
  if (clt) parts.push(`R$ ${fmtMoney(clt)} (CLT)`);
  if (pj) parts.push(`R$ ${fmtMoney(pj)} (PJ)`);
  return `Pretensão salarial: ${parts.join(' ou ')}, aberto a negociação.\n`;
}
function cleanJobTitle(raw) {
  return String(raw || 'QA')
    .replace(/[*•]/g, ' ')
    .replace(/(^|[^A-Za-zÀ-ÿ])#+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'QA';
}
function buildMail(post, settings = S.settings) {
  const text = String(post || '').normalize('NFKC'); // converte letras "estilizadas" (𝐐𝐀) em normais
  const to = (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0].replace(/\.$/, '');
  const subj = text.match(/assunto[^:\n]{0,20}[:\-–]\s*["“'«]?([^\n"”'»]+)/i);
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const vaga = cleanJobTitle(lines[0]);
  const askSalary = /pretens[ãa]o|sal[áa]rio|remunera/i.test(text);
  const pretensao = askSalary ? formatPretensao(settings) : '';
  const local = to.split('@')[0].split(/[._-]/)[0];
  const saudacao = /^[a-zà-ú]{3,}$/i.test(local) && !/^(rh|vagas?|jobs?|talent|recruit|curriculo|cv|contato|people|selecao)/i.test(local)
    ? ', ' + local[0].toUpperCase() + local.slice(1).toLowerCase() : '';
  const tel = settings.phone ? '\n' + settings.phone : '';
  const body = (settings.emailTemplate || DEFAULT_EMAIL)
    .replaceAll('{saudacao}', () => saudacao)
    .replaceAll('{vaga}', () => vaga)
    .replaceAll('{pretensao}', () => pretensao)
    .replaceAll('{telefone}', () => tel);
  const rawDomain = (to.split('@')[1] || '').split('.')[0];
  const company = rawDomain && !WEBMAIL_DOMAINS.test(rawDomain) ? rawDomain : '';
  return { post, to, subject: subj ? subj[1].trim() : `Candidatura - ${vaga}`, body, vaga, company };
}

const feedOpen = () => (feed?.jobs || []).filter(j => !S.feedHidden[j.id])
  .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(b.firstSeen).localeCompare(String(a.firstSeen)));
const FIT = s => (s >= 10 ? ['Alta', 'var(--ok)'] : s >= 6 ? ['Média', 'var(--warn)'] : ['Baixa', 'var(--muted)']);

/* ---------- analytics, filtros, timer e CSV (funções puras) ---------- */
function filterFeedJobs(jobs, feedHidden = {}, { query = '', fit = 'all', src = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return (jobs || []).filter(j => {
    if (feedHidden[j.id]) return false;
    if (src !== 'all' && j.src !== src) return false;
    if (fit !== 'all') {
      const f = (j.score ?? 0) >= 10 ? 'alta' : (j.score ?? 0) >= 6 ? 'media' : 'baixa';
      if (f !== fit) return false;
    }
    if (q) {
      const hay = `${j.title || ''} ${j.company || ''} ${j.location || ''} ${j.src || ''} ${(j.skills || []).join(' ')} ${j.level || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(b.firstSeen).localeCompare(String(a.firstSeen)));
}

function parseJobTags(rawTags, notes = '') {
  const tokens = [];
  if (Array.isArray(rawTags)) {
    for (const t of rawTags) tokens.push(String(t ?? ''));
  } else if (typeof rawTags === 'string' && rawTags.trim()) {
    for (const part of rawTags.split(/[,;\n]+/)) tokens.push(part);
  }
  if (typeof notes === 'string' && notes.includes('#')) {
    const rx = /(?:^|[\s,(])#([a-zA-Z0-9À-ÿ_+.-]+(?:#)?)/g;
    let m;
    while ((m = rx.exec(notes))) tokens.push(m[1]);
  }
  const seen = new Set();
  const out = [];
  for (const raw of tokens) {
    const clean = raw.trim().replace(/^#+/, '').replace(/[.,;!?)]+$/, '').toLowerCase().slice(0, 24);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 8) break;
  }
  return out;
}
function allJobTags(jobs = []) {
  const counts = new Map();
  for (const j of jobs || []) {
    for (const tg of parseJobTags(j.tags, j.notes)) {
      counts.set(tg, (counts.get(tg) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
function formatMinutesShort(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}min` : `${h}h`;
}
function currentAndNextBlock(blocks = [], nowMin = 0) {
  const sorted = [...(blocks || [])]
    .filter(b => isValidTime(b.start) && isValidTime(b.end))
    .sort((a, b) => toMin(a.start) - toMin(b.start));
  const current = sorted.find(b => isBlockNow(b, nowMin)) || null;
  let remainingMin = null;
  if (current) {
    const s = toMin(current.start), e = toMin(current.end);
    remainingMin = e > s ? (e - nowMin) : (1440 - nowMin + e);
  }
  const next = sorted.find(b => b !== current && toMin(b.start) > nowMin) || null;
  const startsInMin = next ? (toMin(next.start) - nowMin) : null;
  return { current, remainingMin, next, startsInMin };
}
function filterMyJobs(jobs, { query = '', status = 'all', tag = 'all' } = {}, refDate = new Date()) {
  const q = String(query || '').trim().toLowerCase();
  const tg = String(tag || 'all').trim().toLowerCase();
  const isStale = j => ['Enviado', 'Em análise'].includes(j.status) && daysAgo(j.date, refDate) >= 7;
  return [...(jobs || [])].filter(j => {
    if (status === 'processo' && !['Entrevista', 'Teste técnico', 'Proposta'].includes(j.status)) return false;
    else if (status === 'stale' && !isStale(j)) return false;
    else if (!['all', 'processo', 'stale'].includes(status) && j.status !== status) return false;
    const jTags = parseJobTags(j.tags, j.notes);
    if (tg !== 'all' && !jTags.includes(tg)) return false;
    if (q) {
      const hay = `${j.company || ''} ${j.role || ''} ${j.notes || ''} ${j.status || ''} ${jTags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

function timerElapsedSec(timer, nowMs = Date.now()) {
  if (!timer) return 0;
  const base = Math.max(0, Number(timer.elapsedSec) || 0);
  if (!timer.running || !Number.isFinite(timer.startedAt)) return Math.floor(base);
  return Math.max(0, Math.floor(base + Math.max(0, (nowMs - timer.startedAt) / 1000)));
}
function timerDisplaySec(timer, nowMs = Date.now()) {
  const elapsed = timerElapsedSec(timer, nowMs);
  const target = (Number(timer?.targetMin) || 0) * 60;
  return target > 0 ? Math.max(0, target - elapsed) : elapsed;
}
function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

function roadmapTag(text) {
  const m = String(text || '').match(/^\[([^\]]+)\]/);
  const rawTag = m ? m[1].trim() : 'Outros';
  return /^PROJETO/i.test(rawTag) ? 'Projetos' : rawTag;
}
function roadmapByTrack(roadmap = []) {
  const map = new Map();
  for (const r of roadmap) {
    const tag = roadmapTag(r.text);
    const cur = map.get(tag) || { tag, done: 0, total: 0 };
    cur.total++;
    if (r.done) cur.done++;
    map.set(tag, cur);
  }
  return [...map.values()].map(x => ({ ...x, pct: Math.round(x.done / Math.max(1, x.total) * 100) }));
}
function filterRoadmap(roadmap = [], { status = 'all', tag = 'all' } = {}) {
  return roadmap.filter(r => {
    if (status === 'pending' && r.done) return false;
    if (status === 'done' && !r.done) return false;
    if (tag !== 'all' && roadmapTag(r.text) !== tag) return false;
    return true;
  });
}

function jobFunnel(jobs = []) {
  const counts = Object.fromEntries(JOB_STATUS.map(s => [s, 0]));
  for (const j of jobs) {
    if (counts[j.status] !== undefined) counts[j.status]++;
  }
  const total = jobs.length;
  const responded = counts['Em análise'] + counts['Entrevista'] + counts['Teste técnico'] + counts['Proposta'] + counts['Recusado'];
  const interviews = counts['Entrevista'] + counts['Teste técnico'] + counts['Proposta'];
  return {
    total,
    counts,
    responded,
    interviews,
    responseRate: total ? Math.round(responded / total * 100) : 0,
    interviewRate: total ? Math.round(interviews / total * 100) : 0,
    stages: JOB_STATUS.map(status => ({ status, count: counts[status], pct: total ? Math.round(counts[status] / total * 100) : 0 })),
  };
}
function tagConversionStats(jobs = []) {
  const map = new Map();
  for (const j of jobs || []) {
    const tags = parseJobTags(j.tags, j.notes);
    for (const tg of tags) {
      const cur = map.get(tg) || [];
      cur.push(j);
      map.set(tg, cur);
    }
  }
  return [...map.entries()].map(([tag, list]) => {
    const f = jobFunnel(list);
    return { tag, total: f.total, responded: f.responded, interviews: f.interviews, responseRate: f.responseRate, interviewRate: f.interviewRate };
  }).sort((a, b) => b.interviews - a.interviews || b.responseRate - a.responseRate || b.total - a.total || a.tag.localeCompare(b.tag));
}

function dueBlockNotifications(blocks = [], checks = {}, minimal = {}, now = new Date(), alreadyNotified = new Set(), restDays = {}) {
  const k = dkey(now);
  if (restDays?.[k]) return [];
  const dow = now.getDay();
  const nm = now.getHours() * 60 + now.getMinutes();
  const dayChecks = checks[k] || {};
  let list = blocks.filter(b => Array.isArray(b.days) && b.days.includes(dow));
  if (minimal[k]) list = list.filter(b => ESSENTIAL.includes(b.cat));
  return list.filter(b => {
    if (dayChecks[b.id]) return false;
    if (alreadyNotified.has(`${k}:${b.id}`)) return false;
    const diff = nm - toMin(b.start);
    return diff >= 0 && diff <= 1;
  });
}

function monthReport(state = S, refDate = new Date()) {
  const sum = (arr, f) => arr.reduce((a, x) => a + num(x[f]), 0);
  const monthLabel = refDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const mJobs = (state.jobs || []).filter(j => inMonth(j.date, refDate));
  const funnel = jobFunnel(mJobs);
  const mUber = (state.uber || []).filter(u => inMonth(u.date, refDate));
  const uberGross = sum(mUber, 'gross'), uberCosts = sum(mUber, 'costs'), uberNet = uberGross - uberCosts;
  const uberHours = sum(mUber, 'hours'), uberKm = sum(mUber, 'km');
  const mStudy = (state.study || []).filter(s => inMonth(s.date, refDate));
  const studyMinutes = sum(mStudy, 'minutes');
  const year = refDate.getFullYear(), month = refDate.getMonth(), maxDay = refDate.getDate();
  const comps = [];
  for (let day = 1; day <= maxDay; day++) {
    const dk = dkey(new Date(year, month, day));
    if (state.checks?.[dk] && Object.keys(state.checks[dk]).length) {
      const c = completion(dk, state);
      if (c !== null) comps.push(c);
    }
  }
  const streakCount = streak(refDate, state);
  const roadmap = state.roadmap || [];
  return {
    monthLabel,
    generatedAt: refDate.toLocaleDateString('pt-BR'),
    daysLogged: comps.length,
    routineAvg: comps.length ? Math.round(comps.reduce((a, b) => a + b, 0) / comps.length * 100) : 0,
    streakCount,
    jobsTotal: mJobs.length,
    jobsFunnel: funnel,
    uberDays: mUber.length,
    uberGross,
    uberCosts,
    uberNet,
    uberHours,
    uberKm,
    uberPerHour: uberHours ? uberNet / uberHours : 0,
    uberPerKm: uberKm ? uberNet / uberKm : 0,
    studySessions: mStudy.length,
    studyMinutes,
    roadmapDone: roadmap.filter(r => r.done).length,
    roadmapTotal: roadmap.length,
  };
}

function renderMonthlyReportHTML(r) {
  const stageRows = r.jobsFunnel.stages
    .filter(s => s.count > 0)
    .map(s => `<tr><td>${esc(s.status)}</td><td>${s.count}</td><td>${s.pct}%</td></tr>`)
    .join('') || '<tr><td colspan="3">Nenhuma candidatura registrada neste mês.</td></tr>';
  return `
  <div class="print-header">
    <h1>Relatório Mensal — Rotina</h1>
    <div class="print-muted">Período: ${esc(r.monthLabel)} · Gerado em ${esc(r.generatedAt)}</div>
  </div>
  <div class="print-grid">
    <div class="print-box">
      <h2>Rotina e Consistência</h2>
      <div>Média cumprida: <b>${r.routineAvg}%</b> (${r.daysLogged} dia(s) com marcações)</div>
      <div>Sequência atual: <b>${r.streakCount} dia(s)</b></div>
    </div>
    <div class="print-box">
      <h2>Estudo e Trilha</h2>
      <div>Total no mês: <b>${r.studyMinutes} min</b> (${(r.studyMinutes / 60).toFixed(1).replace('.0', '')}h) em ${r.studySessions} sessão(ões)</div>
      <div>Trilha QE + Dev + IA: <b>${r.roadmapDone}/${r.roadmapTotal}</b> concluídos</div>
    </div>
    <div class="print-box">
      <h2>Uber — Financeiro do Mês</h2>
      <div>Dias rodados: <b>${r.uberDays}</b> · ${r.uberHours.toFixed(1).replace('.0', '')}h · ${Math.round(r.uberKm)} km</div>
      <div>Bruto: <b>${money(r.uberGross)}</b> · Gastos: <b>${money(r.uberCosts)}</b></div>
      <div>Líquido: <b>${money(r.uberNet)}</b> (${r.uberHours ? money(r.uberPerHour) + '/h' : '—'} · ${r.uberKm ? money(r.uberPerKm) + '/km' : '—'})</div>
    </div>
    <div class="print-box">
      <h2>Candidaturas (${r.jobsTotal})</h2>
      <div>Taxa de retorno: <b>${r.jobsFunnel.responseRate}%</b> · Em entrevista+: <b>${r.jobsFunnel.interviews}</b></div>
      <table class="print-table">
        <thead><tr><th>Status</th><th>Qtd</th><th>%</th></tr></thead>
        <tbody>${stageRows}</tbody>
      </table>
    </div>
  </div>`;
}

function findBlockOverlaps(blocks = [], dow) {
  const dayBlocks = blocks
    .filter(b => Array.isArray(b.days) && b.days.includes(dow))
    .map(b => {
      const s = toMin(b.start), e = toMin(b.end);
      return { ...b, s, e: e > s ? e : 1440 };
    })
    .sort((a, b) => a.s - b.s || a.e - b.e);
  const overlaps = [];
  if (dayBlocks.length < 2) return overlaps;
  let active = dayBlocks[0];
  for (let i = 1; i < dayBlocks.length; i++) {
    const cur = dayBlocks[i];
    if (cur.s < active.e) overlaps.push([active, cur]);
    if (cur.e > active.e) active = cur;
  }
  return overlaps;
}

function uberGoalPace(records = [], monthlyBills = 0, refDate = new Date()) {
  const goalMonth = nonNeg(monthlyBills);
  const goalWeek = goalMonth * 12 / 52;
  const todayKey = dkey(refDate);
  const workedToday = records.some(u => u.date === todayKey);
  const ws = weekStart(refDate);
  const sumNet = arr => arr.reduce((a, u) => a + num(u.gross) - num(u.costs), 0);
  const weekNet = sumNet(records.filter(u => inWeek(u.date, ws)));
  const monthNet = sumNet(records.filter(u => inMonth(u.date, refDate)));

  const lastDay = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0).getDate();
  const daysLeftInMonth = Math.max(1, lastDay - refDate.getDate() + (workedToday ? 0 : 1));
  const dow = refDate.getDay();
  const daysUntilSun = dow === 0 ? 0 : 7 - dow;
  const daysLeftInWeek = Math.max(1, daysUntilSun + (workedToday ? 0 : 1));

  const monthRemaining = Math.max(0, goalMonth - monthNet);
  const weekRemaining = Math.max(0, goalWeek - weekNet);
  return {
    goalMonth,
    monthNet,
    monthRemaining,
    daysLeftInMonth,
    dailyTargetMonth: goalMonth ? monthRemaining / daysLeftInMonth : 0,
    goalWeek,
    weekNet,
    weekRemaining,
    daysLeftInWeek,
    dailyTargetWeek: goalWeek ? weekRemaining / daysLeftInWeek : 0,
  };
}

function bestUberDayOfWeek(records = []) {
  if (!Array.isArray(records) || records.length < 3) return null;
  const buckets = Array.from({ length: 7 }, (_, dow) => ({ dow, total: 0, n: 0 }));
  for (const u of records) {
    if (!isValidDateKey(u.date)) continue;
    const dow = parseKey(u.date).getDay();
    buckets[dow].total += num(u.gross) - num(u.costs);
    buckets[dow].n++;
  }
  const ranked = buckets
    .filter(b => b.n > 0)
    .map(b => ({ dow: b.dow, label: DAYS_LONG[b.dow], avgNet: b.total / b.n, n: b.n }))
    .sort((a, b) => b.avgNet - a.avgNet || b.n - a.n);
  return ranked[0] || null;
}

function exportDiaryMarkdown(mood = {}, refDate = new Date()) {
  const entries = Object.entries(mood || {})
    .filter(([k, v]) => isValidDateKey(k) && v && (v.score != null || v.win?.trim() || v.grat?.trim()))
    .sort(([a], [b]) => b.localeCompare(a));
  const lines = [`# Diário — Rotina`, ``, `Exportado em ${refDate.toLocaleDateString('pt-BR')} · ${entries.length} registro(s).`, ``];
  if (!entries.length) {
    lines.push('_Nenhum registro de diário ainda._');
    return lines.join('\n');
  }
  for (const [k, v] of entries) {
    const dt = parseKey(k).toLocaleDateString('pt-BR');
    const emoji = v.score != null && MOODS[v.score] ? ` ${MOODS[v.score]}` : '';
    lines.push(`## ${dt}${emoji}`);
    if (v.win?.trim()) lines.push(`- **Vitória:** ${v.win.trim()}`);
    if (v.grat?.trim()) lines.push(`- **Gratidão:** ${v.grat.trim()}`);
    lines.push('');
  }
  return lines.join('\n');
}

function storageDiagnostics(state = S, rawBytes = 0, feedBytes = 0) {
  const kbUsed = +(Math.max(0, rawBytes) / 1024).toFixed(1);
  const feedKb = +(Math.max(0, feedBytes) / 1024).toFixed(1);
  return {
    kbUsed,
    feedKb,
    counts: {
      blocks: Array.isArray(state?.blocks) ? state.blocks.length : 0,
      profiles: state?.profiles ? Object.keys(state.profiles).length : 0,
      checks: state?.checks ? Object.keys(state.checks).length : 0,
      jobs: Array.isArray(state?.jobs) ? state.jobs.length : 0,
      uber: Array.isArray(state?.uber) ? state.uber.length : 0,
      study: Array.isArray(state?.study) ? state.study.length : 0,
      customQuestions: Array.isArray(state?.customQuestions) ? state.customQuestions.length : 0,
    },
  };
}

function serializeRoutineProfile(name, blocks) {
  return JSON.stringify({
    type: 'rotina-profile',
    v: 1,
    name: String(name || 'Rotina').trim().slice(0, 40) || 'Rotina',
    blocks: sanitizeBlocks(blocks),
  }, null, 1);
}

function parseRoutineProfile(rawJson) {
  const data = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  if (!data || data.type !== 'rotina-profile' || !Array.isArray(data.blocks)) {
    throw new Error('Arquivo de perfil inválido (esperado type: "rotina-profile").');
  }
  const blocks = sanitizeBlocks(data.blocks);
  if (!blocks.length) throw new Error('Perfil sem blocos válidos.');
  return { name: String(data.name || 'Perfil importado').trim().slice(0, 40) || 'Perfil importado', blocks };
}

function uberLast6Months(records = [], refDate = new Date()) {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - i, 1);
    const y = d.getFullYear(), m = d.getMonth();
    const key = `${y}-${pad(m + 1)}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const recs = records.filter(u => {
      if (!isValidDateKey(u.date)) return false;
      const ud = parseKey(u.date);
      return ud.getFullYear() === y && ud.getMonth() === m;
    });
    const gross = recs.reduce((a, u) => a + num(u.gross), 0);
    const costs = recs.reduce((a, u) => a + num(u.costs), 0);
    const hours = recs.reduce((a, u) => a + num(u.hours), 0);
    const net = gross - costs;
    months.push({ key, label: label[0].toUpperCase() + label.slice(1), gross, costs, net, hours, perHour: hours ? net / hours : 0 });
  }
  return months;
}

function renderUberMonthlySVG(months, monthlyGoal = 0) {
  const maxVal = Math.max(monthlyGoal || 0, ...months.map(m => Math.abs(m.net)), 100);
  const W = 320, H = 136, top = 16, bottom = 30, chartH = H - top - bottom;
  const colW = W / months.length;
  const goalY = monthlyGoal > 0 ? (top + chartH - (Math.min(monthlyGoal, maxVal) / maxVal) * chartH) : null;
  const bars = months.map((m, i) => {
    const x = Math.round(i * colW + 8);
    const bw = Math.round(colW - 16);
    const h = Math.max(m.net !== 0 ? 3 : 0, Math.round((Math.abs(m.net) / maxVal) * chartH));
    const y = top + chartH - h;
    const fill = m.net < 0 ? 'var(--bad)' : (monthlyGoal > 0 && m.net >= monthlyGoal ? 'var(--ok)' : 'var(--accent)');
    const valTxt = m.net !== 0 ? (Math.abs(m.net) >= 1000 ? (m.net / 1000).toFixed(1).replace('.0', '') + 'k' : String(Math.round(m.net))) : '';
    const rateTxt = m.hours > 0 ? `${Math.round(m.perHour)}/h` : '';
    return `<g>
      <rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${fill}"><title>${m.key}: ${money(m.net)}${m.hours ? ` (${money(m.perHour)}/h)` : ''}</title></rect>
      ${valTxt ? `<text x="${x + bw / 2}" y="${Math.max(11, y - 4)}" text-anchor="middle" font-size="9" fill="var(--muted)">${valTxt}</text>` : ''}
      <text x="${x + bw / 2}" y="${H - 16}" text-anchor="middle" font-size="10" fill="var(--muted)">${m.label}</text>
      ${rateTxt ? `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle" font-size="8" fill="var(--muted)">${rateTxt}</text>` : ''}
    </g>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ganho líquido mensal do Uber nos últimos 6 meses">
    <line x1="4" y1="${top + chartH}" x2="${W - 4}" y2="${top + chartH}" stroke="var(--border)" stroke-width="1"/>
    ${goalY !== null ? `<line x1="4" y1="${goalY.toFixed(1)}" x2="${W - 4}" y2="${goalY.toFixed(1)}" stroke="var(--warn)" stroke-dasharray="4 3" stroke-width="1"/>` : ''}
    ${bars}
  </svg>`;
}

function studyLast6Months(records = [], refDate = new Date()) {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - i, 1);
    const y = d.getFullYear(), m = d.getMonth();
    const key = `${y}-${pad(m + 1)}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const recs = (records || []).filter(s => {
      if (!isValidDateKey(s.date)) return false;
      const sd = parseKey(s.date);
      return sd.getFullYear() === y && sd.getMonth() === m;
    });
    const minutes = recs.reduce((a, s) => a + num(s.minutes), 0);
    months.push({ key, label: label[0].toUpperCase() + label.slice(1), minutes, sessions: recs.length });
  }
  return months;
}

function renderStudyMonthlySVG(months = [], monthlyGoalMin = 0) {
  const maxVal = Math.max(monthlyGoalMin || 0, ...months.map(m => m.minutes), 60);
  const W = 320, H = 128, top = 16, bottom = 22, chartH = H - top - bottom;
  const colW = W / Math.max(1, months.length);
  const goalY = monthlyGoalMin > 0 ? (top + chartH - (Math.min(monthlyGoalMin, maxVal) / maxVal) * chartH) : null;
  const bars = months.map((m, i) => {
    const x = Math.round(i * colW + 8);
    const bw = Math.round(colW - 16);
    const h = Math.max(m.minutes > 0 ? 3 : 0, Math.round((m.minutes / maxVal) * chartH));
    const y = top + chartH - h;
    const fill = monthlyGoalMin > 0 && m.minutes >= monthlyGoalMin ? 'var(--ok)' : 'var(--accent)';
    const valTxt = m.minutes > 0 ? (m.minutes >= 60 ? (m.minutes / 60).toFixed(1).replace('.0', '') + 'h' : m.minutes + 'm') : '';
    return `<g>
      <rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${fill}"><title>${m.key}: ${m.minutes} min (${m.sessions} sessões)</title></rect>
      ${valTxt ? `<text x="${x + bw / 2}" y="${Math.max(11, y - 4)}" text-anchor="middle" font-size="9" fill="var(--muted)">${valTxt}</text>` : ''}
      <text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${m.label}</text>
    </g>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Minutos de estudo nos últimos 6 meses">
    <line x1="4" y1="${top + chartH}" x2="${W - 4}" y2="${top + chartH}" stroke="var(--border)" stroke-width="1"/>
    ${goalY !== null ? `<line x1="4" y1="${goalY.toFixed(1)}" x2="${W - 4}" y2="${goalY.toFixed(1)}" stroke="var(--warn)" stroke-dasharray="4 3" stroke-width="1"/>` : ''}
    ${bars}
  </svg>`;
}

function allInterviewQuestions(state = S) {
  return [...DEFAULT_INTERVIEW_QA, ...(Array.isArray(state?.customQuestions) ? state.customQuestions : [])];
}
function filterInterviewQuestions(questions, notes = {}, { topic = 'all', onlyPending = false } = {}) {
  return questions.filter(q => {
    if (topic !== 'all' && q.topic !== topic) return false;
    if (onlyPending && notes[q.id]?.mastered) return false;
    return true;
  });
}
function pickQuickQuiz(questions = [], notes = {}, count = 5, rng = Math.random) {
  const shuffle = arr => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const pending = shuffle(questions.filter(q => !notes?.[q.id]?.mastered));
  const mastered = shuffle(questions.filter(q => notes?.[q.id]?.mastered));
  return [...pending, ...mastered].slice(0, Math.max(0, Number(count) || 0));
}

function isDuplicateJob(jobs = [], candidate = {}) {
  const url = safeUrl(candidate.link || candidate.url, true);
  const co = String(candidate.company || '').trim().toLowerCase();
  const role = String(candidate.role || candidate.title || '').trim().toLowerCase();
  return jobs.some(j => {
    if (url && j.link && safeUrl(j.link, true) === url) return true;
    return Boolean(co && role && j.company.toLowerCase() === co && j.role.toLowerCase() === role);
  });
}

function uberLast7Days(records = [], refDate = new Date()) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i);
    const key = dkey(d);
    const dayRecs = records.filter(u => u.date === key);
    const gross = dayRecs.reduce((a, u) => a + num(u.gross), 0);
    const costs = dayRecs.reduce((a, u) => a + num(u.costs), 0);
    out.push({ key, label: DAYS[d.getDay()], gross, costs, net: gross - costs });
  }
  return out;
}

function renderUberChartSVG(days, dailyGoal = 0) {
  const maxVal = Math.max(dailyGoal || 0, ...days.map(d => Math.abs(d.net)), 50);
  const W = 320, H = 128, top = 16, bottom = 22, chartH = H - top - bottom;
  const colW = W / days.length;
  const goalY = dailyGoal > 0 ? (top + chartH - (Math.min(dailyGoal, maxVal) / maxVal) * chartH) : null;
  const bars = days.map((d, i) => {
    const x = Math.round(i * colW + 8);
    const bw = Math.round(colW - 16);
    const h = Math.max(d.net !== 0 ? 3 : 0, Math.round((Math.abs(d.net) / maxVal) * chartH));
    const y = top + chartH - h;
    const fill = d.net < 0 ? 'var(--bad)' : (dailyGoal > 0 && d.net >= dailyGoal ? 'var(--ok)' : 'var(--accent)');
    const valTxt = d.net !== 0 ? Math.round(d.net) : '';
    return `<g>
      <rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${fill}"><title>${d.key}: ${money(d.net)}</title></rect>
      ${valTxt !== '' ? `<text x="${x + bw / 2}" y="${Math.max(11, y - 4)}" text-anchor="middle" font-size="9" fill="var(--muted)">${valTxt}</text>` : ''}
      <text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${d.label}</text>
    </g>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ganho líquido do Uber nos últimos 7 dias">
    <line x1="4" y1="${top + chartH}" x2="${W - 4}" y2="${top + chartH}" stroke="var(--border)" stroke-width="1"/>
    ${goalY !== null ? `<line x1="4" y1="${goalY.toFixed(1)}" x2="${W - 4}" y2="${goalY.toFixed(1)}" stroke="var(--warn)" stroke-dasharray="4 3" stroke-width="1"/>` : ''}
    ${bars}
  </svg>`;
}

function consistencyLast14(refDate = new Date(), state = S) {
  const th = num(state?.settings?.threshold || 60) / 100;
  const today = dkey(refDate);
  const out = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i);
    const key = dkey(d);
    const isRest = Boolean(state?.restDays?.[key]);
    const c = completion(key, state);
    const pct = c === null ? null : Math.round(c * 100);
    const status = isRest ? 'rest' : c === null ? 'off' : c >= th ? 'done' : c > 0 ? 'partial' : 'empty';
    out.push({ key, label: fmtDate(key), pct, status, today: key === today, minimal: Boolean(state?.minimal?.[key]), rest: isRest });
  }
  return out;
}

function estimateSpeechSec(text = '', wordsPerMin = 130) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  const sec = words ? Math.max(1, Math.round(words / Math.max(60, wordsPerMin) * 60)) : 0;
  return { words, sec };
}

function buildStudyCSV(records = []) {
  const rows = [...(records || [])]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .map(s => {
      const m = num(s.minutes);
      return [s.date || '', m, +(m / 60).toFixed(2), s.topic || ''];
    });
  return toCSV(['Data', 'Minutos', 'Horas', 'Tema'], rows);
}

function csvCell(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val).replace('.', ',') : '';
  let s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // proteção contra formula injection em Excel/Sheets
  if (/[;"\r\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}
function toCSV(headers, rows) {
  const lines = [headers.map(csvCell).join(';'), ...rows.map(r => r.map(csvCell).join(';'))];
  return '\uFEFF' + lines.join('\r\n');
}

function summarizeBackup(data) {
  const n = k => Array.isArray(data?.[k]) ? data[k].length : 0;
  const checks = data?.checks && typeof data.checks === 'object' ? Object.keys(data.checks).length : 0;
  return `${n('blocks')} blocos, ${checks} dias marcados, ${n('jobs')} candidaturas, ${n('uber')} registros de Uber e ${n('study')} sessões de estudo`;
}

const BACKUP_SECTIONS = [
  ['rotina', 'Rotina (blocos, perfis, marcações e folgas)'],
  ['vagas', 'Vagas (candidaturas e ocultadas)'],
  ['uber', 'Uber (histórico de ganhos)'],
  ['estudo', 'Estudo (sessões, trilha, flashcards, pitch e timer)'],
  ['eu', 'Diário, humor e metas'],
];
function mergeBackupSections(currentState, backupData, sections = ['all']) {
  const incoming = normalizeState(backupData);
  const chosen = Array.isArray(sections) ? sections.filter(Boolean) : ['all'];
  if (!chosen.length || chosen.includes('all')) return incoming;
  const out = normalizeState(currentState);
  if (chosen.includes('rotina')) {
    out.blocks = incoming.blocks;
    out.profiles = incoming.profiles;
    out.activeProfile = incoming.activeProfile;
    out.checks = incoming.checks;
    out.minimal = incoming.minimal;
    out.restDays = incoming.restDays;
  }
  if (chosen.includes('vagas')) {
    out.jobs = incoming.jobs;
    out.feedHidden = incoming.feedHidden;
  }
  if (chosen.includes('uber')) {
    out.uber = incoming.uber;
  }
  if (chosen.includes('estudo')) {
    out.study = incoming.study;
    out.roadmap = incoming.roadmap;
    out.roadmapV = incoming.roadmapV;
    out.interviewNotes = incoming.interviewNotes;
    out.customQuestions = incoming.customQuestions;
    out.preInterview = incoming.preInterview;
    out.pitch = incoming.pitch;
    out.timer = incoming.timer;
  }
  if (chosen.includes('eu')) {
    out.mood = incoming.mood;
    out.settings = incoming.settings;
  }
  return normalizeState(out);
}

/* ---------- views ---------- */
const MOOD_LABELS = ['Muito mal', 'Mal', 'Neutro', 'Bem', 'Muito bem'];
let tab = 'hoje';
let rotinaDay = new Date().getDay();
let editing = null; // id do bloco em edição, 'new' ou null
let editingJob = null;
let editingUber = null;
let editingStudy = null;
let studyDraftMin = '';
let feedQuery = '';
let feedFit = 'all';
let feedSrc = 'all';
let showAllFeed = false;
let jobsQuery = '';
let jobsStatus = 'all';
let jobsTag = 'all';
let roadFilterStatus = 'all';
let roadFilterTag = 'all';
let uberChartMode = '7d'; // '7d' | '6m'
let studySection = 'trilha'; // 'trilha' | 'entrevista'
let interviewTopic = 'all';
let interviewPendingOnly = false;
const openAnswers = new Set();
let quizState = null; // { items, idx, revealed, score, done }
let pendingBackup = null; // { data, summary, sections }
let hojeCat = 'all';
let installPrompt = null;
let showAllUber = false;
let showAllStudy = false;
let updateReady = false;
const notifiedBlocks = new Set();

function renderFeedListHtml() {
  const filtered = filterFeedJobs(feed?.jobs || [], S.feedHidden, { query: feedQuery, fit: feedFit, src: feedSrc });
  const visible = showAllFeed ? filtered : filtered.slice(0, 25);
  if (!filtered.length) {
    return '<p class="muted">Nenhuma vaga corresponde aos filtros agora.</p>';
  }
  return visible.map(j => {
    const href = safeUrl(j.url, false);
    return `
    <div class="item">
      <div>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener"><b>${esc(j.title)}</b></a>` : `<b>${esc(j.title)}</b>`}</div>
      <div class="muted small">${esc(j.company || '')}${j.company ? ' · ' : ''}${esc(j.location)}${j.contract ? ' · ' + esc(j.contract) : ''} · <span class="tag">${esc(j.src)}</span></div>
      ${j.score != null ? `<div class="small" style="margin-top:3px"><b style="color:${FIT(j.score)[1]}">● ${FIT(j.score)[0]} compatibilidade</b>${j.level ? ` · ${esc(j.level)}` : ''}${j.skills?.length ? `<span class="muted"> · ${esc(j.skills.join(', '))}</span>` : ''}</div>` : ''}
      <div class="row" style="margin-top:6px">
        <button class="btn sm" data-action="feedapply" data-id="${esc(j.id)}">✓ Me candidatei</button>
        ${j.applyEmail ? `<button class="btn sm" data-action="feedmail" data-id="${esc(j.id)}">📧 Montar e-mail</button>` : ''}
        <button class="btn sm ghost" data-action="feedhide" data-id="${esc(j.id)}">Ignorar</button>
      </div>
    </div>`;
  }).join('') + (filtered.length > 25 ? `<button class="btn ghost full" style="margin-top:8px" data-action="togglefeed">${showAllFeed ? 'Mostrar apenas 25' : `Ver todas (${filtered.length})`}</button>` : '');
}

function renderMyJobsListHtml() {
  const jobs = filterMyJobs(S.jobs, { query: jobsQuery, status: jobsStatus, tag: jobsTag });
  if (!jobs.length) {
    return S.jobs.length
      ? '<p class="muted">Nenhuma candidatura corresponde ao filtro.</p>'
      : '<p class="muted">Nenhuma ainda. A primeira é a mais difícil.</p>';
  }
  return jobs.map(j => {
    const href = safeUrl(j.link, true);
    const fup = staleJob(j) ? followUpMail(j) : '';
    const tags = parseJobTags(j.tags, j.notes);
    return `
    <div class="item">
      <div class="row between"><b>${esc(j.company)}</b><span class="muted small">${fmtDate(j.date)}</span></div>
      <div class="muted">${esc(j.role)} ${href ? `· <a href="${esc(href)}" target="_blank" rel="noopener">abrir</a>` : ''}</div>
      ${j.notes ? `<div class="muted small">${esc(j.notes)}</div>` : ''}
      ${tags.length ? `<div class="row" style="margin-top:4px;gap:4px">${tags.map(tg => `<button type="button" class="tag tag-btn ${jobsTag === tg ? 'on' : ''}" data-action="jobstag" data-v="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>` : ''}
      ${staleJob(j) ? `<div class="small" style="color:var(--warn)">⏰ Sem resposta há ${daysAgo(j.date)} dias.${fup ? ` <a href="${esc(fup)}">Mandar follow-up</a> ·` : ''} <a href="#" data-action="noanswer" data-id="${esc(j.id)}">marcar "Sem resposta"</a></div>` : ''}
      <div class="row" style="margin-top:6px">
        <select data-change="jobstatus" data-id="${esc(j.id)}" aria-label="Status de ${esc(j.company)}" style="width:auto">${JOB_STATUS.map(s => `<option ${s === j.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <button class="icon" data-action="editjob" data-id="${esc(j.id)}" title="Editar candidatura" aria-label="Editar candidatura">✏️</button>
        <button class="icon" data-action="deljob" data-id="${esc(j.id)}" title="Excluir candidatura" aria-label="Excluir candidatura">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

const views = {
  hoje() {
    const k = dkey(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    const l = blocksFor(k), c = S.checks[k] || {}, comp = completion(k) ?? 0;
    const doy = dayOfYear(now), mood = S.mood[k] || {};
    const jt = jobsOn(k), goal = S.settings.jobsPerDay;
    const bk = daysSinceBackup();
    const presentCats = [...new Set(l.map(b => b.cat).filter(cat => CATS[cat]))];
    const activeCat = hojeCat !== 'all' && presentCats.includes(hojeCat) ? hojeCat : 'all';
    const shownBlocks = activeCat === 'all' ? l : l.filter(b => b.cat === activeCat);
    const focus = currentAndNextBlock(l, nm);
    return `
    ${updateReady ? `
    <div class="card alert row between">
      <span class="muted">✨ Nova versão do Rotina disponível.</span>
      <button class="btn primary" data-action="reloadapp">Atualizar</button>
    </div>` : ''}
    ${installPrompt ? `
    <div class="card alert row between">
      <span class="muted">📲 Instale o Rotina na tela inicial para abrir mais rápido e offline.</span>
      <button class="btn primary sm" data-action="installapp">Instalar</button>
    </div>` : ''}
    <div class="card">
      <div class="muted">${now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <p class="quote">“${esc(PHRASES[doy % PHRASES.length])}”</p>
      <div class="muted">📖 Leitura de hoje: <b>${READINGS[doy % READINGS.length]}</b></div>
    </div>

    ${focus.current || focus.next ? (() => {
      const curCat = focus.current ? (CATS[focus.current.cat] || CATS.descanso) : null;
      const nxtCat = focus.next ? (CATS[focus.next.cat] || CATS.descanso) : null;
      const focusMin = focus.current ? Math.min(180, Math.max(1, focus.remainingMin || 25)) : 0;
      return `
    <div class="card">
      ${focus.current ? `<div class="row between"><div class="small"><b>⏱️ Agora:</b> ${curCat.i} ${esc(focus.current.title)} <span class="muted">(${focus.current.start}–${focus.current.end} · termina em ${formatMinutesShort(focus.remainingMin)})</span></div>
        <button type="button" class="btn sm primary" data-action="focusblock" data-v="${focusMin}">⏱️ Focar (${focusMin}m)</button></div>` : ''}
      ${focus.next ? `<div class="${focus.current ? 'muted ' : ''}small" style="${focus.current ? 'margin-top:4px' : ''}"><b>⏭️ Próximo em ${formatMinutesShort(focus.startsInMin)}:</b> ${nxtCat.i} ${esc(focus.next.title)} (${focus.next.start}–${focus.next.end})</div>` : ''}
    </div>`; })() : ''}

    ${now.getDay() === 0 ? (() => {
      const w = weekSummary(now);
      const weeks4 = last4WeeksSummary(S, now);
      const delta = weekOverWeekDelta(weeks4);
      return `
    <div class="card help">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">📋 Revisão da semana</h2>
        <button type="button" class="btn sm" data-action="copyweek">Copiar resumo</button>
      </div>
      <div class="grid2">
        <div class="stat"><b>${w.jobs}/${w.jobsGoal}</b><small>candidaturas (${fmtDelta(delta.jobs)} vs sem. ant.)</small></div>
        <div class="stat"><b>${money(w.uberNet).replace(',00', '')}</b><small>Uber líquido (${delta.uberNet >= 0 ? '+' : ''}${money(delta.uberNet).replace(',00', '')})${w.uberGoal ? ` · meta ${money(w.uberGoal).replace(',00', '')}` : ''}</small></div>
        <div class="stat"><b>${w.study}/${w.studyGoal} min</b><small>estudo (${fmtDelta(delta.study, ' min')})</small></div>
        <div class="stat"><b>${w.routine}% · ${w.mood}</b><small>rotina (${fmtDelta(delta.routine, '%')}) · humor</small></div>
      </div>
      <p class="muted small" style="margin-top:8px">O que funcionou? O que ajustar na rotina da próxima semana? Uma semana imperfeita ainda é progresso.</p>
    </div>`; })() : ''}

    ${S.jobs.filter(staleJob).length ? `
    <div class="card row between" data-tab="vagas" role="button" tabindex="0" style="cursor:pointer">
      <span>⏰ <b>${S.jobs.filter(staleJob).length}</b> candidatura(s) sem resposta há 7+ dias</span><span class="muted">ver ›</span>
    </div>` : ''}

    ${lowMoodStreak(now) ? `
    <div class="card help">
      <h2>💜 Você não precisa carregar isso sozinho</h2>
      <p class="muted">Seus últimos dias foram pesados. Conversar ajuda, de verdade.</p>
      <div class="row"><a class="btn primary" href="tel:188" style="text-decoration:none;padding:9px 14px;border-radius:10px;background:var(--accent);color:var(--accent-fg);font-weight:600">Ligar CVV 188</a>
      <a href="https://cvv.org.br" target="_blank" rel="noopener">cvv.org.br (chat)</a></div>
      <p class="muted small">Gratuito, 24h, sigiloso. Fale também com sua esposa, seu pastor ou um amigo hoje.</p>
    </div>` : ''}

    ${hasData() && (bk === null || bk >= 7) ? `
    <div class="card alert row between">
      <span class="muted">💾 ${bk === null ? 'Você ainda não fez backup.' : `Último backup há ${bk} dias.`}</span>
      <button class="btn" data-action="export">Fazer backup</button>
    </div>` : ''}

    <div class="card">
      <div class="row between">
        <div><div class="ring">${Math.round(comp * 100)}%</div><div class="muted small">do dia cumprido</div></div>
        <div style="text-align:right"><div class="ring">🔥 ${streak()}</div><div class="muted small">dias seguidos (≥${S.settings.threshold}%)</div></div>
      </div>
      <div class="bar" style="margin-top:10px"><i style="width:${comp * 100}%"></i></div>
      <div class="heatmap" aria-label="Consistência dos últimos 14 dias">
        ${consistencyLast14(now).map(d => `<span class="heat-cell ${d.status} ${d.today ? 'today' : ''}" title="${d.label}: ${d.rest ? 'folga planejada' : d.pct === null ? 'sem blocos' : d.pct + '%'}${d.minimal ? ' (dia difícil)' : ''}"></span>`).join('')}
      </div>
      <div class="muted small" style="margin-top:4px">Últimos 14 dias · verde = meta · azul = folga</div>
      <div class="grid3" style="margin-top:12px">
        <div class="stat"><b>${jt}/${goal}</b><small>candidaturas</small></div>
        <div class="stat"><b>${money(uberOn(k)).replace(',00', '')}</b><small>Uber líquido</small></div>
        <div class="stat"><b>${studyOn(k)} min</b><small>estudo</small></div>
      </div>
    </div>

    ${feedOpen().length ? `
    <div class="card row between" data-tab="vagas" role="button" tabindex="0" style="cursor:pointer">
      <span>🤖 <b>${feedOpen().length}</b> vaga(s) de QA esperando você</span><span class="muted">ver ›</span>
    </div>` : ''}

    <div class="card">
      <h2>Como você está hoje?</h2>
      <div class="moods">${MOODS.map((m, i) => `<button type="button" data-action="mood" data-v="${i}" class="${mood.score === i ? 'on' : ''}" aria-label="Humor: ${MOOD_LABELS[i]}" aria-pressed="${mood.score === i}">${m}</button>`).join('')}</div>
    </div>

    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Blocos de hoje</h2>
        <div class="row">
          <button class="btn sm ${S.restDays?.[k] ? 'primary' : 'ghost'}" data-action="restday">${S.restDays?.[k] ? '✓ Folga' : '🏖️ Folga'}</button>
          <button class="btn sm ${S.minimal[k] ? 'primary' : 'ghost'}" data-action="minimal">${S.minimal[k] ? '✓ Dia difícil' : 'Dia difícil?'}</button>
        </div>
      </div>
      ${S.restDays?.[k] ? `<p class="muted small">🏖️ Hoje está marcado como <b>folga planejada</b> — sua sequência (🔥) fica protegida e os lembretes ficam pausados.</p>` : ''}
      ${S.minimal[k] ? `<p class="muted small">Hoje vale o mínimo: Deus, trabalho e família. E mande <b>pelo menos 1</b> currículo se conseguir. Tudo bem.</p>` : ''}
      ${presentCats.length > 1 ? `<div class="chips" role="group" aria-label="Filtrar blocos de hoje por categoria">
        <button type="button" class="chip ${activeCat === 'all' ? 'on' : ''}" data-action="hojecat" data-v="all">Todos (${l.length})</button>
        ${presentCats.map(ck => `<button type="button" class="chip ${activeCat === ck ? 'on' : ''}" data-action="hojecat" data-v="${esc(ck)}">${CATS[ck].i} ${esc(CATS[ck].n)}</button>`).join('')}
      </div>` : ''}
      ${shownBlocks.length ? shownBlocks.map(b => {
        const cat = CATS[b.cat] || CATS.descanso;
        const isNow = isBlockNow(b, nm);
        return `<div class="block ${c[b.id] ? 'done' : ''} ${isNow ? 'now' : ''}" style="--c:${cat.c}" data-action="check" data-id="${esc(b.id)}" role="button" tabindex="0" aria-pressed="${Boolean(c[b.id])}">
          <span class="time">${b.start}–${b.end}</span>
          <span class="t">${cat.i} ${esc(b.title)}</span>
          <span class="chk" aria-hidden="true">${c[b.id] ? '✓' : ''}</span></div>`;
      }).join('') : '<p class="muted">Nenhum bloco para hoje. Ajuste na aba Rotina.</p>'}
    </div>`;
  },

  rotina() {
    const profiles = Object.entries(S.profiles || defaultProfiles(S.blocks));
    const activeId = S.activeProfile || 'padrao';
    const l = S.blocks.filter(b => b.days.includes(rotinaDay)).sort((a, b) => toMin(a.start) - toMin(b.start));
    const overlaps = findBlockOverlaps(S.blocks, rotinaDay);
    const e = editing === 'new' ? { id: 'new', start: '08:00', end: '09:00', cat: 'estudo', title: '', days: [rotinaDay] }
      : S.blocks.find(b => b.id === editing);
    const hours = {};
    l.forEach(b => {
      const catKey = CATS[b.cat] ? b.cat : 'descanso';
      hours[catKey] = (hours[catKey] || 0) + blockDurationMin(b.start, b.end) / 60;
    });
    return `
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Perfil de rotina</h2>
        <div class="row">
          <button type="button" class="btn sm" data-action="newprofile">+ Perfil</button>
          <button type="button" class="btn sm ghost" data-action="exportprofile" title="Exportar este perfil sem dados pessoais">Exportar</button>
          <button type="button" class="btn sm ghost" data-action="importprofile" title="Importar perfil (.json)">Importar</button>
          ${activeId !== 'padrao' ? `<button type="button" class="btn sm danger" data-action="delprofile" data-id="${esc(activeId)}">Excluir</button>` : ''}
        </div>
      </div>
      <div class="chips" style="margin-bottom:0">${profiles.map(([pid, p]) => `<button type="button" class="chip ${pid === activeId ? 'on' : ''}" data-action="switchprofile" data-id="${esc(pid)}" aria-pressed="${pid === activeId}">${esc(p.name)}</button>`).join('')}</div>
      <input type="file" id="importProfileFile" accept="application/json,.json" class="hidden">
    </div>
    ${overlaps.length ? `
    <div class="card alert">
      <div class="small"><b>⚠️ Sobreposição de horários neste dia:</b> ${overlaps.map(([a, b]) => `${esc(a.title)} (${a.start}–${a.end}) × ${esc(b.title)} (${b.start}–${b.end})`).join(' · ')}</div>
    </div>` : ''}
    <div class="chips">${DAYS.map((d, i) => `<button type="button" class="chip ${i === rotinaDay ? 'on' : ''}" data-action="rday" data-v="${i}" aria-pressed="${i === rotinaDay}">${d}</button>`).join('')}</div>
    ${e ? `
    <form class="card" data-form="block">
      <h2>${editing === 'new' ? 'Novo bloco' : 'Editar bloco'}</h2>
      <label>Título<input name="title" required value="${esc(e.title)}" placeholder="Ex.: Estudar Playwright"></label>
      <div class="grid3">
        <label>Início<input type="time" name="start" required value="${e.start}"></label>
        <label>Fim<input type="time" name="end" required value="${e.end}"></label>
        <label>Tipo<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${k === e.cat ? 'selected' : ''}>${v.i} ${v.n}</option>`).join('')}</select></label>
      </div>
      <div class="muted small" style="margin-bottom:4px">Dias da semana (blocos que passam da meia-noite também são aceitos)</div>
      <div class="chips">${DAYS.map((d, i) => `<label class="chip ${e.days.includes(i) ? 'on' : ''}" style="margin:0"><input type="checkbox" name="days" value="${i}" data-change="daychip" ${e.days.includes(i) ? 'checked' : ''} class="sr-only">${d}</label>`).join('')}</div>
      <div class="row">
        <button class="btn primary" type="submit">Salvar</button>
        <button class="btn ghost" type="button" data-action="cancel">Cancelar</button>
        ${editing !== 'new' ? `<button class="btn" type="button" data-action="dupblock" data-id="${esc(e.id)}">Duplicar</button>` : ''}
        ${editing !== 'new' ? `<button class="btn danger" type="button" data-action="delblock" data-id="${esc(e.id)}" style="margin-left:auto">Excluir</button>` : ''}
      </div>
    </form>` : ''}
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">${DAYS_LONG[rotinaDay][0].toUpperCase() + DAYS_LONG[rotinaDay].slice(1)}</h2>
        <button class="btn primary" data-action="newblock">+ Bloco</button>
      </div>
      ${l.map(b => { const cat = CATS[b.cat] || CATS.descanso; return `
        <div class="block" style="--c:${cat.c}" data-action="edit" data-id="${esc(b.id)}" role="button" tabindex="0">
          <span class="time">${b.start}–${b.end}</span><span class="t">${cat.i} ${esc(b.title)}</span><span class="muted" aria-hidden="true">✏️</span>
        </div>`; }).join('') || '<p class="muted">Dia livre.</p>'}
      <h3>Horas neste dia</h3>
      <div class="muted small">${Object.entries(hours).map(([k, h]) => { const cat = CATS[k] || CATS.descanso; return `${cat.i} ${cat.n}: ${h.toFixed(1).replace('.0', '')}h`; }).join(' · ') || '—'}</div>
    </div>
    <div class="card">
      <h2>🔔 Lembretes no celular</h2>
      <p class="muted">Exporte a rotina para o Google Agenda. Assim o celular avisa o horário de cada bloco, mesmo com o app fechado.</p>
      <button class="btn full" data-action="ics">Exportar rotina (.ics)</button>
      <p class="muted small">No computador: calendar.google.com → Configurações → Importar. Crie antes uma agenda “Rotina” e defina a notificação padrão (ex.: 5 min antes). Se mudar a rotina, basta importar de novo.</p>
    </div>
    <button class="btn ghost full" data-action="resetroutine">Restaurar rotina sugerida</button>`;
  },

  vagas() {
    const k = dkey(), ws = weekStart();
    const week = S.jobs.filter(j => inWeek(j.date, ws)).length;
    const active = S.jobs.filter(j => ['Entrevista', 'Teste técnico', 'Proposta'].includes(j.status)).length;
    const funnel = jobFunnel(S.jobs);
    const sources = [...new Set((feed?.jobs || []).map(j => j.src).filter(Boolean))].sort();
    const hiddenCount = Object.keys(S.feedHidden || {}).length;
    const ej = editingJob ? S.jobs.find(j => j.id === editingJob) : null;
    const jobTagsList = allJobTags(S.jobs);
    const tagStats = tagConversionStats(S.jobs);
    return `
    <div class="grid3">
      <div class="stat"><b>${jobsOn(k)}/${S.settings.jobsPerDay}</b><small>hoje</small></div>
      <div class="stat"><b>${week}</b><small>nesta semana</small></div>
      <div class="stat"><b>${active}</b><small>em processo</small></div>
    </div>
    ${funnel.total ? `
    <div class="card" style="margin-top:12px">
      <div class="row between">
        <h2 style="margin:0">📊 Funil de candidaturas</h2>
        <span class="muted small">Retorno: <b>${funnel.responseRate}%</b> · Entrevistas+: <b>${funnel.interviews}</b></span>
      </div>
      <div class="funnel">
        ${funnel.stages.filter(st => st.count > 0).map(st => `<button type="button" class="funnel-row" data-action="filterstatus" data-v="${esc(st.status)}" title="Filtrar por ${esc(st.status)}">
          <span class="funnel-label">${esc(st.status)}</span>
          <div class="bar" style="flex:1"><i style="width:${st.pct}%;background:${['Entrevista', 'Teste técnico', 'Proposta'].includes(st.status) ? 'var(--ok)' : st.status === 'Recusado' ? 'var(--bad)' : 'var(--accent)'}"></i></div>
          <span class="funnel-count">${st.count}</span>
        </button>`).join('')}
      </div>
      ${tagStats.length ? `
      <details style="margin-top:10px">
        <summary class="small">🏷️ Conversão por tag (${tagStats.length})</summary>
        <div class="funnel">
          ${tagStats.slice(0, 8).map(ts => `<button type="button" class="funnel-row" data-action="jobstag" data-v="${esc(ts.tag)}" title="Filtrar por #${esc(ts.tag)}">
            <span class="funnel-label">#${esc(ts.tag)}</span>
            <div class="bar" style="flex:1"><i style="width:${ts.responseRate}%;background:${ts.interviews ? 'var(--ok)' : 'var(--accent)'}"></i></div>
            <span class="muted small" style="min-width:96px;text-align:right">${ts.total}v · ${ts.responseRate}% · ${ts.interviews} ent.</span>
          </button>`).join('')}
        </div>
      </details>` : ''}
    </div>` : ''}
    <div class="card" id="mail-card" style="margin-top:12px">
      <h2>📧 Vaga que pede currículo por e-mail</h2>
      <p class="muted small">Viu um post no LinkedIn com "envie o CV para…"? Cole o texto aqui. O app acha o e-mail, o assunto e a vaga, e monta a mensagem com a sua pretensão.</p>
      <form data-form="mailparse"><textarea name="post" placeholder="Cole aqui o texto da vaga" style="min-height:90px">${esc(mailDraft?.post || '')}</textarea>
        <button class="btn primary full" type="submit" style="margin-top:6px">Gerar e-mail</button></form>
      ${mailDraft ? (mailDraft.to ? `
        <div style="margin-top:10px">
          <label>Para<input data-mail="to" value="${esc(mailDraft.to)}"></label>
          <label>Assunto<input data-mail="subject" value="${esc(mailDraft.subject)}"></label>
          <label>Mensagem<textarea data-mail="body" style="min-height:220px">${esc(mailDraft.body)}</textarea></label>
          <p class="muted small">⚠️ Revise e <b>anexe o PDF do currículo</b> antes de enviar.</p>
          <div class="grid2">
            <button class="btn primary" data-action="mailopen">Abrir no e-mail</button>
            <button class="btn" data-action="mailcopy">Copiar texto</button>
          </div>
        </div>` : '<p class="muted" style="margin-top:8px">Não achei nenhum e-mail nesse texto.</p>') : ''}
    </div>
    <div class="card">
      <div class="row between"><h2 style="margin:0">🤖 Vagas encontradas (${feedOpen().length})</h2>
        <div class="row">
          ${hiddenCount ? `<button class="btn sm ghost" data-action="feedrestore" title="Restaurar vagas ignoradas">Restaurar (${hiddenCount})</button>` : ''}
          <button class="icon" data-action="feedreload" title="Verificar nova coleta do robô" aria-label="Atualizar vagas" ${feedLoading ? 'disabled' : ''}>${feedLoading ? '⏳' : '🔄'}</button>
        </div>
      </div>
      <p class="muted small">Vagas remotas de QA buscadas pelo robô (10h e 18h), ordenadas por compatibilidade.
        ${feed?.updatedAt ? `Última coleta: <b>${new Date(feed.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</b>.` : 'Ainda não carregou (precisa de internet).'}
        ${feed?.stats ? ` · ${feed.stats.highFit} alta(s) · ${feed.stats.sourcesOk}/${feed.stats.sourcesOk + feed.stats.sourcesFailed} fontes ativas.` : ''}
        · <a href="https://github.com/saxons-kicks/rotina/actions/workflows/vagas.yml" target="_blank" rel="noopener">Rodar robô agora ↗</a></p>
      <div class="grid2" style="margin-bottom:8px">
        <input type="search" data-filter="feedQuery" aria-label="Buscar vagas encontradas" placeholder="Buscar título, empresa, skill..." value="${esc(feedQuery)}">
        <div class="grid2">
          <select data-change="feedFit" aria-label="Filtrar por compatibilidade">
            <option value="all" ${feedFit === 'all' ? 'selected' : ''}>Todas notas</option>
            <option value="alta" ${feedFit === 'alta' ? 'selected' : ''}>Alta</option>
            <option value="media" ${feedFit === 'media' ? 'selected' : ''}>Média</option>
            <option value="baixa" ${feedFit === 'baixa' ? 'selected' : ''}>Baixa</option>
          </select>
          <select data-change="feedSrc" aria-label="Filtrar por fonte">
            <option value="all" ${feedSrc === 'all' ? 'selected' : ''}>Todas fontes</option>
            ${sources.map(s => `<option value="${esc(s)}" ${feedSrc === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="feed-list">${renderFeedListHtml()}</div>
    </div>
    <form class="card" data-form="job">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">${ej ? 'Editar candidatura' : 'Nova candidatura'}</h2>
        ${ej ? `<button class="btn sm ghost" type="button" data-action="canceljob">Cancelar</button>` : ''}
      </div>
      <div class="grid2">
        <label>Empresa<input name="company" required value="${esc(ej?.company || '')}"></label>
        <label>Vaga<input name="role" required placeholder="QA Analyst, SDET..." value="${esc(ej?.role || '')}"></label>
      </div>
      <label>Link<input name="link" type="text" inputmode="url" placeholder="https:// ou mailto:" value="${esc(ej?.link || '')}"></label>
      <div class="grid2">
        <label>Data<input name="date" type="date" value="${esc(ej?.date || k)}" required></label>
        <label>Status<select name="status">${JOB_STATUS.map(s => `<option ${s === ej?.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      </div>
      <label>Anotações<input name="notes" placeholder="Recrutador, salário, próximos passos ou #tags..." value="${esc(ej?.notes || '')}"></label>
      <label>Tags (separadas por vírgula, opcional)<input name="tags" placeholder="c#, remoto-exterior, indicação" value="${esc((ej?.tags || []).join(', '))}"></label>
      <button class="btn primary full" type="submit">${ej ? 'Salvar alterações' : 'Adicionar'}</button>
    </form>
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Minhas candidaturas (${S.jobs.length})</h2>
        ${S.jobs.length ? `<button class="btn sm" data-action="csvjobs">Exportar CSV</button>` : ''}
      </div>
      ${S.jobs.length ? `
      <div class="grid2" style="margin-bottom:8px">
        <input type="search" data-filter="jobsQuery" aria-label="Buscar minhas candidaturas" placeholder="Filtrar empresa, vaga, nota..." value="${esc(jobsQuery)}">
        <select data-change="jobsStatus" aria-label="Filtrar candidaturas por status">
          <option value="all" ${jobsStatus === 'all' ? 'selected' : ''}>Todos os status</option>
          <option value="processo" ${jobsStatus === 'processo' ? 'selected' : ''}>Em processo</option>
          <option value="stale" ${jobsStatus === 'stale' ? 'selected' : ''}>Sem resposta (7+ dias)</option>
          ${JOB_STATUS.map(s => `<option value="${esc(s)}" ${jobsStatus === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
      </div>` : ''}
      ${jobTagsList.length ? `<div class="chips" role="group" aria-label="Filtrar candidaturas por tag">
        <button type="button" class="chip ${jobsTag === 'all' ? 'on' : ''}" data-action="jobstag" data-v="all">Todas tags</button>
        ${jobTagsList.map(x => `<button type="button" class="chip ${jobsTag === x.tag ? 'on' : ''}" data-action="jobstag" data-v="${esc(x.tag)}">#${esc(x.tag)} (${x.count})</button>`).join('')}
      </div>` : ''}
      <div id="jobs-list">${renderMyJobsListHtml()}</div>
    </div>
    <details class="card">
      <summary>💬 Mensagens prontas para LinkedIn (copia e cola manual)</summary>
      <p class="muted small" style="margin-top:8px">Envio sempre manual para manter sua conta segura. Copie e ajuste [Nome], [Vaga] e [Empresa].</p>
      ${NETWORKING_TEMPLATES.map(nt => `
      <div class="item">
        <div class="row between"><b>${esc(nt.title)}</b><button type="button" class="btn sm" data-action="copynet" data-id="${esc(nt.id)}">Copiar</button></div>
        <div class="muted small" style="margin-top:4px">${esc(nt.text)}</div>
      </div>`).join('')}
    </details>
    <div class="card">
      <h2>Onde procurar</h2>
      <div class="muted small">LinkedIn Vagas (filtro “remoto” + “últimas 24h”) · Gupy · ProgramaThor · Remotar · Glassdoor · Indeed · Wellfound · grupos de QA no Telegram/Discord · ex-colegas do IAtec e da GFT (mande mensagem direta pedindo indicação).</div>
    </div>`;
  },

  uber() {
    const k = dkey(), ws = weekStart();
    const wk = S.uber.filter(u => inWeek(u.date, ws));
    const sum = (arr, f) => arr.reduce((a, u) => a + num(u[f]), 0);
    const wGross = sum(wk, 'gross'), wCost = sum(wk, 'costs'), wNet = wGross - wCost, wH = sum(wk, 'hours'), wKm = sum(wk, 'km');
    const mo = S.uber.filter(u => inMonth(u.date));
    const mNet = sum(mo, 'gross') - sum(mo, 'costs'), mH = sum(mo, 'hours'), mKm = sum(mo, 'km');
    const goal = weeklyGoal(), pct = goal ? Math.max(0, Math.min(1, wNet / goal)) : 0;
    const pace = uberGoalPace(S.uber, S.settings.monthlyBills);
    const bestDay = bestUberDayOfWeek(S.uber);
    const days7 = uberLast7Days(S.uber);
    const sorted = [...S.uber].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const list = showAllUber ? sorted : sorted.slice(0, 30);
    const eu = editingUber ? S.uber.find(u => u.id === editingUber) : null;
    return `
    <div class="card">
      <h2>Semana (seg–dom)</h2>
      <div class="grid2">
        <div class="stat"><b>${money(wNet)}</b><small>líquido</small></div>
        <div class="stat"><b>${wH ? money(wNet / wH) : '—'}</b><small>por hora (líquido)</small></div>
        <div class="stat"><b>${wH.toFixed(1).replace('.0', '')} h</b><small>rodadas</small></div>
        <div class="stat"><b>${wKm ? money(wNet / wKm) : '—'}</b><small>por km (líquido)</small></div>
      </div>
      ${goal ? `
        <h3>Meta semanal para as contas: ${money(goal)}</h3>
        <div class="bar"><i style="width:${pct * 100}%;background:${pct >= 1 ? 'var(--ok)' : 'var(--warn)'}"></i></div>
        <div class="muted small" style="margin-top:4px">${wNet >= goal ? 'Meta da semana batida! 🎉' : `Faltam ${money(goal - wNet)}`}</div>`
        : '<p class="muted small">Defina o total das contas do mês na aba <b>Eu</b> para ver sua meta semanal.</p>'}
      <div class="muted small" style="margin-top:8px">Mês atual: <b>${money(mNet)}</b> líquido${num(S.settings.monthlyBills) ? ` de ${money(S.settings.monthlyBills)} em contas` : ''}${mH ? ` · ${money(mNet / mH)}/h` : ''}${mKm ? ` · ${money(mNet / mKm)}/km` : ''}.</div>
      ${pace.goalMonth ? `<div class="muted small" style="margin-top:4px">Ritmo para fechar as contas: ${pace.monthRemaining > 0 ? `<b>${money(pace.dailyTargetMonth)}/dia</b> nos próximos ${pace.daysLeftInMonth} dia(s) do mês` : '<b>Contas do mês cobertas! 🎉</b>'}${pace.weekRemaining > 0 ? ` · <b>${money(pace.dailyTargetWeek)}/dia</b> na semana` : ''}.</div>` : ''}
      ${bestDay ? `<div class="muted small" style="margin-top:4px">📈 Melhor dia no seu histórico: <b>${esc(bestDay.label)}</b> (média ${money(bestDay.avgNet)} em ${bestDay.n} dia(s)).</div>` : ''}
      <div class="row between" style="margin-top:12px">
        <h3 style="margin:0">${uberChartMode === '6m' ? 'Últimos 6 meses (líquido e R$/h)' : 'Últimos 7 dias (líquido)'}</h3>
        <div class="row">
          <button type="button" class="chip ${uberChartMode === '7d' ? 'on' : ''}" data-action="uberchart" data-v="7d">7 dias</button>
          <button type="button" class="chip ${uberChartMode === '6m' ? 'on' : ''}" data-action="uberchart" data-v="6m">6 meses</button>
        </div>
      </div>
      <div class="chart-wrap">${uberChartMode === '6m' ? renderUberMonthlySVG(uberLast6Months(S.uber), num(S.settings.monthlyBills)) : renderUberChartSVG(days7, goal ? goal / 6 : 0)}</div>
    </div>
    <form class="card" data-form="uber">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">${eu ? 'Editar dia' : 'Registrar dia'}</h2>
        ${eu ? `<button class="btn sm ghost" type="button" data-action="canceluber">Cancelar</button>` : ''}
      </div>
      <div class="grid2">
        <label>Data<input type="date" name="date" value="${esc(eu?.date || k)}" required></label>
        <label>Horas online<input name="hours" inputmode="decimal" placeholder="8,5" value="${eu && num(eu.hours) ? String(eu.hours).replace('.', ',') : ''}"></label>
        <label>Ganho bruto (R$)<input name="gross" inputmode="decimal" required placeholder="250,00" value="${eu ? String(eu.gross).replace('.', ',') : ''}"></label>
        <label>Gastos (combustível etc.)<input name="costs" inputmode="decimal" placeholder="80,00" value="${eu && num(eu.costs) ? String(eu.costs).replace('.', ',') : ''}"></label>
        <label>Km rodados<input name="km" inputmode="decimal" placeholder="180" value="${eu && num(eu.km) ? String(eu.km).replace('.', ',') : ''}"></label>
      </div>
      <button class="btn primary full" type="submit">${eu ? 'Salvar alterações' : 'Salvar'}</button>
    </form>
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Histórico (${sorted.length})</h2>
        ${sorted.length ? `<button class="btn sm" data-action="csvuber">Exportar CSV</button>` : ''}
      </div>
      ${list.map(u => { const net = num(u.gross) - num(u.costs); return `
        <div class="item row between">
          <div><b>${fmtDate(u.date)}</b> <span class="muted small">${num(u.hours) ? num(u.hours) + 'h' : ''} ${num(u.km) ? '· ' + num(u.km) + 'km' : ''}</span>
          <div class="muted small">bruto ${money(u.gross)} · gastos ${money(u.costs)}</div></div>
          <div class="row"><b>${money(net)}</b>
            <button class="icon" data-action="edituber" data-id="${esc(u.id)}" title="Editar registro" aria-label="Editar registro">✏️</button>
            <button class="icon" data-action="deluber" data-id="${esc(u.id)}" title="Excluir registro" aria-label="Excluir registro">🗑️</button>
          </div>
        </div>`; }).join('') || '<p class="muted">Nenhum registro ainda.</p>'}
      ${sorted.length > 30 ? `<button class="btn ghost full" style="margin-top:8px" data-action="toggleuber">${showAllUber ? 'Mostrar apenas 30 mais recentes' : `Ver todos (${sorted.length})`}</button>` : ''}
    </div>`;
  },

  estudo() {
    const ws = weekStart();
    const wMin = S.study.filter(s => inWeek(s.date, ws)).reduce((a, s) => a + num(s.minutes), 0);
    const rawGoal = num(S.settings.studyWeekMin);
    const done = S.roadmap.filter(r => r.done).length;
    const tracks = roadmapByTrack(S.roadmap);
    const sorted = [...S.study].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const recent = showAllStudy ? sorted : sorted.slice(0, 15);
    const es = editingStudy ? S.study.find(s => s.id === editingStudy) : null;
    const tm = S.timer || defaultTimer();
    const elapsed = timerElapsedSec(tm);
    const allQs = allInterviewQuestions(S);
    const masteredCount = allQs.filter(q => S.interviewNotes?.[q.id]?.mastered).length;
    const topics = [...new Set(allQs.map(q => q.topic))];
    const filteredQs = filterInterviewQuestions(allQs, S.interviewNotes, { topic: interviewTopic, onlyPending: interviewPendingOnly });
    const preDone = PRE_INTERVIEW_CHECKLIST.filter(i => S.preInterview?.[i.id]).length;
    const pitchStats = estimateSpeechSec(S.pitch || '');
    const study6m = studyLast6Months(S.study);
    const studyMonthGoal = Math.round(rawGoal * 52 / 12);
    const study6mTotal = study6m.reduce((a, m) => a + m.minutes, 0);
    return `
    <div class="chips">
      <button type="button" class="chip ${studySection === 'trilha' ? 'on' : ''}" data-action="studysec" data-v="trilha">📚 Trilha e sessões</button>
      <button type="button" class="chip ${studySection === 'entrevista' ? 'on' : ''}" data-action="studysec" data-v="entrevista">🎤 Revisão de Entrevista (${masteredCount}/${allQs.length})</button>
    </div>
    ${studySection === 'entrevista' ? `
    ${quizState ? (() => {
      if (quizState.done) {
        return `<div class="card help">
          <h2>⚡ Revisão rápida concluída</h2>
          <p>Você marcou <b>${quizState.score} de ${quizState.items.length}</b> pergunta(s) como dominada(s). Seu progresso já foi salvo nos flashcards.</p>
          <div class="row">
            <button type="button" class="btn primary" data-action="quizstart">Nova revisão (5)</button>
            <button type="button" class="btn ghost" data-action="quizclose">Voltar aos flashcards</button>
          </div>
        </div>`;
      }
      const cur = quizState.items[quizState.idx];
      return `<div class="card help">
        <div class="row between" style="margin-bottom:8px">
          <h2 style="margin:0">⚡ Revisão rápida (${quizState.idx + 1}/${quizState.items.length})</h2>
          <button type="button" class="btn sm ghost" data-action="quizclose">Sair</button>
        </div>
        <span class="tag">${esc(cur.topic)}</span>
        <div class="flash-q" style="margin-top:8px">${esc(cur.q)}</div>
        ${quizState.revealed ? `
          <div class="flash-a">${esc(cur.a || 'Sem resposta-guia cadastrada.')}</div>
          <div class="grid2" style="margin-top:10px">
            <button type="button" class="btn primary" data-action="quizanswer" data-v="1">✓ Acertei (domino)</button>
            <button type="button" class="btn" data-action="quizanswer" data-v="0">↻ Preciso revisar</button>
          </div>` : `<button type="button" class="btn primary full" style="margin-top:8px" data-action="quizreveal">Mostrar resposta-guia</button>`}
      </div>`;
    })() : ''}
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">🎤 Flashcards QA / SDET / C# / IA</h2>
        <span class="muted small">Dominadas: <b>${masteredCount}/${allQs.length}</b></span>
      </div>
      <div class="row between" style="margin-bottom:8px">
        <span class="muted small">Pratique em voz alta, revele a resposta-guia e anote seu exemplo prático (STAR).</span>
        <button type="button" class="btn sm primary" data-action="quizstart">⚡ Revisão rápida (5)</button>
      </div>
      <div class="chips">
        <button type="button" class="chip ${interviewTopic === 'all' ? 'on' : ''}" data-action="iqtopic" data-v="all">Todos</button>
        ${topics.map(tp => `<button type="button" class="chip ${interviewTopic === tp ? 'on' : ''}" data-action="iqtopic" data-v="${esc(tp)}">${esc(tp)}</button>`).join('')}
        <button type="button" class="chip ${interviewPendingOnly ? 'on' : ''}" data-action="iqpending">Só para revisar</button>
      </div>
      ${filteredQs.map(item => {
        const st = S.interviewNotes?.[item.id] || {};
        const isOpen = openAnswers.has(item.id);
        const isCustom = !DEFAULT_INTERVIEW_QA.some(d => d.id === item.id);
        return `
        <div class="flashcard ${st.mastered ? 'mastered' : ''}">
          <div class="row between">
            <span class="tag">${esc(item.topic)}</span>
            <div class="row">
              <button type="button" class="btn sm ${st.mastered ? 'primary' : 'ghost'}" data-action="iqmaster" data-id="${esc(item.id)}">${st.mastered ? '✓ Domino' : 'Revisar'}</button>
              ${isCustom ? `<button type="button" class="icon" data-action="deliq" data-id="${esc(item.id)}" title="Excluir pergunta" aria-label="Excluir pergunta">🗑️</button>` : ''}
            </div>
          </div>
          <div class="flash-q">${esc(item.q)}</div>
          <button type="button" class="btn sm" data-action="iqreveal" data-id="${esc(item.id)}">${isOpen ? 'Ocultar resposta-guia' : 'Mostrar resposta-guia'}</button>
          ${isOpen ? `<div class="flash-a">${esc(item.a || 'Sem resposta-guia cadastrada.')}</div>` : ''}
          <label style="margin-top:8px;margin-bottom:0">Minha resposta / caso prático (STAR)
            <textarea data-iqnote="${esc(item.id)}" placeholder="Ex.: No IAtec enfrentei... fiz... resultado foi...">${esc(st.note || '')}</textarea>
          </label>
        </div>`;
      }).join('') || '<p class="muted">Nenhuma pergunta neste filtro. Parabéns pelo domínio! 🎉</p>'}
    </div>
    <details class="card">
      <summary>🎙️ Pitch pessoal — 1 min sobre mim${pitchStats.words ? ` (~${pitchStats.sec}s)` : ''}</summary>
      <div style="margin-top:8px">
        <p class="muted small">Treine sua apresentação em 45s–75s (quem é você, experiência em QA/automação, um resultado real e o que busca). Salvo só neste aparelho.</p>
        <textarea data-change="pitch" style="min-height:110px" placeholder="Ex.: Sou Mateus, QA com +4 anos em testes web, mobile, APIs REST e automação com C#/Selenium e Cypress...">${esc(S.pitch || '')}</textarea>
        <div class="row between" style="margin-top:6px">
          <span id="pitch-stats" class="muted small">${pitchStats.words} palavra(s) · ~${pitchStats.sec}s falando</span>
          <button type="button" class="btn sm" data-action="copypitch">Copiar pitch</button>
        </div>
      </div>
    </details>
    <details class="card">
      <summary>✅ Checklist pré-entrevista (${preDone}/${PRE_INTERVIEW_CHECKLIST.length} prontos)</summary>
      <div style="margin-top:8px">
        ${PRE_INTERVIEW_CHECKLIST.map(it => {
          const ok = Boolean(S.preInterview?.[it.id]);
          return `<div class="check-item ${ok ? 'done' : ''}">
            <input type="checkbox" data-change="preiq" data-id="${esc(it.id)}" aria-label="${esc(it.text)}" ${ok ? 'checked' : ''}>
            <span style="flex:1">${esc(it.text)}</span>
          </div>`;
        }).join('')}
        ${preDone ? `<button type="button" class="btn sm ghost" style="margin-top:6px" data-action="resetpreiq">Resetar checklist</button>` : ''}
      </div>
    </details>
    <form class="card" data-form="customq">
      <h2>Adicionar pergunta de entrevista</h2>
      <div class="grid2">
        <label>Tema<select name="topic">${['QA', 'Automação', 'C#/.NET', 'API & SQL', 'IA & CI/CD', 'Segurança', 'Comportamental'].map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>Pergunta<input name="q" required placeholder="Ex.: Como testar webhooks assíncronos?"></label>
      </div>
      <label>Resposta-guia (opcional)<textarea name="a" placeholder="Pontos-chave para lembrar na hora..."></textarea></label>
      <button class="btn primary full" type="submit">Adicionar pergunta</button>
    </form>` : `
    <div class="card">
      ${feed?.market?.length ? `
      <h2>📊 O que o mercado de QA está pedindo</h2>
      <div class="muted small" style="margin-bottom:8px">Baseado nas vagas que o robô coletou. ✅ você já tem · 📚 vale estudar</div>
      ${feed.market.slice(0, 10).map(t => `<div class="row" style="gap:8px;margin-bottom:4px"><span style="width:130px">${t.mine ? '✅' : '📚'} ${esc(t.name)}</span>
        <div class="bar" style="flex:1"><i style="width:${t.pct}%;background:${t.mine ? 'var(--ok)' : 'var(--accent)'}"></i></div><span class="muted small" style="width:36px;text-align:right">${t.pct}%</span></div>`).join('')}
      <hr style="border-color:var(--border);margin:12px 0">` : ''}
      <h2>Semana: ${wMin}${rawGoal ? ` / ${rawGoal}` : ''} min</h2>
      <div class="bar"><i style="width:${rawGoal ? Math.min(100, wMin / rawGoal * 100) : (wMin > 0 ? 100 : 0)}%"></i></div>
      <details style="margin-top:12px">
        <summary class="small">📈 Últimos 6 meses (${formatMinutesShort(study6mTotal)}${studyMonthGoal ? ` · meta ~${formatMinutesShort(studyMonthGoal)}/mês` : ''})</summary>
        <div class="chart-wrap">${renderStudyMonthlySVG(study6m, studyMonthGoal)}</div>
      </details>
    </div>
    <div class="card">
      <div class="row between"><h2 style="margin:0">⏱️ Timer de estudo</h2>
        <span class="muted small">${tm.targetMin ? `Foco ${tm.targetMin} min` : 'Cronômetro livre'}</span></div>
      <div class="chips" style="margin-top:8px">
        ${[25, 45, 60, 0].map(m => `<button type="button" class="chip ${tm.targetMin === m ? 'on' : ''}" data-action="timerpreset" data-v="${m}">${m ? m + ' min' : 'Livre'}</button>`).join('')}
      </div>
      <div id="timer-display" class="timer-display">${formatTimer(timerDisplaySec(tm))}</div>
      <div class="grid3">
        <button type="button" class="btn primary" data-action="timertoggle">${tm.running ? 'Pausar' : (elapsed ? 'Continuar' : 'Iniciar')}</button>
        <button type="button" class="btn" data-action="timerfinish" ${elapsed < 10 ? 'disabled' : ''}>Registrar</button>
        <button type="button" class="btn ghost" data-action="timerreset">Zerar</button>
      </div>
    </div>
    <form class="card" id="study-form" data-form="study">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">${es ? 'Editar estudo' : 'Registrar estudo'}</h2>
        ${es ? `<button class="btn sm ghost" type="button" data-action="cancelstudy">Cancelar</button>` : ''}
      </div>
      <div class="grid2">
        <label>Data<input type="date" name="date" value="${esc(es?.date || dkey())}" required></label>
        <label>Minutos<input name="minutes" inputmode="numeric" required placeholder="60" value="${esc(es ? String(es.minutes) : studyDraftMin)}"></label>
      </div>
      <label>O que estudou<input name="topic" required placeholder="Playwright: fixtures" value="${esc(es?.topic || '')}"></label>
      <button class="btn primary full" type="submit">${es ? 'Salvar alterações' : 'Salvar'}</button>
    </form>
    <div class="card">
      <h2>Trilha Quality Engineer + Dev + IA (${done}/${S.roadmap.length})</h2>
      <p class="muted small">QA continua sendo a sua base: cada fase mistura [QA], [Dev] (C#/.NET com o Balta) e [IA]. Toque em uma área para filtrar.</p>
      ${tracks.length ? `<div style="margin-bottom:10px">${tracks.map(tr => `<button type="button" class="funnel-row" data-action="roadtag" data-v="${esc(tr.tag)}" aria-pressed="${roadFilterTag === tr.tag}">
        <span class="small" style="width:76px"><b>${esc(tr.tag)}</b></span>
        <div class="bar" style="flex:1"><i style="width:${tr.pct}%;background:${roadFilterTag === tr.tag ? 'var(--accent)' : 'var(--ok)'}"></i></div>
        <span class="muted small" style="width:42px;text-align:right">${tr.done}/${tr.total}</span>
      </button>`).join('')}</div>` : ''}
      <div class="chips">
        ${[['all', 'Todos'], ['pending', 'Pendentes'], ['done', 'Concluídos']].map(([val, lbl]) => `<button type="button" class="chip ${roadFilterStatus === val ? 'on' : ''}" data-action="roadstatus" data-v="${val}">${lbl}</button>`).join('')}
        ${roadFilterTag !== 'all' ? `<button type="button" class="chip on" data-action="roadtag" data-v="all">${esc(roadFilterTag)} ✕</button>` : ''}
      </div>
      ${filterRoadmap(S.roadmap, { status: roadFilterStatus, tag: roadFilterTag }).map(r => `
        <div class="check-item ${r.done ? 'done' : ''}">
          <input type="checkbox" data-change="road" data-id="${esc(r.id)}" aria-label="${esc(r.text)}" ${r.done ? 'checked' : ''}>
          <span style="flex:1">${esc(r.text)}</span>
          <button class="icon" data-action="delroad" data-id="${esc(r.id)}" title="Remover item da trilha" aria-label="Remover item da trilha">✕</button>
        </div>`).join('') || '<p class="muted small">Nenhum item neste filtro.</p>'}
      <form class="row" data-form="road" style="margin-top:8px; flex-wrap:nowrap">
        <input name="text" placeholder="Adicionar item à trilha" required>
        <button class="btn" type="submit" aria-label="Adicionar item">+</button>
      </form>
    </div>
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Últimas sessões (${sorted.length})</h2>
        ${sorted.length ? `<button class="btn sm" data-action="csvstudy">Exportar CSV</button>` : ''}
      </div>
      ${recent.map(s => `<div class="item row between"><span><b>${fmtDate(s.date)}</b> · ${esc(s.topic)}</span>
        <span class="row">${num(s.minutes)} min
          <button class="icon" data-action="editstudy" data-id="${esc(s.id)}" title="Editar sessão" aria-label="Editar sessão">✏️</button>
          <button class="icon" data-action="delstudy" data-id="${esc(s.id)}" title="Excluir sessão" aria-label="Excluir sessão">🗑️</button>
        </span></div>`).join('') || '<p class="muted">Nenhuma sessão ainda.</p>'}
      ${sorted.length > 15 ? `<button class="btn ghost full" style="margin-top:8px" data-action="togglestudy">${showAllStudy ? 'Mostrar apenas 15 mais recentes' : `Ver todas (${sorted.length})`}</button>` : ''}
    </div>`}`;
  },

  eu() {
    const k = dkey(), m = S.mood[k] || {};
    const last14 = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return dkey(d); });
    const diaryHistory = Object.entries(S.mood)
      .filter(([dk, v]) => dk !== k && (v?.win?.trim() || v?.grat?.trim()))
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 7);
    const bk = daysSinceBackup();
    const theme = S.settings.theme || 'system';
    const rawStateLen = typeof localStorage !== 'undefined' ? (localStorage.getItem(KEY) || '').length : 0;
    const rawFeedLen = typeof localStorage !== 'undefined' ? (localStorage.getItem('rotina.feed') || '').length : 0;
    const diag = storageDiagnostics(S, rawStateLen, rawFeedLen);
    const weeks4 = last4WeeksSummary(S);
    const delta = weekOverWeekDelta(weeks4);
    return `
    ${installPrompt ? `
    <div class="card alert row between">
      <span class="muted">📲 Instale o Rotina na tela inicial para abrir como app offline.</span>
      <button class="btn primary sm" data-action="installapp">Instalar</button>
    </div>` : ''}
    <div class="card">
      <h2>Diário de hoje</h2>
      <div class="moods" style="margin-bottom:10px">${MOODS.map((e, i) => `<button type="button" data-action="mood" data-v="${i}" class="${m.score === i ? 'on' : ''}" aria-label="Humor: ${MOOD_LABELS[i]}" aria-pressed="${m.score === i}">${e}</button>`).join('')}</div>
      <label>Uma vitória de hoje (por menor que seja)<textarea data-change="win" data-date="${k}">${esc(m.win)}</textarea></label>
      <label>Sou grato por...<textarea data-change="grat" data-date="${k}">${esc(m.grat)}</textarea></label>
      <h3>Últimos 14 dias</h3>
      <div class="row" style="gap:2px;font-size:1.2rem">${last14.map(d => `<span title="${fmtDate(d)}">${S.mood[d]?.score != null ? MOODS[S.mood[d].score] : '·'}</span>`).join('')}</div>
      ${diaryHistory.length ? `
      <h3>Anotações recentes</h3>
      ${diaryHistory.map(([dk, v]) => `<div class="item small">
        <b>${fmtDate(dk)}</b> ${v.score != null ? MOODS[v.score] : ''}
        ${v.win?.trim() ? `<div>🏆 ${esc(v.win.trim())}</div>` : ''}
        ${v.grat?.trim() ? `<div class="muted">🙏 ${esc(v.grat.trim())}</div>` : ''}
      </div>`).join('')}` : ''}
    </div>
    <div class="card help">
      <h2>💜 Apoio</h2>
      <p class="muted small">CVV: ligue <a href="tel:188">188</a> (24h, gratuito) ou <a href="https://cvv.org.br" target="_blank" rel="noopener">cvv.org.br</a>. CAPS e UBS do seu município atendem saúde mental pelo SUS. Se você foi demitido sem justa causa, confira <b>seguro-desemprego</b> e <b>saque do FGTS</b> no app da Carteira de Trabalho Digital e no app FGTS.</p>
    </div>
    <form class="card" data-form="settings">
      <h2>Aparência e metas</h2>
      <label>Tema
        <select name="theme">
          <option value="system" ${theme === 'system' ? 'selected' : ''}>Automático (sistema)</option>
          <option value="dark" ${theme === 'dark' ? 'selected' : ''}>Escuro</option>
          <option value="light" ${theme === 'light' ? 'selected' : ''}>Claro</option>
        </select>
      </label>
      <label>Total das contas do mês (R$)<input name="monthlyBills" inputmode="decimal" value="${num(S.settings.monthlyBills) || ''}" placeholder="3500"></label>
      <div class="grid3">
        <label>Candidaturas/dia<input name="jobsPerDay" inputmode="numeric" value="${S.settings.jobsPerDay}"></label>
        <label>Estudo/semana (min)<input name="studyWeekMin" inputmode="numeric" value="${S.settings.studyWeekMin}"></label>
        <label>Dia “cumprido” (%)<input name="threshold" inputmode="numeric" value="${S.settings.threshold}"></label>
      </div>
      <h3>Candidatura por e-mail</h3>
      <div class="grid2">
        <label>Pretensão CLT (R$)<input name="salaryCLT" inputmode="decimal" value="${num(S.settings.salaryCLT) || ''}" placeholder="0"></label>
        <label>Pretensão PJ (R$)<input name="salaryPJ" inputmode="decimal" value="${num(S.settings.salaryPJ) || ''}" placeholder="0"></label>
      </div>
      <label>Telefone na assinatura<input name="phone" inputmode="tel" value="${esc(S.settings.phone || '')}" placeholder="(00) 00000-0000"></label>
      <p class="muted small">Pretensão e telefone ficam só neste aparelho (não vão para o GitHub).</p>
      <label>Modelo do e-mail ({saudacao}, {vaga}, {pretensao} e {telefone} são preenchidos sozinhos)<textarea name="emailTemplate" style="min-height:160px">${esc(S.settings.emailTemplate)}</textarea></label>
      <button class="btn primary full" type="submit">Salvar metas</button>
    </form>
    <div class="card">
      <h2>🔔 Lembretes locais e som</h2>
      <p class="muted small">Avisa o início dos blocos e o fim do timer enquanto o app estiver aberto (100% offline, opcional).</p>
      <div class="grid2">
        <button type="button" class="btn ${S.settings.notifyBlocks ? 'primary' : ''}" data-action="togglenotify">${S.settings.notifyBlocks ? '✓ Notificações ativas' : 'Ativar notificações'}</button>
        <button type="button" class="btn ${S.settings.soundAlerts ? 'primary' : ''}" data-action="togglesound">${S.settings.soundAlerts ? '🔊 Som ligado' : '🔇 Som desligado'}</button>
      </div>
    </div>
    <div class="card">
      <h2>💾 Backup e relatório</h2>
      <p class="muted small">Os dados ficam só neste aparelho. Faça backup toda semana (mande o arquivo para seu e-mail ou Drive). ${bk === null ? 'Nenhum backup feito ainda.' : `Último: há ${bk} dia(s).`}</p>
      <div class="grid2">
        <button class="btn" data-action="export">Exportar backup</button>
        <button class="btn" data-action="import">Importar backup</button>
      </div>
      <div class="grid2" style="margin-top:8px">
        <button class="btn" data-action="printreport">🖨️ Relatório (PDF)</button>
        <button class="btn" data-action="exportdiary">📝 Diário (.md)</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" class="hidden">
      ${pendingBackup ? `
      <div class="card alert" style="margin-top:10px;margin-bottom:0">
        <h3 style="margin-top:0">📂 Prévia do backup — escolha o que restaurar</h3>
        <p class="muted small">Conteúdo: ${esc(pendingBackup.summary)}.</p>
        ${BACKUP_SECTIONS.map(([sec, lbl]) => `
        <div class="check-item">
          <input type="checkbox" data-change="bksec" data-id="${sec}" ${pendingBackup.sections.includes(sec) ? 'checked' : ''}>
          <span>${lbl}</span>
        </div>`).join('')}
        <div class="row" style="margin-top:8px">
          <button type="button" class="btn primary sm" data-action="applybackup">Restaurar selecionados</button>
          <button type="button" class="btn sm ghost" data-action="cancelbackup">Cancelar</button>
        </div>
      </div>` : ''}
    </div>
    <details class="card">
      <summary>📅 Evolução das últimas 4 semanas</summary>
      <table class="weeks-table" aria-label="Resumo comparativo das últimas 4 semanas">
        <thead><tr><th>Semana</th><th>Vagas</th><th>Uber</th><th>Estudo</th><th>Rotina</th></tr></thead>
        <tbody>
          ${weeks4.map(w => `<tr>
            <td>${esc(w.label)} ${w.mood !== '—' ? w.mood : ''}</td>
            <td>${w.jobs}</td>
            <td>${money(w.uberNet).replace(',00', '')}</td>
            <td>${w.study}m</td>
            <td>${w.routine}%</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <p class="muted small" style="margin-top:8px">Semana atual vs anterior: vagas <b>${fmtDelta(delta.jobs)}</b> · Uber <b>${delta.uberNet >= 0 ? '+' : ''}${money(delta.uberNet).replace(',00', '')}</b> · estudo <b>${fmtDelta(delta.study, ' min')}</b> · rotina <b>${fmtDelta(delta.routine, '%')}</b>.</p>
      <button type="button" class="btn sm" style="margin-top:6px" data-action="copyweek">📋 Copiar resumo semanal</button>
    </details>
    <details class="card">
      <summary>🛠️ Diagnóstico e armazenamento (${diag.kbUsed} KB)</summary>
      <div class="muted small" style="margin-top:8px">
        Dados pessoais: <b>${diag.kbUsed} KB</b> · Cache de vagas: <b>${diag.feedKb} KB</b><br>
        Registros: ${diag.counts.profiles} perfis · ${diag.counts.blocks} blocos · ${diag.counts.checks} dias marcados · ${diag.counts.jobs} candidaturas · ${diag.counts.uber} dias de Uber · ${diag.counts.study} sessões de estudo.
      </div>
      <button type="button" class="btn sm ghost" style="margin-top:8px" data-action="clearfeedcache">Limpar cache de vagas e recarregar</button>
    </details>
    <p class="muted small" style="text-align:center">Rotina · funciona offline · atalhos 1–6, /, t, ? · feito para recomeçar 💪</p>`;
  },
};

function resolveTheme(pref = S?.settings?.theme || 'system') {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  return 'dark';
}
function applyTheme() {
  if (typeof document === 'undefined') return;
  const pref = S?.settings?.theme || 'system';
  const eff = resolveTheme(pref);
  document.documentElement.dataset.theme = eff;
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', eff === 'light' ? '#f1f5f9' : '#0f172a');
  const btn = $('#themeBtn');
  if (btn) {
    const icon = pref === 'system' ? '🌓' : eff === 'light' ? '☀️' : '🌙';
    const label = pref === 'system' ? 'Tema automático (toque para alternar)' : eff === 'light' ? 'Tema claro (toque para alternar)' : 'Tema escuro (toque para alternar)';
    btn.textContent = icon;
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }
}

let toastTimer = null;
let undoHandler = null;
function showToast(message, undoFn = null) {
  if (typeof document === 'undefined') return;
  const el = $('#toast');
  if (!el) return;
  undoHandler = typeof undoFn === 'function' ? undoFn : null;
  el.innerHTML = `<span>${esc(message)}</span>${undoHandler ? '<button type="button" class="btn sm primary" data-action="undo">Desfazer</button>' : ''}`;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.add('hidden'); undoHandler = null; }, undoHandler ? 6500 : 4000);
}

function playChime() {
  try {
    const AudioCtx = typeof AudioContext !== 'undefined' ? AudioContext : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    for (const [freq, start] of [[523.25, 0], [659.25, 0.14]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.08, now + start);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.25);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + start); osc.stop(now + start + 0.26);
    }
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch { /* áudio indisponível */ }
}
function sendLocalNotification(title, body) {
  if (S?.settings?.soundAlerts) playChime();
  if (!S?.settings?.notifyBlocks) return;
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body, icon: 'icon-192.png' });
    }
  } catch { /* navegador sem Notification API */ }
}
function printMonthlyReport() {
  const area = $('#printArea');
  if (!area) return;
  area.innerHTML = renderMonthlyReportHTML(monthReport(S));
  if (typeof window !== 'undefined' && typeof window.print === 'function') window.print();
}
function updateNetBadge() {
  const badge = $('#netBadge');
  if (!badge || typeof navigator === 'undefined') return;
  badge.classList.toggle('hidden', navigator.onLine !== false);
}

const TITLES = { hoje: 'Hoje', rotina: 'Rotina', vagas: 'Vagas', uber: 'Uber', estudo: 'Estudo', eu: 'Eu' };
const TAB_ORDER = ['hoje', 'rotina', 'vagas', 'uber', 'estudo', 'eu'];
function render() {
  applyTheme();
  updateNetBadge();
  $('#view').innerHTML = views[tab]();
  $('#title').textContent = TITLES[tab];
  document.querySelectorAll('.tabs button').forEach(b => {
    const active = b.dataset.tab === tab;
    b.classList.toggle('active', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

/* ---------- ações ---------- */
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
}
const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function exportICSContent(blocks = S.blocks, refDate = new Date()) {
  const stamp = refDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rotina//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Rotina'];
  for (const b of blocks) {
    const days = [...new Set((Array.isArray(b.days) ? b.days : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
    const start = normalizeTime(b.start), end = normalizeTime(b.end);
    if (!days.length || !start || !end || toMin(start) === toMin(end)) continue;
    const d = new Date(refDate); d.setHours(0, 0, 0, 0);
    for (let step = 0; step < 7 && !days.includes(d.getDay()); step++) d.setDate(d.getDate() + 1);
    if (!days.includes(d.getDay())) continue;
    const ds = dkey(d).replace(/-/g, '');
    const endDate = new Date(d);
    if (toMin(end) < toMin(start)) endDate.setDate(endDate.getDate() + 1);
    const de = dkey(endDate).replace(/-/g, '');
    const cat = CATS[b.cat] || CATS.descanso;
    L.push('BEGIN:VEVENT', `UID:${b.id}@rotina`, `DTSTAMP:${stamp}`,
      `DTSTART:${ds}T${start.replace(':', '')}00`, `DTEND:${de}T${end.replace(':', '')}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${days.map(i => ICS_DAYS[i]).join(',')}`,
      `SUMMARY:${icsEsc(cat.i + ' ' + b.title)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(b.title)}`, 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
function exportICS() {
  download('rotina.ics', exportICSContent(S.blocks), 'text/calendar');
  showToast('Arquivo rotina.ics exportado.');
}
function exportJobsCSV() {
  const rows = [...S.jobs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(j => [j.date, j.company, j.role, j.status, j.link, parseJobTags(j.tags, j.notes).map(tg => '#' + tg).join(', '), j.notes]);
  download(`rotina-candidaturas-${dkey()}.csv`, toCSV(['Data', 'Empresa', 'Vaga', 'Status', 'Link', 'Tags', 'Anotações'], rows), 'text/csv;charset=utf-8');
  showToast('CSV de candidaturas exportado.');
}
function exportUberCSV() {
  const rows = [...S.uber]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(u => {
      const g = num(u.gross), c = num(u.costs);
      return [u.date, num(u.hours), g, c, g - c, num(u.km)];
    });
  download(`rotina-uber-${dkey()}.csv`, toCSV(['Data', 'Horas', 'Bruto (R$)', 'Gastos (R$)', 'Líquido (R$)', 'Km'], rows), 'text/csv;charset=utf-8');
  showToast('CSV do Uber exportado.');
}
function exportStudyCSV() {
  download(`rotina-estudo-${dkey()}.csv`, buildStudyCSV(S.study), 'text/csv;charset=utf-8');
  showToast('CSV de estudo exportado.');
}
function exportProfile() {
  const activeId = S.activeProfile || 'padrao';
  const name = S.profiles?.[activeId]?.name || 'Rotina';
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rotina';
  download(`rotina-perfil-${slug}.json`, serializeRoutineProfile(name, S.blocks), 'application/json');
  showToast(`Perfil "${name}" exportado (sem dados pessoais).`);
}
function importProfileFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const prof = parseRoutineProfile(r.result);
      const pid = 'p_' + newId();
      S.profiles[pid] = { name: prof.name, blocks: prof.blocks };
      switchRoutineProfile(S, pid);
      save(); render();
      showToast(`Perfil "${prof.name}" importado (${prof.blocks.length} blocos).`);
    } catch (e) { alert('Não consegui importar este perfil: ' + e.message); }
  };
  r.readAsText(file);
}
function toggleHelpModal(force) {
  const m = $('#helpModal');
  if (!m) return;
  const open = typeof force === 'boolean' ? force : m.classList.contains('hidden');
  m.classList.toggle('hidden', !open);
}
function exportDiaryFile() {
  download(`rotina-diario-${dkey()}.md`, exportDiaryMarkdown(S.mood), 'text/markdown;charset=utf-8');
  showToast('Diário exportado em Markdown.');
}
function exportBackup() {
  S.lastBackup = new Date().toISOString(); save();
  download(`rotina-backup-${dkey()}.json`, JSON.stringify(S, null, 1), 'application/json');
  render();
  showToast('Backup salvo com sucesso.');
}
function importBackup(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data || !Array.isArray(data.blocks)) throw new Error('Arquivo inválido');
      pendingBackup = { data, summary: summarizeBackup(data), sections: BACKUP_SECTIONS.map(([id]) => id) };
      render();
      showToast('Backup carregado — escolha as seções para restaurar.');
    } catch (e) { alert('Não consegui ler esse arquivo: ' + e.message); }
  };
  r.readAsText(file);
}
function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => showToast('Texto copiado!'), () => fallbackCopy(text));
  }
  fallbackCopy(text);
}
function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    showToast(ok ? 'Texto copiado!' : 'Não consegui copiar automaticamente. Copie do campo acima.');
  } catch {
    showToast('Não consegui copiar automaticamente. Copie do campo acima.');
  }
}
const moodOf = k => (S.mood[k] = S.mood[k] || {});

function initBrowser() {
  if (typeof matchMedia === 'function') {
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener?.('change', () => { if ((S?.settings?.theme || 'system') === 'system') applyTheme(); });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('online', () => { updateNetBadge(); showToast('Conexão restabelecida.'); });
    window.addEventListener('offline', () => { updateNetBadge(); showToast('Modo offline ativo.'); });
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      installPrompt = e;
      if (tab === 'hoje' || tab === 'eu') render();
    });
    window.addEventListener('appinstalled', () => {
      installPrompt = null;
      render();
      showToast('Rotina instalado no aparelho!');
    });
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const m = $('#helpModal');
      if (m && !m.classList.contains('hidden')) { toggleHelpModal(false); return; }
      if (quizState) { quizState = null; render(); return; }
      if (pendingBackup) { pendingBackup = null; render(); showToast('Importação cancelada.'); return; }
      if (editing || editingJob || editingUber || editingStudy) {
        editing = null; editingJob = null; editingUber = null; editingStudy = null;
        render(); showToast('Edição cancelada.');
        return;
      }
      return;
    }
    const tag = e.target?.tagName || '';
    const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.target?.isContentEditable;
    if (!inField && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key >= '1' && e.key <= '6') {
        const nextTab = TAB_ORDER[Number(e.key) - 1];
        if (nextTab && nextTab !== tab) {
          tab = nextTab; editing = null; editingJob = null; editingUber = null; editingStudy = null;
          render(); scrollTo(0, 0);
        }
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        if (tab !== 'vagas') { tab = 'vagas'; render(); }
        $('[data-filter="feedQuery"]')?.focus();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        toggleHelpModal();
        return;
      }
      if (e.key === 't' || e.key === 'T') {
        const order = ['system', 'dark', 'light'];
        const next = order[(order.indexOf(S.settings.theme || 'system') + 1) % order.length];
        S.settings.theme = next;
        save(); applyTheme();
        showToast(next === 'system' ? 'Tema: automático' : next === 'light' ? 'Tema: claro' : 'Tema: escuro');
        if (tab === 'eu') render();
        return;
      }
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('[role="button"]');
    if (!t || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) return;
    e.preventDefault();
    t.click();
  });

  document.addEventListener('click', e => {
    if (e.target.closest('[data-stop]') && !e.target.closest('[data-action],[data-tab]')) return;
    const t = e.target.closest('[data-tab],[data-action]'); if (!t) return;
    if (t.dataset.tab) {
      tab = t.dataset.tab; editing = null; editingJob = null; editingUber = null; editingStudy = null;
      render(); scrollTo(0, 0); return;
    }
    const id = t.dataset.id, k = dkey();
    switch (t.dataset.action) {
      case 'undo': {
        const fn = undoHandler;
        undoHandler = null;
        $('#toast')?.classList.add('hidden');
        if (fn) { fn(); save(); render(); }
        return;
      }
      case 'cycletheme': {
        const order = ['system', 'dark', 'light'];
        const next = order[(order.indexOf(S.settings.theme || 'system') + 1) % order.length];
        S.settings.theme = next;
        save(); applyTheme();
        showToast(next === 'system' ? 'Tema: automático' : next === 'light' ? 'Tema: claro' : 'Tema: escuro');
        if (tab === 'eu') render();
        return;
      }
      case 'switchprofile': {
        if (switchRoutineProfile(S, id)) {
          editing = null;
          save(); render();
          showToast(`Perfil ativo: ${S.profiles[id].name}`);
        }
        return;
      }
      case 'newprofile': {
        const name = typeof prompt === 'function' ? prompt('Nome do novo perfil de rotina (cópia do atual):', 'Semana intensa') : '';
        if (!name || !name.trim()) return;
        const pid = createRoutineProfile(S, name, true);
        if (pid) { editing = null; save(); render(); showToast(`Perfil "${S.profiles[pid].name}" criado.`); }
        return;
      }
      case 'delprofile': {
        if (id === 'padrao' || !confirm(`Excluir o perfil "${S.profiles?.[id]?.name || id}"?`)) return;
        if (deleteRoutineProfile(S, id)) { editing = null; save(); render(); showToast('Perfil excluído.'); }
        return;
      }
      case 'togglenotify': {
        if (S.settings.notifyBlocks) {
          S.settings.notifyBlocks = false;
          save(); render(); showToast('Notificações locais desativadas.');
          return;
        }
        if (typeof Notification === 'undefined') {
          showToast('Este navegador não suporta notificações locais.');
          return;
        }
        if (Notification.permission === 'granted') {
          S.settings.notifyBlocks = true;
          save(); render(); showToast('Notificações locais ativadas!');
          return;
        }
        Notification.requestPermission().then(perm => {
          if (perm === 'granted') {
            S.settings.notifyBlocks = true;
            save(); render(); showToast('Notificações locais ativadas!');
          } else {
            showToast('Permissão de notificação negada no navegador.');
          }
        }).catch(() => showToast('Não foi possível pedir permissão de notificação.'));
        return;
      }
      case 'togglesound': {
        S.settings.soundAlerts = !S.settings.soundAlerts;
        if (S.settings.soundAlerts) playChime();
        save(); render();
        showToast(S.settings.soundAlerts ? 'Som de alerta ligado.' : 'Som de alerta desligado.');
        return;
      }
      case 'togglehelp': toggleHelpModal(); return;
      case 'closehelp': toggleHelpModal(false); return;
      case 'exportdiary': exportDiaryFile(); return;
      case 'clearfeedcache': {
        try { localStorage.removeItem('rotina.feed'); } catch { /* ignora */ }
        feed = null;
        render();
        loadFeed().then(res => {
          if (res?.ok) showToast(`Cache limpo e ${res.total || 0} vaga(s) recarregada(s).`);
          else showToast('Cache limpo, mas sem conexão para recarregar agora.');
        });
        return;
      }
      case 'copynet': {
        const tpl = NETWORKING_TEMPLATES.find(n => n.id === id);
        if (tpl) copyText(tpl.text);
        return;
      }
      case 'printreport': printMonthlyReport(); return;
      case 'filterstatus': {
        jobsStatus = jobsStatus === t.dataset.v ? 'all' : t.dataset.v;
        render();
        $('#jobs-list')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      case 'jobstag': {
        const nextTag = t.dataset.v || 'all';
        jobsTag = nextTag === 'all' ? 'all' : (jobsTag === nextTag ? 'all' : nextTag);
        render();
        return;
      }
      case 'roadstatus': roadFilterStatus = t.dataset.v || 'all'; render(); return;
      case 'roadtag': roadFilterTag = roadFilterTag === t.dataset.v ? 'all' : (t.dataset.v || 'all'); render(); return;
      case 'check': { const c = S.checks[k] = S.checks[k] || {}; c[id] = !c[id]; if (!c[id]) delete c[id]; break; }
      case 'minimal': S.minimal[k] = !S.minimal[k]; if (!S.minimal[k]) delete S.minimal[k]; else delete S.restDays[k]; hojeCat = 'all'; break;
      case 'restday': {
        S.restDays = S.restDays || {};
        S.restDays[k] = !S.restDays[k];
        if (!S.restDays[k]) delete S.restDays[k];
        else delete S.minimal[k];
        save(); render();
        showToast(S.restDays[k] ? 'Folga marcada — sua sequência está protegida!' : 'Dia de folga removido.');
        return;
      }
      case 'copypitch': {
        if (!String(S.pitch || '').trim()) { showToast('Escreva seu pitch antes de copiar.'); return; }
        copyText(S.pitch.trim());
        return;
      }
      case 'copyweek': {
        copyText(formatWeeklyShareText(S));
        return;
      }
      case 'applybackup': {
        if (!pendingBackup) return;
        if (!pendingBackup.sections.length) { showToast('Selecione ao menos uma seção para restaurar.'); return; }
        const allSelected = pendingBackup.sections.length === BACKUP_SECTIONS.length;
        S = mergeBackupSections(S, pendingBackup.data, allSelected ? ['all'] : pendingBackup.sections);
        const restoredCount = pendingBackup.sections.length;
        pendingBackup = null;
        editing = null; editingJob = null; editingUber = null; editingStudy = null; quizState = null;
        save(); render();
        showToast(allSelected ? 'Backup completo restaurado!' : `Backup restaurado (${restoredCount} seção(ões)).`);
        return;
      }
      case 'cancelbackup': pendingBackup = null; render(); showToast('Importação cancelada.'); return;
      case 'hojecat': hojeCat = t.dataset.v || 'all'; render(); return;
      case 'focusblock': {
        const mins = Math.min(180, Math.max(1, Math.round(num(t.dataset.v)) || 25));
        S.timer = { targetMin: mins, running: true, startedAt: Date.now(), elapsedSec: 0 };
        studySection = 'trilha';
        tab = 'estudo';
        save(); render(); scrollTo(0, 0);
        showToast(`Foco de ${mins} min iniciado no Timer!`);
        return;
      }
      case 'resetpreiq': {
        S.preInterview = {};
        save(); render();
        showToast('Checklist pré-entrevista zerado.');
        return;
      }
      case 'installapp': {
        if (!installPrompt) return;
        const ev = installPrompt;
        installPrompt = null;
        Promise.resolve(ev.prompt()).then(() => ev.userChoice).then(choice => {
          if (choice?.outcome === 'accepted') showToast('Instalando Rotina...');
          render();
        }).catch(() => render());
        return;
      }
      case 'mood': moodOf(k).score = Number(t.dataset.v); break;
      case 'rday': rotinaDay = Number(t.dataset.v); editing = null; break;
      case 'edit': editing = id; scrollTo(0, 0); break;
      case 'newblock': editing = 'new'; scrollTo(0, 0); break;
      case 'cancel': editing = null; break;
      case 'dupblock': {
        const copy = duplicateBlock(S, id);
        if (copy) {
          editing = copy.id;
          save(); render(); scrollTo(0, 0);
          showToast('Bloco duplicado — ajuste horário/dias e salve.');
        }
        return;
      }
      case 'delblock': if (!confirm('Excluir este bloco de todos os dias?')) return; S.blocks = S.blocks.filter(b => b.id !== id); syncActiveProfile(); editing = null; break;
      case 'resetroutine': if (!confirm('Substituir o perfil atual pela rotina sugerida? (vagas, Uber e estudo não são apagados)')) return; S.blocks = defaultBlocks(); syncActiveProfile(); break;
      case 'editjob': editingJob = id; render(); document.querySelector('[data-form="job"]')?.scrollIntoView({ behavior: 'smooth' }); return;
      case 'canceljob': editingJob = null; break;
      case 'deljob': {
        if (!confirm('Excluir candidatura?')) return;
        const removed = S.jobs.find(j => j.id === id);
        S.jobs = S.jobs.filter(j => j.id !== id);
        if (editingJob === id) editingJob = null;
        save(); render();
        if (removed) showToast('Candidatura excluída.', () => { S.jobs.push(removed); });
        return;
      }
      case 'edituber': editingUber = id; render(); document.querySelector('[data-form="uber"]')?.scrollIntoView({ behavior: 'smooth' }); return;
      case 'canceluber': editingUber = null; break;
      case 'deluber': {
        if (!confirm('Excluir registro?')) return;
        const removed = S.uber.find(u => u.id === id);
        S.uber = S.uber.filter(u => u.id !== id);
        if (editingUber === id) editingUber = null;
        save(); render();
        if (removed) showToast('Registro excluído.', () => { S.uber.push(removed); });
        return;
      }
      case 'editstudy': editingStudy = id; render(); document.querySelector('#study-form')?.scrollIntoView({ behavior: 'smooth' }); return;
      case 'cancelstudy': editingStudy = null; break;
      case 'delstudy': {
        if (!confirm('Excluir sessão de estudo?')) return;
        const removed = S.study.find(s => s.id === id);
        S.study = S.study.filter(s => s.id !== id);
        if (editingStudy === id) editingStudy = null;
        save(); render();
        if (removed) showToast('Sessão excluída.', () => { S.study.push(removed); });
        return;
      }
      case 'delroad': {
        if (!confirm('Remover item da trilha?')) return;
        const idx = S.roadmap.findIndex(r => r.id === id);
        const removed = S.roadmap[idx];
        S.roadmap = S.roadmap.filter(r => r.id !== id);
        save(); render();
        if (removed) showToast('Item removido da trilha.', () => { S.roadmap.splice(idx, 0, removed); });
        return;
      }
      case 'timerpreset': {
        S.timer = { targetMin: Number(t.dataset.v) || 0, running: false, startedAt: null, elapsedSec: 0 };
        break;
      }
      case 'timertoggle': {
        const tm = S.timer || (S.timer = defaultTimer());
        if (tm.running) {
          tm.elapsedSec = timerElapsedSec(tm);
          tm.running = false;
          tm.startedAt = null;
        } else {
          if (tm.targetMin > 0 && timerElapsedSec(tm) >= tm.targetMin * 60) tm.elapsedSec = 0;
          tm.running = true;
          tm.startedAt = Date.now();
        }
        break;
      }
      case 'timerreset': {
        const tm = S.timer || (S.timer = defaultTimer());
        tm.running = false; tm.startedAt = null; tm.elapsedSec = 0;
        break;
      }
      case 'timerfinish': {
        const tm = S.timer || (S.timer = defaultTimer());
        const mins = Math.max(1, Math.round(timerElapsedSec(tm) / 60));
        tm.running = false; tm.startedAt = null; tm.elapsedSec = 0;
        editingStudy = null;
        studyDraftMin = String(mins);
        save(); render();
        const form = $('#study-form');
        form?.scrollIntoView({ behavior: 'smooth' });
        form?.querySelector('[name="topic"]')?.focus();
        showToast(`${mins} min prontos para registrar.`);
        return;
      }
      case 'togglefeed': showAllFeed = !showAllFeed; render(); return;
      case 'toggleuber': showAllUber = !showAllUber; render(); return;
      case 'togglestudy': showAllStudy = !showAllStudy; render(); return;
      case 'uberchart': uberChartMode = t.dataset.v === '6m' ? '6m' : '7d'; render(); return;
      case 'studysec': studySection = t.dataset.v === 'entrevista' ? 'entrevista' : 'trilha'; if (studySection !== 'entrevista') quizState = null; render(); return;
      case 'quizstart': {
        const items = pickQuickQuiz(allInterviewQuestions(S), S.interviewNotes, 5);
        if (!items.length) { showToast('Nenhuma pergunta disponível.'); return; }
        quizState = { items, idx: 0, revealed: false, score: 0, done: false };
        render(); return;
      }
      case 'quizreveal': if (quizState) { quizState.revealed = true; render(); } return;
      case 'quizanswer': {
        if (!quizState || quizState.done) return;
        const cur = quizState.items[quizState.idx];
        const ok = t.dataset.v === '1';
        if (cur) {
          const prev = S.interviewNotes[cur.id] || { note: '', mastered: false };
          S.interviewNotes[cur.id] = { ...prev, mastered: ok };
        }
        if (ok) quizState.score++;
        quizState.idx++;
        quizState.revealed = false;
        if (quizState.idx >= quizState.items.length) quizState.done = true;
        save(); render(); return;
      }
      case 'quizclose': quizState = null; render(); return;
      case 'iqtopic': interviewTopic = t.dataset.v || 'all'; render(); return;
      case 'iqpending': interviewPendingOnly = !interviewPendingOnly; render(); return;
      case 'iqreveal': {
        if (openAnswers.has(id)) openAnswers.delete(id); else openAnswers.add(id);
        render(); return;
      }
      case 'iqmaster': {
        const cur = S.interviewNotes[id] = S.interviewNotes[id] || { note: '', mastered: false };
        cur.mastered = !cur.mastered;
        save(); render(); return;
      }
      case 'deliq': {
        if (!confirm('Excluir esta pergunta personalizada?')) return;
        S.customQuestions = (S.customQuestions || []).filter(q => q.id !== id);
        delete S.interviewNotes[id];
        save(); render(); showToast('Pergunta excluída.'); return;
      }
      case 'exportprofile': exportProfile(); return;
      case 'importprofile': $('#importProfileFile')?.click(); return;
      case 'reloadapp': location.reload(); return;
      case 'feedapply': {
        const j = (feed?.jobs || []).find(x => x.id === id); if (!j) return;
        const candidate = { company: j.company || j.src, role: j.title, link: safeUrl(j.url, false) };
        if (isDuplicateJob(S.jobs, candidate) && !confirm('Essa vaga já está em Minhas candidaturas. Registrar novamente?')) {
          S.feedHidden[id] = true; save(); render(); return;
        }
        const tags = parseJobTags((j.skills || []).slice(0, 3));
        S.jobs.push({ id: newId(), date: k, ...candidate, status: 'Enviado', notes: `via ${j.src}`, tags });
        S.feedHidden[id] = true;
        save(); render();
        showToast('Candidatura registrada!');
        return;
      }
      case 'feedmail': {
        const j = (feed?.jobs || []).find(x => x.id === id);
        if (!j?.applyEmail) return;
        mailDraft = buildMail(`${j.title}\n${j.applyEmail}${j.askSalary ? '\npretensão' : ''}`);
        if (j.company) mailDraft.company = j.company;
        mailDraft.feedId = j.id;
        render();
        $('#mail-card')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      case 'feedhide': {
        S.feedHidden[id] = true;
        save(); render();
        showToast('Vaga ignorada.', () => { delete S.feedHidden[id]; });
        return;
      }
      case 'feedrestore': {
        if (!confirm('Restaurar todas as vagas ignoradas?')) return;
        S.feedHidden = {};
        save(); render();
        showToast('Vagas ignoradas restauradas.');
        return;
      }
      case 'noanswer': { e.preventDefault(); const j = S.jobs.find(x => x.id === id); if (j) j.status = 'Sem resposta'; break; }
      case 'mailopen': {
        const to = String(mailDraft?.to || '').trim();
        if (!to) return;
        location.href = `mailto:${to}?subject=${encodeURIComponent(mailDraft.subject)}&body=${encodeURIComponent(mailDraft.body)}`;
        S.jobs.push({ id: newId(), date: k, company: mailDraft.company || to, role: mailDraft.vaga, link: 'mailto:' + to, status: 'Enviado', notes: 'por e-mail' });
        if (mailDraft.feedId) S.feedHidden[mailDraft.feedId] = true;
        mailDraft = null; break;
      }
      case 'mailcopy':
        if (mailDraft) copyText(`Para: ${mailDraft.to}\nAssunto: ${mailDraft.subject}\n\n${mailDraft.body}`);
        return;
      case 'feedreload': {
        loadFeed().then(res => {
          if (res?.busy) return;
          if (!res?.ok) { showToast('Sem conexão ou erro ao buscar vagas. Usando lista salva.'); return; }
          if (res.changed && res.newCount > 0) { showToast(`${res.newCount} nova(s) vaga(s) carregada(s)!`); return; }
          if (res.changed) { showToast('Lista de vagas atualizada!'); return; }
          const when = res.updatedAt ? new Date(res.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'sem data';
          showToast(`Já está na última coleta do robô (${when}).`);
        });
        return;
      }
      case 'ics': exportICS(); return;
      case 'csvjobs': exportJobsCSV(); return;
      case 'csvuber': exportUberCSV(); return;
      case 'csvstudy': exportStudyCSV(); return;
      case 'export': exportBackup(); return;
      case 'import': $('#importFile').click(); return;
      default: return;
    }
    save(); render();
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'importFile' && t.files[0]) { importBackup(t.files[0]); t.value = ''; return; }
    if (t.id === 'importProfileFile' && t.files[0]) { importProfileFile(t.files[0]); t.value = ''; return; }
    const ch = t.dataset.change; if (!ch) return;
    if (ch === 'daychip') { t.parentNode?.classList.toggle('on', t.checked); return; }
    if (ch === 'feedFit') { feedFit = t.value; showAllFeed = false; const el = $('#feed-list'); if (el) el.innerHTML = renderFeedListHtml(); return; }
    if (ch === 'feedSrc') { feedSrc = t.value; showAllFeed = false; const el = $('#feed-list'); if (el) el.innerHTML = renderFeedListHtml(); return; }
    if (ch === 'jobsStatus') { jobsStatus = t.value; const el = $('#jobs-list'); if (el) el.innerHTML = renderMyJobsListHtml(); return; }
    if (ch === 'jobstatus') { const j = S.jobs.find(x => x.id === t.dataset.id); if (j) j.status = t.value; save(); render(); showToast('Status atualizado.'); return; }
    if (ch === 'road') { const r = S.roadmap.find(x => x.id === t.dataset.id); if (r) r.done = t.checked; save(); render(); return; }
    if (ch === 'preiq') { S.preInterview = S.preInterview || {}; if (t.checked) S.preInterview[t.dataset.id] = true; else delete S.preInterview[t.dataset.id]; save(); render(); return; }
    if (ch === 'bksec' && pendingBackup) {
      const sec = t.dataset.id;
      const set = new Set(pendingBackup.sections);
      if (t.checked) set.add(sec); else set.delete(sec);
      pendingBackup.sections = [...set];
      return;
    }
    save();
  });
  document.addEventListener('input', e => {
    const flt = e.target.dataset.filter;
    if (flt === 'feedQuery') { feedQuery = e.target.value; showAllFeed = false; const el = $('#feed-list'); if (el) el.innerHTML = renderFeedListHtml(); return; }
    if (flt === 'jobsQuery') { jobsQuery = e.target.value; const el = $('#jobs-list'); if (el) el.innerHTML = renderMyJobsListHtml(); return; }
    const ch = e.target.dataset.change;
    if (ch === 'win' || ch === 'grat') {
      const targetDay = e.target.dataset.date || dkey();
      moodOf(targetDay)[ch] = e.target.value;
      save();
    }
    if (ch === 'pitch') {
      S.pitch = e.target.value.slice(0, 4000);
      save();
      const ps = $('#pitch-stats');
      if (ps) {
        const st = estimateSpeechSec(S.pitch);
        ps.textContent = `${st.words} palavra(s) · ~${st.sec}s falando`;
      }
    }
    const mf = e.target.dataset.mail;
    if (mf && mailDraft) mailDraft[mf] = e.target.value;
    const iqId = e.target.dataset.iqnote;
    if (iqId) {
      const cur = S.interviewNotes[iqId] = S.interviewNotes[iqId] || { note: '', mastered: false };
      cur.note = e.target.value;
      save();
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target, kind = f.dataset.form; if (!kind) return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    if (kind === 'block') {
      const days = [...f.querySelectorAll('[name=days]:checked')].map(x => Number(x.value));
      if (!days.length) return alert('Escolha pelo menos um dia.');
      const title = (v.title || '').trim();
      if (!title) return alert('Informe o título do bloco.');
      const start = normalizeTime(v.start), end = normalizeTime(v.end);
      if (!start || !end) return alert('Horário inválido. Use HH:MM.');
      if (toMin(end) === toMin(start)) return alert('Início e fim não podem ser iguais.');
      const data = { title, start, end, cat: CATS[v.cat] ? v.cat : 'descanso', days };
      if (editing === 'new') S.blocks.push({ id: newId(), ...data });
      else {
        const target = S.blocks.find(b => b.id === editing);
        if (target) Object.assign(target, data);
      }
      syncActiveProfile();
      editing = null;
    } else if (kind === 'mailparse') {
      mailDraft = v.post.trim() ? buildMail(v.post) : null;
    } else if (kind === 'job') {
      const company = (v.company || '').trim(), role = (v.role || '').trim();
      if (!company || !role) return alert('Informe empresa e vaga.');
      const link = normalizeInputUrl(v.link);
      if (v.link.trim() && !link) return alert('Link inválido. Use http://, https:// ou mailto:.');
      const notes = (v.notes || '').trim();
      const data = { date: v.date, company, role, link, status: v.status, notes, tags: parseJobTags(v.tags, notes) };
      if (editingJob) {
        const target = S.jobs.find(j => j.id === editingJob);
        if (target) Object.assign(target, data);
        editingJob = null;
        save(); render(); showToast('Candidatura atualizada.'); return;
      }
      S.jobs.push({ id: newId(), ...data });
    } else if (kind === 'uber') {
      const data = { date: v.date, hours: nonNeg(v.hours), gross: nonNeg(v.gross), costs: nonNeg(v.costs), km: nonNeg(v.km) };
      if (editingUber) {
        const target = S.uber.find(u => u.id === editingUber);
        if (target) Object.assign(target, data);
        editingUber = null;
        save(); render(); showToast('Registro do Uber atualizado.'); return;
      }
      S.uber.push({ id: newId(), ...data });
    } else if (kind === 'study') {
      const topic = (v.topic || '').trim();
      if (!topic) return alert('Informe o que você estudou.');
      const data = { date: v.date, minutes: Math.round(nonNeg(v.minutes)), topic };
      studyDraftMin = '';
      if (editingStudy) {
        const target = S.study.find(s => s.id === editingStudy);
        if (target) Object.assign(target, data);
        editingStudy = null;
        save(); render(); showToast('Sessão de estudo atualizada.'); return;
      }
      S.study.push({ id: newId(), ...data });
    } else if (kind === 'road') {
      const text = (v.text || '').trim();
      if (!text) return;
      S.roadmap.push({ id: newId(), text, done: false });
    } else if (kind === 'customq') {
      const q = (v.q || '').trim();
      if (!q) return;
      S.customQuestions = S.customQuestions || [];
      S.customQuestions.push({ id: 'cq_' + newId(), topic: (v.topic || 'QA').trim(), q, a: (v.a || '').trim() });
      save(); render(); showToast('Pergunta adicionada!'); return;
    } else if (kind === 'settings') {
      if (['system', 'dark', 'light'].includes(v.theme)) S.settings.theme = v.theme;
      S.settings.monthlyBills = nonNeg(v.monthlyBills);
      S.settings.jobsPerDay = Math.max(0, Math.round(num(v.jobsPerDay)));
      S.settings.studyWeekMin = Math.max(0, Math.round(num(v.studyWeekMin)));
      S.settings.threshold = Math.min(100, Math.max(1, Math.round(num(v.threshold)))) || 60;
      S.settings.salaryCLT = nonNeg(v.salaryCLT);
      S.settings.salaryPJ = nonNeg(v.salaryPJ);
      S.settings.phone = (v.phone || '').trim();
      S.settings.emailTemplate = v.emailTemplate.trim() || DEFAULT_EMAIL;
      save(); render(); showToast('Metas e preferências salvas!'); return;
    }
    save(); render();
  });

  /* ---------- relógio, timer de estudo e atualização do bloco "agora" ---------- */
  let lastMin = -1, lastDay = dkey();
  function tick() {
    const n = new Date();
    $('#clock').textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    if (S?.timer?.running) {
      const elapsedNow = timerElapsedSec(S.timer);
      const td = $('#timer-display');
      if (td) td.textContent = formatTimer(timerDisplaySec(S.timer));
      const finBtn = $('[data-action="timerfinish"]');
      if (finBtn) finBtn.disabled = elapsedNow < 10;
      if (S.timer.targetMin > 0 && timerDisplaySec(S.timer) === 0) {
        S.timer.elapsedSec = S.timer.targetMin * 60;
        S.timer.running = false;
        S.timer.startedAt = null;
        save();
        if (tab === 'estudo') render();
        const msg = `Tempo de foco (${S.timer.targetMin} min) concluído!`;
        showToast(msg);
        sendLocalNotification('Rotina — Timer de estudo', msg);
      }
    }
    const m = n.getHours() * 60 + n.getMinutes();
    const today = dkey(n);
    const dayChanged = today !== lastDay;
    if (m !== lastMin || dayChanged) {
      lastMin = m;
      if (S?.settings?.notifyBlocks || S?.settings?.soundAlerts) {
        for (const b of dueBlockNotifications(S.blocks, S.checks, S.minimal, n, notifiedBlocks, S.restDays)) {
          notifiedBlocks.add(`${today}:${b.id}`);
          const cat = CATS[b.cat] || CATS.descanso;
          sendLocalNotification(`${cat.i} ${b.title}`, `${b.start}–${b.end} · Hora de começar este bloco.`);
        }
      }
      const typing = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
      if ((tab === 'hoje' || dayChanged) && !typing) {
        lastDay = today;
        render();
      }
    }
  }

  load();
  (() => {
    const q = new URLSearchParams(location.search);
    if (!q.get('email')) return;
    mailDraft = buildMail(`${q.get('vaga') || 'QA'}\n${q.get('email')}${q.get('pret') ? '\npretensão' : ''}`);
    tab = 'vagas';
    history.replaceState(null, '', location.pathname);
  })();
  render();
  loadFeed();
  tick(); setInterval(tick, 1000);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      updateReady = true;
      if (tab === 'hoje') render();
    });
    navigator.serviceWorker.register('sw.js').catch(console.error);
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

if (typeof document !== 'undefined') {
  initBrowser();
} else if (typeof module !== 'undefined' && module.exports) {
  S = defaultState();
  module.exports = {
    num, nonNeg, safeUrl, normalizeInputUrl, esc, dkey, isValidDateKey, parseKey, normalizeTime, isValidTime, toMin, dayOfYear, daysAgo, fmtDate,
    blockDurationMin, isBlockNow, isOvernightSpillover, findBlockOverlaps, defaultBlocks, defaultProfiles,
    switchRoutineProfile, createRoutineProfile, deleteRoutineProfile, duplicateBlock, serializeRoutineProfile, parseRoutineProfile,
    defaultState, defaultTimer, normalizeState,
    formatPretensao, cleanJobTitle, buildMail, exportICSContent, pickNewestFeed, pruneFeedHidden,
    filterFeedJobs, filterMyJobs, parseJobTags, allJobTags, formatMinutesShort, currentAndNextBlock,
    isDuplicateJob, jobFunnel, tagConversionStats, timerElapsedSec, timerDisplaySec, formatTimer,
    roadmapTag, roadmapByTrack, filterRoadmap, uberLast7Days, renderUberChartSVG, uberLast6Months, renderUberMonthlySVG,
    studyLast6Months, renderStudyMonthlySVG, PRE_INTERVIEW_CHECKLIST, estimateSpeechSec, buildStudyCSV,
    uberGoalPace, bestUberDayOfWeek, exportDiaryMarkdown, storageDiagnostics, NETWORKING_TEMPLATES,
    allInterviewQuestions, filterInterviewQuestions, pickQuickQuiz, DEFAULT_INTERVIEW_QA,
    consistencyLast14, dueBlockNotifications, monthReport, renderMonthlyReportHTML,
    csvCell, toCSV, summarizeBackup, mergeBackupSections, resolveTheme,
    blocksFor, completion, streak, lowMoodStreak, weekSummary, weekSummaryFor, last4WeeksSummary, weekOverWeekDelta, fmtDelta, formatWeeklyShareText,
    setState: st => { S = st; },
    getState: () => S,
  };
}
