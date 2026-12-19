# A method for presenting an agent through scenarios

This is a methodology in the sense that Scrum or Lean are: principles, roles, artifacts and meetings. You can apply it with a sheet of paper and a meeting. It needs no tooling. The `agent-scenarios` package is an optional helper that checks the data and renders part of it as a page (see §4).

The examples throughout come from one invented agent: an assistant inside a wallet app that checks the balance, finds a contact, saves a new contact and sends money to a saved contact. Now and then it is asked for what it never does: get back money already sent, send to an account that is not a saved contact, or decide the amount on its own. The same example, as a data file, is `examples/wallet.json`.

## 1. What it is for

To show an agent to someone before building it, so they understand all of it. It works just as well on an agent that already exists.

With screens, a wireframe, a mock and a prototype were enough: each one showed a layer and people gave their opinion on what they saw. An agent has no fixed screens to show. It decides which steps to take, takes time, asks, makes mistakes and acts on someone's behalf. What has to be shown is how it behaves, and behavior is shown through situations.

The sentence that sums up the method: "I'm here to present this agent, I'll show you every scenario, and the definition comes out of this."

## 2. Principles

1. **Show behavior.** The question at every moment is what the agent does, and only then what it looks like.
2. **Always a concrete situation.** A named person, a real request, a real piece of data. "Maya needs to send Sam $120 for dinner" is understood. "The user manages transfers" gets a nod without being understood.
3. **Every step shows who decides.** Whether the agent acts on its own, notifies or asks first is what matters most to the person delegating, and it is shown step by step.
4. **First what goes well, then what goes differently.** Scenarios are happy paths. Doubt, failure and refusal are shown together at the end, in a "what if…?" table. Mixed in with the scenarios, they hide what the agent does.
5. **Words before design.** A written scenario is enough to have the conversation. Visual design comes once the behavior is agreed.
6. **What was never shown was never agreed.** The set of scenarios is the definition of the agent.

## 3. Roles

| Role | Who it is | What they do in the method |
|---|---|---|
| **Presenter** | Whoever designs or builds the agent | Prepares the artifacts and runs the presentation |
| **Delegator** | The person whose work the agent will take on | Describes how the task is done today and recognizes whether the scenarios are real |
| **Decider** | Whoever answers for the outcome | Sets what the agent may do on its own |

One person can hold two roles. The delegator has to be in the room: without that person the scenarios come out invented.

## 4. Artifacts

Five. Three are written before the presentation. Two come out of the scenarios.

| Artifact | What it answers | Where it comes from |
|---|---|---|
| The brief | What is being delegated | Written |
| The action map | What it can do and who decides | Written |
| The scenarios | How it behaves | Written |
| The conduct | What it always does, whatever the action | Comes out of the scenarios |
| The screen | Which pieces the interface needs | Comes out of the scenarios |

**What the tool renders.** The `agent-scenarios` page has five sections: Home, Tools (the action list with its levels), Use cases (the scenarios), Queries (the one-turn queries) and What if…?. The brief, the conduct and the screen belong to the method and stay outside the page: keep them in your own notes.

### 4.1 The brief

What is delegated to the agent.

- Who delegates, and in what situation.
- The task, in one sentence.
- How you know it went well.
- What is left out.
- The worst that can happen if it gets it wrong.

### 4.2 The action map

Everything the agent can do, one row per action, with who decides on each one.

An action is something the delegator recognizes ("send money to a contact", "see how much I have"). The tools or systems underneath go in a separate column (what each action calls), for whoever builds it. Several tools often sit behind a single action, so the map is usually shorter than the tool list.

| Action | Can it be undone? | Who does it affect? | Level |
|---|---|---|---|
| See how much I have | changes nothing | nobody | `auto` |
| Find who I mean | changes nothing | nobody | `auto` |
| Save a new contact | yes, from the contacts screen | only Maya | `notify` |
| Send money to a contact | no | Maya and whoever receives it | `ask` |
| Get back money already sent | | | `never` (`blocked`): there is no tool to reverse a transfer. Instead it shows the transfer's reference and time, and says a reversal has to be requested from support |
| Send to an account that is not a saved contact | | | `never` (`blocked`): the tool that prepares a transfer only accepts a contact id. Instead it offers to save the contact first and then send |
| Decide the amount or the recipient on its own | | | `never` (`instructed`): the tools would accept any amount. Instead it asks for the piece that is missing |

The four levels:

| Level | What the agent does |
|---|---|
| **`auto`** | Does it and logs it |
| **`notify`** | Does it and tells the person |
| **`ask`** | Shows what it is about to do, in full, and waits for a yes |
| **`never`** | Does not do it, and says what it offers instead |

`ask` means asking permission to act. Asking again for a fact that is missing in order to understand the request sits outside the levels: it is part of any conversation and is shown in the "what if a fact is missing?".

