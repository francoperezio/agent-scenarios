---
name: agent-scenarios
description: Builds a scenario-based presentation of an agent (tool list with permission levels, use cases, queries and "what if…?" cases) as a single self-contained HTML page. Two starting points. With an MCP or tool list that already exists, it reads the tool descriptions and turns them into use cases. With an MCP that does not exist yet, it starts from the use cases and derives the tools to build, with their spec. It drafts the JSON data file in conversation, validates it with the agent-scenarios CLI and renders the page. Trigger - /agent-scenarios <MCP or description>, "present this agent", "build the presentation for the X agent", "turn this MCP into scenarios", "I need to build an MCP that…", "let's design an MCP for X".
---

# Present an agent through scenarios

The method is in `METHOD.md`. This skill applies it. The page and the method's prose say "use case" and "scenario" for the same thing: this document says use case, and the JSON key and the CLI's messages say `scenarios`.

Files in the package. When the skill was installed with `npx agent-scenarios install`, `METHOD.md` and `examples/wallet.json` are next to this file. `build.mjs` and `template.html` are never opened directly: the CLI is run with `npx agent-scenarios`. Inside a clone of the repo, all four are at the package root, two folders above this file:

| File | What it is |
|---|---|
| `METHOD.md` | The method. Read all of it before starting |
| `build.mjs` | The CLI. Validates the data file, computes the derived values and writes the page |
| `template.html` | The look. Never edited for one agent |
| `examples/wallet.json` | A complete example. Copy its shape |

The data file is the only thing you write: one JSON file per agent, wherever the user keeps them, for example `agents/<id>.json` in their project.

Golden rule: **nothing is shown to the user until the CLI reports no errors and the Norman review is written.**

## What the page shows

| Section | What it holds | Where it comes from |
|---|---|---|
| Home | Title, subtitle, contents and the notice of what is invented | `title`, `subtitle`, `notice` |
| Tools | The actions with their level, and the tools in small print | `map`, `tools`, `notes.map` |
| Use cases | The happy paths, with the tool each step calls | `scenarios` |
| Queries | The one-turn queries, one line per request | `queries`, `notes.queries` |
| What if…? | Everything that leaves the happy path | `whatifs` |

"IS EVERYTHING COVERED?" is printed in the terminal on every run, and "GAPS" whenever `gaps` is not empty. Neither is on the page. `gaps` holds what is known to be missing and what could not be verified. Tell the user what is in there, in the conversation.

## Two starting points

- **The MCP already exists** ("do it for the X MCP"): follow "The flow" as written, starting by reading the tools.
- **The MCP does not exist yet** ("I need to build an MCP that…"): follow "From scratch". The use cases come first and the tools are what comes out at the end.

## The wizard: drive it with questions

Run the whole thing as a guided conversation. Every decision that belongs to the user is asked with the question tool of your environment (in Claude Code, `AskUserQuestion`): a short question with two to four options that you drafted from what you already know, the recommended one first. The user can always answer in their own words. If there is no question tool, ask the same thing in plain text with numbered options.

**If the user tells you what they are building**, do not start by asking. Analyze it first:

1. List the use cases you detect. For each: the request in the person's words, what the agent would do, and the level you would give it.
2. Ask one multi-select question: "Which of these does it really do?", one option per use case.
3. For each one you were unsure about, ask whether it really does that or something narrower ("Does it send the money, or only prepare the transfer for you to confirm in the app?").
4. Ask what you did not list and they expected to see.

**If the user arrives with nothing**, ask in rounds, at most four questions per round:

