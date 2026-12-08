// Robô de vagas: busca vagas de QA remotas em fontes públicas, dá uma nota de
// compatibilidade com o perfil do Mateus, salva em vagas.json (lido pelo app) e,
// na execução do fim do dia (DIGEST=true), gera o resumo novas.md → vira uma
// issue no GitHub → chega por e-mail. Sem dependências: Node 20+.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

/* ===== CONFIGURAÇÃO — edite à vontade ===== */
const GUPY_TERMS = ['qa', 'quality assurance', 'analista de testes', 'analista de qa', 'tester', 'sdet', 'automação de testes', 'test automation'];
const INTL_TERMS = ['qa', 'quality assurance', 'test automation', 'sdet', 'tester'];
// Título precisa bater com isto...
const TITLE_OK = /\b(qa|sdet|testers?|testes?|testing|test (engineer|analyst|automation|lead)|quality assurance|quality engineer|automa[çc][ãa]o de testes)\b/i;
// ...e não pode bater com isto.
const TITLE_BAD = /est[aá]gi|\bintern(ship)?\b|trainee|jovem aprendiz|data qa|linguist|language|content|call ?center|alimentos|food|laborat|qualidade de (vida|alimentos)|ultrassom|clinic|nurs|enferm|\(c[óo]pia\)|teste vaga|vaga teste|teste corre|consultor rh|professor|exclusiv[ao]s? (para |p\/ ?)?(pcd|pessoas com defici)|- pcd\b/i;
// Empresas "de mentira" (vagas de teste das próprias plataformas).
const COMPANY_BAD = /homologa|bondy|vagas? testes?|testes? jobs/i;
// Vagas internacionais: só se aceitarem quem mora no Brasil.
const LOC_OK = /worldwide|anywhere|global|brazil|brasil|latam|latin america|south america|americas/i;

// Perfil: [nome, regex, pontos]. Procurado no título + descrição da vaga.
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
  ['IA', /\bia\b|intelig[êe]ncia artificial|\bai\b|\bllm/i, 1],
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
  ['AWS', /\baws\b/i], ['Kubernetes', /kubernetes|\bk8s\b/i], ['Mobile', /mobile|android|\bios\b/i], ['IA / LLM', /\bia\b|intelig[êe]ncia artificial|\bllm|\bai\b/i],
  ['Inglês', /ingl[êe]s|english/i], ['ISTQB', /istqb|ctfl/i],
];
const MY_TECH = /C#|Cypress|Selenium|Appium|Postman|Rest Assured|JMeter|Java$|JavaScript|SQL|BDD|Azure DevOps|Docker|Mobile|IA/;
// Candidatura por e-mail: o resumo aponta para o app, que monta o e-mail com a pretensão e o telefone
// salvos só no celular (nada pessoal neste repositório público).
const APP_URL = 'https://saxons-kicks.github.io/rotina/';
const SALARY_RE = /pretens[ãa]o|sal[áa]rio|remunera/i;
const EMAIL_IGNORE = /noreply|no-reply|privacidade|privacy|lgpd|dpo|encarregado|ouvidoria|suporte|support|gupy\.|inhire\./i;
const KEEP_DAYS = 45;   // some do arquivo depois de X dias
const TOP = 10;         // vagas detalhadas no resumo diário
/* ========================================== */