Every `never` row states why, what the agent does instead, and whether it is `blocked` or `instructed` (see §7). "Doesn't get back money already sent: shows the transfer's reference and time, and says a reversal has to be requested from support."

Starting point: anything that cannot be undone, affects a third party or moves money starts at `ask`. Whatever is missing from the map, the agent does not do.

### 4.3 The scenarios

The central artifact. Each scenario (the tool calls it a use case) is a situation told step by step.

> **Send money to a saved contact** · happy path
>
> Maya had dinner with Sam and owes her share. She has $950 available.
>
> | # | Who | What happens | Level | Calls | Shows |
> |---|---|---|---|---|---|
> | 1 | Maya | "Send Sam 120 for dinner." | | | |
> | 2 | Agent | Finds Sam and checks the balance | `auto` | `find_contact`, `get_balance` | Passing status: "Finding Sam and checking your balance" |
> | 3 | Agent | Asks permission to send | `ask` | `prepare_transfer` | Permission card "Send $120 to Sam?" with the whole transfer: who, which account, how much, the fee, what is left, and that it cannot be undone. Send, Cancel |
> | 4 | Maya | Says yes: taps "Send" | | | |
> | 5 | Agent | Sends the money and confirms | | `send_transfer` | Done card "Sent to Sam": the time, the reference and the new balance |
>
> **How Maya knows it worked:** she sees the "Sent to Sam" card with the time and the reference, and her new balance.

Step 5 has no level on purpose: it executes what the yes of step 4 allowed, so the level belongs to step 3, the one that asks.

**Scenarios are happy paths.** One for each important thing the person delegates to the agent, usually three to five. In the wallet example, this single scenario already covers three actions of the map (find who I mean, see how much I have, send money to a contact); a second, shorter one covers saving a new contact, at `notify`.

**"What if…?"** Everything that leaves the happy path goes in a single table, one line per situation, presented after the scenarios:

> | What if…? | What the agent does |
> |---|---|
> | Maya says no | Sends nothing and says so. It does not ask again unless she brings it up |
> | The transfer times out | Says it does not know yet whether the money left, and shows the reference. It checks the status before offering to try again, and trying again never sends twice |

The six kinds of "what if…?":

| Kind | Key | What it shows |
|---|---|---|
| A fact is missing | `missing` | The agent lacks something it needs to go on (there are two Sams, the balance is not enough) |
| The person says no | `no` | It asks permission and is told no, or the proposal gets changed |
| It fails | `fails` | A system does not respond (the transfer times out) |
| Something outside stops it | `stopped` | A hold, a limit or an expiry stops the task (the transfer is held for review, the amount is over the daily limit) |
| Out of scope | `out` | It is asked for something that is `never` in the map |
| The request looks like a mistake | `mistake` | The request is valid but makes no sense for that person (a hundred times the usual amount, a contact they have never paid) |

If a "what if…?" sparks a lot of conversation in the meeting, write it up as a full scenario for the next one.

**One-turn queries.** `auto` actions that change nothing are shown in a table with one line per request, without steps:

> | Maya asks | Action | What shows |
> |---|---|---|
> | "How much do I have?" | See how much I have | The available balance and the time it was read |
> | "Do I have Sam saved?" | Find who I mean | The matches, with full name and the last four digits of the account |

**Is everything covered?**

- Every action the agent can perform (every level except `never`) appears in a scenario or in a one-turn query.
- Every `ask` action has its "what if they say no?".
- There is at least one "what if…?" of each of the six kinds.
- Every `never` action has its "out of scope" "what if…?". What the brief leaves out goes in the map as a `never` row, so it is covered here.

Whatever fails one of these checks is a gap.

### 4.4 The conduct

Writing the scenarios brings out rules that belong to no single action: they always hold. Gather them in a short list.

From the example:

- It never answers with stale data when the system does not respond.
- It never fills in on its own what the person did not say.
- After a failure, it finds out what was already done before retrying.
- When it is stopped, it says what it did, what it did not do and how everything was left.

Each rule names the scenario it came from.

### 4.5 The screen

The "shows" column of the scenarios, gathered into a list, gives every piece the interface needs and the scenarios each piece appears in. It is the starting point for visual design.

From the example: a passing status while it works, a balance with the time it was read, a permission card with Send and Cancel, a done card with the time, the reference and the new balance, a done message for what it did and tells, an "I don't do that" message with what it offers instead.

## 5. Meetings

| Meeting | Who | What happens | What it leaves |
|---|---|---|---|
| **Discovery** | Presenter and delegator | They talk through how the task is done today: what is done, with what, what goes wrong | Material for the brief, the map and the scenarios |
| **Presentation** | All three roles | The brief is read, the map is walked through and the scenarios are told one by one. At the end, the presenter asks which real situation never came up | The scenarios as they stood after the conversation |
| **Follow-up** | All three roles | With the agent running, the real situations nobody had imagined are brought in and added as scenarios | The set of scenarios, up to date |

