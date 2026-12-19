// The one check: node test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { review, words, page, spec } from './build.mjs';

const wallet = JSON.parse(readFileSync(new URL('./skills/agent-scenarios/examples/wallet.json', import.meta.url), 'utf8'));
const template = readFileSync(new URL('./template.html', import.meta.url), 'utf8');
const has = (xs, bit) => assert.ok(xs.some(x => x.includes(bit)), `expected "${bit}" in:\n${xs.join('\n') || '(nothing)'}`);
const broken = change => { const a = structuredClone(wallet); change(a); return review(a); };

assert.deepEqual([1, 12, 19, 20, 21, 40, 99, 100].map(n => words(n)), ['one', 'twelve', 'nineteen', 'twenty', 'twenty-one', 'forty', 'ninety-nine', '100']);
assert.deepEqual([1, 16, 21, 22, 31, 100].map(n => words(n, 'es')), ['una', 'dieciséis', 'veintiuna', 'veintidós', 'treinta y una', '100']);

// The example is clean and fully covered.
const ok = review(wallet);
assert.deepEqual(ok.errors, []);
assert.deepEqual(ok.warnings, []);
assert.ok(ok.coverage.every(c => c.ok), JSON.stringify(ok.coverage, null, 1));
assert.equal(ok.data.listTitle, 'List: seven actions');
assert.ok(JSON.stringify(ok.data).includes('send_transfer*'), 'tools to build carry an asterisk');

// What the review has to catch.
has(broken(a => a.map[2].actions[0].tools.push('made_up')).errors, 'not in the inventory');
has(broken(a => a.scenarios[0].steps[1].calls = ['made_up']).errors, 'not in the inventory');
has(broken(a => delete a.scenarios[0].steps[1].calls).errors, '"calls" is missing');
has(broken(a => delete a.scenarios[0].steps[1].shows).errors, 'without "shows"');
has(broken(a => delete a.scenarios[0].done).errors, '"done" is missing');
has(broken(a => delete a.scenarios[0].steps[2].chat.card.ask).errors, 'asks permission without');
has(broken(a => a.scenarios[0].steps.splice(3, 1)).errors, 'the person answers');
has(broken(a => delete a.map[3].actions[0].instead).errors, '"instead" is missing');
has(broken(a => a.queries[0].action = 'send').errors, 'is not level "auto"');
has(broken(a => a.tools.to_build[0].errors = []).errors, '"errors" is missing');
has(broken(a => a.lang = 'fr').errors, '"lang" is one of');
has(broken(a => a.map[2].actions[0].tools = ['send_transfer']).warnings, 'Split it in two');
const cov = (change, i) => assert.equal(broken(change).coverage[i].ok, false, `coverage rule ${i + 1} should fail`);
cov(a => a.scenarios.pop(), 0);
cov(a => a.whatifs = a.whatifs.filter(y => y.kind !== 'no'), 1);
cov(a => a.whatifs = a.whatifs.filter(y => y.kind !== 'mistake'), 2);
cov(a => a.whatifs = a.whatifs.filter(y => y.id !== 'reverse'), 3);

// Spanish labels, same data.
const es = broken(a => a.lang = 'es').data;
assert.equal(es.listTitle, 'Listado: siete acciones');
assert.equal(es.L.levels.ask, 'pregunta');

// The page: placeholders filled, and no string from the data can close the script.
const html = page(broken(a => a.title = '</script><b>x').data, template);
assert.ok(!html.includes('{{') && !html.includes('/*DATA*/null'));
assert.equal(html.split('</script>').length, 2);
assert.ok(spec(wallet).includes('## send_transfer') && spec(wallet).includes('**Serves:** Send money to a contact (ask)'));

// install copies the skill with the method and the example next to it
{
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const home = mkdtempSync(tmpdir() + '/as-');
  execFileSync(process.execPath, [new URL('./build.mjs', import.meta.url).pathname, 'install'], { env: { ...process.env, HOME: home } });
  for (const f of ['SKILL.md', 'METHOD.md', 'examples/wallet.json']) assert.ok(existsSync(`${home}/.claude/skills/agent-scenarios/${f}`), f);
}

console.log('test.mjs: all good');
