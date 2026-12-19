# agent-scenarios

Present an AI agent through scenarios, before or after you build it.

You write one JSON file that says what the agent can do, how much it may do on its own, and how its main conversations go. `agent-scenarios` reviews that file and turns it into a single self-contained HTML page you walk through with the arrow keys: the list of actions with their permission levels, each use case step by step next to a chat mock-up, and a table of "what if…?" cases.

It is meant for the conversation that usually happens too late: sitting down with whoever will delegate work to the agent and agreeing on what it does alone, what it asks before doing, and what it never does.

![A use case: the steps on the left, the chat mock-up on the right](docs/use-case.png)

## Quick start

```bash
npx agent-scenarios examples/wallet.json
# → out/wallet.html and out/wallet-tools.md
```

To start your own, copy [`examples/wallet.json`](examples/wallet.json), edit it, and run the command on your file. Requires Node 18 or later. No dependencies.

```bash
npx agent-scenarios agents/my-agent.json            # writes out/my-agent.html
npx agent-scenarios agents/my-agent.json site/a.html
```

The command prints what it found and exits with status 1 if there are errors:

```
ERRORS (1): nothing is built until they are fixed
  - scenario "send", step 3: it asks permission without an "ask" card showing the yes and the no

IS EVERYTHING COVERED?
  yes  Every action appears in a scenario or in a query
  NO   Every action that asks permission has its “what if they say no?”
  ...
```

## The idea

Three things go in the file.

**Actions, each with a level.** An action is something the person would say in their own words ("send money to a contact"). The tools behind it are small print.

| Level | What the agent does |
|---|---|
| `auto` | Does it and logs it |
| `notify` | Does it and tells you |
| `ask` | Shows what it will do and waits for a yes |
| `never` | Does not do it, and says what it offers instead |

Every `never` says whether it is `blocked` (the agent has no tool for it) or only `instructed` (the tool exists and the agent was told not to). The instructed ones are the ones you have to test.

**Use cases.** Happy paths only, three to five, written as a conversation. Every agent step says which tools it calls and what the person sees. Every use case ends with how the person knows it worked.

**What ifs.** Everything that leaves the happy path, one line each: a fact is missing, the person says no, something fails, something outside stops it, the request is out of scope, the request looks like a mistake.

The full method is in [METHOD.md](METHOD.md).

## What the review checks

Errors stop the build. Among them:

- a tool that is not in the inventory you declared (no invented tools)
- an agent step with nothing for the person to see, or without its list of tool calls
- a step that asks permission without a card showing the yes and the no, or not followed by the person's answer
- a `never` without its reason and what the agent does instead
- a use case without "how the person knows it worked"

Then four coverage rules, printed as "is everything covered?":

1. every action appears in a use case or a query
2. every action that asks permission has its "what if they say no?"
3. there is a what-if of each kind
4. every `never` has its what-if

## Designing an agent that does not exist yet

List the tools under `tools.to_build`, each with what it does, takes, returns and its errors. They show on the page with an asterisk, and the command also writes `out/<id>-tools.md`: a specification of every tool, ready to implement.

Working this way, what you already wrote decides the tool design. An `ask` action becomes two tools, one that prepares and returns a preview and one that executes it. What each step shows becomes the fields a tool must return. Each what-if becomes an error in a tool's contract.

## Drafting the file with an AI coding agent

`skill/agent-scenarios/SKILL.md` is a skill for Claude Code that drafts the data file in conversation with you: it reads the tool descriptions of an MCP server (or starts from your description of an agent to build), groups tools into actions, proposes levels, writes the use cases and what-ifs, runs the review, and only then shows you the page.

```bash
npm install -g agent-scenarios
ln -s "$(npm root -g)/agent-scenarios/skill/agent-scenarios" ~/.claude/skills/agent-scenarios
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
