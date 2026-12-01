# Facts: SLS 302, Second Language Learning (`course-sls-302`)

Every statement in the narration and on screen, with its source. Course facts come only from the course's entry in
`sls-field-guide/content/courses.json` (`code`, `title`, `about`); ideas come only from concepts the entry links to
(`sls-field-guide/content/concepts/`). Nothing is said about instructors, terms or schedules, prerequisites, credits, focus
designations, grading or workload, because the entry states none of them.

Care taken: no English word appears on screen except the opening and end titles; all speech is drawn as abstract marks, and
the coach's board carries icons (an ear, two bubbles, a cup) and bars, never words. No named scholar, study or number is
stated (the linked concepts name several; none is used). Learners are drawn trying with care; the breakdown at the cocoa
stand is shown as an ordinary moment that gets mended, not as a failure. The skating, the hut, the stand and the track are
pictures, not claims about what the course uses. No logos, brands or real people.

| Statement | Where | Source |
|---|---|---|
| "SLS 302", "Second Language Learning" | silent opening title, end title, poster | `code`, `title` |
| SLS 302 lays out the theoretical foundations for how second and foreign languages are learned and taught | voice s1; a warming hut settles onto new foundations on the shore; the learner steps onto the ice ("learned") and the coach offers a hand ("taught") | `about` (verbatim, with "SLS 302" as subject) |
| One idea you would explore: where you learn a language, surrounded by it or only in a classroom, shapes how much input, interaction and real need to communicate you get | voice s2; on the busy lake the learner is surrounded by bubbles of marks; the rink's doors open on a small class with one coach; a board shows an ear, two bubbles and a cup, each with a longer bar for the lake and a shorter one for the rink | concept `second-foreign-language-contexts` (gist: "Where you learn a language (surrounded by it, only in a classroom, or in immersion) shapes how much input, interaction and real need to communicate you get"); "or in immersion" left out. The bars follow the concept's explain ("Someone living in the language may hear it for hours a day and must use it to get things done. A student in a foreign language class may get three or four hours a week"); they are drawn, not measured, and no number is stated |
| Another, the Interaction Hypothesis, proposes that conversation drives learning: when understanding breaks down, speakers work to repair it, and that delivers feedback at the moment it is useful | voice s3; at the cocoa stand the learner's order cracks apart ("breaks down"), the vendor answers with a question mark, she tries again with a gesture and the bubble is taped back together ("repair"); the vendor's reply comes back with one mark highlighted and a check ("feedback"), with a flash on "moment"; the cup slides across | concept `interaction-hypothesis` (gist when the film was made: "Conversation drives learning because, when understanding breaks down, speakers work to repair it, which makes input comprehensible and delivers feedback at the moment it is useful"; the gist now opens "The Interaction Hypothesis holds that" and ends "delivers feedback when it is useful"); voiced as the Interaction Hypothesis's claim ("proposes that" rather than the gist's "holds that", so it does not repeat s4's "holds that"), "because" replaced by a colon, "which makes input comprehensible and" left out, "at the moment it is useful" kept from the film's first wording (the gist now says "when it is useful"); the highlighted mark stands for a recast (explain: "often as a recast (a correct rewording of what the learner just said)"), shown, not voiced |
| And one theory you would explore holds that a language is learned like other complex skills: you start by knowing rules, and practice turns that knowledge into fast, fluent, eventually automatic use | voice s4; on the evening track the learner sets off holding a rule card (two skates in a V), wobbling; she passes lamp posts whose flags light as she goes (practice), the card is put away as she gets fast, her trail smooths ("fluent"), and she waves to the coach while gliding ("automatic") | concept `skill-acquisition-theory` (gist: "Skill acquisition theory holds that a language is learned like other complex skills: you start by knowing rules, and practice turns that knowledge into fast, fluent, eventually automatic use"); "Skill acquisition theory" replaced by "And one theory you would explore", so the line is voiced as a theory's claim, not as settled fact |
| "From the course description: “Lays out the theoretical foundations for how second and foreign languages are learned and taught.”" | end title and poster, on screen only | `about` (verbatim) |
| "To see when SLS 302 is offered, check the current catalog or ask the department." | end title and poster, on screen only | a pointer, not a claim; true without knowing the schedule (the entry's `sourceUrl` is the public catalog page) |

Paraphrase, all marked above: s2 drops "or in immersion" from the contexts gist; s3 says "proposes that" for the gist's "holds
that", puts a colon for "because", drops "which makes input comprehensible and" and keeps "at the moment" for "when"; s4 opens "And one theory you would explore holds
that" in place of the gist's "Skill acquisition theory holds that". The speech check heard every line as written (0 mismatches);
no line was reworded for the voice.

Revision (December 2026): s4 first said "And a language can be learned like other complex skills: ...", the concept's gist at
the time, which stated one theory's claim as fact. The gist now attributes the claim ("Skill acquisition theory holds that
..."), so s4 now opens "And one theory you would explore holds that" and follows the new gist ("is learned" for "can be learned"). Only s4 was re-voiced
(af_bella, speed 1.08; 9.71 s before, 11.93 s after; speech check 0 mismatches); s1 to s3 kept their clips. In `film.js` every
`wt('s4', i)` moved by six words and the s4 caption chunks were re-split; nothing else in the picture changed. The film is now
43.4 s (was 41.2 s). The poster (25.8 s, before s4) is unchanged. s3 was not changed in this revision;
it was re-voiced later (next note).

Revision (December 2026, s3): s3 said "Another: conversation drives learning. When understanding breaks down, ...", which
voiced the Interaction Hypothesis's claim as plain fact. It now reads "Another, the Interaction Hypothesis, proposes that
conversation drives learning: when understanding breaks down, speakers work to repair it, and that delivers feedback at the
moment it is useful." The hypothesis is named (it is the concept's own title); no scholar is named. "proposes that" is used so
s3 and s4 ("And one theory you would explore holds that") do not both say "holds that". Only s3 was re-voiced (af_bella, speed
1.08, as the other clips; 8.81 s before, 11.60 s after; the speech check heard it as written, 0 mismatches; `vo/words.json`
keeps "Interaction Hypothesis" capitalised as in the text); s1, s2 and s4 kept their clips byte for byte. In `film.js` every
`wt('s3', i)` with i of 1 or more moved by five words (the order bubble still appears on "conversation") and the s3 caption
chunks were re-split (4, 5, 4, 5, 4, 3, 3 words, with "Interaction Hypothesis" in purple). Because the longer opening left
the stand scene nearly still for about two seconds, the learner now skates up to the stand from the left edge and the vendor
waves her over while the hypothesis is named (pictures only, no claim). Scenes s4 and after, the music and
the end title follow automatically from the line timings. The film is now 46.2 s (was 43.4 s). `poster.json` now points at 28.54 s,
the same moment of the stand scene as the old 25.8 s (just after "repair it", the taped order bubble); a fresh render of it
showed the same picture but for drifting snow, so the delivered poster was kept byte-identical.

Left out: behaviorism and contrastive analysis, error analysis and interlanguage (both used in the SLS 301 film), innatism and
Universal Grammar and the Monitor Model (each rests on a named scholar), crosslinguistic influence, usage-based approaches,
sociocultural theory, the critical period hypothesis, individual differences and the effectiveness of instruction (linked
concepts, left for length); every named scholar, study, date and number in the concept files.

Illustrative only, not claims: the lake, the hut and its foundations, the rink, the board's bar lengths, the cocoa stand, the
track, its lamp posts and flags, the number of skaters and laps.