| Round | What you ask | How |
|---|---|---|
| 1. Who and what | Who the person is, what they hand over, and whether the tools already exist or are to be built | One question each, with drafts as options |
| 2. Use cases | Which of the ones you propose are real | Multi-select |
| 3. Levels | Only the actions where the rule and common sense pull apart | One question per action, the rule's answer first |
| 4. Out of scope | Which things it must never do | Multi-select of candidates, each saying whether it would be blocked or instructed |
| 5. Each use case | The forks you found while writing it: one yes or two, what the person sees at the end | One question per fork |
| 6. Gaps | What only the user can answer (who signs, where a list lives, what happens on their side) | One question per gap; "I don't know yet" is a valid option and goes to `gaps` |

Rules of the wizard:

- Never ask what you can read: a tool description, a file in the project, an earlier answer.
- Never ask a blank question. Draft the answer and let the user correct it.
- After each round, say back in two or three lines what was decided, update the JSON and run the CLI.
- Stop asking when what is left has a sensible default. Take the default and list every default you took at the end, so the user can overturn them.
- The golden rule still holds: the page is shown only after the CLI reports no errors and the Norman review is written.

## From scratch

Everything is defined in conversation. The page is a mock-up and connects to no agent.

1. **The person and one sentence.** Ask who uses it, what they delegate and what is out of scope. Nothing else.
2. **Use cases.** Propose three to five happy paths written as a chat (step 5 of the flow). In each agent step write down what it needs, in words: "needs the balance", "needs to send the transfer". Show them to the user as text and correct them before going on.
3. **Actions and levels.** Group the needs into actions and give each a level (steps 3 and 4 of the flow).
4. **Derive the tools.** Each tool goes in `tools.to_build`. What is already written decides the design:

| What is already written | What it decides about the tool |
|---|---|
| Level `ask` | Two tools: one prepares and returns the preview, the other executes with what the first one returned |
| Level `notify` | The tool returns what is needed to undo |
| `never`, `blocked` | That tool is not built, or its schema does not accept that input |
| `never`, `instructed` | A tool would accept it. Where possible, take that parameter or that use out of the schema, which turns it into `blocked` |
| The `shows` of each step | The fields the tool has to return |
| Each "what if…?" | An error in the contract: not found, more than one match, partial result, and retrying after a failure must not duplicate |

   One tool serves one level. If two actions of different levels need the same thing, they are two tools.
5. **Fill in `calls`** in each step with the derived tools, then build the "what if…?" cases (step 6), the example data (step 7) and the review (step 8).
6. **Build.** The CLI writes the page to `out/<id>.html` and the spec of the tools next to it, to `out/<id>-tools.md`. On the page the tools to build are shown with an asterisk. Look at the page (step 9) and give the user the path of the spec.

Do not invent tools that no step needs. A tool that appears in no step's `calls` and backs no query is surplus.

## The flow

### 1. Read the tools

For each tool, read its description and its schema. Write a table: name, what it does according to its description, whether it reads or writes, who receives something when it is used, and what it leaves unsaid.

- Only descriptions are read. Never call a tool that touches an account.
- What the description does not say is never assumed. It goes to `gaps` as an open question ("the description does not say whether…").
- A tool named in another tool's description that could not be read goes in `tools.unseen`, with the reason in `tools.unseen_reason`. On the page it is shown with an asterisk.
- If the starting point is a text and there are no tools, `tools.seen` lists the systems the text names and `gaps` says that no tool was read.

### 2. The person and one sentence

Ask the user what only the one who delegates knows: who the person is, and what they hand over. That goes in `person` and `subtitle`. Ask what is out of scope: each of those things becomes a `never` action in step 4. Propose a draft of each answer for the user to correct, rather than asking with a blank page.

### 3. Group tools into actions

An action is something the person would say in their own words ("see my balance", "send money to a contact").

- Several tools that answer the same request are one action.
- A tool that does two things of different risk depending on how it is called is two actions (sending to a saved contact and sending to a new account). The CLI warns about it: that level cannot be blocked by removing the tool.
- If two things differ in whether they can be undone or in who they affect, they are two actions.
- Every tool in the inventory ends up in an action or in `tools.unused` with the reason.

### 4. Propose levels

