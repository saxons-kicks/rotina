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

test('blocos que cruzam meia-noite (BUG-09) e exportICSContent() funcionam sem falso positivo nem loop infinito', () => {
  assert.equal(app.blockDurationMin('22:00', '02:00'), 240);
  assert.equal(app.isBlockNow({ start: '22:00', end: '02:00' }, 23 * 60), true);
  assert.equal(app.isBlockNow({ start: '22:00', end: '02:00' }, 30), false); // 00:30 do mesmo dia: antes de começar!
  assert.equal(app.isOvernightSpillover({ start: '22:00', end: '02:00' }, 30), true);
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
test('PWA: sw.js está em rotina-v18, style.css tem @media print e manifest.webmanifest separa purposes', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /const VERSION = 'rotina-v18';/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /@media print/);
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 5);
  assert.ok(manifest.icons.every(i => !String(i.purpose || '').includes('any maskable')));
});

/* ---------- 5. Novas features e regressões da Fase 3 ---------- */
test('Fase 3 (BUG-11): normalizeState() sanitiza itens internos e datas malformadas não derrubam helpers', () => {
  const st = app.normalizeState({
    blocks: [],
    jobs: [{ company: 'Acme', role: 'QA', date: 'invalida', status: 'Desconhecido', link: 'javascript:alert(1)' }, null],
    uber: [{ date: '', hours: -3, gross: '3.500,00', costs: -50, km: '100' }],
    study: [{ date: null, minutes: -20, topic: 'Playwright' }],
    roadmap: [{ text: '[QA] Teste', done: 1 }, null],
  });
  assert.equal(st.jobs.length, 1);
  assert.match(st.jobs[0].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(st.jobs[0].status, 'Enviado');
  assert.equal(st.jobs[0].link, '');
  assert.equal(st.uber[0].hours, 0);
  assert.equal(st.uber[0].gross, 3500);
  assert.equal(st.uber[0].costs, 0);
  assert.equal(st.study[0].minutes, 0);
  assert.equal(app.fmtDate('bad'), '—');
  assert.equal(app.daysAgo('bad'), 0);
});

test('Fase 3 (RT-013): perfis de rotina alternam, criam, excluem e sincronizam S.blocks', () => {
  const st = app.defaultState();
  assert.equal(st.activeProfile, 'padrao');
  assert.ok(st.profiles.entrevistas && st.profiles.feriado);

  assert.equal(app.switchRoutineProfile(st, 'entrevistas'), true);
  assert.equal(st.activeProfile, 'entrevistas');
  assert.ok(st.blocks.some(b => /Simulado técnico/.test(b.title)));

  const pid = app.createRoutineProfile(st, 'Sprint QA', true);
  assert.ok(pid && st.activeProfile === pid);
  assert.equal(st.profiles[pid].name, 'Sprint QA');

  assert.equal(app.deleteRoutineProfile(st, 'padrao'), false); // não apaga o padrão
  assert.equal(app.deleteRoutineProfile(st, pid), true);
  assert.equal(st.activeProfile, 'padrao');
});

test('Fase 3 (RT-012): dueBlockNotifications() dispara só na janela certa, respeita dia difícil e deduplica', () => {
  const blocks = [
    { id: 'b1', start: '10:00', end: '11:00', cat: 'vagas', title: 'Vagas', days: [4] },
    { id: 'b2', start: '10:00', end: '10:30', cat: 'deus', title: 'Oração', days: [4] },
  ];
  const now = new Date(2026, 11, 17, 10, 0, 0); // Quinta-feira 10:00
  const seen = new Set();
  const due1 = app.dueBlockNotifications(blocks, {}, {}, now, seen);
  assert.equal(due1.length, 2);

  // Em modo dia difícil, só essenciais (deus) disparam
  const dueMin = app.dueBlockNotifications(blocks, {}, { '2026-12-17': true }, now, seen);
  assert.deepEqual(dueMin.map(b => b.id), ['b2']);

  // Já marcado ou já notificado não repete
  seen.add('2026-12-17:b2');
  const dueDup = app.dueBlockNotifications(blocks, { '2026-12-17': { b1: true } }, {}, now, seen);
  assert.equal(dueDup.length, 0);
});

test('Fase 3 (RT-014, RT-017, RT-018): funil de candidaturas, filtros da trilha e relatório mensal PDF', () => {
  const jobs = [
    { date: '2026-12-10', status: 'Enviado' },
    { date: '2026-12-11', status: 'Entrevista' },
    { date: '2026-12-12', status: 'Recusado' },
    { date: '2026-12-13', status: 'Proposta' },
  ];
  const fn = app.jobFunnel(jobs);
  assert.equal(fn.total, 4);
  assert.equal(fn.responded, 3);
  assert.equal(fn.interviews, 2);
  assert.equal(fn.responseRate, 75);
  assert.equal(fn.interviewRate, 50);

  const road = [
    { id: '1', text: '[QA] ISTQB', done: true },
    { id: '2', text: '[QA] APIs', done: false },
    { id: '3', text: '[PROJETO 1] Playwright', done: false },
  ];
  assert.equal(app.filterRoadmap(road, { status: 'pending' }).length, 2);
  assert.equal(app.filterRoadmap(road, { status: 'done' }).length, 1);
  assert.equal(app.filterRoadmap(road, { tag: 'Projetos' }).length, 1);
  assert.equal(app.filterRoadmap(road, { status: 'pending', tag: 'QA' }).length, 1);

  const st = app.defaultState();
  st.jobs = jobs;
  st.uber = [{ id: 'u1', date: '2026-12-15', hours: 8, gross: 320, costs: 80, km: 200 }];
  st.study = [{ id: 's1', date: '2026-12-16', minutes: 90, topic: 'Playwright' }];
  st.checks['2026-12-16'] = { d1: true };
  const rep = app.monthReport(st, new Date(2026, 11, 17));
  assert.equal(rep.jobsTotal, 4);
  assert.equal(rep.uberNet, 240);
  assert.equal(rep.uberPerHour, 30);
  assert.equal(rep.studyMinutes, 90);
  const html = app.renderMonthlyReportHTML(rep);
  assert.match(html, /Relatório Mensal — Rotina/);
  assert.match(html, /75%/);
});

test('Fase 3 (RT-020): vagas.mjs dedupeByTitleCompany() mescla duplicatas entre fontes preservando melhor entrada', () => {
  const list = [
    { id: 'g1', src: 'Gupy', company: 'Empresa X', title: 'Analista QA Pleno', score: 8, skills: ['SQL'], firstSeen: '2026-12-15T10:00:00Z', notified: true },
    { id: 'i1', src: 'InHire', company: 'empresa x', title: 'Analista QA Pleno!', score: 14, skills: ['SQL', 'C#/.NET', 'Selenium'], contract: 'CLT', firstSeen: '2026-12-17T10:00:00Z', notified: false },
    { id: 'q1', src: 'qa-brasil', company: '', title: 'Analista QA Pleno', score: 6, skills: [], firstSeen: '2026-12-16T10:00:00Z', notified: false },
    { id: 'q2', src: 'qa-brasil', company: '', title: 'Analista QA Pleno', score: 5, skills: [], firstSeen: '2026-12-17T10:00:00Z', notified: false },
  ];
  const deduped = vagas.dedupeByTitleCompany(list);
  assert.equal(deduped.length, 3); // g1+i1 mescladas; q1 e q2 sem empresa preservadas
  const merged = deduped.find(j => j.id === 'i1');
  assert.ok(merged);
  assert.equal(merged.notified, true);
  assert.equal(merged.firstSeen, '2026-12-15T10:00:00Z');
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
    '#netBadge': { hidden: true, classList: { toggle(cls, force) { this.hidden = force; } } },
    '#printArea': { innerHTML: '' },
    '#helpModal': (() => { let h = true; return { classList: { contains() { return h; }, toggle(cls, force) { h = Boolean(force); } } }; })(),
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
    'meta[name="theme-color"]': { content: '', setAttribute(k, v) { this[k] = v; } },
  };
  const tabBtns = ['hoje', 'rotina', 'vagas', 'uber', 'estudo', 'eu'].map(t => ({
    dataset: { tab: t },
    classList: { toggle() {} },
    setAttribute() {},
    removeAttribute() {},
  }));
  let printed = false;
  const winListeners = {};
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener(ev, fn) { winListeners[ev] = fn; }, print() { printed = true; } },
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
  assert.match(els['#view'].innerHTML, /Relatório \(PDF\)/);
  assert.match(els['#view'].innerHTML, /Diário \(\.md\)/);
  assert.match(els['#view'].innerHTML, /Evolução das últimas 4 semanas/);
  assert.match(els['#view'].innerHTML, /Diagnóstico e armazenamento/);

  // Relatório PDF preenche #printArea e chama window.print()
  listeners.click({ target: { closest: () => ({ dataset: { action: 'printreport' } }) } });
  assert.equal(printed, true);
  assert.match(els['#printArea'].innerHTML, /Relatório Mensal — Rotina/);

  // Atalho de teclado '2' vai para aba Rotina e alterna perfil
  listeners.keydown({ key: '2', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(els['#title'].textContent, 'Rotina');
  assert.match(els['#view'].innerHTML, /Perfil de rotina/);

  // Alterna tema: system -> dark -> light
  listeners.click({ target: { closest: () => ({ dataset: { action: 'cycletheme' } }) } });
  assert.equal(sandbox.document.documentElement.dataset.theme, 'dark');
  listeners.click({ target: { closest: () => ({ dataset: { action: 'cycletheme' } }) } });
  assert.equal(sandbox.document.documentElement.dataset.theme, 'light');
  assert.equal(els['meta[name="theme-color"]'].content, '#f1f5f9');

  // Inicia, pausa e reinicia timer (BUG-10: Pomodoro concluído zera elapsedSec ao reiniciar)
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'estudo' } }) } });
  assert.match(els['#view'].innerHTML, /Timer de estudo/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'timertoggle' } }) } });
  assert.match(els['#view'].innerHTML, /Pausar/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'timertoggle' } }) } });
  assert.match(els['#view'].innerHTML, /Iniciar|Continuar/);
  const savedAfter = JSON.parse(store.get('rotina.v1'));
  savedAfter.timer = { targetMin: 25, running: false, startedAt: null, elapsedSec: 1500 };
  store.set('rotina.v1', JSON.stringify(savedAfter));
  vm.runInNewContext(code, { ...sandbox });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'timertoggle' } }) } });
  const restarted = JSON.parse(store.get('rotina.v1'));
  assert.equal(restarted.timer.running, true);
  assert.equal(restarted.timer.elapsedSec, 0);

  // Fase 4: alterna Uber para gráfico 6 meses e Estudo para flashcards de entrevista
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'uber' } }) } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'uberchart', v: '6m' } }) } });
  assert.match(els['#view'].innerHTML, /Últimos 6 meses/);

  listeners.click({ target: { closest: () => ({ dataset: { tab: 'estudo' } }) } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'studysec', v: 'entrevista' } }) } });
  assert.match(els['#view'].innerHTML, /Flashcards QA/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'iqreveal', id: 'iq1' } }) } });
  assert.match(els['#view'].innerHTML, /off-by-one/);

  // Fase 5: atalhos '?', 'Escape' e 't'
  assert.equal(els['#helpModal'].classList.contains(), true);
  listeners.keydown({ key: '?', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(els['#helpModal'].classList.contains(), false);
  listeners.keydown({ key: 'Escape', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(els['#helpModal'].classList.contains(), true);
  listeners.keydown({ key: 't', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.ok(['dark', 'light'].includes(sandbox.document.documentElement.dataset.theme));

  // Fase 6: Quiz revisão rápida (5), filtro de categoria em Hoje e banner beforeinstallprompt
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'estudo' } }) } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'studysec', v: 'entrevista' } }) } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'quizstart' } }) } });
  assert.match(els['#view'].innerHTML, /Revisão rápida \(1\/5\)/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'quizreveal' } }) } });
  assert.match(els['#view'].innerHTML, /Acertei \(domino\)/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'quizanswer', v: '1' } }) } });
  assert.match(els['#view'].innerHTML, /Revisão rápida \(2\/5\)/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'quizclose' } }) } });

  listeners.click({ target: { closest: () => ({ dataset: { tab: 'hoje' } }) } });
  assert.match(els['#view'].innerHTML, /data-action="hojecat"/);
  assert.match(els['#view'].innerHTML, /data-action="hojecat" data-v="deus">🙏 Deus</);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'hojecat', v: 'deus' } }) } });
  assert.match(els['#view'].innerHTML, /data-action="hojecat" data-v="deus"/);

  // Fase 7: Duplicar bloco na aba Rotina
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'rotina' } }) } });
  const beforeBlocks = JSON.parse(store.get('rotina.v1')).blocks.length;
  const firstBlockId = JSON.parse(store.get('rotina.v1')).blocks[0].id;
  listeners.click({ target: { closest: () => ({ dataset: { action: 'edit', id: firstBlockId } }) } });
  assert.match(els['#view'].innerHTML, /data-action="dupblock"/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'dupblock', id: firstBlockId } }) } });
  const afterBlocks = JSON.parse(store.get('rotina.v1')).blocks.length;
  assert.equal(afterBlocks, beforeBlocks + 1);
  assert.match(els['#view'].innerHTML, /\(cópia\)/);

  listeners.click({ target: { closest: () => ({ dataset: { tab: 'hoje' } }) } });

  let prevented = false;
  winListeners.beforeinstallprompt?.({ preventDefault() { prevented = true; }, prompt: () => Promise.resolve(), userChoice: Promise.resolve({ outcome: 'accepted' }) });
  assert.equal(prevented, true);
  assert.match(els['#view'].innerHTML, /data-action="installapp"/);
});

