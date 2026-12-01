# Facts: SLS 475, Practicum for Future Language Professionals (`course-sls-475`)

Every statement in the narration and on screen, with its source. Course facts come only from the course's entry in
`sls-field-guide/content/courses.json` (`code`, `title`, `about`); ideas come only from concepts the entry links to
(`sls-field-guide/content/concepts/`). Nothing is said about instructors, terms or schedules, prerequisites, credits, focus
designations, grading or workload, because the entry states none of them. No school, place or partner is named.

Care taken: no language, country or group is named or shown. Languages are colours of speech bubbles (blue for the new language,
orange, green and plum for the learners' other languages), every colour is drawn alike, and none is ranked. Speech bubbles carry
abstract marks. The children are plain paper extras of varied skin tones. No English words appear on screen except the titles and
the end-title quote. No named scholar, study or number. No logos, brands or real people.

| Statement | Where | Source |
|---|---|---|
| "SLS 475", "Practicum for Future Language Professionals" | silent opening title, end title, poster | `code`, `title` |
| In SLS 475, students observe and assist mentor teachers at cooperating schools in multilingual settings | voice s1; the student walks in at a building-site gate with a clipboard ("observe"), the mentor teacher meets her at the finished wing and hands her a book ("assist"), and the school's windows fill with speech bubbles in several colours and kinds of mark ("multilingual settings") | `about`, first sentence, with "In SLS 475," added (otherwise verbatim) |
| They examine where theory and practice meet in language learning and teaching, and apply what they have learned in other Second Language Studies courses | voice s2; a blueprint on an easel ("theory") and a real wall ("practice") meet when the crane lowers a beam onto the line drawn for it; a toolbox opens and four tools come out, each with a tab of a different colour ("other ... courses") | `about`, second sentence (verbatim) |
| One idea you would explore: researchers watch real lessons, and count who talks, what questions get asked, and how errors are handled | voice s3; in a classroom the student sits at the back with a clipboard of three rows (a speech bubble, a question mark, a cross turning into a repair arrow) and tallies each as the children speak, the mentor asks a question and an error is handled | concept `classroom-observation-research` (sayIt: "Instead of guessing what makes a class work, researchers watch and record real lessons and count things like who talks, what questions get asked, and how errors are handled"); "instead of guessing what makes a class work" and "and record" were cut to keep the film under 50 s; "things like" dropped |
| Another, from sociocultural theory: learners can do more with skilled help than alone, and good help fits that gap, then fades as they take over | voice s4; at a doorway the colleague builds two piers alone up to a dashed line; the student sets wooden centering in the gap and the arch rises over it; a bracket marks the gap; the centering is taken away in three pieces and the colleague lays the last stone herself; the arch stands, with a check | concept `zpd-scaffolding` (gist: "Vygotsky held that learners can do more with skilled help than alone; in Wood, Bruner and Ross's scaffolding, good help fits that gap, then fades as they take over"); the scholars are not named (the course films name none), and the idea is attributed instead to sociocultural theory, the concept's prerequisite (`sociocultural-theory`) and the theory named in its sources; "holds that" was cut to keep the film under 50 s (see the revision note) |
| And the old rule that only the target language belongs in class has given way to the view that learners' other languages, used deliberately, can support learning | voice s5; at the finished school a sign showing only the blue bubble allowed (the others crossed out) swings down and is carried off; the children's own bubbles (orange, green, plum) appear; the mentor points and a dashed line compares one with the new blue bubble; the three colours become blocks that lift the blue bubble up, with a check | concept `l1-use-in-the-classroom` (gist, verbatim after "And") |
| "From the course description: “Students observe and assist mentor teachers at cooperating schools in multilingual settings.”" | end title and poster, on screen only | `about`, first sentence (verbatim) |
| "To see when SLS 475 is offered, check the current catalog or ask the department." | end title and poster, on screen only | a pointer, not a claim; true without knowing the schedule (the entry's `sourceUrl` is the public catalog page) |

Paraphrase, all marked above: s1 adds "In SLS 475,"; s3 shortens its sayIt (the first version, with "instead of guessing what
makes a class work", ran the film to about 50.7 s, so that clause was cut, as the batch 2 note says, rather than speeding the
voice). s2 and s5 are verbatim; s4 follows the concept's gist with the scholars' names replaced by the theory (see the revision note). The speech check heard every line as written (0 mismatches), both before and after the cut.

Left out: second and foreign language contexts and IRF (linked, used by earlier course films), oral corrective feedback (SLS 303
used it), translanguaging, English learner labels, content-based instruction and CLIL, and the postmethod condition (linked, left
for length; postmethod is kept for SLS 485); every named scholar, study, date and number in the concept files.

Illustrative only, not claims: the building site, crane, scaffolding, blueprint, beam, toolbox and tools, the classroom and
clipboard, the arch and its centering, the sign, the colours of speech; the number of people, children, tools, tallies and stones.

Revision (December 2026): s4 used to say, unattributed, "Another: learners can do more with skilled help than alone, and good help
is tuned to that gap, then gradually withdrawn as they take over" (the concept's old gist). The gist now attributes the idea to
Vygotsky and to Wood, Bruner and Ross, so s4 now says "Another, from sociocultural theory: learners can do more with skilled help
than alone, and good help fits that gap, then fades as they take over." The first wording tried, "Another, from sociocultural
theory, holds that learners can do more with skilled help than alone, and that good help fits that gap, then fades as they take
over" (9.7 s), and the same without the second "that" (9.4 s), ran the film to about 50.4 and 50.1 s, so "holds that" was cut.
Only s4 was re-voiced (af_bella, speed 1.08; 8.9 s, was 7.7); s1, s2, s3 and s5 are byte-identical. Speech check 0 mismatches
(the check hears the colon as a full stop, "theory. Learners"; no word misheard, `vo/words.json` kept as written by the check).
In `film.js` the s4 word references moved to the new word indices (help 6 to 9, alone 9 to 12, the gap bracket 14 to 16, the
centering's removal stays on word 19 "then", the last stone 22 to 23 "take") and the s4 caption chunks were re-split; later scenes move with the longer clip. One picture change: the first render held
still for about 1.3 s while "from sociocultural theory" was spoken (freezedetect 28.8 to 30.1 s), because the piers' courses
popped in one at a time over the longer opening, so each course now drops into place over 0.6 s, landing when it used to appear.
