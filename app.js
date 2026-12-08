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
const EMAIL_VERSION = 2; // suba quando mudar o DEFAULT_EMAIL (troca o modelo salvo se ele não foi personalizado)

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
const fmtDate = k => parseKey(k).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
function weekStart(d = new Date()) { // segunda-feira
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x;
}
const inWeek = (k, ws = weekStart()) => { const d = parseKey(k); const e = new Date(ws); e.setDate(e.getDate() + 7); return d >= ws && d < e; };
const inMonth = (k, ref = new Date()) => { const d = parseKey(k); return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear(); };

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

function defaultState() {
  return {
    v: 1,
    blocks: defaultBlocks(),
    checks: {},        // { 'aaaa-mm-dd': { blockId: true } }
    minimal: {},       // { 'aaaa-mm-dd': true }
    mood: {},          // { 'aaaa-mm-dd': { score: 0-4, win: '', grat: '' } }
    jobs: [],          // { id, date, company, role, link, status, notes }
    uber: [],          // { id, date, hours, gross, costs, km }
    study: [],         // { id, date, minutes, topic }
    roadmap: DEFAULT_ROADMAP.map((t, i) => ({ id: 'r' + i, text: t, done: false })),
    settings: { monthlyBills: 0, jobsPerDay: 3, studyWeekMin: 450, threshold: 60, salaryCLT: 0, salaryPJ: 0, phone: '', emailTemplate: DEFAULT_EMAIL, emailV: EMAIL_VERSION },
    roadmapV: ROADMAP_VERSION,
    feedHidden: {},    // vagas do robô já tratadas { id: true }
    lastBackup: null,
  };
}