The presentation is the heart of the method. Each scenario is discussed and changed on the spot if needed. What is written down at the end is the definition of the agent.

The follow-up repeats for as long as the agent is in use. Scenarios are maintained the way a backlog is maintained.

## 6. Rules

1. No scenario is presented without a concrete person, request and piece of data.
2. Every agent step that performs an action states its level. The step that executes after a yes states none: its level is the `ask` of the step that asked.
3. Every presentation ends with its "what if…?" table.
4. If an action that is missing from the map comes up in the presentation, it is added to the map before going on.
5. What is in the scenarios gets built. Everything else is discussed first.
6. The finished agent is checked against the same scenarios that were presented.
7. Every `never` action says why, what the agent does instead, and whether it is `blocked` or `instructed`.
8. The conduct and the screen are derived from the scenarios, after writing them.
9. Every scenario closes with how the person knows it worked.
10. No agent step is left without something it shows.

## 7. Design review

Before the presentation, the presenter runs the scenarios through the principles of Don Norman's *The Design of Everyday Things*. Each principle has its version for an agent, a question and a place in the method where whatever fails gets fixed.

| Principle | In an agent | Review question | Where it gets fixed |
|---|---|---|---|
| **Discoverability** | The person finds out what they can ask for without anyone explaining it | How do they know, the first time, what the agent does and what it leaves alone? | The screen: the opening |
| **Conceptual model** | A simple idea of how it works. Here, the four levels | Can they predict, before asking, whether the agent will act on its own or ask first? | The action map |
| **Signifiers** | Visible signals of what is going on | Can you tell at a glance what it has already done from what it is proposing? | The screen |
| **Mapping** | A clear relationship between what the person touches and what happens | Does each yes correspond to exactly one thing, described in full? | The `ask` step of each scenario |
| **Feedback** | An immediate response to every step | Is there any agent step where nothing shows? | The "shows" column |
| **Constraints** | What must stay undone is prevented by the design | Is this limit blocked, or does it depend on the agent behaving well? | The `never` rows of the map |
| **Design for error** | Errors are expected: they are stopped beforehand or undone afterwards | What happens if the request has a typo? Can it be undone? | The "what if…?" table and the "can it be undone?" column |

**The two gulfs.** Norman describes the gulf of execution (how do I tell the system what I want) and the gulf of evaluation (how do I know whether it did what I wanted). Someone who delegates to an agent hands over the plan and the execution, and keeps the goal and the final comparison. That is why every scenario closes with a fixed line, **"how the person knows it worked"**, which says what they see in order to check. A scenario without that line leaves the gulf of evaluation open.

**Blocked or instructed.** Norman's constraints are stronger when the object imposes them than when they depend on the memory of whoever uses it. The same holds for an agent: a `never` is **`blocked`** when no tool can do it (there is no such tool, or the tool does not accept that input), and **`instructed`** when a tool would do it and the agent was only told to leave it alone. Every `never` row says which of the two it is. The instructed ones are the ones to test most carefully in the finished agent.

`ask` is a forcing function in Norman's sense: the operation cannot go out without the yes.

**What the review found in the first draft of the wallet example** (an illustration of the kind of findings to expect; `examples/wallet.json` already includes the changes):

| Principle | Finding | What changes |
|---|---|---|
| Discoverability | No scenario shows how Maya finds out what she can ask for | Add the opening to the screen: what it does and what it leaves alone |
| Feedback | Two agent steps had nothing in "shows" (checking the contacts and saving the contact) | A passing status for the first and, for the second, a done message with the name and the last four digits as saved |
| Mapping | The permission card said "Send $120 to Sam?" and nothing else | The card shows the whole transfer: full name, account ending, amount, fee, what is left, and that it cannot be undone |
| Constraints | "Get back money already sent" is `blocked`: there is no tool. "Send to an account that is not a saved contact" was `instructed` while `prepare_transfer` took an account number. "Decide the amount or the recipient on its own" is `instructed`: the tools would accept any amount | `prepare_transfer` now only accepts a contact id, which makes the second one `blocked`. The third stays `instructed`: mark it in the map and test it in the finished agent |
| Design for error | Nothing covered a request that looks like a slip, such as "Send Sam 12000" when earlier payments to Sam were around 120 | Add the "what if it looks like a mistake?" |
| Conceptual model, signifiers | No findings: the levels show on every step and the card asking for permission stands apart from the rest | |

## 8. Where it comes from

The pieces have published precedents.

| Piece | Precedent |
|---|---|
| The brief | Agent design canvases |
| The action map and the levels | Autonomy maps and published frameworks of autonomy levels for AI agents |
| The scenarios | Conversation design: happy path and unhappy paths |
| The design review | Don Norman, *The Design of Everyday Things* (revised edition, 2013) |

What is specific to this method is the whole: scenarios as the way to show an agent, the "what if…?" table, the rule for checking that everything is covered, the conduct and the screen derived from them, and the three meetings.
