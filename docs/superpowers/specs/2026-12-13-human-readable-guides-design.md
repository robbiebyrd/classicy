# Human-readable guides: design

## Intent

The guides a person reads to use Classicy are accurate but hard to read.
They were written fact by fact, and many passages assume the reader has the
codebase or the agent reference open. The owner's example, from
`docs/BUILDING-APPS.md` §5:

> The props an app uses, with their defaults (AGENT-REFERENCE §4.1 lists
> every one, the Windows shell's included):

A person meeting that sentence does not know what `ClassicyWindow` is for,
what "§4.1" is, where it is, or what "the Windows shell's" refers to.

A second example, also the owner's: §13, "Balloon help". It is short and
has no long paragraph, so no count flags it, yet it never says what
Balloon Help is, who turns it on, or what the person at the desktop sees.
It is code joined by half-sentences ("Wrap any element:").

The owner's reading of the whole guide: none of its sections describes
the feature it is about. Each goes straight to a code sample and then to
its traps. §9 opens "Menu items are **plain data**, not components"; §10,
"Register icons **once, at module scope**"; §14, "Route sound through the
dispatcher, not a raw `Audio` element". Each is a rule for someone who
already knows the feature.

So the main job is to give every section the explanation it lacks: what
the feature is, what the person using the desktop sees, and why an app
would use it, before any code. The second job is the wording: shorter
sentences, explained terms, pointers that are links. Nothing is removed:
every fact, code sample and heading stays, in the same file and section.

## Goals

- Every section describes its feature before it shows code: a person who
  has never used Classicy learns what the feature is and why they would
  want it, then how to write it, then what to watch for.
- A person who has never seen the codebase can read any section of a guide
  from its first line and follow it.
- Every pointer to another document is a link that says what is there.
- The improvement holds: a test fails when the two mechanical problems
  (below) come back.

## Non-goals

- Moving content between files, or shortening `BUILDING-APPS.md`. The owner
  chose to rewrite in place (Approaches).
- Changing the agent-facing docs: `CLAUDE.md`, `docs/AGENT-REFERENCE.md`,
  `docs/reference/`, `docs/architecture/`. `AGENTS.md` gains one line
  (Keeping it that way) and is otherwise untouched.
- Changing the release notes, the 3.0 migration guides in `docs/upgrading/`,
  or the contributor references (`bin/README.md`, `storybook/README.md`,
  `src/README.md`, the asset inventories).
- Documenting API that is not documented today. Explaining what an
  already-documented feature does for the person using the desktop is the
  main job (The shape of a section); a new prop, function or option is not.

## Anti-goals

- A fact, default, caveat or identifier that is in a guide today and is not
  in it afterward.
- A new statement about behavior that was not checked against the source.
- Marketing voice, filler, or a friendlier tone that makes a passage longer
  without making it clearer.
- A broken anchor: other files and tests cite these headings by name.

## Scope

Eight files, in this order (largest need first):

| File | Lines | Main problems today |
|---|---|---|
| `docs/BUILDING-APPS.md` | 1,780 | 16 sections open on a code block or table; 21 paragraphs over 80 words; unlinked `§` pointers; internals before the point |
| `packages/appearance/windows98/README.md` | 530 | 8 paragraphs over 80 words, 12 sentences over 45 |
| `docs/HOSTING.md` | 435 | unlinked `§` pointers; 6 long paragraphs |
| `packages/appearance/system7/README.md` | 242 | long paragraphs and sentences |
| `packages/appearance/platinum/README.md` | 203 | long paragraphs and sentences |
| `packages/create-classicy/README.md` | 236 | 3 sections open on a code block or table |
| `docs/APPEARANCE-PACKAGES.md` | 131 | the Windows 98 section is three dense paragraphs |
| `README.md` | 175 | 2 sections open on a code block or table |

`docs/UPGRADING.md` (57 lines) is an index and gets the same two mechanical
fixes only.

## Approaches

1. **Rewrite in place (chosen).** Keep every section, heading, table row
   and code sample in its file and section; add the description each
   section lacks, reorder inside the section, and rewrite the prose.
   Nothing moves between files. `BUILDING-APPS.md` gets longer.
2. **Rewrite and slim the guide.** Also move exhaustive tables and edge
   cases into `docs/reference/`. A shorter guide, but it moves facts between
   files and changes the reference agents rely on. Not chosen.

The owner picked approach 1, then asked that every section describe its
feature before its code, which is the shape below.

## The shape of a section

This is the main change. Every section and subsection that documents a
feature is put in this order. Its content today is kept and rearranged
inside it; what is missing (usually the first two parts) is written.

1. **What it is.** Two to five sentences in the desktop's terms: what the
   person using the desktop sees and does. For Balloon Help: what a balloon
   is, when it appears, how it is turned on and off. For a manifest: what
   the rest of the system needs to know about an app and why it has to be
   told.
2. **When you use it.** What an app gets from it, and what to use instead
   when it is the wrong tool (an alert or a notification; the wrapper or
   the hook).
3. **The smallest example**, introduced by a sentence that says what it
   does.
4. **What each part is for.** A line for each prop, argument or returned
   value a newcomer could not guess.
5. **The options**: the table or list of everything else, each cell one
   line.
6. **What to watch for.** The traps and rules, last, each with its reason.
   Today these come first; a rule means little before the reader knows the
   feature.

A short subsection may fold parts 1 and 2 into one paragraph, and has no
part 5 when there are no further options. A section that is only an index
of its subsections (§11, "Files"; §12, "Dialogs and alerts") gets parts 1
and 2 for the group. The two reference sections, §4 and §5, keep their
tables in place and gain parts 1 and 2 above them.

The shape applies in full to `BUILDING-APPS.md`. In the other files it
applies wherever a section documents a feature the reader writes code
for; a README's "License" or "Developing" needs none of it.

## The rewrite rules

The shape above says what a section holds; these rules say how its
sentences are written. Each has the reason behind it, because the builder
will meet passages no rule names.

1. **Every section opens with prose.** One or two sentences that say what
   the thing is and when the reader needs it. No heading is followed
   directly by a code block or a table. A reader who jumps to a section
   from the contents must be able to start there.
2. **What the reader does or sees comes first.** Store paths, dispatch
   order and reducer names follow, introduced as detail ("Under the hood,
   …" or "For debugging: …"). Nothing is removed; it is reordered within
   its section.
3. **One idea per sentence.** A sentence over about 35 words is split. A
   paragraph over about 80 words is split, or becomes a list when it
   enumerates cases. These are targets for judgment, not tested limits.
4. **At most one parenthesis per sentence.** A parenthesis that carries a
   fact becomes its own sentence. Stacked asides are the main cause of the
   compressed feel.
5. **A term is explained where it first appears in each file.** One
   desktop's terms (proxy icon, placard, grow box, windowshade, zoom box;
   taskbar, status area) and Classicy's own (manifest, Appearance Package,
   layout flag, extension, hoisting a menu item) get a clause or a
   sentence, not a glossary. A term that belongs to one desktop is said to
   (rule 10). In `BUILDING-APPS.md`, whose readers arrive at a numbered
   section from the contents, a term explained in an earlier section gets
   a clause again, or a link back to where it is explained, the first time
   a later numbered section depends on it.