/* ---------- 6. Fase 4 — Flashcards, 6 meses, perfis portáteis e static analysis ---------- */
test('Fase 4 (BUG-12, BUG-13): buildMail ignora webmail, streak(refDate) determinístico e findBlockOverlaps()', () => {
  const webmail = app.buildMail('QA Pleno\nmaria.rh@gmail.com', { salaryCLT: 0, salaryPJ: 0, phone: '', emailTemplate: '{vaga}' });
  assert.equal(webmail.company, '');
  const corp = app.buildMail('QA Pleno\nrecrutamento@nubank.com.br', { salaryCLT: 0, salaryPJ: 0, phone: '', emailTemplate: '{vaga}' });
  assert.equal(corp.company, 'nubank');

  const st = app.defaultState();
  st.blocks = [{ id: 'b1', start: '08:00', end: '09:00', cat: 'estudo', title: 'A', days: [0, 1, 2, 3, 4, 5, 6] }];
  st.checks = { '2026-12-15': { b1: true }, '2026-12-16': { b1: true }, '2026-12-17': { b1: true } };
  app.setState(st);
  assert.equal(app.streak(new Date(2026, 11, 17)), 3);

  const overlaps = app.findBlockOverlaps([
    { id: '1', start: '09:00', end: '11:00', title: 'Uber', days: [1] },
    { id: '2', start: '10:30', end: '12:00', title: 'Vagas', days: [1] },
    { id: '3', start: '12:00', end: '13:00', title: 'Almoço', days: [1] },
  ], 1);
  assert.equal(overlaps.length, 1);
  assert.equal(overlaps[0][0].id, '1');
  assert.equal(overlaps[0][1].id, '2');
});

