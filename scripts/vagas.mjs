// Robô de vagas: busca vagas de QA remotas em fontes públicas, dá uma nota de
// compatibilidade com o perfil do Mateus, salva em vagas.json (lido pelo app) e,
// na execução do fim do dia (DIGEST=true), gera o resumo novas.md → vira uma
// issue no GitHub → chega por e-mail. Sem dependências: Node 20+.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/* ===== CONFIGURAÇÃO — edite à vontade ===== */
const GUPY_TERMS = ['qa', 'quality assurance', 'analista de testes', 'analista de qa', 'tester', 'sdet', 'automação de testes', 'test automation'];
const INTL_TERMS = ['qa', 'quality assurance', 'test automation', 'sdet', 'tester'];
// Título precisa bater com isto...
const TITLE_OK = /\b(qa|sdet|testers?|testes?|testing|test (engineer|analyst|automation|lead)|quality assurance|quality engineer|qualidade de software|(analista|engenheir[oa]) de qualidade|automa[çc][ãa]o de testes)\b/i;
// ...e não pode bater com isto.
const TITLE_BAD = /est[aá]gi|\bintern(ship)?\b|trainee|jovem aprendiz|data qa|linguist|language|content|call ?center|alimentos|food|laborat|qualidade de (vida|alimentos)|ultrassom|clinic|nurs|enferm|\(c[óo]pia\)|teste vaga|vaga teste|teste corre|consultor rh|professor|exclusiv[ao]s? (para |p\/ ?)?(pcd|pessoas com defici)|- pcd\b/i;
// Empresas "de mentira" (vagas de teste das próprias plataformas).
export const COMPANY_BAD = /homologa|bondy|vagas? testes?|testes? jobs/i;
// Vagas internacionais: só se aceitarem quem mora no Brasil (ou "Remote" sem restrição de país).
const LOC_OK = /worldwide|anywhere|global|brazil|brasil|latam|latin america|south america|americas|^remote$/i;
const matchesRule = (rule, text) => (Array.isArray(rule) ? rule.some(r => r.test(text)) : rule.test(text));