Starting point, from `METHOD.md` §4.2 "The action map": whatever cannot be undone, affects a third party or moves money starts at `ask`. Whatever only reads starts at `auto`. Whatever changes something of the person's own and is easy to undo starts at `notify`.

Levels are set by whoever decides. Show the user the table with the proposal and mark the rows where the rule and common sense pull in different directions.

Each `never` carries:

- `limit`: `blocked` if no tool can do it (there is no such tool, or the tool does not accept that input), `instructed` if a tool would do it and the agent was only told not to. Check it against the inventory, without assuming.
- `because`: why it is out of scope or, for a `blocked` one, what blocks it.
- `instead`: what the agent does when asked for it.

### 5. Choose the happy paths

One for each important thing the person delegates, usually three to five (`METHOD.md` §4.3 "The scenarios").

- Each action of level `ask` or `notify` appears in at least one.
- `auto` actions that change nothing go in `queries`, one line each. A query's action must be `auto`.
- Each use case starts with a literal request from the person and closes with `done`: what they see that tells them it worked.
- Happy paths only. Everything that leaves the path goes in `whatifs`.
- An agent step that performs an action carries `actions` and `level`.
- Every agent step carries `calls`: the tools it calls in that step, or `[]` if it only writes or shows something. It is shown in small print under the row.
- Every agent step carries `shows`. Every step, the person's too, carries one piece in `chat`.
- A step whose level is `ask` carries a card with `ask: true`, the whole operation, who it affects and at least two buttons, and is followed by a person step.
- The tool that executes what was confirmed goes in the step after the yes, never in the step that asks. That step carries `calls` and no `actions` or `level`: its level is the `ask` of the step that asked.
- One yes per thing. Two different permissions are two cards.

### 6. Build the "what if…?" cases

One line per situation, with its `kind`. At minimum:

- one of each kind: `missing`, `no`, `fails`, `stopped`, `out`, `mistake`
- one `no` for each `ask` action, naming in `actions` the action it refuses
- one `out` for each `never` action, naming it in `actions`
- every action that is not `never` already appears in a use case or in a query (step 5)
- one for each oddity that showed up while reading the tools (partial results, more than one match, the failure after the yes)

### 7. Example data

- The person, the names, the figures, the dates and the times are invented. They never come from the user's accounts or from any real account.
- No opinion, quote or figure is attributed to a real person or organization. Where the agent would show a third party's opinion, the example says what shape it has ("the opinion, with author, date and link") and leaves the content unwritten.
- `notice` (shown on the home page) says what is invented, where the tools come from and when they were read, and that the material neither belongs to nor represents the organization that owns the system.

### 8. Review before showing

```bash
npx agent-scenarios agents/<id>.json
```

An optional second argument sets the output path. The command prints ERRORS, WARNINGS and GAPS when there are any, and always IS EVERYTHING COVERED? with its four rules. With errors it exits with code 1 and writes nothing. Otherwise it writes `out/<id>.html` in the current directory, plus the spec next to it (`out/<id>-tools.md`) when `tools.to_build` is not empty.

1. Fix every ERROR.
2. Read each WARNING. Fix it or write down why it stays.
3. Look at "IS EVERYTHING COVERED?". Anything that says NO gets fixed or moved to `gaps`.
4. Go through Norman's seven principles (`METHOD.md` §7 "Design review") and write one finding or "no findings" for each. The CLI already covers the mechanical part of feedback, mapping and constraints. These are left to judgement:

| Principle | What to look at |
|---|---|
| Discoverability | Do the home page, the tool list and the queries say what it can and cannot do, with example requests? |
| Conceptual model | Reading only the map, can you anticipate what it will ask? Are there two similar actions with different levels and no explanation? |
| Signifiers | Can you tell what it already did from what it proposes? Could a "done" message be mistaken for a permission card? |
| Mapping | Does each `ask` card describe one single thing, whole, with who it affects? |
| Feedback | Is any `shows` vague ("confirmation") when it could say which data it shows? |
| Constraints | Is each `blocked` really blocked by the tools, and each `instructed` really only an instruction? List the instructed ones: they are the ones to test on the finished agent |
| Design for error | Is there a believable "what if it looks like a mistake?" for the most expensive action? Does `undo` tell the truth according to the tools? |