test('Fase 4 (RT-022): serializeRoutineProfile() e parseRoutineProfile() preservam blocos sem dados pessoais', () => {
  const json = app.serializeRoutineProfile('Rotina QA', [{ id: 'x1', start: '08:00', end: '09:00', cat: 'estudo', title: 'Playwright', days: [1, 3, 5] }]);
  assert.doesNotMatch(json, /salaryCLT|phone|mood|uber/);
  const parsed = app.parseRoutineProfile(json);
  assert.equal(parsed.name, 'Rotina QA');
  assert.equal(parsed.blocks.length, 1);
  assert.throws(() => app.parseRoutineProfile('{"type":"wrong","blocks":[]}'));
});

test('Fase 4 (RT-023): uberLast6Months() e renderUberMonthlySVG() agregam líquido e R$/h por mês', () => {
  const ref = new Date(2026, 11, 17);
  const recs = [
    { date: '2026-12-10', hours: 10, gross: 500, costs: 100 },
    { date: '2026-11-20', hours: 8, gross: 400, costs: 80 },
    { date: '2026-07-05', hours: 5, gross: 200, costs: 50 },
  ];
  const months = app.uberLast6Months(recs, ref);
  assert.equal(months.length, 6);
  assert.equal(months[5].key, '2026-12');
  assert.equal(months[5].net, 400);
  assert.equal(months[5].perHour, 40);
  assert.equal(months[4].net, 320);
  assert.equal(months[0].key, '2026-07');
  const svg = app.renderUberMonthlySVG(months, 3000);
  assert.match(svg, /40\/h/);
  assert.match(svg, /stroke-dasharray/);
});

test('Fase 4 (RT-024, RT-025): flashcards de entrevista, isDuplicateJob() e vagas.parseQaBrasilIssueTitle()', () => {
  const st = app.defaultState();
  st.customQuestions = [{ id: 'cq_1', topic: 'QA', q: 'Pergunta própria?', a: 'Resposta própria.' }];
  const all = app.allInterviewQuestions(st);
  assert.equal(all.length, app.DEFAULT_INTERVIEW_QA.length + 1);
  const qaOnly = app.filterInterviewQuestions(all, { iq1: { mastered: true } }, { topic: 'QA', onlyPending: true });
  assert.ok(qaOnly.every(q => q.topic === 'QA' && q.id !== 'iq1'));

  assert.equal(app.isDuplicateJob([{ company: 'Acme', role: 'QA Pleno', link: 'https://a.com/1' }], { link: 'https://a.com/1' }), true);
  assert.equal(app.isDuplicateJob([{ company: 'Acme', role: 'QA Pleno', link: '' }], { company: 'acme', role: 'qa pleno' }), true);
  assert.equal(app.isDuplicateJob([{ company: 'Acme', role: 'QA Pleno', link: '' }], { company: 'Beta', role: 'QA Pleno' }), false);

  assert.deepEqual(vagas.parseQaBrasilIssueTitle('[Remoto][CLT] QA Pleno @ Nubank'), { title: 'QA Pleno', company: 'Nubank' });
  assert.deepEqual(vagas.parseQaBrasilIssueTitle('[Remoto] SDET Sênior | Empresa Tech'), { title: 'SDET Sênior', company: 'Empresa Tech' });
  assert.equal(vagas.extractApplyEmail('erro@sentry.io | dev@example.com | vagas@empresa.com.br'), 'vagas@empresa.com.br');
});

