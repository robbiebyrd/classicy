---
id: 0022-28j
title: 'Human-readable guides: describe each feature before its code'
type: dsgn
status: complete
priority: "3"
effort: L
created: "2026-12-13T16:57:05.704Z"
updated: "2026-12-13T19:03:19.279Z"
completed: "2026-12-13T19:03:19.279Z"
tags:
  - docs
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
  specs:
    - docs/superpowers/specs/2026-12-13-human-readable-guides-design.md
---

# Human-readable guides: describe each feature before its code

## Summary

**Goal:** A person who has never used Classicy can open any section of a guide, learn what the feature is and why an app would use it, then how to write it, then what to watch for.

**Problem:** The human-facing guides are accurate but hard to read. No section of `docs/BUILDING-APPS.md` describes the feature it is about: each goes straight to a code sample and then to its traps. Pointers such as "AGENT-REFERENCE §4.1" are not links and do not say what is there, terms are never explained, and long paragraphs stack parentheses. Framework features are described as Mac OS's although Classicy draws several desktops.

**Approach:** Rewrite in place. Every section keeps its heading, facts, tables and code samples; each gains a description of its feature, is put in one fixed order, and has its prose rewritten under ten wording rules. Two tests keep the mechanical parts from regressing, and one line in `AGENTS.md` records the package-neutral rule.

---

# Part 1 — Design

## Current State

Counted on `origin/main` (8ff2a3c95) for the nine files in scope:

| File | Lines | Sections that open on a code block or table | Paragraphs over 80 words | Sentences over 45 words |
|---|---|---|---|---|
| `docs/BUILDING-APPS.md` | 1,780 | 16 | 21 | 14 |
| `packages/appearance/windows98/README.md` | 530 | 0 | 8 | 12 |
| `docs/HOSTING.md` | 435 | 0 | 6 | 1 |
| `packages/appearance/system7/README.md` | 242 | 0 | 5 | 5 |
| `packages/create-classicy/README.md` | 236 | 3 | 1 | 1 |
| `packages/appearance/platinum/README.md` | 203 | 0 | 3 | 4 |
| `README.md` | 175 | 2 | 2 | 1 |
| `docs/APPEARANCE-PACKAGES.md` | 131 | 0 | 3 | 4 |
| `docs/UPGRADING.md` | 57 | 1 | 0 | 0 |

The counts miss the main problem. `BUILDING-APPS.md` §13, "Balloon help", is short and trips no count, yet it opens "Wrap any element:" and never says what balloon help is, who turns it on, or what the person at the desktop sees. §9 opens "Menu items are plain data, not components"; §10, "Register icons once, at module scope"; §14, "Route sound through the dispatcher, not a raw `Audio` element". Each is a rule for a reader who already knows the feature.

`src/Appearance/ClassicyDocsStructure.repo.test.ts` already checks every `§N, "Name"` citation against the reference, every relative link and anchor, and the package READMEs' heading template. `docs/BUILDING-APPS.md`, `docs/HOSTING.md`, `docs/UPGRADING.md` and `docs/reference/` ship in the npm package; `docs/APPEARANCE-PACKAGES.md` does not, and the package READMEs are read on npm.

## Decisions

- **Rewrite in place: nothing moves between files.** — The owner chose it over slimming the guide. Every fact, code sample, table row and heading stays in its file and section, so anchors, citations and the reference agents rely on are untouched. `BUILDING-APPS.md` gets longer.
- **Describing the feature is the main job; wording is the second.** — The owner's reading: no section describes its feature. A section that explains what the feature is and why an app wants it helps more than the same code with shorter sentences.
- **One fixed order for every section that documents a feature.** — What it is, when you use it, the smallest example, what each part is for, the options, what to watch for. Traps come last because a rule means little before the reader knows the feature.
- **Package-neutral wording.** — Classicy draws several desktops and more may come (the owner names IRIX, Solaris and NeXTSTEP). A feature is described by what it does under Classicy's own name; a package's term for it is an example; an operating system or package is named as the owner of a control or behavior only when it is exclusive to that package.
- **Every new descriptive sentence is checked against the source before it is written.** — The descriptions say what features do. An untrue one is worse than a missing one.
- **Where a guide and the reference disagree, the guide is corrected to what the source does.** — A rewrite that carried a known error forward would be wrong on purpose. Each correction is listed in the pull request's description. Known: §13 says `delay` defaults to 600; the package's `layout.balloonHelp.delayMs` comes first.
- **A named citation keeps its checked form as link text; a bare pointer becomes a plain link with no `§`.** — `[AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md)` still matches the citation test's pattern, so both the citation check and the link check read it. Writing no new named citation leaves `AGENT-REFERENCE.md`'s Named parts table alone.
- **Two mechanical checks become tests; length does not.** — "No heading directly followed by a code fence or table" and "every `§` citation of the reference is inside a link" are exact. A tested sentence-length limit would be met by awkward splits.
- **The package-neutral rule goes into `AGENTS.md`'s Hard rules as one line.** — It cannot be tested, so it is written where every later author reads it. This is the only agent-facing file that changes.
- **One pull request; `BUILDING-APPS.md` in several commits by section group, every other file in one commit.** — The owner reviews file by file, and a 1,780-line file reviewed in one commit is too much to read at once.

