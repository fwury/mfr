# Hands-on examination: agreed design

Only what is listed under "Agreed" is settled. `docs/mechanics.md` describes what exists today.

**Built:** step 1, the controls; step 2, the 30 regions and the close-up; step 3, the felt findings (item 6); step 4, the seen and heard findings (item 7), including breathing you can hear without a stethoscope; step 5, the responder log roll (item 3) and lung sounds (item 9). A windpipe off the midline is only in practice patients, because no call has a cause for it yet.

**Changed since it was agreed, and built:** techniques have their own letter keys, listed first on the body part they belong to, and options that can't work there are left out. So the list is no longer identical everywhere. CSM is still never listed.

## What the player asked for (their words)

> For palpation in the rapid-body-survey/head-to-toe: I was thinking instead of manually clicking everywhere you palpate, you click to palpate one region of the body (for example, the top of the head would be one region, and the left upper leg would be another region. I'm thinking the regions would be: top of the head, temples, forehead, orbits, nasal bones, cheekbones, upper jaw, lower jaw, behind the ear, C-spine, collarbones, shoulders, scapulas (if accessible), breastbone, ribs, each quadrant of the abdomen, pelvis (one palpation down, then one palpation from the sides), each upper leg, each lower leg, each upper arm, each lower arm). There also have to be options to look inside the nostrils, mouth, and ears, and eventually to auscultate (with actual sounds). And to check CSM (cap refill on the fingers, which finger am i pressing?, can you wiggle your fingers? can you squeeze my hands?), which shouldn't be automatically prompted. There are also other possible findings that should be findable by the player reasonably upon inspection: things like DCAP-BTLS, non-midline trachea, JVD, subcutaneous emphysema, sucking chest wounds, instability/crepitus, bleeding, firmness/distention/guarding in the abdomen, open fractures, signs of a basilar skull fracture (a contraindication for NPAs, CSF otorrhea/rhinorrhea; things like periorbital contusions and Battle's sign are less likely in a first aid scenario since they take hours to show up). And whatever else I can't remember in the moment. And most of this is at MFR scope
>
> And there's another key press to check gloves for blood, which will cause you to lift your hands up so you can check the palms. But the sections of the body will be separate, for example you have to palpate each quadrant of the abdomen separately. 
>
> Also make sure you have the option to shear things. Maybe click is automatically to palpate, and there are keybinds to things like using trauma shears, etc. Or maybe, discuss whether it'd be better for clicking to not do anything at all, and for all possible actions relating to the hovered body part to require a specific key since there are multiple possible actions for each. I don't know how it works. Or maybe would your hands-on mode be better? I don't know, discuss what's better for training purposes and the useability of the game. 
>
> Also consider all the possible findings (DCAP-BTLS and other signs) and how they will show up in the game.

## Agreed

1. **Controls:** a click palpates one small region, H sweeps the hands over large areas for the rapid body survey, and keys do everything else. This replaces the menu that opens on a click today.
   - A dot in the centre of the screen marks the target. Esc is the only way to go back or let go.
   - The options are always beside the dot. The keys are in `docs/mechanics.md`, "Working on the body".
   - "Rest your fingers here" works anywhere, but a pulse is felt only over an artery.
   - Cap refill (**Q**) and squeezing a finger or toe (**E**) are techniques on every hand and foot, whatever the patient's condition. Movement is asked for from the general Talk list.
   - Options shown during a head hold stay as they are, because they depend on what the hands are doing.
   - G lifts the hands to check the palms for blood.
2. **Regions:** 30 clicks for a full head-to-toe. The head and face were 10 small regions at first, which were too hard to find, so each part now takes one click and its name gets a ✓ once you've felt it.

   | Area | Regions | Clicks |
   |---|---|---|
   | Head and face | Skull, ears (the ear and the bone behind it), face (eye sockets, nose, cheekbones), jaw | 4 |
   | Neck | C-spine, trachea | 2 |
   | Upper torso | Collarbones, shoulders, scapulas, breastbone, ribs | 5 |
   | Abdomen | Four quadrants, one click each | 4 |
   | Pelvis | Down from the front, then in from the sides | 2 |
   | Back | Rest of the spine | 1 |
   | Arms, each side | Upper arm, lower arm, wrist and hand | 6 |
   | Legs, each side | Upper leg, lower leg, ankle and foot | 6 |

   - Elbows and knees have no click of their own. *Detail to confirm:* the joint counts as part of both neighbouring regions, so an elbow or knee injury can be found from either one.
   - Paired areas (face, collarbones, shoulders, scapulas, ribs) are felt with both hands in one click. With one hand busy, only the clicked side is felt.
   - The ears and face stay separate because they decide whether an NPA is safe. Looking closely (**1**) at an ear or the nose shows any blood or clear fluid. The debrief gives marks for looking before putting in an NPA, and counts using one with a head or face injury, or with fluid from the nose or ears, as harm.
3. **Access:** not every region can be reached in every position. If the patient is on their back with C-spine concerns, they must be log rolled before the scapulas and spine can be palpated, and that log roll is **MFR only**.
4. **Helpers:** a partner (MFR) or bystander (SFA) can take over jobs such as pressure on a wound or holding C-spine, which frees your hands. A partner can do a jaw thrust; a bystander can't.

5. **Close-up:** every click-palpation shows a small close-up of the tissue under your fingers, with sound, whether or not anything is wrong. It has no words or highlighting.
   - Paired areas show left and right side by side.
   - It shows only what fingers would feel. Bruises, wounds and bleeding have to be spotted on the body itself.
   - Pain shows in the patient's face, movement and voice, not in the close-up.
   - H sweeps don't show it, so they miss subtle findings.

6. **Felt findings**, as shown in the close-up:

   | Finding | Close-up | Sound |
   |---|---|---|
   | Normal | Skin dips evenly and springs back; bone is smooth and still | Soft rustle |
   | Swelling | Raised, slower to dip than the other side | As normal |
   | Deformity | A step, dent or bump in the line of the bone | As normal |
   | Crepitus | Rough bone ends catch as you press | Coarse grating |
   | Instability | A piece of bone shifts when it should stay still | Soft clunk, or none |
   | Subcutaneous emphysema | Tiny bubbles move away under the skin; bone is normal | Fine crackling |
   | Tracheal deviation | Windpipe to one side of the notch above the breastbone | As normal |
   | Flail chest | One section of ribs sinks as the rest rises | Sometimes grating |
   | Firm abdomen | Barely dents, and stays that way | As normal |
   | Guarding | Soft at first, then tightens as you press | The patient may gasp |

   - Severity varies, and not every injury shows every sign.
   - Tenderness never appears in the close-up. An unresponsive patient may not react at all.
   - Thick clothing muffles findings: major deformity gets through, but crackling or a small step doesn't. A thin shirt makes little difference.
   - Repeatedly pressing a broken bone causes more pain each time.

7. **Seen and heard findings** appear on the patient's body, never in the close-up. "Look closely" only moves the view nearer.

   | Where | Finding | What you'd notice |
   |---|---|---|
   | Skin | Contusions, abrasions, punctures, burns, lacerations, swelling | Each has its own look, usually hidden until clothing is moved |
   | Skin | Hives, needle marks, medication patches | Small, easy to miss from a distance |
   | Bleeding | External bleeding | Spreading stain, a pool, or blood on your gloves |
   | Head | Possible basilar skull fracture | Clear or pink fluid from the nose or ear |
   | Head | Unequal pupils | One larger than the other, with the eyelids open |
   | Mouth and nose | Broken teeth, vomit, bitten tongue, soot | Seen only by looking inside |
   | Neck | JVD | Bulging neck veins, once the neck is uncovered |
   | Chest | Flail chest | One section moves opposite to the rest |
   | Chest | Sucking chest wound | Bubbling, and a sucking sound on each breath in |
   | Abdomen | Distension | A rounder, tighter-looking belly |
   | Limbs | Open fracture | A wound over the deformity, sometimes with bone visible |
   | Limbs | Loss of movement or feeling | A weak or missing response to CSM checks |
   | Other | Medical ID | A bracelet or necklace you have to look at to read |
   | Other | Incontinence | Wet clothing |

   - Signs depend on time: fresh contusions are faint redness; Battle's sign and periorbital bruising need hours.
   - Some findings are normal: mild neck vein filling lying flat, slightly unequal pupils, old scars and bruises.
   - Fluid can be ambiguous: CSF mixed with blood looks like thin blood, and a runny nose is also clear.
   - Quiet sounds need you close, and wind or a crowd can cover them.
   - Underwear always stays on, and no important finding is hidden under it.

8. **SFA and MFR:** the same findings appear at both levels. Only what the player is marked on changes.

   | Expected at both levels | Expected at MFR only |
   |---|---|
   | DCAP-BTLS, including swelling and open fractures | Tracheal deviation |
   | External bleeding, and checking gloves for blood | JVD |
   | Crepitus or instability noticed while palpating | Subcutaneous emphysema |
   | Firm, distended or guarded abdomen | Recognizing a flail chest |
   | Bubbling or sucking chest wound | Pupil size in mm and reactivity, with a penlight |
   | Fluid from the nose or ear | The back, by log roll, with C-spine concerns |
   | Unequal pupils, without a penlight | |
   | Inside the mouth, nose and ears | |
   | Hives, needle marks, patches, medical ID | |
   | CSM and incontinence | |

   - **SFA:** describe what was noticed; the medical term isn't needed. Missing an MFR-only finding costs nothing, and reporting one earns credit.
   - **MFR:** recognize it, act within scope, and include it in the handover.
   - Treatment scope doesn't change: a sucking chest wound is spotted and reported at SFA, but cared for at MFR only.

9. **Lung sounds:** an optional MFR extra, off by default, added after the rest of the examination works.
   - Take out the stethoscope, then hold a click on the chest or back to listen there. The back follows the same access rules as palpation.
   - It needs bare skin; clothing muffles and scratches, and a noisy scene makes it harder. No label says what is being heard.
   - Sounds: normal, wheezes, crackles, rhonchi, stridor, and reduced or absent on one or both sides. Use real recordings with a licence that allows it.
   - Never marked when off. When on, they support the handover but unlock no treatment outside MFR scope.
   - Stridor, audible wheezing, gurgling and snoring don't need a stethoscope, so they are in the main game at both levels.

10. **NPA:** ruled out by a suspected basilar skull fracture as well as by signs of facial trauma.
    - Suspect it with clear or pink fluid from the nose or ear after a head injury, bleeding from the ear after a significant blow to the head, or Battle's sign or periorbital bruising hours later. A blow to the head alone doesn't rule out an NPA.
    - Alternatives: jaw thrust with C-spine held, an OPA if there's no gag reflex, suction in the mouth only, and BVM ventilation if breathing is ineffective.
    - Inserting one anyway: exam mode allows it without warning and it loses marks as harmful treatment, but it isn't an automatic fail. Teaching mode flags it at once with the reason.

11. **Pelvis:** pressed gently, once.
    - Look and ask first. Press down from the front, then inward from the sides only if the first press was stable and painless.
    - Stop at any instability or pain, and don't press again. Pressing on causes more pain and internal bleeding, and loses marks.
    - Skipping the press costs nothing if a fracture is already suspected, reported and treated as one.
    - Likely fracture: SFA reports it and keeps the patient still; MFR also uses padding or a pelvic binder.
    - Exam mode gives no warning. Teaching mode flags pressing again after instability or pain.

**How the log roll was built:** M, “Log roll, to look at the back”, at MFR only, or ask the partner out loud. A free partner, or else a bystander, kneels on the far side, rolls the patient towards themselves and holds them there, so the back faces the player and both hands are free. Laying them flat, or telling the helper to stop, ends it. Nothing in the game mentions the head; the debrief marks it if it wasn’t held. At SFA, rolling someone alert with a possible spinal injury onto their side loses marks.

**How lung sounds were built:** `src/lungs.js` decides what each side sounds like, from the condition and the signs already shown. Recordings and credits are in `assets/sounds/`. In the handover, lung sounds only count if the extra is on and the player mentions them.

**To confirm:** `docs/scope.md` allows a log roll into the recovery position at both levels. The assumption is that this stays, and only log rolling to examine the back is MFR only.

## Still open

- **Check against the St. John manuals:** the NPA rule and pressing the pelvis. If the manual says never to press the pelvis, that wins, and it becomes look-and-ask only.
- **Lung recordings:** chosen by their labels and the shape of the sound, not by ear. Someone trained should listen to all five kinds.

Every topic has been discussed. The player asked for step 1 to be built; each later step starts once they've tried the one before.