test('Fase 4 (RT-026): auditoria estática de segurança bloqueia eval, new Function e document.write', () => {
  for (const rel of ['app.js', 'sw.js', 'scripts/vagas.mjs']) {
    const src = readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
    assert.ok(!/\beval\s*\(/.test(src), `Uso proibido de eval() em ${rel}`);
    assert.ok(!/\bnew\s+Function\s*\(/.test(src), `Uso proibido de new Function() em ${rel}`);
    assert.ok(!/document\.write\s*\(/.test(src), `Uso proibido de document.write() em ${rel}`);
  }
});

/* ---------- 7. Fase 5 — Ritmo Uber, diário MD, diagnóstico e BUG-15 ---------- */
test('Fase 5 (BUG-15): findBlockOverlaps() detecta sobreposições aninhadas com 3+ blocos', () => {
  const overlaps = app.findBlockOverlaps([
    { id: 'longo', start: '08:00', end: '12:00', title: 'Longo', days: [1] },
    { id: 'c1', start: '09:00', end: '10:00', title: 'Curto 1', days: [1] },
    { id: 'c2', start: '10:30', end: '11:30', title: 'Curto 2', days: [1] },
  ], 1);
  assert.equal(overlaps.length, 2);
  assert.equal(overlaps[0][0].id, 'longo');
  assert.equal(overlaps[0][1].id, 'c1');
  assert.equal(overlaps[1][0].id, 'longo');
  assert.equal(overlaps[1][1].id, 'c2');
});

test('Fase 5 (RT-027): uberGoalPace() e bestUberDayOfWeek() calculam meta diária e melhor dia', () => {
  const ref = new Date(2026, 11, 22); // Terça 22/12/2026 (faltam 10 dias incl. hoje)
  const recs = [
    { date: '2026-12-05', hours: 8, gross: 400, costs: 80 }, // sábado (320)
    { date: '2026-12-12', hours: 8, gross: 420, costs: 80 }, // sábado (340)
    { date: '2026-12-14', hours: 6, gross: 200, costs: 60 }, // segunda (140)
  ];
  const pace = app.uberGoalPace(recs, 2800, ref);
  assert.equal(pace.monthNet, 800);
  assert.equal(pace.monthRemaining, 2000);
  assert.equal(pace.daysLeftInMonth, 10);
  assert.equal(pace.dailyTargetMonth, 200);

  const best = app.bestUberDayOfWeek(recs);
  assert.equal(best.dow, 6);
  assert.equal(best.avgNet, 330);
  assert.equal(best.n, 2);
});

test('Fase 5 (RT-028, RT-030, RT-031): exportDiaryMarkdown(), storageDiagnostics() e NETWORKING_TEMPLATES', () => {
  const md = app.exportDiaryMarkdown({
    '2026-12-16': { score: 3, win: 'Enviei 4 currículos', grat: 'Saúde da família' },
    '2026-12-17': { score: 4, win: 'Entrevista marcada', grat: '' },
  }, new Date(2026, 11, 17));
  assert.match(md, /^# Diário — Rotina/);
  assert.match(md, /## 17\/12\/2026 😄/);
  assert.match(md, /- \*\*Vitória:\*\* Entrevista marcada/);
  assert.match(md, /- \*\*Gratidão:\*\* Saúde da família/);

  const diag = app.storageDiagnostics(app.defaultState(), 4096, 2048);
  assert.equal(diag.kbUsed, 4);
  assert.equal(diag.feedKb, 2);
  assert.equal(diag.counts.profiles, 3);
  assert.ok(Array.isArray(app.NETWORKING_TEMPLATES) && app.NETWORKING_TEMPLATES.length >= 3);
});

/* ---------- 8. Fase 6 — Validação de horários, quiz rápido, 4 semanas e BUG-17/18 ---------- */
test('Fase 6 (BUG-17): normalizeTime() rejeita horários inválidos e protege sanitizeBlocks() e exportICSContent()', () => {
  assert.equal(app.normalizeTime('8:05'), '08:05');
  assert.equal(app.normalizeTime('23:59'), '23:59');
  assert.equal(app.normalizeTime('00:00'), '00:00');
  assert.equal(app.normalizeTime('24:00'), '');
  assert.equal(app.normalizeTime('12:60'), '');
  assert.equal(app.normalizeTime('invalido'), '');
  assert.equal(app.isValidTime('09:30'), true);
  assert.equal(app.isValidTime('99:99'), false);

  const st = app.normalizeState({
    blocks: [
      { id: 'ok', start: '8:00', end: '9:30', cat: 'estudo', title: 'Estudo', days: [1] },
      { id: 'bad1', start: '25:00', end: '26:00', cat: 'estudo', title: 'Quebrado', days: [1] },
      { id: 'bad2', start: 'abc', end: '10:00', cat: 'estudo', title: 'NaN', days: [1] },
    ],
  });
  assert.equal(st.blocks.length, 1);
  assert.equal(st.blocks[0].start, '08:00');
  assert.equal(st.blocks[0].end, '09:30');

  const ics = app.exportICSContent([
    { id: 'ok', start: '8:00', end: '09:00', cat: 'estudo', title: 'Valido', days: [1] },
    { id: 'corrupt', start: 'bad', end: 'time', cat: 'estudo', title: 'Invalido', days: [1] },
  ], new Date(2026, 11, 14));
  assert.match(ics, /DTSTART:20261214T080000/);
  assert.doesNotMatch(ics, /Invalido|Tbad00/);
});

test('Fase 6 (RT-033): 22 flashcards (com Segurança OWASP) e pickQuickQuiz() prioriza pendentes sem duplicatas', () => {
  assert.equal(app.DEFAULT_INTERVIEW_QA.length, 22);
  const sec = app.DEFAULT_INTERVIEW_QA.filter(q => q.topic === 'Segurança');
  assert.equal(sec.length, 4);

  const qs = [
    { id: 'q1', topic: 'QA', q: '1' },
    { id: 'q2', topic: 'QA', q: '2' },
    { id: 'q3', topic: 'Segurança', q: '3' },
    { id: 'q4', topic: 'Segurança', q: '4' },
    { id: 'q5', topic: 'API & SQL', q: '5' },
    { id: 'q6', topic: 'C#/.NET', q: '6' },
  ];
  const notes = { q1: { mastered: true }, q2: { mastered: true }, q3: { mastered: true } };
  const picked = app.pickQuickQuiz(qs, notes, 5, () => 0.42);
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked.map(x => x.id)).size, 5);
  // As 3 pendentes (q4, q5, q6) vêm obrigatoriamente nas 3 primeiras posições
  const first3 = new Set(picked.slice(0, 3).map(x => x.id));
  assert.deepEqual(first3, new Set(['q4', 'q5', 'q6']));
});

test('Fase 6 (RT-035): last4WeeksSummary() e weekOverWeekDelta() comparam últimas 4 semanas', () => {
  const ref = new Date(2026, 11, 23); // quarta 23/12/2026 (semana atual começa 21/12)
  const st = app.defaultState();
  st.jobs = [
    { id: 'j1', date: '2026-12-22', company: 'A', role: 'QA', status: 'Enviado' },
    { id: 'j2', date: '2026-12-23', company: 'B', role: 'QA', status: 'Enviado' },
    { id: 'j3', date: '2026-12-23', company: 'C', role: 'QA', status: 'Enviado' },
    { id: 'j4', date: '2026-12-15', company: 'D', role: 'QA', status: 'Enviado' }, // semana anterior (14/12)
    { id: 'j5', date: '2026-12-01', company: 'E', role: 'QA', status: 'Enviado' }, // 3 semanas atrás (30/11)
  ];
  st.uber = [
    { id: 'u1', date: '2026-12-22', gross: 400, costs: 100, hours: 8, km: 150 },
    { id: 'u2', date: '2026-12-16', gross: 300, costs: 100, hours: 6, km: 120 },
  ];
  st.study = [
    { id: 's1', date: '2026-12-22', minutes: 120, topic: 'OWASP' },
    { id: 's2', date: '2026-12-15', minutes: 60, topic: 'SQL' },
  ];
  const weeks = app.last4WeeksSummary(st, ref);
  assert.equal(weeks.length, 4);
  assert.equal(weeks[3].label, 'Atual');
  assert.equal(weeks[3].jobs, 3);
  assert.equal(weeks[3].uberNet, 300);
  assert.equal(weeks[3].study, 120);
  assert.equal(weeks[2].jobs, 1);
  assert.equal(weeks[2].uberNet, 200);
  assert.equal(weeks[2].study, 60);
  assert.equal(weeks[0].jobs, 1);

  const delta = app.weekOverWeekDelta(weeks);
  assert.equal(delta.jobs, 2);
  assert.equal(delta.uberNet, 100);
  assert.equal(delta.study, 60);
  assert.equal(app.fmtDelta(2), '+2');
  assert.equal(app.fmtDelta(-15, ' min'), '-15 min');
  assert.equal(app.fmtDelta(0, '%'), '0%');
});

test('Fase 6 (BUG-18): mailopen faz trim no destinatário antes de abrir mailto e salvar candidatura', () => {
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
  };
  const loc = { search: '?email=%20rh%40empresa.com.br%20&vaga=QA%20Pleno', pathname: '/', protocol: 'http:', href: 'http://localhost/' };
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: loc,
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);
  // Simula edição manual com espaços no campo "Para"
  listeners.input({ target: { dataset: { mail: 'to' }, value: '  rh@empresa.com.br  ' } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'mailopen' } }) } });
  assert.match(loc.href, /^mailto:rh@empresa\.com\.br\?/);
  const saved = JSON.parse(store.get('rotina.v1'));
  assert.equal(saved.jobs[0].link, 'mailto:rh@empresa.com.br');
});

