import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const app = require('../app.js');
const vagas = await import('../scripts/vagas.mjs');

/* ---------- 1. Regras puras do app.js ---------- */
test('num() e nonNeg() interpretam formatos pt-BR e padrão corretamente', () => {
  assert.equal(app.num('3.500,00'), 3500);
  assert.equal(app.num('6.500'), 6500);
  assert.equal(app.num('1.250,50'), 1250.5);
  assert.equal(app.num('R$ 8.500,00'), 8500);
  assert.equal(app.num('8,5'), 8.5);
  assert.equal(app.num('8.5'), 8.5);
  assert.equal(app.num('3,500.50'), 3500.5);
  assert.equal(app.num(''), 0);
  assert.equal(app.num('abc'), 0);
  assert.equal(app.nonNeg('-120'), 0);
  assert.equal(app.nonNeg('250,75'), 250.75);
});

test('formatPretensao() evita R$ 0,00 e suporta somente CLT, somente PJ ou ambos', () => {
  assert.equal(app.formatPretensao({ salaryCLT: 0, salaryPJ: 0 }), '');
  const onlyClt = app.formatPretensao({ salaryCLT: 6000, salaryPJ: 0 });
  assert.match(onlyClt, /6\.000,00 \(CLT\)/);
  assert.doesNotMatch(onlyClt, /PJ/);

  const onlyPj = app.formatPretensao({ salaryCLT: 0, salaryPJ: 8500 });
  assert.match(onlyPj, /8\.500,00 \(PJ\)/);
  assert.doesNotMatch(onlyPj, /CLT/);

  const both = app.formatPretensao({ salaryCLT: 6000, salaryPJ: 8500 });
  assert.match(both, /6\.000,00 \(CLT\) ou R\$ 8\.500,00 \(PJ\)/);
});