### Rejected alternatives

- **Rewrite and slim the guide: move exhaustive tables and edge cases into `docs/reference/`.** — It moves facts between files and changes the reference agents rely on. The owner chose to rewrite in place.
- **A glossary of terms.** — A reader lands on a section from the contents; a clause where the term is used serves them without a second page.
- **Testing sentence and paragraph length.** — A limit a test enforces is met by splitting sentences badly.

## Design

### The shape of a section

Every section and subsection that documents a feature is put in this order. Its content today is kept and rearranged inside it; what is missing (usually the first two parts) is written.

1. **What it is.** Two to five sentences in the desktop's terms: what the person using the desktop sees and does.
2. **When you use it.** What an app gets from it, and what to use instead when it is the wrong tool.
3. **The smallest example**, introduced by a sentence that says what it does.
4. **What each part is for.** A line for each prop, argument or returned value a newcomer could not guess.
5. **The options:** the table or list of everything else, each cell one line.
6. **What to watch for.** The traps and rules, last, each with its reason.

A short subsection may fold parts 1 and 2 into one paragraph, and has no part 5 when there are no further options. A section that only introduces its subsections (§11, "Files"; §12, "Dialogs and alerts") gets parts 1 and 2 for the group. The two reference sections, §4 and §5, keep their tables in place and gain parts 1 and 2 above them.

The shape applies in full to `BUILDING-APPS.md`. In the other files it applies wherever a section documents a feature the reader writes code for; a README's "License" or "Developing" needs none of it.

### The wording rules

1. **Every section opens with prose.** No heading is followed directly by a code block or a table.
2. **What the reader does or sees comes first.** Store paths, dispatch order and reducer names follow, introduced as detail. Nothing is removed.
3. **One idea per sentence.** A sentence over about 35 words is split; a paragraph over about 80 words is split or becomes a list. Targets for judgment, not tested limits.
4. **At most one parenthesis per sentence.** A parenthesis that carries a fact becomes its own sentence.
5. **A term is explained where it first appears in each file,** in a clause or a sentence. In `BUILDING-APPS.md`, a term explained in an earlier numbered section gets a clause again, or a link back, the first time a later numbered section depends on it.
6. **Every pointer is a link that says what is there.** A named citation keeps its checked form as the link's text; a bare pointer becomes a plain link with descriptive text and no `§`. Each link keeps the form its file uses today: relative where the target ships beside the file, a GitHub URL where it does not.
7. **A table cell says what the thing does, in one line.** Exceptions and long caveats move to notes directly under the table, each led by the prop's name. The row and its first cell stay.
8. **Plain voice.** "You", active verbs, present tense, American English. Rewritten sentences use commas, colons and periods, not em dashes; a table's dash for "no default" stays.
9. **Every code sample is introduced and explained.** The sentence before a sample says what it does; after it, each part a newcomer could not guess gets a line.
10. **Package-neutral wording.** See the next component.

### Package-neutral wording

A guide never describes a framework feature as Mac OS's.

