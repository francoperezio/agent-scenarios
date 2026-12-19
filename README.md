# agent-scenarios

Present an AI agent through scenarios, before or after you build it.

```bash
npx skills add francoperezio/agent-scenarios
```

That installs the skill for Claude Code and other agents that support skills. Then tell your agent what you are building ("I need to build an MCP that…") and it walks you through it with questions.

You write one JSON file that says what the agent can do, how much it may do on its own, and how its main conversations go. `agent-scenarios` reviews that file and turns it into a single self-contained HTML page you walk through with the arrow keys: the list of actions with their permission levels, each use case step by step next to a chat mock-up, and a table of "what if…?" cases.

It is meant for the conversation that usually happens too late: sitting down with whoever will delegate work to the agent and agreeing on what it does alone, what it asks before doing, and what it never does.

![A use case: the steps on the left, the chat mock-up on the right](docs/use-case.png)

## Quick start

```bash
npm install agent-scenarios
npx agent-scenarios node_modules/agent-scenarios/skills/agent-scenarios/examples/wallet.json
# → out/wallet.html and out/wallet-tools.md
```

To start your own, copy [`examples/wallet.json`](skills/agent-scenarios/examples/wallet.json), edit it, and run the command on your file. Requires Node 18 or later. No dependencies.

```bash
npx agent-scenarios agents/my-agent.json            # writes out/my-agent.html
npx agent-scenarios agents/my-agent.json site/a.html # writes site/a.html
```

The command prints what it found. With errors it writes nothing and exits with status 1:

```
ERRORS (1): nothing is built until they are fixed
  - scenario "send", step 3: it asks permission without an "ask" card showing the yes and the no

IS EVERYTHING COVERED?
  yes  Every action appears in a scenario or in a query
       Yes: all four
  NO   Every action that asks permission has its “what if they say no?”
       No. Without its “no”: Send money to a contact (4)
  NO   There is a “what if…?” of each kind
       No. Missing: the no
  yes  Every “never” has its “what if…?”
       Yes: all three

GAPS (4): known to be missing or not verified. They are not on the page
  ...
```

WARNINGS are listed the same way when there are any.

## The idea

Three things go in the file.

**Actions, each with a level.** An action is something the person would say in their own words ("send money to a contact"). The tools behind it are small print.

| Level | What the agent does |
|---|---|
| `auto` | Does it and logs it |
| `notify` | Does it and tells you |
| `ask` | Shows what it will do and waits for a yes |
| `never` | Does not do it, and says what it offers instead |

Every `never` says whether it is `blocked` (no tool can do it: there is no such tool, or the tool does not accept that input) or only `instructed` (a tool would do it and the agent was told not to). The instructed ones are the ones you have to test.

**Use cases.** Happy paths only, one for each important thing the person delegates (usually three to five; the example has two), written as a conversation. The JSON key is `scenarios`, and the method and the command's messages say "scenario" for the same thing. Every agent step says which tools it calls and what the person sees. Every use case ends with how the person knows it worked.

**What ifs.** Everything that leaves the happy path, one line each, of six kinds: a fact is missing, the person says no, something fails, something outside stops it, the request is out of scope, the request looks like a mistake.

The full method is in [METHOD.md](skills/agent-scenarios/METHOD.md).

## What the review checks

Errors stop the build. Among them:

- a tool that is not in the inventory you declared (no invented tools)
- an agent step with nothing for the person to see, or without its list of tool calls
- a step that asks permission without a card showing the yes and the no, or not followed by the person's answer
- a `never` without whether it is `blocked` or `instructed`, its reason and what the agent does instead
- a one-turn query whose action is not `auto`
- a use case without "how the person knows it worked"

Then four coverage rules, printed under `IS EVERYTHING COVERED?`. A rule that fails prints `NO` and does not stop the build:

1. every action that is not `never` appears in a use case or in a one-turn query
2. every `ask` action has its "what if they say no?": a what-if of kind `no` that names it
3. there is at least one what-if of each of the six kinds (`missing`, `no`, `fails`, `stopped`, `out`, `mistake`)
4. every `never` action has its what-if: one of kind `out` that names it

What you list under `gaps` is printed too, and stays off the page.

## Designing an agent that does not exist yet

List the tools under `tools.to_build`, each with what it does, takes, returns and its errors. They show on the page with an asterisk, and the command also writes `out/<id>-tools.md`, next to the page: a specification of every tool, ready to implement.

Working this way, what you already wrote decides the tool design. An `ask` action becomes two tools, one that prepares and returns a preview and one that executes it. What each step shows becomes the fields a tool must return. Each what-if becomes an error in a tool's contract.

## Drafting the file with an AI coding agent

`skills/agent-scenarios/SKILL.md` is a skill for Claude Code that drafts the data file in conversation with you: it reads the tool descriptions of an MCP server (or starts from your description of an agent to build), groups tools into actions, proposes levels, writes the use cases and what-ifs, runs the review, and only then shows you the page.

```bash
npx agent-scenarios install            # for you, in ~/.claude/skills
npx agent-scenarios install --project  # for this project, in ./.claude/skills

# or with the generic skills installer, for any agent that supports skills
npx skills add francoperezio/agent-scenarios
```

Then, in Claude Code: `/agent-scenarios the MCP I have connected for X`, or "I need to build an MCP that…".

It works as a wizard. Tell it what you are building and it lists the use cases it detects and asks which ones are real. Or start with nothing and it asks in short rounds (who uses it, which use cases, which levels, what is out of scope), always with drafted options to pick from.

## Language

The page's fixed labels come in English (default) and Spanish: set `"lang": "es"` in the data file. The content is shown as you wrote it, in any language.

## Use as a library

```js
import { review, page, spec } from 'agent-scenarios';
import { readFileSync } from 'node:fs';

const agent = JSON.parse(readFileSync('agents/my-agent.json', 'utf8'));
const { errors, warnings, coverage, data } = review(agent);
if (!errors.length) {
  const html = page(data, readFileSync('node_modules/agent-scenarios/template.html', 'utf8'));
  const toolsSpec = spec(agent);
}
```

## Limits

- The page is a mock-up. It does not connect to any agent or call any tool.
- It reviews the structure of what you wrote, not whether it is true. Whether a tool really does what you say is on you, and `gaps` is the place to write what you could not verify.
- The page loads its two fonts from Google Fonts. Everything else is in the one file.

## License

MIT