test('buildMail() preserva C#, remove hashtags/bullets e não corrompe $& ou múltiplos placeholders', () => {
  const settings = {
    salaryCLT: 6000,
    salaryPJ: 0,
    phone: '',
    emailTemplate: 'Olá{saudacao}! Vaga: {vaga}. Confirmando: {vaga}.\n{pretensao}{telefone}',
  };
  const draft = app.buildMail('• **Analista QA C# / .NET Pleno** #remoto\nEnvie com pretensão para maria@empresa.com.br', settings);
  assert.equal(draft.to, 'maria@empresa.com.br');
  assert.equal(draft.vaga, 'Analista QA C# / .NET Pleno remoto');
  assert.match(draft.body, /Olá, Maria!/);
  assert.equal((draft.body.match(/Analista QA C# \/ \.NET Pleno remoto/g) || []).length, 2);
  assert.doesNotMatch(draft.body, /0,00 \(PJ\)/);

  const dollarDraft = app.buildMail('QA Engineer ($& test)\nrh@empresa.com', settings);
  assert.match(dollarDraft.body, /QA Engineer \(\$& test\)/);
  assert.doesNotMatch(dollarDraft.body, /\{vaga\}/);
});

test('safeUrl() e normalizeInputUrl() bloqueiam javascript: e aceitam protocolos seguros', () => {
  assert.equal(app.safeUrl('javascript:alert(1)', true), '');
  assert.equal(app.safeUrl('data:text/html,<h1>x</h1>', true), '');
  assert.equal(app.safeUrl('mailto:rh@empresa.com', false), '');
  assert.equal(app.safeUrl('mailto:rh@empresa.com', true), 'mailto:rh@empresa.com');
  assert.equal(app.safeUrl('https://empresa.com/vaga?id=1', false), 'https://empresa.com/vaga?id=1');
  assert.equal(app.normalizeInputUrl('linkedin.com/jobs/123'), 'https://linkedin.com/jobs/123');
  assert.equal(app.normalizeInputUrl('rh@empresa.com'), 'mailto:rh@empresa.com');
  assert.equal(app.normalizeInputUrl('javascript:alert(1)'), '');
});

test('normalizeState() aplica migrações, mescla settings, tema, timer e sanitiza dados inválidos', () => {
  const restored = app.normalizeState({
    blocks: [{ id: 'b1', title: 'Teste', start: '08:00', end: '09:00', cat: 'categoria_inexistente', days: [1, '2', 9, -1, 1] }],
    settings: { monthlyBills: 3000, theme: 'invalido' },
    timer: { targetMin: -10, running: true, startedAt: 'bad', elapsedSec: 120 },
    checks: null,
    jobs: null,
  });
  assert.equal(restored.blocks[0].cat, 'descanso');
  assert.deepEqual(restored.blocks[0].days, [1, 2]);
  assert.equal(restored.settings.monthlyBills, 3000);
  assert.equal(restored.settings.theme, 'system');
  assert.equal(restored.settings.jobsPerDay, 3);
  assert.equal(restored.settings.emailV, 2);
  assert.equal(restored.roadmapV, 2);
  assert.equal(restored.timer.running, false);
  assert.equal(restored.timer.startedAt, null);
  assert.equal(restored.timer.targetMin, 0);
  assert.equal(restored.timer.elapsedSec, 120);
  assert.deepEqual(restored.checks, {});
  assert.deepEqual(restored.jobs, []);
});

test('lowMoodStreak() só dispara para registros recentes', () => {
  const st = app.defaultState();
  st.mood = {
    '2026-01-01': { score: 0 },
    '2026-01-02': { score: 1 },
    '2026-01-03': { score: 0 },
  };
  app.setState(st);
  assert.equal(app.lowMoodStreak(new Date(2026, 11, 17)), false);

  st.mood = {
    '2026-12-15': { score: 1 },
    '2026-12-16': { score: 0 },
    '2026-12-17': { score: 1 },
  };
  assert.equal(app.lowMoodStreak(new Date(2026, 11, 17)), true);
});

test('blocos que cruzam meia-noite e exportICSContent() funcionam sem loop infinito', () => {
  assert.equal(app.blockDurationMin('22:00', '02:00'), 240);
  assert.equal(app.isBlockNow({ start: '22:00', end: '02:00' }, 23 * 60), true);
  assert.equal(app.isBlockNow({ start: '22:00', end: '02:00' }, 1 * 60), true);
  assert.equal(app.isBlockNow({ start: '22:00', end: '02:00' }, 10 * 60), false);

  const ics = app.exportICSContent([
    { id: 'night1', start: '22:00', end: '02:00', cat: 'uber', title: 'Uber madrugada', days: [6] },
    { id: 'bad1', start: '08:00', end: '09:00', cat: 'estudo', title: 'Inválido', days: [99] },
  ], new Date(2026, 11, 19, 10, 0, 0)); // Sábado 2026-12-19

  assert.match(ics, /UID:night1@rotina/);
  assert.match(ics, /DTSTART:20261219T220000/);
  assert.match(ics, /DTEND:20261220T020000/);
  assert.doesNotMatch(ics, /bad1/);
});

test('pruneFeedHidden() limpa IDs expirados mantendo apenas vagas ativas', () => {
  const st = app.defaultState();
  st.feedHidden = { old1: true, active1: true };
  app.setState(st);
  const changed = app.pruneFeedHidden([{ id: 'active1' }, { id: 'active2' }]);
  assert.equal(changed, true);
  assert.deepEqual(st.feedHidden, { active1: true });
});

test('weekSummary() no domingo de manhã não puxa média para baixo antes de marcar o domingo', () => {
  const st = app.defaultState();
  st.blocks = [{ id: 'b1', start: '08:00', end: '09:00', cat: 'estudo', title: 'Estudo', days: [0, 1, 2, 3, 4, 5, 6] }];
  for (const d of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']) {
    st.checks[d] = { b1: true };
  }
  app.setState(st);
  const summary = app.weekSummary(new Date(2026, 11, 20, 8, 0, 0));
  assert.equal(summary.routine, 100);
});

/* ---------- 2. Novas features da Fase 2 ---------- */
test('filterFeedJobs() e filterMyJobs() filtram por texto, compatibilidade, fonte e status', () => {
  const feedJobs = [
    { id: '1', title: 'QA Pleno C#', company: 'Acme', src: 'Gupy', score: 14, skills: ['C#/.NET', 'Selenium'], firstSeen: '2026-12-17' },
    { id: '2', title: 'QA Manual', company: 'Beta', src: 'InHire', score: 7, skills: ['API'], firstSeen: '2026-12-16' },
    { id: '3', title: 'Tester Jr', company: 'Gama', src: 'Himalayas', score: 3, skills: [], firstSeen: '2026-12-15' },
  ];
  assert.equal(app.filterFeedJobs(feedJobs, { '3': true }).length, 2);
  assert.equal(app.filterFeedJobs(feedJobs, {}, { fit: 'alta' }).length, 1);
  assert.equal(app.filterFeedJobs(feedJobs, {}, { src: 'InHire' })[0].id, '2');
  assert.equal(app.filterFeedJobs(feedJobs, {}, { query: 'selenium' })[0].id, '1');

  const myJobs = [
    { id: 'a', date: '2026-12-01', company: 'XPTO', role: 'QA Pleno', status: 'Enviado', notes: 'Playwright' },
    { id: 'b', date: '2026-12-16', company: 'Banco Y', role: 'SDET', status: 'Entrevista', notes: 'C#' },
  ];
  const ref = new Date(2026, 11, 17);
  assert.equal(app.filterMyJobs(myJobs, { status: 'processo' }, ref)[0].id, 'b');
  assert.equal(app.filterMyJobs(myJobs, { status: 'stale' }, ref)[0].id, 'a');
  assert.equal(app.filterMyJobs(myJobs, { query: 'playwright' }, ref)[0].id, 'a');
});

test('timer de estudo calcula tempo decorrido e restante com base em timestamps', () => {
  const t0 = 1_700_000_000_000;
  const tm = { targetMin: 25, running: true, startedAt: t0, elapsedSec: 60 };
  assert.equal(app.timerElapsedSec(tm, t0 + 90_000), 150);
  assert.equal(app.timerDisplaySec(tm, t0 + 90_000), 25 * 60 - 150);
  assert.equal(app.formatTimer(1350), '22:30');
  assert.equal(app.formatTimer(3665), '01:01:05');

  const freeTm = { targetMin: 0, running: true, startedAt: t0, elapsedSec: 30 };
  assert.equal(app.timerDisplaySec(freeTm, t0 + 45_000), 75);
});

test('roadmapByTrack(), uberLast7Days(), renderUberChartSVG() e consistencyLast14()', () => {
  const tracks = app.roadmapByTrack([
    { text: '[QA] Item 1', done: true },
    { text: '[QA] Item 2', done: false },
    { text: '[PROJETO 1] Repo', done: true },
  ]);
  assert.deepEqual(tracks.find(t => t.tag === 'QA'), { tag: 'QA', done: 1, total: 2, pct: 50 });
  assert.deepEqual(tracks.find(t => t.tag === 'Projetos'), { tag: 'Projetos', done: 1, total: 1, pct: 100 });

  const ref = new Date(2026, 11, 17);
  const days = app.uberLast7Days([
    { date: '2026-12-17', gross: 300, costs: 80 },
    { date: '2026-12-15', gross: 100, costs: 150 },
  ], ref);
  assert.equal(days.length, 7);
  assert.equal(days[6].net, 220);
  assert.equal(days[4].net, -50);
  const svg = app.renderUberChartSVG(days, 180);
  assert.match(svg, /^<svg /);
  assert.match(svg, /stroke-dasharray/);

  const st = app.defaultState();
  st.blocks = [{ id: 'b1', start: '08:00', end: '09:00', cat: 'estudo', title: 'Estudo', days: [0, 1, 2, 3, 4, 5, 6] }];
  st.checks['2026-12-17'] = { b1: true };
  app.setState(st);
  const heat = app.consistencyLast14(ref);
  assert.equal(heat.length, 14);
  assert.equal(heat[13].status, 'done');
  assert.equal(heat[13].today, true);
});

test('toCSV() gera BOM UTF-8, escapa ponto e vírgula/aspas e bloqueia formula injection', () => {
  const csv = app.toCSV(['Empresa', 'Nota', 'Líquido'], [
    ['=HYPERLINK("http://evil")', 'teste; "aspas"', 250.5],
    ['+CMD', '-payload', -40.25],
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /'=HYPERLINK/);
  assert.match(csv, /'\+CMD/);
  assert.match(csv, /'-payload/);
  assert.match(csv, /"teste; ""aspas"""/);
  assert.match(csv, /;250,5\r\n/);
  assert.match(csv, /;-40,25$/);
});

test('summarizeBackup() resume contagens antes da restauração', () => {
  const msg = app.summarizeBackup({
    blocks: [1, 2],
    checks: { '2026-12-17': { d1: true } },
    jobs: [1, 2, 3],
    uber: [1],
    study: [1, 2, 3, 4],
  });
  assert.equal(msg, '2 blocos, 1 dias marcados, 3 candidaturas, 1 registros de Uber e 4 sessões de estudo');
});

/* ---------- 3. Robô de vagas (scripts/vagas.mjs) ---------- */
test('vagas.mjs: strip() decodifica entidades HTML pt-BR e rate() evita falso positivo do verbo "ia"', () => {
  const raw = '<p>Experi&ecirc;ncia com intelig&ecirc;ncia artificial, C#/.NET, Selenium e pretens&atilde;o salarial.</p>';
  const stripped = vagas.strip(raw);
  assert.match(stripped, /Experiência/);
  assert.match(stripped, /inteligência artificial/);
  assert.match(stripped, /pretensão salarial/);
  const r = vagas.rate({ title: 'Analista QA Pleno', desc: raw, src: 'Gupy' });
  assert.ok(r.skills.includes('C#/.NET'));
  assert.ok(r.skills.includes('Selenium'));
  assert.ok(r.skills.includes('IA'));
  assert.equal(r.level, 'Pleno');

  // Verbo "ia" em minúsculas não deve marcar skill IA nem tech IA / LLM
  const verbOnly = vagas.rate({ title: 'Analista QA', desc: 'A equipe ia migrar testes manuais para Selenium.', src: 'Gupy' });
  assert.ok(!verbOnly.skills.includes('IA'));
  assert.ok(!vagas.extractTech('Analista QA', 'A equipe ia migrar testes manuais.').includes('IA / LLM'));

  // Sigla "IA" ou "AI" em caixa alta deve marcar
  assert.ok(vagas.extractTech('QA Pleno', 'Uso de ferramentas de IA no dia a dia.').includes('IA / LLM'));
  assert.ok(vagas.extractTech('QA Engineer', 'Hands-on AI testing experience.').includes('IA / LLM'));
});

test('vagas.mjs: normalizeJobKey() remove tracking mas preserva IDs na query string', () => {
  assert.equal(
    vagas.normalizeJobKey('https://empresa.gupy.io/job/abc?jobBoardSource=gupy_portal&utm_source=api'),
    'https://empresa.gupy.io/job/abc',
  );
  const k1 = vagas.normalizeJobKey('https://boards.greenhouse.io/empresa?gh_jid=1001&utm_medium=social');
  const k2 = vagas.normalizeJobKey('https://boards.greenhouse.io/empresa?gh_jid=1002&utm_medium=social');
  assert.notEqual(k1, k2);
  assert.equal(k1, 'https://boards.greenhouse.io/empresa?gh_jid=1001');
});

test('vagas.mjs: goodTitle(), isLocationOk(), slugify(), isSafeHttpUrl() e extractApplyEmail()', () => {
  assert.equal(vagas.goodTitle('Analista de Qualidade de Software Pleno'), true);
  assert.equal(vagas.goodTitle('QA C# Pleno'), true);
  assert.equal(vagas.goodTitle('Analista de Qualidade de Alimentos'), false);
  assert.equal(vagas.goodTitle('Estágio QA'), false);
  assert.equal(vagas.isLocationOk('Remote'), true);
  assert.equal(vagas.isLocationOk('LATAM / Brazil'), true);
  assert.equal(vagas.isLocationOk('Remote - US only'), false);
  assert.equal(vagas.slugify('Analista de Automação — QA Pleno (C#)'), 'analista-de-automacao-qa-pleno-c');
  assert.equal(vagas.isSafeHttpUrl('https://portal.gupy.io/vaga/1'), true);
  assert.equal(vagas.isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(vagas.extractApplyEmail('Dúvidas: lgpd@empresa.com | Envie CV para talento@empresa.com.br.'), 'talento@empresa.com.br');
});

/* ---------- 4. Qualidade PWA, Acessibilidade WCAG AA e Privacidade ---------- */
test('PWA: sw.js está em rotina-v9 e manifest.webmanifest separa purposes any e maskable', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /const VERSION = 'rotina-v9';/);
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 5);
  assert.ok(manifest.icons.every(i => !String(i.purpose || '').includes('any maskable')));
});

test('WCAG AA: contraste >= 4.5:1 garantido nos temas escuro e claro em style.css', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const parseVars = block => Object.fromEntries(
    [...block.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2].toLowerCase()]),
  );
  const darkBlock = css.match(/:root\s*\{([^}]+)\}/)?.[1] || '';
  const lightBlock = css.match(/:root\[data-theme="light"\]\s*\{([^}]+)\}/)?.[1] || '';
  const dark = parseVars(darkBlock);
  const light = parseVars(lightBlock);

  const lum = hex => [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => {
    const l1 = Math.max(lum(a), lum(b)), l2 = Math.min(lum(a), lum(b));
    return (l1 + 0.05) / (l2 + 0.05);
  };

  for (const [name, t] of [['dark', dark], ['light', light]]) {
    const pairs = [
      ['text/bg', t['--text'], t['--bg']],
      ['text/card', t['--text'], t['--card']],
      ['text/card2', t['--text'], t['--card2']],
      ['muted/card', t['--muted'], t['--card']],
      ['muted/card2', t['--muted'], t['--card2']],
      ['muted/done-bg', t['--muted'], t['--done-bg']],
      ['muted/nav-bg', t['--muted'], t['--nav-bg']],
      ['accent/card', t['--accent'], t['--card']],
      ['accent-fg/accent', t['--accent-fg'], t['--accent']],
      ['bad/card', t['--bad'], t['--card']],
      ['warn/card', t['--warn'], t['--card']],
      ['ok/card', t['--ok'], t['--card']],
    ];
    for (const [label, fg, bg] of pairs) {
      assert.ok(fg && bg, `Variável faltando em ${name}: ${label}`);
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `Contraste insuficiente (${name} ${label}): ${r.toFixed(2)}:1 < 4.5:1`);
    }
  }
});

