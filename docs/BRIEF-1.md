BRIEF 1 OF 4. LOOK AND FEEL

IDENTITY: 'Cinematic teardown.' A black studio where the machine is the hero: shot like a product film, labelled like an engineering drawing, explained like a great museum guide. Three loud ideas; everything else stays quiet.
  1. One huge piece of 3D that you scroll through.
  2. Giant condensed type that the model overlaps.
  3. Crisp CAD linework that draws itself.
If a decision does not serve one of the three, delete it.

SCOPE DISCIPLINE: three moments must be spectacular: (a) the hero reveal, (b) the Open It Up explode-and-tour, (c) Cut the Power. Plus five CAD sheets. If anything cannot reach the standard in this brief, cut it. Never ship half-done.

COLOUR (tokens in CSS variables; no other colours; no gradients in the interface)
  void #07080A (page) | carbon #0D0F12 (panels) | graphite #16191E | steel #232830
  bone #ECE9E2 (text) | mist #8E98A4 (secondary text)
  line = bone at 14% (hairline) and 32% (strong)
  molten #FF8A1F, molten-hot #FF4A12, molten-core #FFD08A: the fuel salt and heat ONLY
  ice #8EC3E6: coolant ONLY
  safe #A6E36E and alert #FF5148: state ONLY
  drawing paper #F3F1EA with ink #0B0C0E (CAD sheets only)
Rules: orange means heat, ice means coolant, green means safe; never decoration. About 92 percent of any screen is void, graphite, bone, or mist. Accent colour covers under 8 percent. Check every text and background pair for WCAG AA.

TYPE (self-hosted through fontsource)
  Display: Big Shoulders Display, weight 800 to 900, UPPERCASE, line-height 0.86, tracking -0.01em, scene words at clamp(4rem, 13vw, 14rem), giant numerals.
  Text: Hanken Grotesk 400 and 500, 18 to 20 px, line-height 1.55, measure at most 52 characters, bone on void.
  Labels and data: JetBrains Mono 11 to 12 px, UPPERCASE, tracking 0.08em, mist. Units always follow numbers.

LAYOUT
  One persistent, fixed, full-viewport WebGL canvas. The page is a tall scroll track; DOM text scrolls over the canvas. Native scroll only: no scroll-jacking, no smooth-scroll library.
  Copy sits on a 12-column grid in columns 1 to 5 or 8 to 12, never centred, never in a box or card: straight on the void with a 1 px hairline rule above and a mono label.
  Giant display words sit BEHIND the canvas (lower z-index; the canvas background is transparent) so the model overlaps the type. Rim lights keep the model's silhouette crisp against the letters. Copy and controls sit above the canvas.
  HUD: registration marks (L-shaped, 14 px, line colour) 24 px in from each viewport corner; top-left wordmark; top-centre scene index ('04 / 11  OPEN IT UP'); top-right reading-level switch, EXPLORE, DRAWINGS; bottom-left a vertical ladder of 11 ticks as progress; bottom-right a live camera readout (X Y Z in metres, mono; hidden on mobile). Nothing else is permanent.
  Reading-level switch: a segmented control 'KID | ENGINEER' with a liquid indicator. Default is KID on a first visit; remember the choice.

MOTION (named, reusable; durations in ms)
  DRAW-IN: CAD edges reveal along their length from 0 to 1 in 1200 with cubic-bezier(0.16, 1, 0.3, 1), then surfaces fade in over 600, staggered 40 per part.
  ASSEMBLE and EXPLODE: parts move along their explode vectors in 1400, ease-in-out cubic, staggered 35 per part in assembly order.
  SECTION SWEEP: a thin molten line sweeps across the model at 0.8 m/s, revealing hatched cut faces behind it.
  CAMERA: every move lasts at least 1400 with ease-in-out; never a cut. Scroll maps to progress with critically damped smoothing (lambda 4).
  TEXT: scene words rise from a mask (translateY 105 percent to 0, 900, ease-out-expo, 70 stagger per line); body copy fades in over 400 with a 12 px rise; the reading-level switch crossfades in 300. Only scene titles and part cards animate in; never every block.
  HEAT: molten brightness follows temperature; bloom follows brightness.
  LIQUID: used in four places only: the loader droplet, nucleus fission, the plug melt and drain, and the reading-level indicator.
  WEIGHT: nothing bounces; nothing overshoots more than 3 percent. Mechanical, heavy, exact.
  prefers-reduced-motion: camera moves become 300 ms crossfades; no draw-in; particles paused with a step control.
  Sound: none.

3D LOOK
  Materials: anodised gunmetal and brushed steel with sharp, bright bevel highlights; matte black rubber; tiny emissive status LEDs (green or amber) on equipment. The fuel salt is the only strong light source in the machine: an orange point light inside the vessel spills warm light on nearby metal through the cutaway.
  Studio: a dark polished floor (drei MeshReflectorMaterial, blurred, reflectivity about 0.35, roughness about 0.55) with a faint 1 m grid fading with distance; two large cool rim-light panels from behind left and right; one soft top light.
  Atmosphere: exponential fog in the void colour; about 400 dust motes (drei Sparkles) at very low opacity.
  Hero exterior at blue hour: snow, a procedural dusk sky, and warm light leaking from the door seams. It turns into the black studio over the first 10 percent of scroll as the ground fades out and the fog and lights lerp.

CAD LANGUAGE (every technical visual speaks one dialect)
  1 px lines; numbered balloons (circle with a number and a leader ending in a dot); dimension lines with filled arrowheads and mono text; hatching (45 degrees for steel, dots for concrete, wavy for insulation, cross-hatch for frozen salt); registration marks; title blocks. Bone lines on dark; ink on paper in the CAD sheets.

ANTI-PATTERNS (if you catch one, redo it)
  gradients in the interface; glassmorphism or backdrop blur; rounded cards; drop shadows; pill buttons; emoji; default icon sets; centred text blocks; any box around copy; purple or blue-cyan; neon glow on interface; floating blobs; particle-field page backgrounds; bounce or spring easing; the same fade-up on every block; marketing words ('revolutionary', 'unleash', 'seamless', 'next-gen'); lorem ipsum; stock-looking icons; fake numbers; any text you wrote yourself instead of the script in BRIEF 2.

TASTE CHECKLIST (run at the end of every phase and fix every 'no')
  1 Squint: is there one clear focal point (the model or one giant word)?
  2 Hide all text: does the 3D alone look expensive (bevels, reflections, light)?
  3 Any card, shadow, gradient, glass, emoji, or default icon? Delete it.
  4 Is more than about 8 percent of the screen accent colour? Reduce it.
  5 Does every number have a unit, and a 'concept' flag where needed?
  6 Is every animation one named above, on the timings given? Anything bouncy or instant?
  7 Is there a moment in this scene you would put on a poster?
  8 At 1.5 m from the camera does every part show bevels, bolts, welds, and labels?
  9 Does the scene still work with prefers-reduced-motion?
  10 Is the console clean?
