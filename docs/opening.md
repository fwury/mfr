# The opening: "The first one there"

The approved script (January 2027). 50 seconds, one unbroken flight. When something goes wrong the world freezes and only the first aider can move; what they do starts time again. A soft beat at 110 a minute, the pace of compressions, runs through it. No music.

Before it: black, "Press any key" (browsers allow no sound before that). Skip is on screen throughout; Esc works too.

| Time | Place | What happens | Words |
|---|---|---|---|
| 0-7 | Toronto from over the lake, before sunrise | Wind, then the beat. It stops on "stops" and the camera drops to the city | Narrator: "Every nine minutes, somewhere in Canada, someone's heart stops outside a hospital." |
| 7-18 | Queen Street West, frozen | Coffee hangs in the air, pigeons hang mid-flight, people stand with hands over mouths round someone on the sidewalk. One person moves, kneels, places their hands and pushes. The beat returns and the street comes alive | Narrator: "Everyone waits for somebody to do something." ... "Somebody does." |
| 18-25 | The same | Round the compressions; a bystander runs in with an AED; pads on, everyone clear; into the shock button; white | Narrator: "Without CPR or a defibrillator, the chance of surviving drops about ten percent every minute." |
| 25-28.5 | Building site | The white is a work light. Gloved hands press a dressing on a badly bleeding leg | None. Only the sounds |
| 28.5-32.5 | Food court, frozen | Choking. Only the abdominal thrusts: three of them, out it comes, a huge breath, the room moves | None. Only the sounds |
| 32.5-37 | Highway, night, rain | A first aider holds the driver's head still. The quietest, closest shot | None. Only the sounds |
| 37-43 | Up through the rain, past the ambulance, Queen Street | A bystander waves the paramedics in. They kneel and take over. The first aider sits back and breathes | Narrator: "Help is coming. But you were already there." |
| 43-50 | The park at sunrise | Over the trees, down to standing height, and the camera is your own eyes. Two hands pull on gloves. The title and menu fade in over the same view, with no cut | None. Only the sounds |

- Technique follows docs/scope.md and docs/mechanics.md: 110 a minute, straight arms, full recoil; nobody touches the patient at the shock; compressions start again straight after it; pressure on the wound is never lifted; the head stays still.
- Nobody is shown waking up after CPR, because most people don't. Nobody dies. No gore, no logos, no real person's likeness.
- Facts, both from Heart & Stroke: [one arrest every nine minutes](https://www.heartandstroke.ca/what-we-do/media-centre/news-releases/more-cardiac-arrests-are-occurring-and-few-survive); [about 10% a minute without CPR or a defibrillator](https://www.heartandstroke.ca/how-you-can-help/advocate/restart-a-heart). Credited on the Credits screen.
- Plays whenever the game opens; a switch in Settings; a "Watch the opening" button; captions always on; a calmer version for reduced motion.
- Everything up to the park is a video, filmed once at the best quality, so it's ready in seconds, never freezes and looks the same on every computer and phone. The park at the end is the game itself, live, because it turns into the menu.
- Only the narrator speaks, and the first aider on Queen Street counts out loud. The user took out the other spoken lines, and the narrator's last one: don't bring them back.
- Voices are recorded ahead from the game's own open-source voices (tools/opening/voices), in one small file. They can't be told how to say a line, so each was picked from many takes. If a place looks weak, cut it rather than keep it.

## Progress
- [x] Player, body movement, skip, hand-over
- [x] Voices and sound
- [x] Each place
- [x] In the game: settings, button, credits (take in the newest claude/tender-archimedes-l2fy8l again before the last test)
- [x] Tested on Low, Medium and High, laptop and phone, skip at any moment; a call started after it, and after "Watch the opening"
- [x] One round of revisions
- [ ] Then pass after pass to make it more cinematic (asked for by the user): it must never feel like a screen recording of a game. First aider counts compressions out loud, as loud as the camera is near; depth of field, motion, light, sound, small details

## How it's made
- In the game: `src/opening-script.js` the shared timeline; `src/opening-start.js` the start screen, the percentage and the soundtrack's clock; `src/opening-reel.js` the video, kept in step with that clock; `src/opening-film.js` the live ending, captions and cuts; `src/opening.js` the player and how people move; `src/opening-lens.js` focus, motion blur and grain (not on Low).
- Only for filming: `tools/opening/scenes.js` the places, people and camera; `page.js` and `render.mjs` draw every frame and make the videos.
- Time standing still is nearly without colour. The first compression brings the colour back.
- After changing a line or a time: `node tools/opening/voices.mjs <takes>`, then `node tools/opening/sound.mjs <takes> <recordings> assets/opening/sound.mp3`. The chosen takes are in `tools/opening/picked.json`.
- After changing a scene: delete its frames, film it again and remake the video (the commands are at the top of `tools/opening/render.mjs`), for both `film.mp4` and `calm.mp4`. Then put their sizes in `src/opening-script.js`; a test checks them. Everyone looks the same each time, because each scene starts from a fixed seed.
