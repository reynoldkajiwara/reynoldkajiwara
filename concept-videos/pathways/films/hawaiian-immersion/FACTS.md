# Facts: Hawaiian immersion and Hawaiian-medium teaching (`hawaiian-immersion`)

Every factual statement in the narration and on screen, with the field of the Aʻo app's verified pathway entry it comes
from (`sls-field-guide/content/pathways.json`, id `hawaiian-immersion`), or, for the history line added in December 2026, the
app's concept `hawaiian-language-revitalization` (`sls-field-guide/content/concepts/multilingual.json`). No facts, numbers,
employers, credentials or promises were added.

Care taken with this film:
- It says only what the entry says, mostly in the entry's own words.
- Hawaiian names (ʻŌlelo Hawaiʻi, Kaiapuni, Pūnana Leo, Ka Haka ʻUla O Keʻelikōlani, Mānoa) are written on screen exactly as
  in the entry, with the ʻokina (U+02BB) and kahakō. The narration does not speak them, because the English text-to-speech
  voice would mispronounce them; it says "Hawaiian immersion", "immersion teachers" and "immersion classroom" instead,
  which are the entry's own English glosses ("Kaiapuni Hawaiʻi (Hawaiian Language Immersion)"). Since the December 2026
  revision no Hawaiian word is voiced at all ("UH Manoa" was dropped from h6; the place names stay on the program cards).
- No on-screen Hawaiian label shares a word (or a word stem, as `engine/qa.mjs` checks) with the caption showing beside it.
- The pictures are classrooms, people, books and plain buildings. No Hawaiian cultural imagery is drawn. Speech bubbles hold
  only abstract marks, never words in any language. The music is original and quotes no traditional melody.

| Statement | Where | Field |
|---|---|---|
| Some teachers teach all subjects through Hawaiian, from preschool through grade 12 | voice h1; subject cards (icons only); a chart from "preschool" to "grade 12" | `summary` ("Teaching all subjects through Hawaiian"); `work` ("deliver the whole curriculum in ʻŌlelo Hawaiʻi ... from preschool through grade 12") |
| An 1896 law banned teaching in Hawaiian | voice h1b; an old schoolhouse whose door shuts and gets a posted notice (no words) | `hawaiian-language-revitalization`.`explain[0]` ("the Republic of Hawaiʻi ... passed an 1896 law making English the only medium of instruction in public and private schools"); `explain[2]` ("lifted the ninety-year ban on Hawaiian as a medium of instruction") |
| From 1984, Hawaiian families and educators brought it back | voice h1b; an elder, a parent with a child and an educator open the door of a new school signed "Pūnana Leo" | `explain[1]` ("a group of Hawaiian language educators ... opened the first Pūnana Leo ... preschool in Kekaha, Kauaʻi, in 1984"); `misconceptions[0].reality` ("The revival was led by Hawaiian families and educators themselves"); `sayIt` ("Families brought it back by starting preschools and then whole schools taught in Hawaiian") |
| "Pūnana Leo" (sign on the new school, from 1984) | on screen, history scene | concept `explain[1]`, `terms` ("Pūnana Leo"); entry `summary` |
| This path is Hawaiian immersion and Hawaiian-medium teaching | end title, poster (no longer voiced) | `title` |
| "ʻŌlelo Hawaiʻi" | on screen, heading of the teacher's own materials | `work` ("ʻŌlelo Hawaiʻi, the Hawaiian language") |
| Published resources are thin, so teachers often write their own materials and assessments | voice h3; a shelf with two books tagged "published resources" and "thin"; a stack tagged "materials"; a page "assessment" | `work` ("Because published resources are thin, teachers often write their own materials and assessments") |
| The classroom is part of bringing a language back into daily use | voice h4; people talking on a plain street (abstract bubbles) | `work` ("The classroom is also part of a larger effort to bring a language back into daily use") |
| High proficiency in Hawaiian is the real climb (the entry says "gate"; paraphrased, see below) | voice h5; a staircase tagged "high proficiency in Hawaiian" that the student climbs, its next steps rising as she goes, with a teacher above and a colleague below encouraging her | `entry` ("High proficiency in Hawaiian is the real gate"); `caveats` ("reaching that level takes years of study") |
| Public schools also need a teaching license | voice h5; a wordless license card (seal and lines) at a plain school | `entry` ("a public school post also needs a teaching license") |
| Two programs can directly certify immersion teachers (voice); signs "College of Education, UH Mānoa" and "Ka Haka ʻUla O Keʻelikōlani, UH Hilo"; tag "certify Kaiapuni teachers" | voice h6; on screen | `entry` ("The Department of Education names two programs that can directly certify Kaiapuni teachers: the College of Education at UH Mānoa, and Ka Haka ʻUla O Keʻelikōlani at UH Hilo") |
| Reaching that level takes years of study | voice h7; a growing stack of books tagged "years of study" | `caveats` ("reaching that level takes years of study") |
| The role carries responsibilities beyond the job description; tags "families", "community" | voice h7; a ring around a "job description" page | `caveats` ("It carries community responsibilities beyond the job description"); `work` ("responsibilities to families and community that go beyond a job description") |
| Take Hawaiian every semester | voice h8; eight cards ticked off, tag "Hawaiian, every semester" | `firstSteps[0]` |
| Volunteer in an immersion classroom; tag "Kaiapuni or Pūnana Leo classroom" | voice h8; the student helping at a children's table | `firstSteps[1]` ("Volunteer or work as an assistant in a Kaiapuni or Pūnana Leo classroom") |