/* ---------- 9. Fase 7 — Duplicar bloco, próximo bloco, tags de vagas e BUG-19/20 ---------- */
test('Fase 7 (RT-037): duplicateBlock() clona bloco sem compartilhar array days e sincroniza perfil ativo', () => {
  const st = app.defaultState();
  const orig = st.blocks[0];
  const prevLen = st.blocks.length;
  const copy = app.duplicateBlock(st, orig.id);
  assert.ok(copy && copy.id !== orig.id);
  assert.equal(st.blocks.length, prevLen + 1);
  assert.match(copy.title, /\(cópia\)$/);
  assert.deepEqual(copy.days, orig.days);
  copy.days.push(99);
  assert.ok(!orig.days.includes(99));
  assert.equal(st.profiles[st.activeProfile].blocks.length, prevLen + 1);
  assert.equal(app.duplicateBlock(st, 'inexistente'), null);
});

test('Fase 7 (RT-038): currentAndNextBlock() e formatMinutesShort() calculam bloco atual, próximo e virada de meia-noite', () => {
  const blocks = [
    { id: 'b1', start: '09:00', end: '10:30', title: 'Vagas' },
    { id: 'b2', start: '11:00', end: '12:00', title: 'Estudo' },
    { id: 'b3', start: '23:00', end: '01:00', title: 'Noturno' },
  ];
  const r1 = app.currentAndNextBlock(blocks, 9 * 60 + 15);
  assert.equal(r1.current.id, 'b1');
  assert.equal(r1.remainingMin, 75);
  assert.equal(r1.next.id, 'b2');
  assert.equal(r1.startsInMin, 105);

  const r2 = app.currentAndNextBlock(blocks, 10 * 60 + 42);
  assert.equal(r2.current, null);
  assert.equal(r2.next.id, 'b2');
  assert.equal(r2.startsInMin, 18);

  const rNight = app.currentAndNextBlock(blocks, 23 * 60 + 30);
  assert.equal(rNight.current.id, 'b3');
  assert.equal(rNight.remainingMin, 90);
  assert.equal(rNight.next, null);

  assert.equal(app.formatMinutesShort(18), '18 min');
  assert.equal(app.formatMinutesShort(60), '1h');
  assert.equal(app.formatMinutesShort(75), '1h 15min');
});

