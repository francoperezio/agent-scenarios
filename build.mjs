#!/usr/bin/env node
// Builds the presentation of an agent from its data file.
//   agent-scenarios agents/wallet.json            → out/wallet.html
// It reviews the file (the rules in METHOD.md), computes what can be derived (numbers, counts, the
// small print, "is everything covered?") and embeds the result in template.html.
// The data file schema is documented in skill/agent-scenarios/SKILL.md.
import { readFileSync, writeFileSync, mkdirSync, realpathSync, copyFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LEVELS = ['auto', 'notify', 'ask', 'never'];
const WEIGHT = { auto: 0, notify: 1, ask: 2 };
const KINDS = { missing: 'a missing fact', no: 'the no', fails: 'a failure', stopped: 'something stops it', out: 'out of scope', mistake: 'looks like a mistake' };

// The page's fixed labels. The content of the data file is shown as written, in whatever language.
const STR = {
  en: {
    home: 'Home', eyebrow: 'An agent, presented by scenarios', contents: 'Contents', tools: 'Tools', list: 'List',
    useCases: 'Use cases', queries: 'Queries', whatIf: 'What if…?', arrows: 'Use the arrow keys to move.',
    levels: { auto: 'auto', notify: 'notify', ask: 'ask', never: 'never' },
    legend: { auto: 'Does it and logs it', notify: 'Does it and tells you', ask: 'Shows what it will do and waits for a yes', never: 'Does not do it, and says what it offers instead' },
    mapTh: ['Action', 'Can it be undone?', 'Who does it affect?', 'Level'],
    whatIfTitle: 'What if something goes differently?', whatIfLead: 'What the agent does when things leave the path you just saw.',
    whatIfTh: ['What if…?', 'What the agent does'],
    happy: 'happy path', of: 'of', agent: 'Agent', calls: 'Calls:', noTool: 'No tool', shows: 'Shows:',
    chatTitle: 'Chat with the assistant', chatLabel: 'Chat mock-up', step: 'step', prev: '← Back', next: 'Next →', navLabel: 'Presentation outline',
    limit: { blocked: 'Blocked', instructed: 'Instructed' }, instead: 'Instead:',
    toBuild: 'do not exist yet: they come from the use cases and are still to be built',
    spec: { title: 'Tools to build', takes: 'Takes', returns: 'Returns', serves: 'Serves', errors: 'Errors' },
    action: ['action', 'actions'], useCase: ['use case', 'use cases'],
    listTitle: n => `List: ${n}`, agendaTools: n => `${n}, each with its level.`,
    agendaCases: n => `${n}, step by step. Then queries and “what if…?”.`,
    queriesTh: p => [`${p} asks`, 'Action', 'What shows'], doneLabel: p => `How ${p} knows it worked.`,
    queriesText: p => `${p} asks, the agent fetches the fact and shows it. Nothing changes, so one line per request is enough.`,
    mapNote: of => `The small print under each action is the tools${of}, for whoever builds it.`, starred: why => `Those marked with * ${why}.`,
    words: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
    tens: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'], join: '-',
  },
  es: {
    home: 'Inicio', eyebrow: 'Presentación de un agente por escenarios', contents: 'Contenido', tools: 'Tools', list: 'Listado',
    useCases: 'Casos de uso', queries: 'Consultas', whatIf: '¿Y si…?', arrows: 'Se avanza con las flechas del teclado.',
    levels: { auto: 'solo', notify: 'avisa', ask: 'pregunta', never: 'nunca' },
    legend: { auto: 'Lo hace y queda registrado', notify: 'Lo hace y lo cuenta', ask: 'Muestra lo que va a hacer y espera un sí', never: 'No lo hace, y dice qué ofrece en su lugar' },
    mapTh: ['Acción', '¿Se puede deshacer?', '¿A quién afecta?', 'Nivel'],
    whatIfTitle: '¿Y si algo sale distinto?', whatIfLead: 'Lo que hace el agente cuando la situación se aparta del camino de recién.',
    whatIfTh: ['¿Y si…?', 'Qué hace el agente'],
    happy: 'camino feliz', of: 'de', agent: 'Agente', calls: 'Llama a:', noTool: 'Sin herramienta', shows: 'Se ve:',
    chatTitle: 'Chat con el asistente', chatLabel: 'Maqueta del chat', step: 'paso', prev: '← Anterior', next: 'Siguiente →', navLabel: 'Recorrido de la presentación',
    limit: { blocked: 'Impedido', instructed: 'Indicado' }, instead: 'En su lugar',
    toBuild: 'todavía no existen: salen de los casos de uso y están por construir',
    spec: { title: 'Tools por construir', takes: 'Recibe', returns: 'Devuelve', serves: 'Sirve a', errors: 'Errores' },
    action: ['acción', 'acciones'], useCase: ['situación', 'situaciones'],
    listTitle: n => `Listado: ${n}`, agendaTools: n => `${n}, con su nivel.`,
    agendaCases: n => `${n}, paso a paso. Después, consultas y “¿y si…?”.`,
    queriesTh: p => [`Pedido de ${p}`, 'Acción', 'Qué se ve'], doneLabel: p => `Cómo sabe ${p} que salió bien.`,
    queriesText: p => `${p} pregunta, el agente trae el dato y lo muestra. Nada cambia, así que alcanza con una línea por pedido.`,
    mapNote: of => `La letra chica bajo cada acción son las herramientas${of}, para quien construye.`, starred: why => `Las marcadas con * ${why}.`,
    // feminine, to agree with "acción" and "situación"
    words: ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuna', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'],
    tens: ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], join: ' y ',
  },
};