const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (rotina job-alert; github actions)', Accept: 'application/json' } };
async function getJSON(url) {
  const r = await fetch(url, UA);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const strip = s => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
const goodTitle = t => TITLE_OK.test(t) && !TITLE_BAD.test(t);

function rate(j) {
  const text = `${j.title} ${strip(j.desc)}`;
  const skills = SKILLS.filter(([, re]) => re.test(text));
  let score = skills.reduce((a, [, , p]) => a + p, 0);
  const lvl = LEVELS.find(([, re]) => re.test(j.title));
  if (lvl) score += lvl[2];
  if (!['Gupy', 'InHire', 'qa-brasil'].includes(j.src)) score -= 1; // vaga em inglês: B1, peso um pouco menor
  return { score, skills: skills.map(s => s[0]), level: lvl?.[0] || '' };
}
const fit = s => (s >= 10 ? 'Alta' : s >= 6 ? 'Média' : 'Baixa');

const sources = {
  async gupy() {
    const out = [];
    for (const term of GUPY_TERMS) {
      const d = await getJSON(`https://portal.gupy.io/api/job-search/jobs?jobName=${encodeURIComponent(term)}&limit=100&offset=0&workplaceType=remote`);
      for (const j of d.data || []) out.push({
        id: `gupy-${j.id}`, src: 'Gupy', title: clean(j.name), company: clean(j.careerPageName),
        url: j.jobUrl, location: 'Remoto (Brasil)', published: j.publishedDate, desc: j.description,
        contract: j.type === 'vacancy_legal_entity' ? 'PJ' : j.type === 'vacancy_type_effective' ? 'CLT' : '',
      });
    }
    return out;
  },
  async himalayas() {
    const out = [];
    for (const term of INTL_TERMS) {
      const d = await getJSON(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(term)}`);
      for (const j of d.jobs || []) {
        const locs = j.locationRestrictions || [];
        if (locs.length && !locs.some(l => LOC_OK.test(l))) continue;
        out.push({
          id: `him-${j.guid || j.applicationLink}`, src: 'Himalayas', title: clean(j.title), company: clean(j.companyName),
          url: j.applicationLink, location: locs.length ? 'Inclui Brasil' : 'Worldwide', desc: j.description || j.excerpt,
          published: j.pubDate ? new Date(j.pubDate * (j.pubDate < 1e12 ? 1000 : 1)).toISOString() : null,
        });
      }
    }
    return out;
  },
  async remotive() {
    const out = [];
    for (const term of INTL_TERMS) {
      const d = await getJSON(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(term)}&limit=100`);
      for (const j of d.jobs || []) {
        const loc = clean(j.candidate_required_location);
        if (loc && !LOC_OK.test(loc)) continue;
        out.push({ id: `rem-${j.id}`, src: 'Remotive', title: clean(j.title), company: clean(j.company_name), url: j.url, location: loc || 'Worldwide', published: j.publication_date, desc: j.description });
      }
    }
    return out;
  },
  async jobicy() {
    const d = await getJSON('https://jobicy.com/api/v2/remote-jobs?count=100');
    return (d.jobs || []).filter(j => !j.jobGeo || LOC_OK.test(j.jobGeo)).map(j => ({
      id: `jcy-${j.id}`, src: 'Jobicy', title: clean(j.jobTitle), company: clean(j.companyName), url: j.url,
      location: clean(j.jobGeo) || 'Anywhere', published: j.pubDate, desc: j.jobDescription || j.jobExcerpt,
    }));
  },
  // InHire não tem busca global: cada empresa é um "tenant". A lista de empresas
  // (scripts/inhire-tenants.json) veio do projeto github.com/vonrondow/busca-vagas-gupy-inhire.
  async inhire() {
    const tenants = JSON.parse(readFileSync(new URL('./inhire-tenants.json', import.meta.url), 'utf8'));
    const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const out = [], queue = [...tenants];
    async function worker() {
      while (queue.length) {
        const t = queue.shift();
        try {
          const r = await fetch('https://api.inhire.app/job-posts/public/pages', { headers: { ...UA.headers, 'X-Tenant': t } });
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
        } catch { /* empresa fora do ar: ignora */ }
      }
    }
    await Promise.all(Array.from({ length: 10 }, worker));
    // Detalhe só das vagas de QA: descrição (para a nota), contrato e "remoto de mentira".
    const keep = [];
    for (const j of out) {
      try {
        const r = await fetch(`https://api.inhire.app/job-posts/public/pages/${j.jobId}`, { headers: { ...UA.headers, 'X-Tenant': j.tenant } });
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
    const d = await getJSON('https://api.github.com/repos/qa-brasil/vagas/issues?state=open&per_page=50');
    return d.filter(i => !i.pull_request && /remot/i.test(i.title)).map(i => ({
      id: `qabr-${i.number}`, src: 'qa-brasil', title: clean(i.title.replace(/^\[[^\]]*\]\s*/, '')), company: '',
      url: i.html_url, location: 'Remoto', published: i.created_at, desc: i.body,
    }));
  },
};

const now = new Date();
const DIGEST = process.env.DIGEST === 'true';
const prev = existsSync('vagas.json') ? JSON.parse(readFileSync('vagas.json', 'utf8')) : { jobs: [] };
const known = new Map(prev.jobs.map(j => [j.id, j]));
const report = [];
const fresh = [];

for (const [name, fn] of Object.entries(sources)) {
  try {
    const list = (await fn()).filter(j => j.url && goodTitle(j.title) && !COMPANY_BAD.test(j.company));
    report.push(`${name}: ${list.length}`);
    fresh.push(...list);
  } catch (e) {
    report.push(`${name}: ERRO ${e.message}`); // uma fonte fora do ar não derruba as outras
  }
}

const byKey = new Map();
for (const j of fresh) {
  const key = j.url.split('?')[0];
  if (byKey.has(key)) continue;
  const old = known.get(j.id);
  const { desc, ...rest } = j;
  const text = strip(desc);
  const email = (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []).map(e => e.replace(/\.$/, '')).find(e => !EMAIL_IGNORE.test(e));
  const tech = TECH.filter(([, re]) => re.test(`${j.title} ${text}`)).map(t => t[0]);
  byKey.set(key, { ...rest, ...rate(j), tech, ...(email ? { applyEmail: email, askSalary: SALARY_RE.test(text) } : {}), firstSeen: old?.firstSeen || now.toISOString(), notified: old?.notified || false });
}
// Mantém as que já conhecíamos e não vieram desta vez (até expirarem).
for (const j of prev.jobs) {
  const key = j.url.split('?')[0];
  if (!byKey.has(key) && (now - new Date(j.firstSeen)) / 864e5 < KEEP_DAYS) byKey.set(key, j);
}
const jobs = [...byKey.values()]
  .filter(j => (now - new Date(j.firstSeen)) / 864e5 < KEEP_DAYS && goodTitle(j.title))
  .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.firstSeen.localeCompare(a.firstSeen));