Illustrative only, not claims: the subject icons, the thirteen steps of the chart (standing for preschool through grade 12),
the number of books and cards, the children, characters, rooms and buildings. The eight semester cards illustrate "every
semester" and are not a requirement count. The school counts and pay differential in `hawaii`, the Hawaiian Permit and the
Kahuawaiola admission details are not used.

## Revision, December 2026

A sociolinguistics-focused review found that the film spoke of "bringing a language back" without saying why Hawaiian left the
schools or who rebuilt Hawaiian-medium schooling, and that "high proficiency in Hawaiian" was drawn as a barred gate, which could
read as Hawaiian keeping people out. Changes:

- New line h1b, after the hook: "An 1896 law banned teaching in Hawaiian. From 1984, Hawaiian families and educators brought it
  back." (voiced with the years spelled out, shown with digits). Sources in the table above. Kept no stronger than the concept:
  "banned teaching in Hawaiian" is the concept's "ban on Hawaiian as a medium of instruction"; 1984 is the first Pūnana Leo, so
  the sign on the new school says Pūnana Leo, not Kaiapuni (public Kaiapuni classes began in 1987). "Hawaiian families and
  educators" is the concept's own wording; the narration does not name individuals.
- To stay under 50 s: the spoken title h2 ("This path is Hawaiian immersion and Hawaiian-medium teaching.") and its title scene
  were dropped (the title remains on the end card, the poster and the app's film entry), and h6 lost ", at UH Manoa and UH Hilo"
  (the place names stay on the two program cards). Only h1b and h6 were voiced (Kokoro af_bella, speed 1.05, as every line of
  this film); h1, h3, h4, h5, h7 and h8 are byte-identical.
- The gate is replaced by a staircase of page-stacked steps leading to a school; the student climbs it, the next steps rise as
  she needs them, a teacher reaches out from the top and a colleague at the foot talks her up. h5's narration is unchanged. (Changed afterwards; see the next section.)
- On screen, Hawaiian: "Pūnana Leo" on the new school (history scene) and "ʻŌlelo Hawaiʻi" heading the teacher's own materials
  (the materials scene; the title scene that held it is gone), both spelled as in the app's content.
- The community members in the history beat (an elder, a parent, an educator) are full characters from the kit's character
  builder, added to its cast table from this film's `film.js`; they walk in and open the door together. Everyday clothes, no
  cultural props.
- The license card and the school in the climb scene carry no words, so they no longer echo the caption.

This revision was checked against the app's own text only. It does not replace review by Hawaiian-speaking community members.

## Revision, December 2026: "climb" for "gate" in h5

After the staircase replaced the gate, h5 still said "...is the real gate", so the words no longer matched the picture and "gate"
kept the sense of keeping people out that the revision meant to remove. h5 now reads "High proficiency in Hawaiian is the real
climb, and public schools also need a teaching license." One word changed; the line keeps its meaning and its 16 words.

- Source and paraphrase: the entry's `entry` says "High proficiency in Hawaiian is the real gate"; "the real climb" keeps "real"
  (it is the main requirement) and draws on `caveats` ("reaching that level takes years of study") for the image of a long
  climb. No new fact is stated. The voice still says only the English word "Hawaiian".
- Only h5 was re-voiced (Kokoro af_bella, speed 1.05), in a scratch folder, and its clip, `dur.json` and `words.json` entries
  merged by hand; h1, h1b, h3, h4, h6, h7 and h8 are byte-identical. The speech check heard the line word for word (0 mismatches).
- The caption chunks are unchanged in shape (4, 4, 4, 4): "is the real climb," replaces "is the real gate,", with the same
  accent. The strip "high proficiency in Hawaiian" on the stairs still comes in after its caption has gone and shares no word with
  "is the real climb,".