/** A number in words. ponytail: up to 99, figures after that. */
export const words = (n, lang = 'en') => {
  const S = STR[lang];
  return n < S.words.length ? S.words[n] : n < 100 ? S.tens[n / 10 | 0] + (n % 10 ? S.join + S.words[n % 10] : '') : String(n);
};
const cap = s => s.replace(/\p{L}/u, c => c.toUpperCase());
const list = x => Array.isArray(x) ? x : [];
const all = n => n === 1 ? 'the only one' : 'all ' + words(n);
const andList = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);

/** Reviews the data file and returns { errors, warnings, coverage, data }. With errors, nothing is built. */
export function review(original) {
  const a = structuredClone(original);
  const errors = [], warnings = [];
  const err = m => { errors.push(m); };
  const warn = m => { warnings.push(m); };
  const need = (o, fields, where) => fields.forEach(c => { if (o?.[c] == null || o[c] === '' || (Array.isArray(o[c]) && !o[c].length)) err(`${where}: "${c}" is missing`); });

  need(a, ['id', 'title', 'tab', 'description', 'subtitle', 'notice', 'person', 'tools', 'map', 'scenarios', 'whatifs'], 'file');
  const lang = a.lang ?? 'en';
  if (!(lang in STR)) err(`file: "lang" is one of ${Object.keys(STR).join(', ')}`);
  const S = STR[lang] ?? STR.en;
  const count = (n, [one, many]) => `${words(n, lang in STR ? lang : 'en')} ${n === 1 ? one : many}`;

  // ---- Tools: the inventory is what was read. A tool outside the inventory is an invented one.
  const T = a.tools ?? {};
  const seen = new Set(list(T.seen)), unseen = new Set(list(T.unseen)), unused = T.unused ?? {};
  // From-scratch mode: tools to build count as inventory and are shown with an asterisk.
  const toBuild = list(T.to_build);
  toBuild.forEach((n, i) => { need(n, ['name', 'does', 'takes', 'returns', 'errors'], `tools.to_build[${i}]`); if (n.name) unseen.add(n.name); });
  if (toBuild.length && !T.unseen_reason) T.unseen_reason = S.toBuild;
  if (unseen.size && !T.unseen_reason) err('tools: there are "unseen" tools and "unseen_reason" is missing');
  const known = h => seen.has(h) || unseen.has(h);
  const used = new Map();

  // ---- Action map
  const acts = new Map();
  let n = 0;
  for (const g of list(a.map)) {
    need(g, ['group', 'actions'], 'map');
    for (const x of list(g.actions)) {
      const d = `action "${x.id ?? x.t}"`;
      need(x, ['id', 't', 'level'], d);
      if (acts.has(x.id)) err(`${d}: repeated id`);
      if (!LEVELS.includes(x.level)) err(`${d}: there is no level "${x.level}"`);
      x.n = ++n;
      acts.set(x.id, x);
      if (x.level === 'never') {
        need(x, ['limit', 'because', 'instead'], `${d} (a "never" says why and what the agent does instead)`);
        if (x.limit && !(x.limit in S.limit)) err(`${d}: "limit" is blocked or instructed`);
        if (x.limit === 'blocked' && list(x.tools).length) warn(`${d}: says "blocked" and has tools`);
      } else need(x, ['undo', 'affects', 'tools'], d);
      for (const h of list(x.tools)) {
        if (!known(h)) err(`${d}: the tool "${h}" is not in the inventory (tools.seen, unseen or to_build)`);
        // A tool may serve two actions. If their levels differ, the level depends on how the tool is
        // called: removing the tool does not prevent it, so it has to be tested in the finished agent.
        const other = used.get(h);
        if (other && other.level !== x.level) warn(`the tool "${h}" serves "${other.id}" (${other.level}) and "${x.id}" (${x.level}): the level depends on how it is called and has to be tested in the finished agent`);
        used.set(h, x);
      }
    }
  }
  for (const h of [...seen, ...unseen]) if (!used.has(h) && !(h in unused)) warn(`the tool "${h}" is in the inventory and appears in no action nor in "unused"`);
  const doable = [...acts.values()].filter(x => x.level !== 'never');
  const actions = (ids, d) => list(ids).map(id => acts.get(id) ?? err(`${d}: there is no action "${id}"`)).filter(Boolean);

  // ---- Scenarios
  const ids = new Set(['home', 'tools', 'queries', 'what-if']);
  const shown = new Set();
  const E = list(a.scenarios);
  for (const e of E) {
    const de = `scenario "${e.id}"`;
    need(e, ['id', 't', 'situation', 'steps'], de);
    if (!e.done) err(`${de}: "done" is missing: how the person knows it worked`);
    if (ids.has(e.id)) err(`${de}: repeated or reserved id`);
    ids.add(e.id);
    const ps = list(e.steps);
    if (ps[0]?.who !== 'person') warn(`${de}: it does not start with a request from the person`);
    ps.forEach((s, j) => {
      const d = `${de}, step ${j + 1}`, k = s.chat ?? {};
      need(s, ['who', 'what'], d);
      if (!['person', 'agent'].includes(s.who)) err(`${d}: "who" is person or agent`);
      if (!(k.m || k.st || k.act || k.card)) err(`${d}: it shows nothing in the chat (m, st, act or card)`);
      if (s.who === 'person') { if (s.level || s.actions) err(`${d}: a person step carries no level and no actions`); return; }
      if (!s.shows) err(`${d}: agent step without "shows" (no agent step goes unseen)`);
      // Which tools this step calls. An empty list means none (it writes or shows something).
      if (!Array.isArray(s.calls)) err(`${d}: "calls" is missing, the list of tools of this step (empty if it calls none)`);
      for (const h of list(s.calls)) if (!known(h)) err(`${d}: it calls "${h}", which is not in the inventory`);
      const xs = actions(s.actions, d);
      xs.forEach(x => { if (x.level === 'never') err(`${d}: it performs "${x.t}", which is "never"`); shown.add(x.id); });
      if (xs.length && !s.level) err(`${d}: it performs an action and does not say its level`);
      if (s.level && !xs.length) err(`${d}: it states a level and names no action of the map`);
      if (s.level && !(s.level in WEIGHT)) err(`${d}: the level of a step is auto, notify or ask`);
      const asks = LEVELS[Math.max(0, ...xs.map(x => WEIGHT[x.level] ?? 0))];
      if (s.level in WEIGHT && xs.length && s.level !== asks) warn(`${d}: it says "${s.level}" and the map requires "${asks}"`);
      if (s.level === 'ask') {
        if (!(k.card?.ask && list(k.card.btns).length >= 2)) err(`${d}: it asks permission without an "ask" card showing the yes and the no`);
        if (ps[j + 1]?.who !== 'person') err(`${d}: after asking permission, the person answers`);
        const several = xs.filter(x => x.level === 'ask');
        if (several.length > 1) warn(`${d}: a single yes for ${several.length} actions that ask permission`);
      } else if (k.card?.ask) warn(`${d}: an "ask" card in a step that does not ask permission`);
    });
  }

  // ---- One-turn queries
  const queries = list(a.queries).map((c, j) => {
    const d = `query ${j + 1}`;
    need(c, ['request', 'action', 'shows'], d);
    const [x] = actions([c.action], d);
    if (x && x.level !== 'auto') err(`${d}: "${x.t}" is not level "auto"; it belongs in a scenario`);
    if (x) shown.add(x.id);
    return { request: c.request, n: x?.n, shows: c.shows };
  });

  // ---- What if…?
  const kinds = new Set(), withNo = new Set(), withOut = new Set(), wids = new Set();
  const whatifs = list(a.whatifs).map((y, j) => {
    const d = `what if "${y.id ?? j + 1}"`;
    need(y, ['id', 'if', 'does', 'kind'], d);
    if (wids.has(y.id)) err(`${d}: repeated id`);
    wids.add(y.id);
    if (!(y.kind in KINDS)) err(`${d}: "kind" is one of ${Object.keys(KINDS).join(', ')}`);
    kinds.add(y.kind);
    const xs = actions(y.actions, d);
    if (y.kind === 'no') {
      if (!xs.length) err(`${d}: a "no" names the action of the map that is refused`);
      xs.forEach(x => x.level === 'ask' ? withNo.add(x.id) : err(`${d}: "${x.t}" does not ask permission`));
    }
    if (y.kind === 'out') xs.forEach(x => x.level === 'never' ? withOut.add(x.id) : warn(`${d}: "${x.t}" is not "never"`));
    return { if: y.if, example: y.example, does: y.does, never: y.kind === 'out' && xs.some(x => x.level === 'never') };
  });

  // ---- Is everything covered?
  const notShown = doable.filter(x => !shown.has(x.id));
  const asking = doable.filter(x => x.level === 'ask'), noNo = asking.filter(x => !withNo.has(x.id));
  const noKind = Object.keys(KINDS).filter(c => !kinds.has(c));
  const nevers = [...acts.values()].filter(x => x.level === 'never'), noOut = nevers.filter(x => !withOut.has(x.id));
  const names = xs => xs.map(x => `${x.t} (${x.n})`).join('; ');
  const coverage = [
    { what: 'Every action appears in a scenario or in a query', ok: !notShown.length,
      res: notShown.length ? `No. Not shown: ${names(notShown)}` : `Yes: ${all(doable.length)}` },
    { what: 'Every action that asks permission has its “what if they say no?”', ok: !noNo.length,
      res: noNo.length ? `No. Without its “no”: ${names(noNo)}` : asking.length ? `Yes: ${all(asking.length)}` : 'No action asks permission' },
    { what: 'There is a “what if…?” of each kind', ok: !noKind.length,
      res: noKind.length ? `No. Missing: ${andList(noKind.map(c => KINDS[c]))}` : `Yes: ${andList(Object.values(KINDS))}` },
    { what: 'Every “never” has its “what if…?”', ok: !noOut.length,
      res: noOut.length ? `No. Missing: ${names(noOut)}` : nevers.length ? `Yes: ${all(nevers.length)}` : 'There are no “never” actions' },
  ];

  // ---- What the template receives, already resolved
  const building = new Set(toBuild.map(t => t.name));
  for (const x of acts.values()) if (x.level === 'ask' && list(x.tools).some(h => building.has(h)) && list(x.tools).length < 2)
    warn(`action "${x.id}": it is "ask" and has a single tool to build. Split it in two: one that prepares and returns the preview, one that executes`);
  const star = h => h + (unseen.has(h) ? '*' : '');
  const anyStar = [...used.keys()].some(h => unseen.has(h));
  const N = a.notes ?? {};
  const nActions = count(n, S.action);
  const { words: _w, tens: _t, join: _j, toBuild: _b, spec: _s, action: _a, useCase: _u, listTitle, agendaTools, agendaCases, queriesTh, doneLabel, queriesText, mapNote, starred, ...L } = S;
  const data = {
    lang: lang in STR ? lang : 'en', brand: a.brand ?? '', tab: a.tab, description: a.description, title: a.title, subtitle: a.subtitle, notice: a.notice, person: a.person,
    L, listTitle: listTitle(nActions), agendaTools: agendaTools(cap(nActions)), agendaCases: agendaCases(cap(count(E.length, S.useCase))),
    queriesTh: queriesTh(a.person), doneLabel: doneLabel(a.person), queriesText: N.queries ?? queriesText(a.person),
    map: list(a.map).map(g => ({ group: g.group, rows: list(g.actions).map(x => ({
      n: x.n, t: x.t, undo: x.undo ?? '', affects: x.affects ?? '', level: x.level,
      small: x.level === 'never' ? `${S.limit[x.limit] ?? ''}: ${x.because}. ${S.instead} ${x.instead}` : list(x.tools).map(star).join(' · '),
    })) })),
    mapNote: [N.map, mapNote(T.of ? ' ' + T.of : ''), anyStar ? starred(T.unseen_reason) : ''].filter(Boolean).join(' '),
    scenarios: E.map(e => ({ id: e.id, t: e.t, situation: e.situation, done: e.done,
      steps: list(e.steps).map(s => ({ p: s.who === 'person', what: s.what, level: s.level ?? '', shows: s.shows ?? '', chat: s.chat ?? {},
        calls: list(s.calls).map(star).join(' · ') })) })),
    queries, whatifs,
  };
  return { errors, warnings, coverage, data };
}

