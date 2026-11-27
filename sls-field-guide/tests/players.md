# How the shared learning components were verified

This records how `ItemPlayer` (all six item types), `ConfidenceCheck`, `AskClaude`, `useAiAction`,
`FeedbackCard`, `ListenButton`, `DictateButton` and `SearchPalette` were checked in a real browser, and how to
do it again. Date of the run: 2026-11-27, Chrome through Playwright 1.63, against the fixture content
(`node scripts/build-content.mjs --fixture`).

## Method

A temporary page (not in the repository any more) rendered one `ItemPlayer` and cycled through one fixture item
of each type in a single player instance, so every step also tested that state resets when `item.id` changes:

| Step | Item | Type |
| --- | --- | --- |
| 1 | `validity--2` | mcq (scenario) |
| 2 | `reliability--2` | mcq (scenario) |
| 3 | `validity--3` | tf |
| 4 | `validity--4` | cloze |
| 5 | `validity--1` | recall |
| 6 | `reliability--3` | match |
| 7 | `interaction-hypothesis--4` | order |

The page printed every `onDone` result, and took `mode`, `confidenceChecks`, theme and calm from the query
string. A second view rendered `FeedbackCard`, `AskClaude`, `ListenButton`, `DictateButton` and a `useAiAction`
call against a fake `window.claude` (a streaming `sample`, a `tts` and a `dictation` namespace). The search
palette was driven in the real app at `#field`.

Playwright drove it at 390 by 844 and 1280 by 800, in the light and the dark theme: 160 assertions in the item
flows (40 for each size and theme), 43 in the mode checks below them, 116 for the other components. All passed
on the final run. Screenshots of every step were
tiled into contact sheets and looked at; what that turned up is under "Found and fixed".

To repeat it: render `<ItemPlayer>` on a scratch page under `src/ui/` (the gallery at `src/ui/gallery` is the
natural home for a permanent version), run `npx vite`, and walk the table below. Nothing here needs the host.

## Item types

| Type | Driven by | Checked |
| --- | --- | --- |
| mcq | key `1`, and a click | Four choices in seeded order. A key commits the choice. The right row is marked "Right answer" or "Your answer" with a check; a wrong pick is marked "Your answer" with a cross. The verdict matches `mark()`. The `why` text is shown. The live region names the answer. Focus is on Continue; Enter continues exactly once. |
| mcq, scenario | click | The situation is set apart as "The case" and the closing question is the prompt. |
| tf | keys `T` `F` | Answered wrongly on purpose: "Not quite", with icon, words and color on both buttons. |
| cloze | typing, Enter | The blank takes focus. Enter on an empty blank does nothing. An upper-case answer is accepted (`clozeMatches`). The canonical answer replaces the blank; "You wrote" shows what was typed. "Show the answer" goes straight to the reveal and reports `correct: false`. |
| recall | Space, key `2`, click | Space shows the model answer and one checkbox per point. The four buttons read "Missed it", "Partly", "Got it", "Easy". Key `2` (pressed with focus on a checkbox) reports `grade: 'hard'`, `correct: 'partial'`; "Easy" reports `grade: 'easy'`, `correct: true`. Typing digits, letters and spaces in the text box triggers no shortcut. |
| match | clicks; then keyboard only | Check stays off until every entry is paired. A pair can be undone from either side. Two pairs swapped gives "Nearly" and `correct: 'partial'`, with each row marked and the right pairing shown. Keyboard only: Tab to the first entry, Enter picks it and focus moves to the other column, Space pairs, focus returns to the next unpaired entry and lands on Check when all are paired. |
| order | the buttons; then arrow keys | Never starts in the right order. Sorted with the Move up buttons, then again with ArrowUp on a focused button: focus follows the entry that moved, and each move is announced. The reveal lists the right order. |

All seven results came back with `secs` of at least 1 and no `sure` when confidence checks were off.

## Modes

- **Confidence check.** After a wrong pick the question "How sure are you?" appears and nothing is revealed (no
  reveal block, no right or wrong styling). Focus is on the question, and Enter does not answer it. `S` then
  reveals, with the line "You were sure about this one. Worth a second look." The result has `sure: true`,
  `correct: false`. A right answer with `N` has no extra line and `sure: false`. Recall is never asked.
- **Pretest.** With `confidenceChecks` on as well: no confidence check; the verdict is "Here is the idea"; no
  element has wrong styling in any of the seven types; the words "wrong", "not quite" and "incorrect" do not
  appear; picks read "Your guess". Recall ends with Continue and no self-grade.
- **Reduced motion and calm.** With `prefers-reduced-motion: reduce`, and separately with `.calm` on `<html>`,
  the computed animation duration of the reveal is under a millisecond. Without either, the wash, the pen stroke
  and the explanation run for 440ms and rest fully visible (opacity 1, no transform).
- **Dialogs.** With a modal dialog open over the page, `1` does not answer the question; once it closes it does.

## Other components

- **FeedbackCard.** Level 2 shows "Partly there" and two of four steps; all four parts and the note are present.
- **Without the host.** `AskClaude`, `ListenButton` and `DictateButton` render nothing.
- **ListenButton.** "Listen" becomes "Stop" while speaking and goes back on a second press.
- **DictateButton.** A press shows "Stop" and a listening state; the dictated phrase arrives in the field; a
  second press stops.
- **AskClaude.** Three openers, the second naming the first related concept. A press shows "Thinking…" and a
  Stop button, then the streamed answer as two paragraphs. An answer containing `<b>` and an `<img onerror>`
  shows them as text and runs nothing. Shift+Enter makes a new line, Enter sends. Stop in mid-answer keeps what
  had arrived and says "Stopped."; Stop before any text hands the question back to the box. A rate-limit error
  shows the calm message and hands the question back.
- **useAiAction.** `thinking`, then `done` with the data; a stop returns to `idle` with no error.
- **SearchPalette.** `/` opens it with focus in the box and the line "Try a term, a name, or a course code". A
  query with no match says so. "reli" gives results grouped by kind with strand marks, the first one active.
  The arrow keys move and wrap, and `aria-activedescendant` follows. Enter goes to the result, closes the
  palette and focus lands on the new page's heading. Ctrl+K opens it again with an empty box; Escape closes.
  "SLS 3" finds courses, and a click on a result goes there. A click outside closes it and focus returns to the
  search button. No sideways scroll at 390.

## Found and fixed

- The match board sat tight against its question: the type's wrapper had no spacing of its own. Fixed with a
  stack wrapper.
- A key pressed in the instant after an answer could be lost, because listeners and focus moves were set up
  after paint. They are now layout effects.
- In `AskClaude`, pressing Stop before any text had arrived sent the question again. The cancelled call
  re-rendered the form inside the same click, the Stop button became the submit button, and the click finished
  as a submit. Stop and Ask are now two separate buttons and the form never submits by itself.

## Not covered

- Real host capabilities. `sample`, `tts` and `dictation` were fakes with the documented shapes.
- Screen readers. Roles, names, focus order and live-region text were checked in the DOM, not with VoiceOver or NVDA.
- Touch. Pointer clicks stood in for taps; sizes were checked against the 44px rule by reading the CSS.
- Drag to reorder is not implemented. The up and down buttons and the arrow keys are the whole interface.