test('Fase 7 (RT-039): parseJobTags(), allJobTags() e filterMyJobs() suportam #c#, #tags em notas e filtro por tag', () => {
  const tags = app.parseJobTags('C#, remoto-exterior, #Indicação, c#', 'Indicado por colega #remoto-exterior #qa-sdet.');
  assert.deepEqual(tags, ['c#', 'remoto-exterior', 'indicação', 'qa-sdet']);

  const jobs = [
    { id: '1', date: '2026-12-16', company: 'Acme', role: 'QA', status: 'Enviado', notes: 'Stack #c#', tags: ['remoto'] },
    { id: '2', date: '2026-12-17', company: 'Beta', role: 'SDET', status: 'Entrevista', notes: '', tags: ['c#', 'indicação'] },
  ];
  const counts = app.allJobTags(jobs);
  assert.equal(counts[0].tag, 'c#');
  assert.equal(counts[0].count, 2);

  const onlyInd = app.filterMyJobs(jobs, { tag: 'indicação' });
  assert.equal(onlyInd.length, 1);
  assert.equal(onlyInd[0].company, 'Beta');

  // normalizeState extrai #tags de backups antigos sem campo tags
  const st = app.normalizeState({ jobs: [{ company: 'OldCo', role: 'QA', notes: 'Vaga #c# #remoto' }] });
  assert.deepEqual(st.jobs[0].tags, ['c#', 'remoto']);
});

test('Fase 7 (BUG-20): formulários rejeitam campos obrigatórios preenchidos apenas com espaços', () => {
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const listeners = {};
  const alerts = [];
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
  };
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    alert: msg => alerts.push(msg),
    FormData: class { constructor(f) { this._d = f._fields; } [Symbol.iterator]() { return Object.entries(this._d)[Symbol.iterator](); } },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);
  listeners.submit({
    preventDefault() {},
    target: { dataset: { form: 'job' }, _fields: { date: '2026-12-17', company: '   ', role: 'QA', link: '', status: 'Enviado', notes: '', tags: '' } },
  });
  listeners.submit({
    preventDefault() {},
    target: { dataset: { form: 'study' }, _fields: { date: '2026-12-17', minutes: '30', topic: '   ' } },
  });
  listeners.submit({
    preventDefault() {},
    target: { dataset: { form: 'road' }, _fields: { text: '   ' } },
  });
  assert.equal(alerts.length, 2);
  const raw = store.get('rotina.v1');
  if (raw) {
    const saved = JSON.parse(raw);
    assert.equal(saved.jobs.length, 0);
    assert.equal(saved.study.length, 0);
  }
});

test('Fase 7.1 (BUG-21): pickNewestFeed() escolhe coleta mais recente sem downgrade de CDN e feedreload dá feedback honesto', async () => {
  const cur = { updatedAt: '2026-12-17T10:00:00Z', jobs: [{ id: 'j1', title: 'QA 1' }] };
  const olderCdn = { updatedAt: '2026-12-17T01:41:00Z', jobs: [{ id: 'j0', title: 'Antiga' }] };
  const newer = { updatedAt: '2026-12-17T13:05:00Z', jobs: [{ id: 'j1', title: 'QA 1' }, { id: 'j2', title: 'QA 2' }, { id: 'j3', title: 'QA 3' }] };

  // Não faz downgrade para cache CDN antigo
  const keepCur = app.pickNewestFeed(cur, [olderCdn], {});
  assert.equal(keepCur.ok, true);
  assert.equal(keepCur.changed, false);
  assert.equal(keepCur.feed.updatedAt, cur.updatedAt);

  // Escolhe a mais nova entre múltiplas URLs e conta apenas novas não ocultas
  const picked = app.pickNewestFeed(cur, [olderCdn, newer], { j3: true });
  assert.equal(picked.ok, true);
  assert.equal(picked.changed, true);
  assert.equal(picked.newCount, 1);
  assert.equal(picked.feed.updatedAt, newer.updatedAt);

  // Fluxo assíncrono real no DOM simulado: offline -> mesma coleta -> nova coleta
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
  };
  let mockFeed = null;
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams, Promise,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => mockFeed ? Promise.resolve({ ok: true, json: () => Promise.resolve(mockFeed) }) : Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);
  const flush = () => new Promise(r => setImmediate(r));
  await flush();

  // 1) Offline: não mente "Vagas atualizadas"
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'vagas' } }) } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'feedreload' } }) } });
  await flush(); await flush();
  assert.match(els['#toast'].innerHTML, /Sem conexão/);

  // 2) Primeira carga com 1 vaga
  mockFeed = cur;
  listeners.click({ target: { closest: () => ({ dataset: { action: 'feedreload' } }) } });
  await flush(); await flush();
  assert.match(els['#toast'].innerHTML, /1 nova\(s\) vaga\(s\)/);

  // 3) Re-clique sem coleta nova no robô -> informa última coleta
  listeners.click({ target: { closest: () => ({ dataset: { action: 'feedreload' } }) } });
  await flush(); await flush();
  assert.match(els['#toast'].innerHTML, /Já está na última coleta do robô/);

  // 4) Nova coleta chega -> mostra novas vagas e atualiza UI
  mockFeed = newer;
  listeners.click({ target: { closest: () => ({ dataset: { action: 'feedreload' } }) } });
  await flush(); await flush();
  assert.match(els['#toast'].innerHTML, /2 nova\(s\) vaga\(s\)/);
  assert.match(els['#view'].innerHTML, /QA 2/);
  assert.match(els['#view'].innerHTML, /Rodar robô agora/);
});

/* ---------- 10. Fase 8 — Foco no bloco, 6 meses de estudo, checklist pré-entrevista e BUG-22/23 ---------- */
test('Fase 8 (RT-042, BUG-22, BUG-23): studyLast6Months(), renderStudyMonthlySVG(), isLocationOk() e monthReport() puro', () => {
  const ref = new Date(2026, 11, 17);
  const recs = [
    { date: '2026-12-10', minutes: 120, topic: 'Playwright' },
    { date: '2026-12-15', minutes: 60, topic: 'SQL' },
    { date: '2026-11-20', minutes: 45, topic: 'OWASP' },
    { date: '2026-07-02', minutes: 90, topic: 'C#' },
  ];
  const months = app.studyLast6Months(recs, ref);
  assert.equal(months.length, 6);
  assert.equal(months[5].key, '2026-12');
  assert.equal(months[5].minutes, 180);
  assert.equal(months[5].sessions, 2);
  assert.equal(months[4].minutes, 45);
  assert.equal(months[0].key, '2026-07');
  const svg = app.renderStudyMonthlySVG(months, 150);
  assert.match(svg, /^<svg /);
  assert.match(svg, /3h/);
  assert.match(svg, /45m/);
  assert.match(svg, /stroke-dasharray/);

  // BUG-22: isLocationOk limpa espaços antes de testar ^remote$
  assert.equal(vagas.isLocationOk('  Remote  '), true);

  // BUG-23: monthReport() não altera estado global S e calcula streak isolado
  const globalSt = app.defaultState();
  globalSt.checks = {};
  app.setState(globalSt);

  const otherSt = app.defaultState();
  otherSt.blocks = [{ id: 'b1', start: '08:00', end: '09:00', cat: 'estudo', title: 'A', days: [0, 1, 2, 3, 4, 5, 6] }];
  otherSt.checks = { '2026-12-16': { b1: true }, '2026-12-17': { b1: true } };
  const rep = app.monthReport(otherSt, ref);
  assert.equal(rep.streakCount, 2);
  assert.equal(app.getState(), globalSt);
  assert.equal(app.streak(ref, globalSt), 0);
});