/** Embeds the data in the template and returns the complete HTML. */
export function page(data, template) {
  const attr = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const json = JSON.stringify(data).replace(/</g, '\\u003c'); // so that no string closes the <script>
  return template.replace('{{LANG}}', () => attr(data.lang)).replace('{{TAB}}', () => attr(data.tab))
    .replace('{{DESCRIPTION}}', () => attr(data.description)).replace('/*DATA*/null', () => json);
}

/** The specification of the tools that do not exist yet, ready to implement. */
export function spec(a) {
  const S = (STR[a.lang] ?? STR.en).spec;
  const serves = n => list(a.map).flatMap(g => list(g.actions)).filter(x => list(x.tools).includes(n));
  return `# ${S.title} · ${a.title ?? a.id}\n\n` + list(a.tools?.to_build).map(t =>
    `## ${t.name}\n\n${t.does}\n\n- **${S.takes}:** ${t.takes}\n- **${S.returns}:** ${t.returns}\n` +
    serves(t.name).map(x => `- **${S.serves}:** ${x.t ?? x.id} (${x.level})\n`).join('') +
    `- **${S.errors}:**\n` + list(t.errors).map(e => `  - ${e}\n`).join('')).join('\n');
}

const here = dirname(fileURLToPath(import.meta.url));
// realpath: when installed from npm, argv[1] is a symlink in node_modules/.bin
const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; } };
if (isMain()) {
  const [input, target] = process.argv.slice(2);
  if (input === 'install') {
    // Copies the skill, with the method and the example next to it, where Claude Code looks for skills.
    const to = join(target === '--project' ? '.claude' : join(homedir(), '.claude'), 'skills', 'agent-scenarios');
    mkdirSync(join(to, 'examples'), { recursive: true });
    for (const [from, name] of [['skill/agent-scenarios/SKILL.md', 'SKILL.md'], ['METHOD.md', 'METHOD.md'], ['examples/wallet.json', 'examples/wallet.json']])
      copyFileSync(join(here, from), join(to, name));
    console.log(`Skill installed in ${to}\nOpen a new Claude Code session and type: /agent-scenarios`);
    process.exit(0);
  }
  if (!input || input.startsWith('-')) {
    console.log('usage: agent-scenarios <agent.json> [out.html]\n       agent-scenarios install [--project]\n\nReviews the data file and writes out/<id>.html, plus out/<id>-tools.md when there are tools to build.\n"install" copies the Claude Code skill to ~/.claude/skills (or ./.claude/skills with --project).\nSchema and method: ' + here);
    process.exit(input === '--help' || input === '-h' ? 0 : 2);
  }
  const a = JSON.parse(readFileSync(input, 'utf8'));
  const { errors, warnings, coverage, data } = review(a);
  const block = (t, xs) => xs.length && console.log(`\n${t}\n` + xs.map(x => `  - ${x}`).join('\n'));
  block(`ERRORS (${errors.length}): nothing is built until they are fixed`, errors);
  block(`WARNINGS (${warnings.length}): read them one by one`, warnings);
  console.log('\nIS EVERYTHING COVERED?\n' + coverage.map(c => `  ${c.ok ? 'yes' : 'NO '}  ${c.what}\n       ${c.res}`).join('\n'));
  block(`GAPS (${list(a.gaps).length}): known to be missing or not verified. They are not on the page`, list(a.gaps));
  if (errors.length) process.exit(1);
  const out = target ?? join('out', `${a.id}.html`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page(data, readFileSync(join(here, 'template.html'), 'utf8')));
  console.log(`\nBuilt: ${out}`);
  if (list(a.tools.to_build).length) {
    const md = out.replace(/\.html$/, '') + '-tools.md';
    writeFileSync(md, spec(a));
    console.log(`Tools to build: ${md}`);
  }
}