// Perfil: [nome, regex ou lista de regex, pontos]. Procurado no título + descrição da vaga.
const SKILLS = [
  ['C#/.NET', /c#|\.net\b|dotnet/i, 3],
  ['Java', /\bjava\b/i, 1],
  ['Selenium', /selenium/i, 3],
  ['Cypress', /cypress/i, 3],
  ['SQL', /\bsql\b|sql server|banco de dados|database/i, 2],
  ['Azure DevOps', /azure devops/i, 2],
  ['API', /\bapis?\b|\brest\b/i, 2],
  ['Rest Assured', /rest[- ]?assured/i, 2],
  ['Postman', /postman/i, 1],
  ['Mobile', /mobile|appium|android|\bios\b/i, 1],
  ['JMeter', /jmeter/i, 1],
  ['BDD', /\bbdd\b|cucumber|gherkin/i, 1],
  ['Playwright', /playwright/i, 1],
  ['CI/CD', /ci\/cd|pipeline/i, 1],
  ['IA', [/\b(?:IA|AI)\b/, /intelig[êe]ncia artificial|artificial intelligence|\bllms?\b|\bgen\s?ai\b/i], 1],
  ['Financeiro/Seguros', /financ|seguro|insurance|\bbancos?\b(?! de dados)|banc[áa]ri|fintech|pagamento/i, 1],
];
const LEVELS = [ // [nome, regex no título, pontos]
  ['Pleno', /pleno|\bpl\b|mid[- ]?level|\bii\b/i, 2],
  ['Júnior', /j[uú]nior|\bjr\b/i, -1],
  ['Sênior', /s[êe]nior|\bsr\b|especialista|\blead\b|staff/i, 0],
];
// Tecnologias contadas para o ranking "o que o mercado está pedindo" (ajuda a decidir o que estudar).
const TECH = [
  ['Playwright', /playwright/i], ['Cypress', /cypress/i], ['Selenium', /selenium/i], ['Appium', /appium/i],
  ['Robot Framework', /robot framework/i], ['Karate', /\bkarate\b/i], ['Postman', /postman|newman/i], ['Rest Assured', /rest[- ]?assured/i],
  ['k6', /\bk6\b/i], ['JMeter', /jmeter/i], ['Java', /\bjava\b/i], ['C#/.NET', /c#|\.net\b|dotnet/i], ['JavaScript', /javascript|\bjs\b/i],
  ['TypeScript', /typescript/i], ['Python', /python/i], ['SQL', /\bsql\b/i], ['BDD/Cucumber', /\bbdd\b|cucumber|gherkin/i],
  ['Azure DevOps', /azure devops/i], ['GitHub Actions', /github actions/i], ['Jenkins', /jenkins/i], ['Docker', /docker/i],
  ['AWS', /\baws\b/i], ['Kubernetes', /kubernetes|\bk8s\b/i], ['Mobile', /mobile|android|\bios\b/i],
  ['IA / LLM', [/\b(?:IA|AI)\b/, /intelig[êe]ncia artificial|artificial intelligence|\bllms?\b|\bgen\s?ai\b/i]],
  ['Inglês', /ingl[êe]s|english/i], ['ISTQB', /istqb|ctfl/i],
];
const MY_TECH = /C#|Cypress|Selenium|Appium|Postman|Rest Assured|JMeter|Java$|JavaScript|SQL|BDD|Azure DevOps|Docker|Mobile|IA/;
// Candidatura por e-mail: o resumo aponta para o app, que monta o e-mail com a pretensão e o telefone
// salvos só no celular (nada pessoal neste repositório público).
const APP_URL = 'https://saxons-kicks.github.io/rotina/';
const SALARY_RE = /pretens[ãa]o|sal[áa]rio|remunera/i;
const EMAIL_IGNORE = /noreply|no-reply|privacidade|privacy|lgpd|dpo|encarregado|ouvidoria|suporte|support|gupy\.|inhire\.|example\.com|dominio\.com|seuemail|sentry\.io|wixpress\.com/i;
const KEEP_DAYS = 45;   // some do arquivo depois de X dias
const TOP = 10;         // vagas detalhadas no resumo diário
const FETCH_TIMEOUT_MS = 15000;
const INHIRE_TIMEOUT_MS = 10000;
/* ========================================== */

const UA_HEADERS = { 'User-Agent': 'Mozilla/5.0 (rotina job-alert; github actions)', Accept: 'application/json' };
async function fetchWithTimeout(url, opts = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  return fetch(url, {
    ...opts,
    headers: { ...UA_HEADERS, ...(opts.headers || {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
}
async function getJSON(url, opts = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const r = await fetchWithTimeout(url, opts, timeoutMs);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

const HTML_ENTITIES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '–', mdash: '—',
  aacute: 'á', atilde: 'ã', acirc: 'â', agrave: 'à', eacute: 'é', ecirc: 'ê', iacute: 'í',
  oacute: 'ó', otilde: 'õ', ocirc: 'ô', uacute: 'ú', ccedil: 'ç',
  Aacute: 'Á', Atilde: 'Ã', Acirc: 'Â', Agrave: 'À', Eacute: 'É', Ecirc: 'Ê', Iacute: 'Í',
  Oacute: 'Ó', Otilde: 'Õ', Ocirc: 'Ô', Uacute: 'Ú', Ccedil: 'Ç',
};
export function decodeEntities(s) {
  return String(s ?? '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return HTML_ENTITIES[code] ?? HTML_ENTITIES[code.toLowerCase()] ?? m;
  });
}
export const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
export const strip = s => decodeEntities(String(s ?? '').replace(/<[^>]+>/g, ' '));
export const goodTitle = t => TITLE_OK.test(t) && !TITLE_BAD.test(t);
export const slugify = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function isSafeHttpUrl(u) {
  try {
    const p = new URL(String(u ?? ''));
    return p.protocol === 'https:' || p.protocol === 'http:';
  } catch { return false; }
}
const TRACKING_PARAMS = /^(utm_|jobboardsource$|fbclid$|gclid$|ref$|source$|src$)/i;
export function normalizeJobKey(url) {
  try {
    const u = new URL(String(url ?? ''));
    u.hash = '';
    const kept = [...u.searchParams.entries()]
      .filter(([k]) => !TRACKING_PARAMS.test(k))
      .sort(([a], [b]) => a.localeCompare(b));
    u.search = '';
    for (const [k, v] of kept) u.searchParams.append(k, v);
    return u.href;
  } catch {
    return String(url ?? '').split('?')[0];
  }
}
export function extractApplyEmail(text) {
  return (String(text ?? '').match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || [])
    .map(e => e.replace(/\.$/, ''))
    .find(e => !EMAIL_IGNORE.test(e)) || '';
}
export function isSundayFortaleza(date = new Date()) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Fortaleza', weekday: 'short' }).format(date) === 'Sun';
}

export function rate(j) {
  const text = `${j.title} ${strip(j.desc)}`;
  const skills = SKILLS.filter(([, rule]) => matchesRule(rule, text));
  let score = skills.reduce((a, [, , p]) => a + p, 0);
  const lvl = LEVELS.find(([, re]) => re.test(j.title));
  if (lvl) score += lvl[2];
  if (!['Gupy', 'InHire', 'qa-brasil'].includes(j.src)) score -= 1; // vaga em inglês: B1, peso um pouco menor
  return { score, skills: skills.map(s => s[0]), level: lvl?.[0] || '' };
}
export const fit = s => (s >= 10 ? 'Alta' : s >= 6 ? 'Média' : 'Baixa');
export const extractTech = (title, text) => TECH.filter(([, rule]) => matchesRule(rule, `${title} ${text}`)).map(t => t[0]);
export const isLocationOk = loc => !loc || LOC_OK.test(clean(loc));

async function collectByTerms(terms, fetchTerm) {
  const out = [];
  let okCount = 0;
  let lastErr = null;
  for (const term of terms) {
    try {
      const items = await fetchTerm(term);
      out.push(...items);
      okCount++;
    } catch (e) {
      lastErr = e;
    }
  }
  if (!okCount && lastErr) throw lastErr;
  return out;
}

const sources = {
  async gupy() {
    return collectByTerms(GUPY_TERMS, async term => {
      const d = await getJSON(`https://portal.gupy.io/api/job-search/jobs?jobName=${encodeURIComponent(term)}&limit=100&offset=0&workplaceType=remote`);
      return (d.data || []).map(j => ({
        id: `gupy-${j.id}`, src: 'Gupy', title: clean(j.name), company: clean(j.careerPageName),
        url: j.jobUrl, location: 'Remoto (Brasil)', published: j.publishedDate, desc: j.description,
        contract: j.type === 'vacancy_legal_entity' ? 'PJ' : j.type === 'vacancy_type_effective' ? 'CLT' : '',
      }));
    });
  },
  async himalayas() {
    return collectByTerms(INTL_TERMS, async term => {
      const d = await getJSON(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(term)}`);
      const out = [];
      for (const j of d.jobs || []) {
        const locs = j.locationRestrictions || [];
        if (locs.length && !locs.some(l => LOC_OK.test(l))) continue;
        out.push({
          id: `him-${j.guid || j.applicationLink}`, src: 'Himalayas', title: clean(j.title), company: clean(j.companyName),
          url: j.applicationLink, location: locs.length ? 'Inclui Brasil' : 'Worldwide', desc: j.description || j.excerpt,
          published: j.pubDate ? new Date(j.pubDate * (j.pubDate < 1e12 ? 1000 : 1)).toISOString() : null,
        });
      }
      return out;
    });
  },
  async remotive() {
    const urls = [
      'https://remotive.com/api/remote-jobs?category=qa&limit=100',
      ...INTL_TERMS.map(term => `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(term)}&limit=100`),
    ];
    return collectByTerms(urls, async url => {
      const d = await getJSON(url);
      const out = [];
      for (const j of d.jobs || []) {
        const loc = clean(j.candidate_required_location);
        if (!isLocationOk(loc)) continue;
        out.push({ id: `rem-${j.id}`, src: 'Remotive', title: clean(j.title), company: clean(j.company_name), url: j.url, location: loc || 'Worldwide', published: j.publication_date, desc: j.description });
      }
      return out;
    });
  },
  async jobicy() {
    const queries = [
      'https://jobicy.com/api/v2/remote-jobs?count=50&tag=qa',
      'https://jobicy.com/api/v2/remote-jobs?count=50&industry=dev',
    ];
    return collectByTerms(queries, async url => {
      const d = await getJSON(url);
      return (d.jobs || []).filter(j => !j.jobGeo || LOC_OK.test(j.jobGeo)).map(j => ({
        id: `jcy-${j.id}`, src: 'Jobicy', title: clean(j.jobTitle), company: clean(j.companyName), url: j.url,
        location: clean(j.jobGeo) || 'Anywhere', published: j.pubDate, desc: j.jobDescription || j.jobExcerpt,
      }));
    });
  },
  // InHire não tem busca global: cada empresa é um "tenant". A lista de empresas
  // (scripts/inhire-tenants.json) veio do projeto github.com/vonrondow/busca-vagas-gupy-inhire.
  async inhire() {
    const tenants = JSON.parse(readFileSync(new URL('./inhire-tenants.json', import.meta.url), 'utf8'));
    const out = [], queue = [...tenants];
    async function worker() {
      while (queue.length) {
        const t = queue.shift();
        try {
          const r = await fetchWithTimeout('https://api.inhire.app/job-posts/public/pages', { headers: { 'X-Tenant': t } }, INHIRE_TIMEOUT_MS);
          if (!r.ok) continue;
          const d = await r.json();
          for (const j of d.jobsPage || []) {
            if (j.status !== 'published' || j.workplaceType !== 'Remote') continue;
            if (j.location && !/\bBR\b|brasil|brazil/i.test(j.location)) continue;
            if (!goodTitle(clean(j.displayName))) continue;
            out.push({
              id: `inh-${j.jobId}`, src: 'InHire', title: clean(j.displayName), company: clean(d.tenantName), tenant: t, jobId: j.jobId,
              url: `https://${t}.inhire.app/vagas/${j.jobId}/${slugify(j.displayName)}`, location: 'Remoto (Brasil)', published: null,
            });
          }
        } catch { /* empresa fora do ar ou timeout: ignora */ }
      }
    }
    await Promise.all(Array.from({ length: 10 }, worker));
    // Detalhe só das vagas de QA: descrição (para a nota), contrato e "remoto de mentira".
    const keep = [];
    for (const j of out) {
      try {
        const r = await fetchWithTimeout(`https://api.inhire.app/job-posts/public/pages/${j.jobId}`, { headers: { 'X-Tenant': j.tenant } }, INHIRE_TIMEOUT_MS);
        if (r.ok) {
          const d = await r.json();
          if (/presencial|h[íi]brid|x na semana|vezes (na|por) semana|\bpresen/i.test(d.locationComplement || '')) continue;
          j.desc = d.description; j.published = d.publishedAt; j.contract = (d.contractType || []).join('/');
        }
      } catch { /* sem detalhe: fica só com o título */ }
      delete j.tenant; delete j.jobId;
      keep.push(j);
    }
    return keep;
  },
  async qabrasil() {
    const headers = process.env.GH_TOKEN ? { Authorization: `Bearer ${process.env.GH_TOKEN}` } : {};
    const d = await getJSON('https://api.github.com/repos/qa-brasil/vagas/issues?state=open&per_page=50', { headers });
    const isRemote = i => {
      if (/remot/i.test(i.title || '')) return true;
      if ((i.labels || []).some(l => /remot/i.test(l.name || ''))) return true;
      return /\b(100%\s*)?remot[oa]\b/i.test(String(i.body || '').slice(0, 600));
    };
    return d.filter(i => !i.pull_request && isRemote(i)).map(i => {
      const { title, company } = parseQaBrasilIssueTitle(i.title);
      return {
        id: `qabr-${i.number}`, src: 'qa-brasil', title, company,
        url: i.html_url, location: 'Remoto', published: i.created_at, desc: i.body,
      };
    });
  },
};