// Ranking de mercado: em quantas vagas (dos últimos KEEP_DAYS dias) cada tecnologia aparece.
const withTech = jobs.filter(j => j.tech);
const market = TECH.map(([name]) => ({ name, n: withTech.filter(j => j.tech.includes(name)).length }))
  .filter(t => t.n).sort((a, b) => b.n - a.n)
  .map(t => ({ ...t, pct: Math.round(t.n / Math.max(1, withTech.length) * 100), mine: MY_TECH.test(t.name) }));

// E-mail pronto para vagas que pedem currículo por e-mail: abre no app (aba Vagas).
function mailto(j) {
  const q = new URLSearchParams({ email: j.applyEmail, vaga: j.title });
  if (j.askSalary) q.set('pret', '1');
  return `${APP_URL}?${q}`;
}

// Resumo do fim do dia: todas as vagas ainda não avisadas, melhores primeiro.
if (DIGEST) {
  const pending = jobs.filter(j => !j.notified);
  const sunday = new Date(now.toLocaleString('en-US', { timeZone: 'America/Fortaleza' })).getDay() === 0 || process.env.SUNDAY === 'true';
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
    md += `\nRegistre as candidaturas no app (aba Vagas → "Me candidatei"). Pode fechar esta issue depois.\n`;
    writeFileSync('novas.md', md);
    writeFileSync('novas-titulo.txt', `Vagas do dia ${now.toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })}: ${pending.length} nova(s), ${pending.filter(j => j.score >= 10).length} com alta compatibilidade${sunday ? ' + ranking semanal do mercado' : ''}`);
    pending.forEach(j => { j.notified = true; });
  }
}

writeFileSync('vagas.json', JSON.stringify({ updatedAt: now.toISOString(), sources: report, market, jobs }, null, 1));
console.log(report.join('\n'));
console.log(`total: ${jobs.length} | resumo: ${DIGEST ? 'sim' : 'não'}`);