let S;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    S = saved ? Object.assign(defaultState(), saved) : defaultState();
    S.settings = Object.assign(defaultState().settings, S.settings);
    if (saved && (saved.roadmapV || 1) < ROADMAP_VERSION) { // troca a trilha antiga pela nova, mantendo itens que você criou
      const mine = (S.roadmap || []).filter(r => !/^r\d+$/.test(r.id));
      S.roadmap = [...DEFAULT_ROADMAP.map((t, i) => ({ id: 'r' + i, text: t, done: false })), ...mine];
      S.roadmapV = ROADMAP_VERSION;
    }
    if (saved && (saved.settings?.emailV || 1) < EMAIL_VERSION) {
      const t = S.settings.emailTemplate || '';
      const tel = t.match(/\(\d{2}\)\s?\d{4,5}-\d{4}/);
      if (tel && !S.settings.phone) S.settings.phone = tel[0];
      if (/Selenium integrado aos pipelines/.test(t)) S.settings.emailTemplate = DEFAULT_EMAIL; // não foi personalizado
      S.settings.emailV = EMAIL_VERSION;
    }
  } catch (e) { console.error(e); S = defaultState(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

/* ---------- regras ---------- */
function blocksFor(k) {
  const dow = parseKey(k).getDay();
  let l = S.blocks.filter(b => b.days.includes(dow)).sort((a, b) => toMin(a.start) - toMin(b.start));
  if (S.minimal[k]) l = l.filter(b => ESSENTIAL.includes(b.cat));
  return l;
}
function completion(k) {
  const l = blocksFor(k); if (!l.length) return null;
  const c = S.checks[k] || {};
  return l.filter(b => c[b.id]).length / l.length;
}
function streak() {
  const th = S.settings.threshold / 100;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (!((completion(dkey(d)) ?? 0) >= th)) d.setDate(d.getDate() - 1); // hoje ainda está em andamento
  let n = 0;
  for (let i = 0; i < 730; i++) {
    const c = completion(dkey(d));
    if (c === null) { d.setDate(d.getDate() - 1); continue; }
    if (c >= th) { n++; d.setDate(d.getDate() - 1); } else break;
  }
  return n;
}
const jobsOn = k => S.jobs.filter(j => j.date === k).length;
const studyOn = k => S.study.filter(s => s.date === k).reduce((a, s) => a + num(s.minutes), 0);
const uberOn = k => S.uber.filter(u => u.date === k).reduce((a, u) => a + num(u.gross) - num(u.costs), 0);
const weeklyGoal = () => num(S.settings.monthlyBills) * 12 / 52;
function lowMoodStreak() {
  const ks = Object.keys(S.mood).filter(k => S.mood[k].score != null).sort().slice(-3);
  return ks.length === 3 && ks.every(k => S.mood[k].score <= 1);
}
function daysSinceBackup() {
  if (!S.lastBackup) return null;
  return Math.floor((Date.now() - new Date(S.lastBackup)) / 864e5);
}
const hasData = () => S.jobs.length || S.uber.length || S.study.length || Object.keys(S.checks).length;

/* ---------- vagas do robô (GitHub Actions → vagas.json) ---------- */
const FEED_URLS = ['https://raw.githubusercontent.com/saxons-kicks/rotina/main/vagas.json', 'vagas.json'];
let feed = (() => { try { return JSON.parse(localStorage.getItem('rotina.feed')) || null; } catch { return null; } })();
async function loadFeed() {
  for (const u of FEED_URLS) {
    try {
      const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) continue;
      const d = await r.json();
      if (!Array.isArray(d.jobs)) continue;
      feed = d; localStorage.setItem('rotina.feed', JSON.stringify(d));
      if (tab === 'vagas' || tab === 'hoje') render();
      return;
    } catch { /* offline: usa o que já está salvo */ }
  }
}
/* ---------- follow-up e resumo semanal ---------- */
const daysAgo = k => Math.floor((parseKey(dkey()) - parseKey(k)) / 864e5);
const staleJob = j => ['Enviado', 'Em análise'].includes(j.status) && daysAgo(j.date) >= 7;
const followUpMail = j => `${j.link}?subject=${encodeURIComponent('Re: Candidatura - ' + j.role)}&body=${encodeURIComponent(
  `Olá, tudo bem?\n\nNo dia ${fmtDate(j.date)} enviei meu currículo para a vaga de ${j.role} e gostaria de saber se o processo seletivo ainda está em andamento. Continuo muito interessado na oportunidade.\n\nObrigado!\n\nMateus Meneses${S.settings.phone ? '\n' + S.settings.phone : ''}`)}`;
function weekSummary() {
  const ws = weekStart(), sum = (a, f) => a.reduce((t, x) => t + num(x[f]), 0);
  const uber = S.uber.filter(u => inWeek(u.date, ws));
  const moods = Object.entries(S.mood).filter(([k, m]) => inWeek(k, ws) && m.score != null).map(([, m]) => m.score);
  const days = [...Array(7)].map((_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return dkey(d); }).filter(k => k <= dkey());
  const comps = days.map(completion).filter(c => c !== null);
  return {
    jobs: S.jobs.filter(j => inWeek(j.date, ws)).length, jobsGoal: S.settings.jobsPerDay * 5,
    uberNet: sum(uber, 'gross') - sum(uber, 'costs'), uberGoal: weeklyGoal(),
    study: S.study.filter(s => inWeek(s.date, ws)).reduce((a, s) => a + num(s.minutes), 0), studyGoal: num(S.settings.studyWeekMin),
    mood: moods.length ? MOODS[Math.round(moods.reduce((a, b) => a + b, 0) / moods.length)] : '—',
    routine: comps.length ? Math.round(comps.reduce((a, b) => a + b, 0) / comps.length * 100) : 0,
  };
}

/* ---------- candidatura por e-mail (posts do LinkedIn) ---------- */
let mailDraft = null;
function buildMail(post) {
  const text = post.normalize('NFKC'); // converte letras "estilizadas" (𝐐𝐀) em normais
  const to = (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0].replace(/\.$/, '');
  const subj = text.match(/assunto[^:\n]{0,20}[:\-–]\s*["“'«]?([^\n"”'»]+)/i);
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const vaga = (lines[0] || 'QA').replace(/[#*•]/g, '').trim().slice(0, 80);
  const askSalary = /pretens[ãa]o|sal[áa]rio|remunera/i.test(text);
  const s = S.settings;
  const fmtMoney = v => num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const pretensao = askSalary && num(s.salaryCLT) ? `Pretensão salarial: R$ ${fmtMoney(s.salaryCLT)} (CLT) ou R$ ${fmtMoney(s.salaryPJ)} (PJ), aberto a negociação.\n` : '';
  const local = to.split('@')[0].split(/[._-]/)[0];
  const saudacao = /^[a-zà-ú]{3,}$/i.test(local) && !/^(rh|vagas?|jobs?|talent|recruit|curriculo|cv|contato|people|selecao)/i.test(local)
    ? ', ' + local[0].toUpperCase() + local.slice(1).toLowerCase() : '';
  const body = (s.emailTemplate || DEFAULT_EMAIL).replace('{saudacao}', saudacao).replace('{vaga}', vaga).replace('{pretensao}', pretensao).replace('{telefone}', s.phone ? '\n' + s.phone : '');
  const company = (to.split('@')[1] || '').split('.')[0];
  return { post, to, subject: subj ? subj[1].trim() : `Candidatura - ${vaga}`, body, vaga, company };
}

const feedOpen = () => (feed?.jobs || []).filter(j => !S.feedHidden[j.id])
  .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(b.firstSeen).localeCompare(String(a.firstSeen)));
const FIT = s => (s >= 10 ? ['Alta', 'var(--ok)'] : s >= 6 ? ['Média', 'var(--warn)'] : ['Baixa', 'var(--muted)']);

/* ---------- views ---------- */
let tab = 'hoje';
let rotinaDay = new Date().getDay();
let editing = null; // id do bloco em edição, 'new' ou null

const views = {
  hoje() {
    const k = dkey(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    const l = blocksFor(k), c = S.checks[k] || {}, comp = completion(k) ?? 0;
    const doy = dayOfYear(now), mood = S.mood[k] || {};
    const jt = jobsOn(k), goal = S.settings.jobsPerDay;
    const bk = daysSinceBackup();
    return `
    <div class="card">
      <div class="muted">${now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <p class="quote">“${esc(PHRASES[doy % PHRASES.length])}”</p>
      <div class="muted">📖 Leitura de hoje: <b>${READINGS[doy % READINGS.length]}</b></div>
    </div>

    ${now.getDay() === 0 ? (() => { const w = weekSummary(); return `
    <div class="card help">
      <h2>📋 Revisão da semana</h2>
      <div class="grid2">
        <div class="stat"><b>${w.jobs}/${w.jobsGoal}</b><small>candidaturas</small></div>
        <div class="stat"><b>${money(w.uberNet).replace(',00', '')}</b><small>Uber líquido${w.uberGoal ? ` (meta ${money(w.uberGoal).replace(',00', '')})` : ''}</small></div>
        <div class="stat"><b>${w.study}/${w.studyGoal} min</b><small>estudo</small></div>
        <div class="stat"><b>${w.routine}% · ${w.mood}</b><small>rotina · humor médio</small></div>
      </div>
      <p class="muted small" style="margin-top:8px">O que funcionou? O que ajustar na rotina da próxima semana? Uma semana imperfeita ainda é progresso.</p>
    </div>`; })() : ''}

    ${S.jobs.filter(staleJob).length ? `
    <div class="card row between" data-tab="vagas" style="cursor:pointer">
      <span>⏰ <b>${S.jobs.filter(staleJob).length}</b> candidatura(s) sem resposta há 7+ dias</span><span class="muted">ver ›</span>
    </div>` : ''}

    ${lowMoodStreak() ? `
    <div class="card help">
      <h2>💜 Você não precisa carregar isso sozinho</h2>
      <p class="muted">Seus últimos dias foram pesados. Conversar ajuda, de verdade.</p>
      <div class="row"><a class="btn primary" href="tel:188" style="text-decoration:none;padding:9px 14px;border-radius:10px;background:var(--accent);color:#04121d;font-weight:600">Ligar CVV 188</a>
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
      <div class="grid3" style="margin-top:12px">
        <div class="stat"><b>${jt}/${goal}</b><small>candidaturas</small></div>
        <div class="stat"><b>${money(uberOn(k)).replace(',00', '')}</b><small>Uber líquido</small></div>
        <div class="stat"><b>${studyOn(k)} min</b><small>estudo</small></div>
      </div>
    </div>

    ${feedOpen().length ? `
    <div class="card row between" data-tab="vagas" style="cursor:pointer">
      <span>🤖 <b>${feedOpen().length}</b> vaga(s) de QA esperando você</span><span class="muted">ver ›</span>
    </div>` : ''}

    <div class="card">
      <h2>Como você está hoje?</h2>
      <div class="moods">${MOODS.map((m, i) => `<button data-action="mood" data-v="${i}" class="${mood.score === i ? 'on' : ''}">${m}</button>`).join('')}</div>
    </div>

    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">Blocos de hoje</h2>
        <button class="btn ${S.minimal[k] ? 'primary' : 'ghost'}" data-action="minimal">${S.minimal[k] ? '✓ Modo dia difícil' : 'Dia difícil?'}</button>
      </div>
      ${S.minimal[k] ? `<p class="muted small">Hoje vale o mínimo: Deus, trabalho e família. E mande <b>pelo menos 1</b> currículo se conseguir. Tudo bem.</p>` : ''}
      ${l.length ? l.map(b => {
        const cat = CATS[b.cat] || CATS.descanso;
        const isNow = nm >= toMin(b.start) && nm < toMin(b.end);
        return `<div class="block ${c[b.id] ? 'done' : ''} ${isNow ? 'now' : ''}" style="--c:${cat.c}" data-action="check" data-id="${b.id}">
          <span class="time">${b.start}–${b.end}</span>
          <span class="t">${cat.i} ${esc(b.title)}</span>
          <span class="chk">${c[b.id] ? '✓' : ''}</span></div>`;
      }).join('') : '<p class="muted">Nenhum bloco para hoje. Ajuste na aba Rotina.</p>'}
    </div>`;
  },

  rotina() {
    const l = S.blocks.filter(b => b.days.includes(rotinaDay)).sort((a, b) => toMin(a.start) - toMin(b.start));
    const e = editing === 'new' ? { id: 'new', start: '08:00', end: '09:00', cat: 'estudo', title: '', days: [rotinaDay] }
      : S.blocks.find(b => b.id === editing);
    const hours = {};
    l.forEach(b => { hours[b.cat] = (hours[b.cat] || 0) + (toMin(b.end) - toMin(b.start)) / 60; });
    return `
    <div class="chips">${DAYS.map((d, i) => `<button class="chip ${i === rotinaDay ? 'on' : ''}" data-action="rday" data-v="${i}">${d}</button>`).join('')}</div>
    ${e ? `
    <form class="card" data-form="block">
      <h2>${editing === 'new' ? 'Novo bloco' : 'Editar bloco'}</h2>
      <label>Título<input name="title" required value="${esc(e.title)}" placeholder="Ex.: Estudar Playwright"></label>
      <div class="grid3">
        <label>Início<input type="time" name="start" required value="${e.start}"></label>
        <label>Fim<input type="time" name="end" required value="${e.end}"></label>
        <label>Tipo<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${k === e.cat ? 'selected' : ''}>${v.i} ${v.n}</option>`).join('')}</select></label>
      </div>
      <div class="muted small" style="margin-bottom:4px">Dias da semana</div>
      <div class="chips">${DAYS.map((d, i) => `<label class="chip ${e.days.includes(i) ? 'on' : ''}" style="margin:0"><input type="checkbox" name="days" value="${i}" ${e.days.includes(i) ? 'checked' : ''} class="hidden" onchange="this.parentNode.classList.toggle('on',this.checked)">${d}</label>`).join('')}</div>
      <div class="row">
        <button class="btn primary" type="submit">Salvar</button>
        <button class="btn ghost" type="button" data-action="cancel">Cancelar</button>
        ${editing !== 'new' ? `<button class="btn danger" type="button" data-action="delblock" data-id="${e.id}" style="margin-left:auto">Excluir</button>` : ''}
      </div>
    </form>` : ''}
    <div class="card">
      <div class="row between" style="margin-bottom:8px">
        <h2 style="margin:0">${DAYS_LONG[rotinaDay][0].toUpperCase() + DAYS_LONG[rotinaDay].slice(1)}</h2>
        <button class="btn primary" data-action="newblock">+ Bloco</button>
      </div>
      ${l.map(b => { const cat = CATS[b.cat] || CATS.descanso; return `
        <div class="block" style="--c:${cat.c}" data-action="edit" data-id="${b.id}">
          <span class="time">${b.start}–${b.end}</span><span class="t">${cat.i} ${esc(b.title)}</span><span class="muted">✏️</span>
        </div>`; }).join('') || '<p class="muted">Dia livre.</p>'}
      <h3>Horas neste dia</h3>
      <div class="muted small">${Object.entries(hours).map(([k, h]) => `${CATS[k].i} ${CATS[k].n}: ${h.toFixed(1).replace('.0', '')}h`).join(' · ') || '—'}</div>
    </div>
    <div class="card">
      <h2>🔔 Lembretes no celular</h2>
      <p class="muted">Exporte a rotina para o Google Agenda. Assim o celular avisa o horário de cada bloco, mesmo com o app fechado.</p>
      <button class="btn full" data-action="ics">Exportar rotina (.ics)</button>
      <p class="muted small">No computador: calendar.google.com → Configurações → Importar. Crie antes uma agenda “Rotina” e defina a notificação padrão (ex.: 5 min antes). Se mudar a rotina, apague a agenda e importe de novo.</p>
    </div>
    <button class="btn ghost full" data-action="resetroutine">Restaurar rotina sugerida</button>`;
  },

  vagas() {
    const k = dkey(), ws = weekStart();
    const week = S.jobs.filter(j => inWeek(j.date, ws)).length;
    const active = S.jobs.filter(j => ['Entrevista', 'Teste técnico', 'Proposta'].includes(j.status)).length;
    const jobs = [...S.jobs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    return `
    <div class="grid3">
      <div class="stat"><b>${jobsOn(k)}/${S.settings.jobsPerDay}</b><small>hoje</small></div>
      <div class="stat"><b>${week}</b><small>nesta semana</small></div>
      <div class="stat"><b>${active}</b><small>em processo</small></div>
    </div>
    <div class="card" style="margin-top:12px">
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
        <button class="icon" data-action="feedreload" title="Atualizar">🔄</button></div>
      <p class="muted small">Vagas remotas de QA buscadas automaticamente, ordenadas pela compatibilidade com o seu perfil. Resumo por e-mail todo dia às 18h.
        ${feed?.updatedAt ? `Atualizado em ${new Date(feed.updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.` : 'Ainda não carregou (precisa de internet).'}</p>
      ${feedOpen().slice(0, 40).map(j => `
        <div class="item">
          <div><a href="${esc(j.url)}" target="_blank" rel="noopener"><b>${esc(j.title)}</b></a></div>
          <div class="muted small">${esc(j.company || '')}${j.company ? ' · ' : ''}${esc(j.location)}${j.contract ? ' · ' + esc(j.contract) : ''} · <span class="tag">${esc(j.src)}</span></div>
          ${j.score != null ? `<div class="small" style="margin-top:3px"><b style="color:${FIT(j.score)[1]}">● ${FIT(j.score)[0]} compatibilidade</b>${j.level ? ` · ${esc(j.level)}` : ''}${j.skills?.length ? `<span class="muted"> · ${esc(j.skills.join(', '))}</span>` : ''}</div>` : ''}
          <div class="row" style="margin-top:6px">
            <button class="btn" data-action="feedapply" data-id="${esc(j.id)}">✓ Me candidatei</button>
            <button class="btn ghost" data-action="feedhide" data-id="${esc(j.id)}">Ignorar</button>
          </div>
        </div>`).join('') || '<p class="muted">Nenhuma vaga nova agora. O robô busca de novo mais tarde.</p>'}
    </div>
    <form class="card" data-form="job">
      <h2>Nova candidatura</h2>
      <div class="grid2">
        <label>Empresa<input name="company" required></label>
        <label>Vaga<input name="role" required placeholder="QA Analyst, SDET..."></label>
      </div>
      <label>Link<input name="link" type="url" placeholder="https://"></label>
      <div class="grid2">
        <label>Data<input name="date" type="date" value="${k}" required></label>
        <label>Status<select name="status">${JOB_STATUS.map(s => `<option>${s}</option>`).join('')}</select></label>
      </div>
      <label>Anotações<input name="notes" placeholder="Recrutador, salário, próximos passos..."></label>
      <button class="btn primary full" type="submit">Adicionar</button>
    </form>
    <div class="card">
      <h2>Minhas candidaturas (${S.jobs.length})</h2>
      ${jobs.map(j => `
        <div class="item">
          <div class="row between"><b>${esc(j.company)}</b><span class="muted small">${fmtDate(j.date)}</span></div>
          <div class="muted">${esc(j.role)} ${j.link ? `· <a href="${esc(j.link)}" target="_blank" rel="noopener">abrir</a>` : ''}</div>
          ${j.notes ? `<div class="muted small">${esc(j.notes)}</div>` : ''}
          ${staleJob(j) ? `<div class="small" style="color:var(--warn)">⏰ Sem resposta há ${daysAgo(j.date)} dias.${j.link?.startsWith('mailto:') ? ` <a href="${esc(followUpMail(j))}">Mandar follow-up</a> ·` : ''} <a href="#" data-action="noanswer" data-id="${j.id}">marcar "Sem resposta"</a></div>` : ''}
          <div class="row" style="margin-top:6px">
            <select data-change="jobstatus" data-id="${j.id}" style="width:auto">${JOB_STATUS.map(s => `<option ${s === j.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
            <button class="icon" data-action="deljob" data-id="${j.id}" title="Excluir">🗑️</button>
          </div>
        </div>`).join('') || '<p class="muted">Nenhuma ainda. A primeira é a mais difícil.</p>'}
    </div>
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
    const mNet = sum(mo, 'gross') - sum(mo, 'costs');
    const goal = weeklyGoal(), pct = goal ? Math.min(1, wNet / goal) : 0;
    const list = [...S.uber].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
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
      <div class="muted small" style="margin-top:8px">Mês atual: <b>${money(mNet)}</b> líquido${num(S.settings.monthlyBills) ? ` de ${money(S.settings.monthlyBills)} em contas` : ''}.</div>
    </div>
    <form class="card" data-form="uber">
      <h2>Registrar dia</h2>
      <div class="grid2">
        <label>Data<input type="date" name="date" value="${k}" required></label>
        <label>Horas online<input name="hours" inputmode="decimal" placeholder="8,5"></label>
        <label>Ganho bruto (R$)<input name="gross" inputmode="decimal" required placeholder="250,00"></label>
        <label>Gastos (combustível etc.)<input name="costs" inputmode="decimal" placeholder="80,00"></label>
        <label>Km rodados<input name="km" inputmode="decimal" placeholder="180"></label>
      </div>
      <button class="btn primary full" type="submit">Salvar</button>
    </form>
    <div class="card">
      <h2>Histórico</h2>
      ${list.map(u => { const net = num(u.gross) - num(u.costs); return `
        <div class="item row between">
          <div><b>${fmtDate(u.date)}</b> <span class="muted small">${num(u.hours) ? num(u.hours) + 'h' : ''} ${num(u.km) ? '· ' + num(u.km) + 'km' : ''}</span>
          <div class="muted small">bruto ${money(u.gross)} · gastos ${money(u.costs)}</div></div>
          <div class="row"><b>${money(net)}</b><button class="icon" data-action="deluber" data-id="${u.id}">🗑️</button></div>
        </div>`; }).join('') || '<p class="muted">Nenhum registro ainda.</p>'}
    </div>`;
  },

  estudo() {
    const ws = weekStart();
    const wMin = S.study.filter(s => inWeek(s.date, ws)).reduce((a, s) => a + num(s.minutes), 0);
    const goal = num(S.settings.studyWeekMin) || 1;
    const done = S.roadmap.filter(r => r.done).length;
    const recent = [...S.study].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
    return `
    <div class="card">
      ${feed?.market?.length ? `
      <h2>📊 O que o mercado de QA está pedindo</h2>
      <div class="muted small" style="margin-bottom:8px">Baseado nas vagas que o robô coletou. ✅ você já tem · 📚 vale estudar</div>
      ${feed.market.slice(0, 10).map(t => `<div class="row" style="gap:8px;margin-bottom:4px"><span style="width:130px">${t.mine ? '✅' : '📚'} ${esc(t.name)}</span>
        <div class="bar" style="flex:1"><i style="width:${t.pct}%;background:${t.mine ? 'var(--ok)' : 'var(--accent)'}"></i></div><span class="muted small" style="width:36px;text-align:right">${t.pct}%</span></div>`).join('')}
      <hr style="border-color:#334155;margin:12px 0">` : ''}
      <h2>Semana: ${wMin} / ${goal} min</h2>
      <div class="bar"><i style="width:${Math.min(100, wMin / goal * 100)}%"></i></div>
    </div>
    <form class="card" data-form="study">
      <h2>Registrar estudo</h2>
      <div class="grid2">
        <label>Data<input type="date" name="date" value="${dkey()}" required></label>
        <label>Minutos<input name="minutes" inputmode="numeric" required placeholder="60"></label>
      </div>
      <label>O que estudou<input name="topic" required placeholder="Playwright: fixtures"></label>
      <button class="btn primary full" type="submit">Salvar</button>
    </form>
    <div class="card">
      <h2>Trilha Quality Engineer + Dev + IA (${done}/${S.roadmap.length})</h2>
      <p class="muted small">QA continua sendo a sua base: cada fase mistura [QA], [Dev] (C#/.NET com o Balta) e [IA]. Siga na ordem e publique os projetos no GitHub.</p>
      ${S.roadmap.map(r => `
        <div class="check-item ${r.done ? 'done' : ''}">
          <input type="checkbox" data-change="road" data-id="${r.id}" ${r.done ? 'checked' : ''}>
          <span style="flex:1">${esc(r.text)}</span>
          <button class="icon" data-action="delroad" data-id="${r.id}">✕</button>
        </div>`).join('')}
      <form class="row" data-form="road" style="margin-top:8px; flex-wrap:nowrap">
        <input name="text" placeholder="Adicionar item à trilha" required>
        <button class="btn" type="submit">+</button>
      </form>
    </div>
    <div class="card">
      <h2>Últimas sessões</h2>
      ${recent.map(s => `<div class="item row between"><span><b>${fmtDate(s.date)}</b> · ${esc(s.topic)}</span>
        <span class="row">${num(s.minutes)} min<button class="icon" data-action="delstudy" data-id="${s.id}">🗑️</button></span></div>`).join('') || '<p class="muted">Nenhuma sessão ainda.</p>'}
    </div>`;
  },

  eu() {
    const k = dkey(), m = S.mood[k] || {};
    const last14 = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return dkey(d); });
    const bk = daysSinceBackup();
    return `
    <div class="card">
      <h2>Diário de hoje</h2>
      <div class="moods" style="margin-bottom:10px">${MOODS.map((e, i) => `<button data-action="mood" data-v="${i}" class="${m.score === i ? 'on' : ''}">${e}</button>`).join('')}</div>
      <label>Uma vitória de hoje (por menor que seja)<textarea data-change="win">${esc(m.win)}</textarea></label>
      <label>Sou grato por...<textarea data-change="grat">${esc(m.grat)}</textarea></label>
      <h3>Últimos 14 dias</h3>
      <div class="row" style="gap:2px;font-size:1.2rem">${last14.map(d => `<span title="${fmtDate(d)}">${S.mood[d]?.score != null ? MOODS[S.mood[d].score] : '·'}</span>`).join('')}</div>
    </div>
    <div class="card help">
      <h2>💜 Apoio</h2>
      <p class="muted small">CVV: ligue <a href="tel:188">188</a> (24h, gratuito) ou <a href="https://cvv.org.br" target="_blank" rel="noopener">cvv.org.br</a>. CAPS e UBS do seu município atendem saúde mental pelo SUS. Se você foi demitido sem justa causa, confira <b>seguro-desemprego</b> e <b>saque do FGTS</b> no app da Carteira de Trabalho Digital e no app FGTS.</p>
    </div>
    <form class="card" data-form="settings">
      <h2>Metas</h2>
      <label>Total das contas do mês (R$)<input name="monthlyBills" inputmode="decimal" value="${num(S.settings.monthlyBills) || ''}" placeholder="3500"></label>
      <div class="grid3">
        <label>Candidaturas/dia<input name="jobsPerDay" inputmode="numeric" value="${S.settings.jobsPerDay}"></label>
        <label>Estudo/semana (min)<input name="studyWeekMin" inputmode="numeric" value="${S.settings.studyWeekMin}"></label>
        <label>Dia “cumprido” (%)<input name="threshold" inputmode="numeric" value="${S.settings.threshold}"></label>
      </div>
      <h3>Candidatura por e-mail</h3>
      <div class="grid2">
        <label>Pretensão CLT (R$)<input name="salaryCLT" inputmode="decimal" value="${num(S.settings.salaryCLT)}"></label>
        <label>Pretensão PJ (R$)<input name="salaryPJ" inputmode="decimal" value="${num(S.settings.salaryPJ)}"></label>
      </div>
      <label>Telefone na assinatura<input name="phone" inputmode="tel" value="${esc(S.settings.phone || '')}" placeholder="(00) 00000-0000"></label>
      <p class="muted small">Pretensão e telefone ficam só neste aparelho (não vão para o GitHub).</p>
      <label>Modelo do e-mail ({saudacao}, {vaga}, {pretensao} e {telefone} são preenchidos sozinhos)<textarea name="emailTemplate" style="min-height:160px">${esc(S.settings.emailTemplate)}</textarea></label>
      <button class="btn primary full" type="submit">Salvar metas</button>
    </form>
    <div class="card">
      <h2>💾 Backup</h2>
      <p class="muted small">Os dados ficam só neste aparelho. Faça backup toda semana (mande o arquivo para seu e-mail ou Drive). ${bk === null ? 'Nenhum backup feito ainda.' : `Último: há ${bk} dia(s).`}</p>
      <div class="grid2">
        <button class="btn" data-action="export">Exportar backup</button>
        <button class="btn" data-action="import">Importar backup</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" class="hidden">
    </div>
    <p class="muted small" style="text-align:center">Rotina · funciona offline · feito para recomeçar 💪</p>`;
  },
};

const TITLES = { hoje: 'Hoje', rotina: 'Rotina', vagas: 'Vagas', uber: 'Uber', estudo: 'Estudo', eu: 'Eu' };
function render() {
  $('#view').innerHTML = views[tab]();
  $('#title').textContent = TITLES[tab];
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

/* ---------- ações ---------- */
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function exportICS() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rotina//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Rotina'];
  for (const b of S.blocks) {
    if (!b.days.length) continue;
    const d = new Date(); d.setHours(0, 0, 0, 0);
    while (!b.days.includes(d.getDay())) d.setDate(d.getDate() + 1);
    const ds = dkey(d).replace(/-/g, '');
    const cat = CATS[b.cat] || CATS.descanso;
    L.push('BEGIN:VEVENT', `UID:${b.id}-${ds}@rotina`, `DTSTAMP:${stamp}`,
      `DTSTART:${ds}T${b.start.replace(':', '')}00`, `DTEND:${ds}T${b.end.replace(':', '')}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${b.days.map(i => ICS_DAYS[i]).join(',')}`,
      `SUMMARY:${icsEsc(cat.i + ' ' + b.title)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(b.title)}`, 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  download('rotina.ics', L.join('\r\n'), 'text/calendar');
}
function exportBackup() {
  S.lastBackup = new Date().toISOString(); save();
  download(`rotina-backup-${dkey()}.json`, JSON.stringify(S, null, 1), 'application/json');
  render();
}
function importBackup(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data || !Array.isArray(data.blocks)) throw new Error('Arquivo inválido');
      if (!confirm('Substituir os dados atuais por este backup?')) return;
      S = Object.assign(defaultState(), data); save(); render(); alert('Backup restaurado.');
    } catch (e) { alert('Não consegui ler esse arquivo: ' + e.message); }
  };
  r.readAsText(file);
}
const moodOf = k => (S.mood[k] = S.mood[k] || {});

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-action]'); if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; editing = null; render(); scrollTo(0, 0); return; }
  const id = t.dataset.id, k = dkey();
  switch (t.dataset.action) {
    case 'check': { const c = S.checks[k] = S.checks[k] || {}; c[id] = !c[id]; if (!c[id]) delete c[id]; break; }
    case 'minimal': S.minimal[k] = !S.minimal[k]; if (!S.minimal[k]) delete S.minimal[k]; break;
    case 'mood': moodOf(k).score = Number(t.dataset.v); break;
    case 'rday': rotinaDay = Number(t.dataset.v); editing = null; break;
    case 'edit': editing = id; scrollTo(0, 0); break;
    case 'newblock': editing = 'new'; scrollTo(0, 0); break;
    case 'cancel': editing = null; break;
    case 'delblock': if (!confirm('Excluir este bloco de todos os dias?')) return; S.blocks = S.blocks.filter(b => b.id !== id); editing = null; break;
    case 'resetroutine': if (!confirm('Substituir sua rotina pela sugerida? (vagas, Uber e estudo não são apagados)')) return; S.blocks = defaultBlocks(); break;
    case 'deljob': if (!confirm('Excluir candidatura?')) return; S.jobs = S.jobs.filter(j => j.id !== id); break;
    case 'deluber': if (!confirm('Excluir registro?')) return; S.uber = S.uber.filter(u => u.id !== id); break;
    case 'delstudy': S.study = S.study.filter(s => s.id !== id); break;
    case 'delroad': if (!confirm('Remover item da trilha?')) return; S.roadmap = S.roadmap.filter(r => r.id !== id); break;
    case 'feedapply': {
      const j = (feed?.jobs || []).find(x => x.id === id); if (!j) return;
      S.jobs.push({ id: newId(), date: k, company: j.company || j.src, role: j.title, link: j.url, status: 'Enviado', notes: `via ${j.src}` });
      S.feedHidden[id] = true; break;
    }
    case 'feedhide': S.feedHidden[id] = true; break;
    case 'noanswer': { e.preventDefault(); const j = S.jobs.find(x => x.id === id); if (j) j.status = 'Sem resposta'; break; }
    case 'mailopen': {
      if (!mailDraft?.to) return;
      location.href = `mailto:${mailDraft.to}?subject=${encodeURIComponent(mailDraft.subject)}&body=${encodeURIComponent(mailDraft.body)}`;
      S.jobs.push({ id: newId(), date: k, company: mailDraft.company || mailDraft.to, role: mailDraft.vaga, link: 'mailto:' + mailDraft.to, status: 'Enviado', notes: 'por e-mail' });
      mailDraft = null; break;
    }
    case 'mailcopy':
      navigator.clipboard?.writeText(`Para: ${mailDraft.to}\nAssunto: ${mailDraft.subject}\n\n${mailDraft.body}`).then(() => alert('Copiado!'), () => alert('Não consegui copiar.'));
      return;
    case 'feedreload': loadFeed(); return;
    case 'ics': exportICS(); return;
    case 'export': exportBackup(); return;
    case 'import': $('#importFile').click(); return;
    default: return;
  }
  save(); render();
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'importFile' && t.files[0]) { importBackup(t.files[0]); t.value = ''; return; }
  const ch = t.dataset.change; if (!ch) return;
  if (ch === 'jobstatus') { const j = S.jobs.find(x => x.id === t.dataset.id); if (j) j.status = t.value; }
  if (ch === 'road') { const r = S.roadmap.find(x => x.id === t.dataset.id); if (r) r.done = t.checked; save(); render(); return; }
  save();
});
document.addEventListener('input', e => {
  const ch = e.target.dataset.change;
  if (ch === 'win' || ch === 'grat') { moodOf(dkey())[ch] = e.target.value; save(); }
  const mf = e.target.dataset.mail;
  if (mf && mailDraft) mailDraft[mf] = e.target.value;
});

document.addEventListener('submit', e => {
  const f = e.target, kind = f.dataset.form; if (!kind) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  if (kind === 'block') {
    const days = [...f.querySelectorAll('[name=days]:checked')].map(x => Number(x.value));
    if (!days.length) return alert('Escolha pelo menos um dia.');
    if (toMin(v.end) <= toMin(v.start)) return alert('O fim precisa ser depois do início.');
    const data = { title: v.title.trim(), start: v.start, end: v.end, cat: v.cat, days };
    if (editing === 'new') S.blocks.push({ id: newId(), ...data });
    else Object.assign(S.blocks.find(b => b.id === editing), data);
    editing = null;
  } else if (kind === 'mailparse') {
    mailDraft = v.post.trim() ? buildMail(v.post) : null;
  } else if (kind === 'job') {
    S.jobs.push({ id: newId(), date: v.date, company: v.company.trim(), role: v.role.trim(), link: v.link.trim(), status: v.status, notes: v.notes.trim() });
  } else if (kind === 'uber') {
    S.uber.push({ id: newId(), date: v.date, hours: num(v.hours), gross: num(v.gross), costs: num(v.costs), km: num(v.km) });
  } else if (kind === 'study') {
    S.study.push({ id: newId(), date: v.date, minutes: num(v.minutes), topic: v.topic.trim() });
  } else if (kind === 'road') {
    S.roadmap.push({ id: newId(), text: v.text.trim(), done: false });
  } else if (kind === 'settings') {
    S.settings.monthlyBills = num(v.monthlyBills);
    S.settings.jobsPerDay = Math.max(0, Math.round(num(v.jobsPerDay)));
    S.settings.studyWeekMin = Math.max(0, Math.round(num(v.studyWeekMin)));
    S.settings.threshold = Math.min(100, Math.max(1, Math.round(num(v.threshold)))) || 60;
    S.settings.salaryCLT = num(v.salaryCLT) || S.settings.salaryCLT;
    S.settings.salaryPJ = num(v.salaryPJ) || S.settings.salaryPJ;
    S.settings.phone = (v.phone || '').trim();
    S.settings.emailTemplate = v.emailTemplate.trim() || DEFAULT_EMAIL;
  }
  save(); render();
});

/* ---------- relógio e atualização do bloco "agora" ---------- */
let lastMin = -1, lastDay = dkey();
function tick() {
  const n = new Date();
  $('#clock').textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
  const m = n.getHours() * 60 + n.getMinutes();
  if (m !== lastMin) {
    lastMin = m;
    // re-renderiza "Hoje" a cada minuto (sem atrapalhar quem está digitando em outras abas)
    if (tab === 'hoje' || dkey(n) !== lastDay) { lastDay = dkey(n); if (!document.activeElement || !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) render(); }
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
tick(); setInterval(tick, 5000);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