export function parseQaBrasilIssueTitle(rawTitle) {
  const stripped = clean(String(rawTitle || '').replace(/^(?:\[[^\]]*\]\s*)+/, ''));
  const atMatch = stripped.match(/^(.+?)\s+(?:@|at)\s+(.+)$/i);
  if (atMatch) return { title: clean(atMatch[1]), company: clean(atMatch[2]) };
  const pipeMatch = stripped.match(/^(.+?)\s*\|\s*([^|]+)$/);
  if (pipeMatch && pipeMatch[2].trim().length <= 45) return { title: clean(pipeMatch[1]), company: clean(pipeMatch[2]) };
  return { title: stripped, company: '' };
}

// E-mail pronto para vagas que pedem currículo por e-mail: abre no app (aba Vagas).
export function mailto(j) {
  const q = new URLSearchParams({ email: j.applyEmail, vaga: j.title });
  if (j.askSalary) q.set('pret', '1');
  return `${APP_URL}?${q}`;
}

export function titleCompanyKey(j) {
  const co = slugify(j?.company || '');
  const ti = slugify(j?.title || '');
  return co && ti ? `${co}::${ti}` : '';
}

function richness(j) {
  return (j.score ?? 0) * 10 + (j.skills?.length || 0) * 2 + (j.applyEmail ? 3 : 0) + (j.contract ? 1 : 0);
}