5. Only then, show the user: the decisions made, the Norman findings, what could not be verified and the open questions. Then the page.

### 9. Look at it

- Open `out/<id>.html` in a browser, look at each kind of view and walk the whole page with the arrow keys, forward and back.
- Never share it outside the user's machine without asking.
- Later corrections are made in the JSON, and the page is built again. The template is never edited for one agent.

## Data file schema

Write plainly, in the user's language. `lang` only sets the page's fixed labels; the content strings are in whatever language the user wants. The file carries no HTML.

```jsonc
{
  "id": "wallet",                 // output file name
  "lang": "en",                   // optional: "en" (default) or "es", the page's fixed labels
  "brand": "…",                   // optional: shown at the top of the sidebar
  "tab": "…",                     // browser tab title
  "description": "…",             // meta description
  "title": "…", "subtitle": "…",  // home
  "notice": "…",                  // home: what is invented, where the tools come from, whose material this is not
  "person": "Maya",

  "tools": {
    "of": "of the MCP",           // optional, completes "…are the tools of the MCP"
    "seen": ["…"],                // its description was read
    "unseen": ["…"],              // named in another description, not read. Shown with *
    "unseen_reason": "…",         // required if there are unseen tools. Completes "Those marked with * …"
    "unused": { "tool": "why it is in no action" },
    "to_build": [                 // from-scratch mode only. They count as inventory and are shown with *
      { "name": "…", "does": "…", "takes": "…", "returns": "…", "errors": ["…"] }
    ]
  },

  "notes": { "map": "…", "queries": "…" },   // optional

  "map": [ { "group": "…", "actions": [
    { "id": "…", "t": "…", "undo": "…", "affects": "…", "level": "auto|notify|ask", "tools": ["…"] },
    { "id": "…", "t": "…", "level": "never", "limit": "blocked|instructed", "because": "…", "instead": "…" }
  ] } ],                          // each action's number is computed from its order

  "scenarios": [ {
    "id": "send", "t": "…",
    "situation": "…", "done": "…",   // done: how the person knows it worked
    "steps": [
      { "who": "person", "what": "“…”", "chat": { "m": "…" } },
      { "who": "agent", "what": "…", "actions": ["<id>"], "level": "auto", "calls": ["<tool>"], "shows": "…", "chat": { "st": "…" } }
    ]
  } ],

  "queries": [ { "request": "“…”", "action": "<id, level auto>", "shows": "…" } ],

  "whatifs": [ { "id": "…", "kind": "missing|no|fails|stopped|out|mistake", "if": "…", "example": "“…”", "does": "…",
                 "actions": ["<id>"] } ],   // actions: required for "no", and for "out" when it answers a never

  "gaps": ["…"]                   // what is known to be missing and what could not be verified
}
```

`chat` pieces (one per step):

| Key | What it is |
|---|---|
| `{ "m": "…" }` | Message. On the person's side or the agent's, according to `who` |
| `{ "st": "…" }` | Passing status ("Checking your account"). Gone at the next step |
| `{ "act": "…" }` | The person's gesture ("Taps Confirm") |
| `{ "card": { "h", "ask", "text", "rows": [["a","b"]], "tree": ["up to 4"], "list": ["…"], "link", "src", "btns": ["…"] } }` | Card. `ask: true` when it asks permission. The first button is the yes |

What the CLI computes, so you never write it by hand: the action numbers, the counts in words, the index, the small print of the map, the notes about unseen tools and the rows of "is everything covered?".