6. **Every pointer is a link that says what is there.** "See §4.1" becomes
   a link whose sentence names what the reader will find. Two cases:
   - A citation that names a part today (`§8, "App display overrides"`)
     keeps that checked form, now as the link's text, so the existing
     citation test still reads it:
     `[AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md)`.
   - A bare pointer (`AGENT-REFERENCE §4.1`) becomes a plain link with
     descriptive text and no `§`. No new named citation is written, so
     `AGENT-REFERENCE.md`'s Named parts table does not change.

   Each link keeps the form its file uses today: relative where the target
   ships beside the file, a GitHub URL where it does not (the package
   READMEs are read on npm, and `APPEARANCE-PACKAGES.md` does not ship).
7. **A table cell says what the thing does, in one line.** Exceptions and
   long caveats move to notes directly under the table, in the same
   section, each led by the prop's name. The row and its first cell stay.
8. **Plain voice.** "You", active verbs, present tense, American English.
   Rewritten sentences use commas, colons and periods, not em dashes; a
   table's "—" for "no default" stays.

9. **Every code sample is introduced and explained.** The sentence before
   a sample says what the sample does. After it, each part a newcomer
   could not guess gets a line saying what it is for (part 4 of the
   shape). "Wrap any element:" is not an introduction.

10. **Package-neutral wording.** Classicy draws several desktops, and more
    may follow (the owner names IRIX, Solaris and NeXTSTEP as
    possibilities), so a guide never describes a framework feature as Mac
    OS's.
    - A feature is described by what it does, under Classicy's own name
      for it (the component's or prop's name).
    - What a package calls it is given as an example, worded so another
      package could join the list: "Platinum and System 7 draw it as Mac
      OS's Balloon Help; Windows 98 draws it as a ToolTip."
    - An operating system or a package is named as the owner of a control
      or behavior only when that control or behavior is exclusive to that
      package (`taskbarButton`: Windows 98's taskbar only).
    - Before a sentence keeps or gains an OS name, the builder checks in
      the source whether the behavior is the framework's or a package's.
      "Mac OS 8 style" on a framework-wide behavior is rewritten as the
      plain behavior.
    - A bundled app is called by its own name (Finder, SimpleText), with
      the note, where it matters, that a package may show another.

The counts in Scope find rules 1, 3, 6 and 7. They do not find a missing
description, or rules 2, 5, 9 and 10, so the builder reads every section of every file, not only the
ones a count flags.

### Worked examples

The owner's sentence (rules 1, 5, 6):

> `ClassicyWindow` draws one window: its title bar and the controls on it,
> its scroll bars, and your content inside. The active Appearance Package
> decides how each is drawn. The table lists
> the props most apps set, and what each does when you leave it out. A few
> more exist for special cases, mostly for the Windows 98 shell; the
> [windows reference](reference/04-01-windows.md) lists every one.

A table cell (rule 7). Today, `scrollable`'s cell is 60 words. After:

> | `scrollable` | `boolean \| "whenCapped"` | `true` | Give the content region scroll bars. See the note below. |
>
> **`scrollable`.** Both bars are drawn, never one alone. Pass
> `false` when your content scrolls itself, such as a full-window
> `<textarea>`, a `ClassicySplitView` or a pan surface; otherwise it gets a
> second set of bars. `"whenCapped"` gives no scrolling at the window's own
> size, and scroll bars only while the desktop holds the window smaller.
> About This Computer uses it.

Internals after the point (rule 2). Today §6 opens "The store is Zustand.
The app slice is **`System.Manager.Applications`** — not `.App`." After:

> Classicy keeps everything the desktop knows in one store: which apps are
> open, where their windows are, and each app's own data. Your app reads
> its part of the store with a selector and changes it by dispatching an
> action. The store is built on Zustand. Your app's record is under
> **`System.Manager.Applications`** (not `.App`, a common slip).

Describing the feature (the shape, parts 1 to 4). Today §13 opens "Wrap any element:"
and a code sample. After (the sample itself unchanged):

> Balloon help is Classicy's on-screen help: a short description that
> appears when the pointer rests on a control. The active Appearance
> Package decides how it looks. Platinum and System 7 draw it as Mac OS's
> Balloon Help, a balloon pointing at the control; Windows 98 draws it as a
> ToolTip at the pointer. The person using the desktop turns it on and off
> from the Help menu.
>
> You write the words once, and every package shows them its own way. To
> describe a control, wrap it in
> `ClassicyBalloonHelp`:
>
> *(the sample)*
>
> - `title` is the heading, usually the control's name.
> - `content` is the sentence under it: what the control does.
> - `position` is the side of the control a balloon opens on. When there
>   is no room there, it opens on another side.
> - `delay` is how long the pointer must rest before the help appears, in
>   milliseconds. Leave it out to use the package's own timing.

Each statement in such a passage is checked against the source before it
is written.

## What must not change

Checked mechanically against `origin/main`, per file, by a script the
builder writes for the review (it is not committed). Code blocks,
headings and table rows allow no difference. An identifier or a link
target may differ only where a rule requires it (rule 6 retargets a link
from the index to the reference file it meant), and each such difference
is listed, with its reason, in the pull request's description:

- **Code blocks.** Every fenced block is still in its section,
  byte-identical. Blocks may change order inside a section (the smallest
  example moves up).
- **Headings.** The same text, level and order, so every anchor holds and
  the package READMEs keep their tested template.
- **Table rows.** Every table keeps its rows and each row's first cell.
- **Identifiers.** Every inline code span in the file today is still in it.
- **Links.** Every link target in the file today is still linked.

**Where a guide and the reference disagree.** The guide is corrected to
what the source does, and each correction is listed in the pull request's
description. (§13 says `delay` defaults to 600; the reference says the
package's `layout.balloonHelp.delayMs`, else 600.)

Checked by reading: every number, default and caveat survives, and every
new descriptive sentence (a section's opening line says what a component
does) is true of the source. The builder reads the component before
describing it.

## Keeping it that way

Two checks join `src/Appearance/ClassicyDocsStructure.repo.test.ts`, over
the nine files in Scope. Each is written first and seen to fail on today's
text:

1. No heading is followed directly by a code fence or a table.
2. Every `§` citation of the reference in these files is inside a Markdown
   link.

Rule 10 cannot be tested, so it is written down where every later author
reads it: one line in `AGENTS.md`'s Hard rules, beside "American English".
"Docs name an operating system or a package for a control or behavior
only when it is exclusive to that package; elsewhere they describe the
feature and give a package's name for it as an example."

Sentence and paragraph length are not tested: a limit a test enforces would
be met by awkward splits.

## Verification

- The two new checks fail before the rewrite and pass after.
- `pnpm test` passes. Several tests read these files (the docs structure
  test, each package's exports and manifest tests), so the whole suite
  runs, not the docs test alone.
- `pnpm lint` passes.
- The preservation script reports no difference in code blocks, headings,
  table rows, identifiers or link targets for any file.
- One fresh reviewer reads the whole branch for lost facts and untrue new
  sentences.

## Delivery

One branch, `docs/human-readable-guides`, and one pull request. The two
checks land first, in their own commit, with an empty list of checked
files; each file joins the list in the commit that rewrites it.
`BUILDING-APPS.md` takes several commits, one per group of sections, and
joins the list in its last; every other file is one commit. The owner
reviews file by file.

The work is tracked in mind-palace: design plan 0022-28j, implementation
plan 0023-qj0 and stories 0240 to 0249.

## Left to the builder

- The wording itself, within the rules.
- Whether a long paragraph becomes shorter paragraphs or a list.
- Which terms a given file needs explained.
- How the preservation script is written.

# Additions of 2026-12-13

The owner added two things after reading the rewritten guide.

## Section titles in Building a Classicy App (owner, 2026-12-13)

The owner changed six headings after reading the rewritten guide, which overrides "headings keep their text" for these and no others:

- `## 4. ClassicyApp reference` becomes `## 4. Apps`.
- `## 5. ClassicyWindow reference` becomes `## 5. Windows`.
- `## 6. State: the store, selectors, dispatch` becomes `## 6. App State`.
- `## 7. Manifests: registerApp` becomes `## 7. Register an App`.
- `## 16. Extensions, global shortcuts and Control Strip modules` becomes three sections: `## 16. Extensions`, `## 17. Global shortcuts` and `## 18. Control Strip modules`. Persistence, Testing and the checklist become sections 19, 20 and 21.

Every link to an old anchor, in this file and in every other tracked file, moves to the new one, and every citation of a renumbered section takes its new number. The link guard proves none is left broken. Each changed heading is listed in the pull request.

## Storybook (owner, 2026-12-13)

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
