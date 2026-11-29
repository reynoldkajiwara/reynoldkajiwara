# Choosing a style that looks real

## What "they don't look like they are real" most likely means

The three Scale Zoom films are flat vector shapes on a navy starfield, with a yellow mascot probe and rounded caption
chips. Nothing in them has a surface, a light source or a texture; nothing could have been filmed. The look is the look of
an app onboarding screen or an advert. For a university advisor that reads as a toy, and it undercuts the content.

So "real" here is not photorealism of the subject (an iceberg) but **real material in front of a camera**: a surface with
grain, marks made by a physical tool, light that falls off across a wall, a frame and a room around it, and imperfection.
The test I used for every candidate: could a viewer believe a camera was pointed at something on a wall or a desk?

Two further tests: it must carry a text-heavy academic idea (labels, examples, a diagram) legibly on a phone in a
1080 x 1350 frame, and it must render here, on 4 CPUs with software WebGL (SwiftShader), in reasonable time.

## Render cost, measured

I timed both kinds of page here at 1080 x 1350:

- A Canvas 2D page (the Chalkboard demo): about **0.3 s per frame**, so a 55 s film is about 9 minutes.
- A minimal three.js desk scene with the library's post pass (2x supersampling, ambient occlusion, depth of field):
  about **12 s per frame**, or about 3.2 s per frame without supersampling. A 55 s film would take 1.5 to 5.5 hours per
  render, with two review passes on top. Every 3D style (Pen Plotter, Data Physicalization, Tilt-Shift, Glass Product,
  Paper-cut Lightbox, Scratchboard Long Take) carries that cost here.

## Candidates looked at (posters and style frames viewed)

Excluded before looking: the three styles that need an image generator (Text Flash Cuts, Comic History, Manga Panels), the
Cartoons and Games groups, the flat-vector Graphic & Type styles, and anything with a mascot or cartoon characters.

| Rank | Style | Looks physically real? | Fits a language concept, text and a diagram? | Phone legibility | Render here |
|---|---|---|---|---|---|
| **1** | **Chalkboard** | Yes: chalk grain that catches on the slate, a wood frame and tray, a wall, a clock | Very well: it is how this exact diagram is drawn in SLS lectures; native move "write, wipe, rewrite" matches Cummins's two pictures | Large chalk letters, few words per board | Canvas 2D, ~0.3 s/frame |
| 2 | Pen Plotter | The most photographic of all: desk lamp, metal gantry, ink on cream paper, depth of field | Good for a diagram, but a drafting machine is an odd narrator for a language idea | Thin pen lines vanish in wide shots | three.js, 3 to 12 s/frame |
| 3 | Colored-Pencil Science Illustration | Paper grain and pencil texture are convincing as a drawing | Its cross-section "below the ground" move would suit an iceberg | Good | three.js page, slow |
| 4 | Data Physicalization | Walnut, blocks, shadows: real objects | Built for numbers; this topic has none | Good | three.js, slow |
| 5 | Copperplate Engraving | A museum plate on paper | Suits natural history, feels antiquarian for a modern pedagogy idea | Small engraved type | Canvas 2D |
| 6 | Whiteboard Explainer | Partly: glossy board, but markers float with no hand, which reads as animation | Good for explaining | Good | Canvas 2D |
| 7 | Marker on Paper | Paper and marker, but a stick figure and a sparse white page read close to a slide | Fair | Good | Canvas 2D |
| - | Archive Light Table, Visual Investigation | Real because they are built from archival photographs and footage | Nothing archival exists for this idea; would need invented "evidence" | - | - |
| - | Tilt-Shift, Glass Product, Paper-cut Lightbox, Paper Pop-up | Toy town, product advert, theatrical lightbox, children's book | Wrong register for an advisor | - | slow 3D |

## Why Chalkboard

A real slate wall with chalk written stroke by stroke is the most credible physical surface the library can render at a
usable speed here, and it is the medium in which an advisor has actually seen the dual iceberg drawn. Its native move,
writing one picture, wiping it with a single pass and drawing the correct one in the same place, is the entry's own
structure: Cummins set the "separate balloons" picture against the "one iceberg" picture. The look is adult and quiet: three
chalks at most, no glow, no floating props, no characters.

## Why not the runners-up

- **Pen Plotter** looks more photographic, but at 3 to 12 seconds a frame on this machine each render would take hours, and
  a plotting machine makes the film about a machine. If a GPU machine becomes available, it is the best second film.
- **Colored-Pencil** is an illustration on paper: convincing as a drawing, less convincing as a filmed object, and slow here.
- **Whiteboard** and **Marker on Paper** read closer to the explainer-video genre the user disliked.

## The "real" I am aiming for, and how I will push it

The library demo's room is plain: a flat grey wall and a flat dado. To make the frame read as filmed rather than drawn, the
film adds, within the style's rules (camera flat to the board, nothing floating, nothing fading in):

- a painted plaster wall with uneven texture and a soft window light that falls off across board and wall;
- wood grain and wear on the frame and tray, chalk sticks and a felt eraser in the tray with real cast shadows;
- the slate's own grain and very slow mottling, one wipe that leaves a thin haze, and a damp streak drying;
- slow camera creeps and pushes (never static, never bouncy), a lens vignette, and film grain added at mastering;
- chalk sound recorded from a real board (Wikimedia Commons, CC0 / CC BY) on every stroke.

What it will not be: a photograph. It is a rendered classroom, and the realism rests on texture, light and the chalk.