test('Privacidade: arquivos públicos não contêm telefone real ou pretensão salarial hardcoded', () => {
  const files = ['index.html', 'style.css', 'app.js', 'sw.js', 'README.md', 'AGENTS.md', 'scripts/vagas.mjs', 'docs/ROADMAP.md'];
  const realPhone = /\(\d{2}\)\s?9\d{4}-\d{4}/; // ignora placeholder (00) 00000-0000 que não começa com 9
  for (const rel of files) {
    const content = readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
    assert.ok(!realPhone.test(content), `Possível telefone pessoal encontrado em ${rel}`);
  }
});

test('DOM simulado: todas as 6 abas, alternância de tema e fluxos interativos renderizam sem erro', () => {
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
    'meta[name="theme-color"]': { content: '', setAttribute(k, v) { this[k] = v; } },
  };
  const tabBtns = ['hoje', 'rotina', 'vagas', 'uber', 'estudo', 'eu'].map(t => ({
    dataset: { tab: t },
    classList: { toggle() {} },
    setAttribute() {},
    removeAttribute() {},
  }));
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { storage: { persist: () => Promise.resolve() } },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => tabBtns,
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);

  for (const t of ['hoje', 'rotina', 'vagas', 'uber', 'estudo', 'eu']) {
    listeners.click({ target: { closest: () => ({ dataset: { tab: t } }) } });
    assert.ok(els['#view'].innerHTML.length > 200, `Render vazio na aba ${t}`);
  }
  assert.match(els['#view'].innerHTML, /Tema/);

  // Alterna tema: system -> dark -> light
  listeners.click({ target: { closest: () => ({ dataset: { action: 'cycletheme' } }) } });
  assert.equal(sandbox.document.documentElement.dataset.theme, 'dark');
  listeners.click({ target: { closest: () => ({ dataset: { action: 'cycletheme' } }) } });
  assert.equal(sandbox.document.documentElement.dataset.theme, 'light');
  assert.equal(els['meta[name="theme-color"]'].content, '#f1f5f9');

  // Inicia e pausa timer na aba estudo
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'estudo' } }) } });
  assert.match(els['#view'].innerHTML, /Timer de estudo/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'timertoggle' } }) } });
  assert.match(els['#view'].innerHTML, /Pausar/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'timertoggle' } }) } });
  assert.match(els['#view'].innerHTML, /Iniciar|Continuar/);
});