- A feature is described by what it does, under Classicy's own name for it (the component's or prop's name).
- What a package calls it is given as an example, worded so another package could join the list: "Platinum and System 7 draw it as Mac OS's Balloon Help; Windows 98 draws it as a ToolTip."
- An operating system or a package is named as the owner of a control or behavior only when it is exclusive to that package (`taskbarButton`: Windows 98's taskbar only).
- Before a sentence keeps or gains an operating system's name, the author checks in the source whether the behavior is the framework's or a package's. "Mac OS 8 style" on a framework-wide behavior is rewritten as the plain behavior.
- A bundled app is called by its own name (Finder, SimpleText), with the note, where it matters, that a package may show another.

Worked example, the opening of §13:

> Balloon help is Classicy's on-screen help: a short description that appears when the pointer rests on a control. The active Appearance Package decides how it looks. Platinum and System 7 draw it as Mac OS's Balloon Help, a balloon pointing at the control; Windows 98 draws it as a ToolTip at the pointer. The person using the desktop turns it on and off from the Help menu.
>
> You write the words once, and every package shows them its own way.

### What must not change

Checked against `origin/main`, per file, by a script written for the review and not committed.

- **Code blocks.** Every fenced block is still in its section, byte-identical. Blocks may change order inside a section.
- **Headings.** The same text, level and order, so every anchor holds and the package READMEs keep their tested template.
- **Table rows.** Every table keeps its rows and each row's first cell.
- **Identifiers.** Every inline code span in the file today is still in it.
- **Links.** Every link target in the file today is still linked.

Code blocks, headings and table rows allow no difference. An identifier or a link target may differ only where a rule requires it (rule 6 retargets a link from the index to the reference file it meant), and each such difference is listed, with its reason, in the pull request's description.

Checked by reading: every number, default and caveat survives.

### Keeping it that way

Two checks join `src/Appearance/ClassicyDocsStructure.repo.test.ts`, over the nine files in scope:

1. No heading is followed directly by a code fence or a table.
2. Every `§` citation of the reference in these files is inside a Markdown link.

One line joins `AGENTS.md`'s Hard rules, beside "American English": docs name an operating system or a package for a control or behavior only when it is exclusive to that package; elsewhere they describe the feature and give a package's name for it as an example.

### Section titles in Building a Classicy App (owner, 2026-12-13)

The owner changed six headings after reading the rewritten guide, which overrides "headings keep their text" for these and no others:

- `## 4. ClassicyApp reference` becomes `## 4. Apps`.
- `## 5. ClassicyWindow reference` becomes `## 5. Windows`.
- `## 6. State: the store, selectors, dispatch` becomes `## 6. App State`.
- `## 7. Manifests: registerApp` becomes `## 7. Register an App`.
- `## 16. Extensions, global shortcuts and Control Strip modules` becomes three sections: `## 16. Extensions`, `## 17. Global shortcuts` and `## 18. Control Strip modules`. Persistence, Testing and the checklist become sections 19, 20 and 21.

Every link to an old anchor, in this file and in every other tracked file, moves to the new one, and every citation of a renumbered section takes its new number. The link guard proves none is left broken. Each changed heading is listed in the pull request.

### Storybook (owner, 2026-12-13)

The owner asked for the same treatment of Storybook's stories and docs. Storybook is where a person meets each component, so it has the same reader as the guides. What that reader finds today, counted on the branch:

- 91 story files hold 564 stories. 71 stories have no description. 60 descriptions use an em dash, 50 name Mac OS or its guidelines, and 10 run past 80 words.
- Each component's Docs page opens with a description. On 66 pages that is the component's source comment, written for maintainers: a median of 154 words of measurements and internals, and up to 549. On 20 pages there is none.
- `storybook/Welcome.mdx` describes Classicy as a Mac OS 8 framework, links the old npm package, installs no Appearance Package and says an app gets an Apple-menu entry.

The same shape and rules apply, fitted to Storybook's three kinds of text:

1. **The Docs page description.** Each story file gains a JSDoc comment above its meta: what the component is in the desktop's terms, when you use it, and how the packages draw it where they differ. Two to five sentences. Storybook shows a comment above the meta in place of the component's source comment (its order is the `docs.description.component` parameter, then the comment above the meta, then the component's own), and recommends the comment over the parameter. The source comment stays where it is, for maintainers, so nothing is lost.
2. **The story description.** The comment above each story says what the story shows and why you would look at it, in one to three sentences, starting with what the person sees. Every story has one.
3. **The Welcome page and `storybook/README.md`.** The shape and all ten rules, as for a guide. Welcome is corrected against the source.

Package-neutral wording applies as everywhere. A story under **Appearance/System 7** or **Appearance/Windows 98** is that package's own, so naming its operating system there is right. A citation of a source (HIGOS8 p.23) stays; the sentence around it must not say a behavior every package has is Mac OS's.

What must not change in a story file: every line that is not a comment. Story names, args, render functions, play functions and imports are untouched; `pnpm storybook:typecheck` and lint prove the files still compile.

Kept so by three checks, each seen to fail first, in `src/Appearance/ClassicyDocsStructure.repo.test.ts`:

- every story file's meta has a component description;
- every exported story has a description;
- no component or story description contains an em dash.

### The evidence files of pull requests 408 and 409 (owner, 2026-12-13)

Pull requests 408 (System 7) and 409 (Platinum) add each package's `EVIDENCE.md` and rewrite its index of reference captures. They were written before these rules. They get the same treatment, on their own branches:

- Each file opens by saying what it is and who reads it. Each section opens with a sentence or two of prose, the sections that hold only a table included.
- A short name the file coins ("README", "HA", "AR", "MWD n") is replaced by a link, or explained where it first appears.
- A pointer is a link to a file or a heading, never a file name with line numbers.
- Sentences follow the wording rules: one idea each, at most one parenthesis, no em dash, American English.
- These are a package's own documents, so naming its operating system is right.

What must not change there: the cells the evidence tests read (Element, Theme, Value, Status and Pinned, and the summary table), and the capture indexes' rows, which key each file by name. The Source column is free text, so its pointers follow rule 6: Platinum's rows cited files by line number, most of them stale since the documentation restructure, and those became named citations (owner's request applied 2026-12-13; ruling ledgered).

### Edge Cases

- **A pointer inside a code span** (`BUILDING-APPS.md` line 730 cites the 4.0 release notes inside backticks): the code span stays, and the sentence around it gains the link.
- **A file's only link to the reference index** (`HOSTING.md` line 6, `APPEARANCE-PACKAGES.md` line 128): retargeting it to the reference file it means drops the index link. That is an allowed difference, listed in the pull request.
- **A term one desktop owns** (proxy icon, placard, grow box, windowshade; taskbar, status area): explained, and said to belong to that desktop.
- **A behavior described as "Mac OS 8 style"**: checked in the source. Framework-wide: the plain behavior. One package's: that package is named.
- **A package README's fixed headings** (What it ships, Exports, Strict CSP, Beside other packages, Design notes, References and asset sources, Developing, License): unchanged; a test pins them.
- **Tests that read these files** (each package's exports and manifest tests read its README): the whole suite runs, not the docs test alone.

## Testing

- The two new checks are pure functions tested on inline fixtures first (a bare heading is reported, a heading followed by prose is not; an unlinked citation is reported, a linked one is not), then run over each file as it is rewritten: each is seen to fail on today's text and pass after.
- `pnpm test`, `pnpm lint` and `pnpm exec tsc --noEmit -p .` pass.
- The preservation script reports no difference in code blocks, headings or table rows for any file, and only listed differences in identifiers and link targets.
- One fresh reviewer reads the whole branch for lost facts, untrue new sentences and Mac-only wording.

## Scope

**In scope:**

- `docs/BUILDING-APPS.md`: the shape and all ten rules, every section
- `docs/HOSTING.md`, `docs/APPEARANCE-PACKAGES.md`, `README.md`: the rules, and the shape where a section documents a feature
- `packages/appearance/platinum/README.md`, `packages/appearance/system7/README.md`, `packages/appearance/windows98/README.md`, `packages/create-classicy/README.md`: the same
- `docs/UPGRADING.md`: the two mechanical fixes only
- Two checks in `src/Appearance/ClassicyDocsStructure.repo.test.ts`
- One line in `AGENTS.md`'s Hard rules
- `docs/BUILDING-APPS.md`'s six headings the owner changed, with every link and citation that names them (added 2026-12-13)
- Storybook: `storybook/Welcome.mdx`, `storybook/README.md`, and the description of every Docs page and every story in the 91 story files, with three checks (added 2026-12-13)

**Out of scope:**

- Moving content between files, or shortening `BUILDING-APPS.md` — the owner chose to rewrite in place
- `CLAUDE.md`, `docs/AGENT-REFERENCE.md`, `docs/reference/`, `docs/architecture/` — agent-facing; they stay as they are
- The release notes and the 3.0 migration guides in `docs/upgrading/` — records of past releases
- `bin/README.md`, `storybook/README.md`, `src/README.md`, the asset inventories — contributor references
- Documenting API that is not documented today — explaining a documented feature is the job; a new prop, function or option is not