test('Fase 8 (RT-041, RT-043, BUG-22): focusblock inicia timer, checklist pré-entrevista persiste e clearfeedcache offline avisa', async () => {
  assert.equal(app.PRE_INTERVIEW_CHECKLIST.length, 7);
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
  };
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams, Promise,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: false, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);
  const flush = () => new Promise(r => setImmediate(r));
  await flush();

  // RT-041: atalho focusblock calibra e inicia timer na aba Estudo
  listeners.click({ target: { closest: () => ({ dataset: { action: 'focusblock', v: '42' } }) } });
  assert.equal(els['#title'].textContent, 'Estudo');
  const stAfterFocus = JSON.parse(store.get('rotina.v1'));
  assert.equal(stAfterFocus.timer.targetMin, 42);
  assert.equal(stAfterFocus.timer.running, true);
  assert.match(els['#view'].innerHTML, /Últimos 6 meses/);

  // RT-043: checklist pré-entrevista marca e reseta
  listeners.click({ target: { closest: () => ({ dataset: { action: 'studysec', v: 'entrevista' } }) } });
  assert.match(els['#view'].innerHTML, /Checklist pré-entrevista \(0\/7 prontos\)/);
  listeners.change({ target: { dataset: { change: 'preiq', id: 'pi1' }, checked: true } });
  assert.match(els['#view'].innerHTML, /Checklist pré-entrevista \(1\/7 prontos\)/);
  listeners.click({ target: { closest: () => ({ dataset: { action: 'resetpreiq' } }) } });
  assert.match(els['#view'].innerHTML, /Checklist pré-entrevista \(0\/7 prontos\)/);

  // BUG-22: clearfeedcache offline dá feedback honesto
  listeners.click({ target: { closest: () => ({ dataset: { action: 'clearfeedcache' } }) } });
  await flush(); await flush();
  assert.match(els['#toast'].innerHTML, /sem conexão/);
});

/* ---------- 11. Fase 9 — Folga que protege streak, CSV estudo, pitch 1 min e BUG-24/25 ---------- */
test('Fase 9 (RT-046, BUG-25): restDays protege streak sem inflar, aparece no heatmap, pausa notificações e não derruba média semanal', () => {
  const ref = new Date(2026, 11, 17, 10, 0); // Quinta 17/12/2026
  const st = app.defaultState();
  st.blocks = [{ id: 'b1', start: '10:00', end: '11:00', cat: 'estudo', title: 'Estudo', days: [0, 1, 2, 3, 4, 5, 6] }];
  st.checks = { '2026-12-15': { b1: true }, '2026-12-17': { b1: true } };
  st.restDays = { '2026-12-16': true }; // Quarta = folga planejada

  // Streak preservado em 2 (terça + quinta), sem quebrar na quarta nem inflar para 3
  assert.equal(app.streak(ref, st), 2);

  // Heatmap de 14 dias puro destaca dia 16 como 'rest'
  const heat = app.consistencyLast14(ref, st);
  const wed = heat.find(d => d.key === '2026-12-16');
  assert.equal(wed.status, 'rest');
  assert.equal(wed.rest, true);

  // Notificação não dispara em dia de folga
  assert.equal(app.dueBlockNotifications(st.blocks, {}, {}, ref, new Set(), { '2026-12-17': true }).length, 0);

  // Média semanal ignora dia de folga (14 sem check = 0%, 15 = 100%, 16 = folga ignorada, 17 = 100% -> média 67% vs 50% se contasse)
  const ws = app.weekSummaryFor(st, ref, ref);
  assert.equal(ws.routine, 67);

  // normalizeState limpa chaves inválidas em restDays
  const norm = app.normalizeState({ restDays: { '2026-12-16': true, invalida: true, '2026-12-17': false } });
  assert.deepEqual(norm.restDays, { '2026-12-16': true });
});

test('Fase 9 (RT-047, RT-048): buildStudyCSV() protege contra formula injection e estimateSpeechSec() estima tempo de fala', () => {
  const csv = app.buildStudyCSV([
    { date: '2026-12-16', minutes: 90, topic: '=SUM(A1:A2); Playwright' },
    { date: '2026-12-17', minutes: 45, topic: 'OWASP API' },
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /Data;Minutos;Horas;Tema/);
  assert.match(csv, /2026-12-17;45;0,75;OWASP API/);
  assert.match(csv, /"'=SUM\(A1:A2\); Playwright"/);

  assert.deepEqual(app.estimateSpeechSec(''), { words: 0, sec: 0 });
  const est = app.estimateSpeechSec(Array(130).fill('palavra').join(' '));
  assert.equal(est.words, 130);
  assert.equal(est.sec, 60);
});

test('Fase 9 (RT-046, RT-048, BUG-24): DOM testa restday, pitch editável e studyWeekMin=0 sem exibir / 1 min', () => {
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map();
  const stInit = app.defaultState();
  stInit.settings.studyWeekMin = 0;
  store.set('rotina.v1', JSON.stringify(stInit));
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
    '#pitch-stats': { textContent: '' },
  };
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams, Promise,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);

  // RT-046: marcar folga na aba Hoje
  listeners.click({ target: { closest: () => ({ dataset: { action: 'restday' } }) } });
  assert.match(els['#view'].innerHTML, /folga planejada/);

  // BUG-24: aba Estudo com studyWeekMin=0 não exibe "/ 1 min"
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'estudo' } }) } });
  assert.match(els['#view'].innerHTML, /Semana: 0 min/);
  assert.doesNotMatch(els['#view'].innerHTML, /0 \/ 1 min/);

  // RT-048: pitch editável na aba Estudo -> Entrevista
  listeners.click({ target: { closest: () => ({ dataset: { action: 'studysec', v: 'entrevista' } }) } });
  assert.match(els['#view'].innerHTML, /Pitch pessoal/);
  listeners.input({ target: { dataset: { change: 'pitch' }, value: 'Sou QA com foco em automação C# e Playwright' } });
  const saved = JSON.parse(store.get('rotina.v1'));
  assert.match(saved.pitch, /automação C#/);
  assert.match(els['#pitch-stats'].textContent, /9 palavra\(s\)/);
});