export function dedupeByTitleCompany(list) {
  const out = [];
  const byTc = new Map();
  for (const j of list) {
    const tc = titleCompanyKey(j);
    if (!tc) { out.push(j); continue; }
    const existing = byTc.get(tc);
    if (!existing) {
      byTc.set(tc, j);
      out.push(j);
      continue;
    }
    const winner = richness(j) > richness(existing) ? j : existing;
    const loser = winner === j ? existing : j;
    const merged = {
      ...winner,
      notified: Boolean(winner.notified || loser.notified),
      firstSeen: [winner.firstSeen, loser.firstSeen].filter(Boolean).sort()[0] || winner.firstSeen,
    };
    byTc.set(tc, merged);
    const idx = out.indexOf(existing);
    if (idx !== -1) out[idx] = merged;
  }
  return out;
}

async function main() {
  const now = new Date();
  const DIGEST = process.env.DIGEST === 'true';
  const prev = existsSync('vagas.json') ? JSON.parse(readFileSync('vagas.json', 'utf8')) : { jobs: [] };
  const known = new Map(prev.jobs.map(j => [j.id, j]));
  const report = [];
  const fresh = [];

  for (const [name, fn] of Object.entries(sources)) {
    try {
      const list = (await fn()).filter(j => isSafeHttpUrl(j.url) && goodTitle(j.title) && !COMPANY_BAD.test(j.company || ''));
      report.push(`${name}: ${list.length}`);
      fresh.push(...list);
    } catch (e) {
      report.push(`${name}: ERRO ${e.message}`); // uma fonte fora do ar não derruba as outras
    }
  }

  const byKey = new Map();
  for (const j of fresh) {
    const key = normalizeJobKey(j.url);
    if (byKey.has(key)) continue;
    const old = known.get(j.id);
    const { desc, ...rest } = j;
    const text = strip(desc);
    const email = extractApplyEmail(text);
    const tech = extractTech(j.title, text);
    byKey.set(key, { ...rest, ...rate(j), tech, ...(email ? { applyEmail: email, askSalary: SALARY_RE.test(text) } : {}), firstSeen: old?.firstSeen || now.toISOString(), notified: old?.notified || false });
  }
  // Mantém as que já conhecíamos e não vieram desta vez (até expirarem).
  for (const j of prev.jobs) {
    const key = normalizeJobKey(j.url);
    if (!byKey.has(key) && (now - new Date(j.firstSeen)) / 864e5 < KEEP_DAYS) byKey.set(key, j);
  }
  const jobs = dedupeByTitleCompany(
    [...byKey.values()]
      .filter(j => (now - new Date(j.firstSeen)) / 864e5 < KEEP_DAYS && isSafeHttpUrl(j.url) && goodTitle(j.title) && !COMPANY_BAD.test(j.company || '')),
  ).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.firstSeen.localeCompare(a.firstSeen));

  // Ranking de mercado: em quantas vagas (dos últimos KEEP_DAYS dias) cada tecnologia aparece.
  const withTech = jobs.filter(j => j.tech);
  const market = TECH.map(([name]) => ({ name, n: withTech.filter(j => j.tech.includes(name)).length }))
    .filter(t => t.n).sort((a, b) => b.n - a.n)
    .map(t => ({ ...t, pct: Math.round(t.n / Math.max(1, withTech.length) * 100), mine: MY_TECH.test(t.name) }));

  // Resumo do fim do dia: todas as vagas ainda não avisadas, melhores primeiro.
  if (DIGEST) {
    const pending = jobs.filter(j => !j.notified);
    const sunday = isSundayFortaleza(now) || process.env.SUNDAY === 'true';
    if (pending.length || sunday) {
      const fmt = (j, i) => `${i + 1}. **[${j.title}](${j.url})**${j.company ? ` — ${j.company}` : ''}\n` +
        `   ${fit(j.score ?? 0)} compatibilidade (${j.score ?? 0} pts)${j.level ? ` · ${j.level}` : ''} · ${j.location}${j.contract ? ` · ${j.contract}` : ''} · _${j.src}_\n` +
        `   ${j.skills?.length ? `Pede: ${j.skills.join(', ')}` : ''}` +
        (j.applyEmail ? `\n   📧 Aceita currículo por e-mail: [abrir e-mail pronto no app](${mailto(j)}) (anexe o PDF)` : '');
      const top = pending.slice(0, TOP);
      const rest = pending.slice(TOP);
      let md = pending.length ? `Candidate-se às **3 a 5 primeiras**. Todas são remotas.\n\n${top.map(fmt).join('\n\n')}\n` : 'Nenhuma vaga nova hoje.\n';
      if (sunday && market.length) {
        md += `\n### 📊 O que o mercado de QA pediu (${withTech.length} vagas, últimos ${KEEP_DAYS} dias)\n` +
          market.slice(0, 15).map(t => `- ${t.mine ? '✅' : '📚'} **${t.name}**: ${t.pct}% das vagas`).join('\n') +
          `\n\n✅ = você já tem · 📚 = vale estudar (veja a trilha no app)\n`;
      }
      if (rest.length) md += `\n<details><summary>Outras ${rest.length} vagas (menor compatibilidade)</summary>\n\n${rest.map(j => `- [${j.title}](${j.url})${j.company ? ` — ${j.company}` : ''} · ${fit(j.score ?? 0)}`).join('\n')}\n</details>\n`;
      const failedSources = report.filter(line => line.includes(': ERRO '));
      if (failedSources.length) {
        md += `\n> ⚠️ Fontes com erro nesta execução: ${failedSources.join(' · ')}\n`;
      }
      md += `\nRegistre as candidaturas no app (aba Vagas → "Me candidatei"). Pode fechar esta issue depois.\n`;
      writeFileSync('novas.md', md);
      writeFileSync('novas-titulo.txt', `Vagas do dia ${now.toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })}: ${pending.length} nova(s), ${pending.filter(j => j.score >= 10).length} com alta compatibilidade${sunday ? ' + ranking semanal do mercado' : ''}`);
      pending.forEach(j => { j.notified = true; });
    }
  }

  const failedCount = report.filter(line => line.includes(': ERRO ')).length;
  const stats = {
    total: jobs.length,
    highFit: jobs.filter(j => (j.score ?? 0) >= 10).length,
    withEmail: jobs.filter(j => Boolean(j.applyEmail)).length,
    sourcesOk: report.length - failedCount,
    sourcesFailed: failedCount,
  };
  writeFileSync('vagas.json', JSON.stringify({ updatedAt: now.toISOString(), stats, sources: report, market, jobs }, null, 1));
  console.log(report.join('\n'));
  console.log(`total: ${jobs.length} | resumo: ${DIGEST ? 'sim' : 'não'}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => { console.error(err); process.exit(1); });
}