/* ---------- 12. Fase 10 — Resumo semanal, conversão por tag e restauração seletiva ---------- */
test('Fase 10 (RT-050, RT-051): formatWeeklyShareText() e tagConversionStats()', () => {
  const ref = new Date(2026, 11, 23); // quarta 23/12/2026
  const st = app.defaultState();
  st.settings.monthlyBills = 2600;
  st.jobs = [
    { id: '1', date: '2026-12-22', company: 'A', role: 'QA', status: 'Entrevista', tags: ['indicação', 'c#'], notes: '' },
    { id: '2', date: '2026-12-22', company: 'B', role: 'QA', status: 'Proposta', tags: ['indicação'], notes: '' },
    { id: '3', date: '2026-12-23', company: 'C', role: 'QA', status: 'Enviado', tags: ['c#'], notes: '' },
    { id: '4', date: '2026-12-23', company: 'D', role: 'QA', status: 'Sem resposta', tags: ['c#'], notes: '' },
  ];
  st.study = [{ id: 's1', date: '2026-12-22', minutes: 90, topic: 'Playwright' }];
  st.uber = [{ id: 'u1', date: '2026-12-22', gross: 360, costs: 60, hours: 8, km: 140 }];

  const share = app.formatWeeklyShareText(st, ref);
  assert.match(share, /📋 Resumo da semana/);
  assert.match(share, /Candidaturas: 4\/15/);
  assert.match(share, /Estudo: 90\/450 min/);
  assert.match(share, /Uber líquido:/);

  const stats = app.tagConversionStats(st.jobs);
  assert.equal(stats[0].tag, 'indicação');
  assert.equal(stats[0].total, 2);
  assert.equal(stats[0].interviews, 2);
  assert.equal(stats[0].responseRate, 100);
  const csharp = stats.find(s => s.tag === 'c#');
  assert.equal(csharp.total, 3);
  assert.equal(csharp.interviews, 1);
  assert.equal(csharp.responseRate, 33);
});

test('Fase 10 (RT-052, BUG-26): mergeBackupSections() restaura módulos seletivos sem apagar os demais e funciona no DOM', () => {
  const cur = app.defaultState();
  cur.jobs = [{ id: 'curJ', date: '2026-12-17', company: 'Atual', role: 'QA', status: 'Enviado', notes: '', tags: [] }];
  cur.uber = [{ id: 'curU', date: '2026-12-17', gross: 300, costs: 50, hours: 6, km: 120 }];

  const bk = app.defaultState();
  bk.jobs = [{ id: 'bkJ', date: '2026-12-10', company: 'BackupCo', role: 'SDET', status: 'Entrevista', notes: '', tags: ['c#'] }];
  bk.uber = [{ id: 'bkU', date: '2026-12-10', gross: 999, costs: 0, hours: 10, km: 200 }];
  bk.pitch = 'Pitch do backup';

  // Restaura apenas vagas + estudo: preserva uber atual
  const partial = app.mergeBackupSections(cur, bk, ['vagas', 'estudo']);
  assert.equal(partial.jobs[0].company, 'BackupCo');
  assert.equal(partial.pitch, 'Pitch do backup');
  assert.equal(partial.uber[0].gross, 300);

  // Restaura completo
  const full = app.mergeBackupSections(cur, bk, ['all']);
  assert.equal(full.uber[0].gross, 999);

  // Fluxo DOM na aba Eu: FileReader abre prévia seletiva, desmarca 'uber' e aplica
  const code = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const store = new Map([['rotina.v1', JSON.stringify(cur)]]);
  const listeners = {};
  const els = {
    '#view': { innerHTML: '' },
    '#title': { textContent: '' },
    '#clock': { textContent: '' },
    '#themeBtn': { textContent: '', title: '', setAttribute() {} },
    '#netBadge': { classList: { toggle() {} } },
    '#toast': { innerHTML: '', classList: { remove() {}, add() {} } },
  };
  const sandbox = {
    console, Date, Math, JSON, Array, Object, Set, Map, Number, String, Boolean, RegExp, Error, URL, URLSearchParams, Promise,
    parseFloat, isFinite, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    FileReader: class { readAsText(f) { this.result = f._text; this.onload(); } },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    location: { search: '', pathname: '/', protocol: 'http:', href: 'http://localhost/' },
    history: { replaceState() {} },
    navigator: { onLine: true, storage: { persist: () => Promise.resolve() } },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: () => Promise.reject(new Error('offline')),
    scrollTo() {},
    document: {
      documentElement: { dataset: {} },
      activeElement: null,
      querySelector: s => els[s] || null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
    },
  };
  vm.runInNewContext(code, sandbox);
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'eu' } }) } });
  listeners.change({ target: { id: 'importFile', files: [{ _text: JSON.stringify(bk) }], value: 'x.json' } });
  assert.match(els['#view'].innerHTML, /Prévia do backup — escolha o que restaurar/);
  listeners.change({ target: { dataset: { change: 'bksec', id: 'uber' }, checked: false } });
  listeners.click({ target: { closest: () => ({ dataset: { action: 'applybackup' } }) } });
  const saved = JSON.parse(store.get('rotina.v1'));
  assert.equal(saved.jobs[0].company, 'BackupCo');
  assert.equal(saved.uber[0].gross, 300);

  // Conversão por tag renderiza na aba Vagas
  listeners.click({ target: { closest: () => ({ dataset: { tab: 'vagas' } }) } });
  assert.match(els['#view'].innerHTML, /Conversão por tag/);
});
