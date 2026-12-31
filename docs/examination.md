# Hands-on examination: open design discussion

Only what is listed under "Agreed" is settled; the rest of the proposal is still open. Only the H "hands-on" sweep is built. `docs/mechanics.md` describes what exists today.

## Agreed

1. **Controls:** a click palpates one small region, H sweeps the hands over large areas for the rapid body survey, and keys do everything else. This replaces the menu that opens on a click today. The exact key letters are not settled: E and R already have other uses in the game.

## What the player asked for (their words)

> For palpation in the rapid-body-survey/head-to-toe: I was thinking instead of manually clicking everywhere you palpate, you click to palpate one region of the body (for example, the top of the head would be one region, and the left upper leg would be another region. I'm thinking the regions would be: top of the head, temples, forehead, orbits, nasal bones, cheekbones, upper jaw, lower jaw, behind the ear, C-spine, collarbones, shoulders, scapulas (if accessible), breastbone, ribs, each quadrant of the abdomen, pelvis (one palpation down, then one palpation from the sides), each upper leg, each lower leg, each upper arm, each lower arm). There also have to be options to look inside the nostrils, mouth, and ears, and eventually to auscultate (with actual sounds). And to check CSM (cap refill on the fingers, which finger am i pressing?, can you wiggle your fingers? can you squeeze my hands?), which shouldn't be automatically prompted. There are also other possible findings that should be findable by the player reasonably upon inspection: things like DCAP-BTLS, non-midline trachea, JVD, subcutaneous emphysema, sucking chest wounds, instability/crepitus, bleeding, firmness/distention/guarding in the abdomen, open fractures, signs of a basilar skull fracture (a contraindication for NPAs, CSF otorrhea/rhinorrhea; things like periorbital contusions and Battle's sign are less likely in a first aid scenario since they take hours to show up). And whatever else I can't remember in the moment. And most of this is at MFR scope
>
> And there's another key press to check gloves for blood, which will cause you to lift your hands up so you can check the palms. But the sections of the body will be separate, for example you have to palpate each quadrant of the abdomen separately. 
>
> Also make sure you have the option to shear things. Maybe click is automatically to palpate, and there are keybinds to things like using trauma shears, etc. Or maybe, discuss whether it'd be better for clicking to not do anything at all, and for all possible actions relating to the hovered body part to require a specific key since there are multiple possible actions for each. I don't know how it works. Or maybe would your hands-on mode be better? I don't know, discuss what's better for training purposes and the useability of the game. 
>
> Also consider all the possible findings (DCAP-BTLS and other signs) and how they will show up in the game.

   - *Changed since (practice-ground branch, commit 7f4ac2c):* a dot in the centre of the screen marks the target. Looking at a body part lists its main options beside the dot, each on a number key, and a click opens the full list. Esc is the only way to close, let go or put away. Shears cut off a whole garment. The player asked for more on-screen prompting of keys.
   - *Conflicts to settle:* there, a click opens a list instead of palpating, and the list changes with the body part, so hands and feet offer CSM. *Suggested, not agreed:* click palpates, and the on-screen list is identical for every body part, with the CSM questions in Talk.
2. **Regions:** 36 clicks for a full head-to-toe.

   | Area | Regions | Clicks |
   |---|---|---|
   | Head and face | Top of head, back of head, temples, forehead, orbits, nasal bones, cheekbones, upper jaw, lower jaw, behind the ears | 10 |
   | Neck | C-spine, trachea | 2 |
   | Upper torso | Collarbones, shoulders, scapulas, breastbone, ribs | 5 |
   | Abdomen | Four quadrants, one click each | 4 |
   | Pelvis | Down from the front, then in from the sides (whether to press it is still open) | 2 |
   | Back | Rest of the spine | 1 |
   | Arms, each side | Upper arm, lower arm, wrist and hand | 6 |
   | Legs, each side | Upper leg, lower leg, ankle and foot | 6 |

   - Elbows and knees have no click of their own. *Detail to confirm:* the joint counts as part of both neighbouring regions, so an elbow or knee injury can be found from either one.
   - Paired areas (face, collarbones, shoulders, scapulas, ribs) are felt with both hands in one click. With one hand busy, only the clicked side is felt.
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

**To confirm:** `docs/scope.md` allows a log roll into the recovery position at both levels. The assumption is that this stays, and only log rolling to examine the back is MFR only.

## Proposal so far

I'd use two kinds of touch: **a click carefully palpates one spot, and a quick sweep does the rapid survey**. The sweep is built and tested (key H). Click-to-palpate, the smaller regions and most of the findings below are not.

### Which controls work best
| Option | Verdict |
|---|---|
| Sweeping only | Fast and natural, but the game can't tell a deliberate check from a passing mouse. |
| A key for everything, click does nothing | An extra key on every palpation tests your memory of the keyboard, not first aid. |
| **Click palpates, keys do the rest** | Best for head-to-toe: deliberate, quick, and clear about what you skipped. |

- **Rapid survey:** press H and sweep over large areas, such as the whole face. You'd catch blood, major deformity, severe pain and obvious instability. Subtle findings would be missed, and the game won't say so.
- **Head-to-toe:** click each small region.

### Proposed keys
The same list shows for every body part, so it never hints. Right-click opens the same list for mouse use.

| Input | Action |
|---|---|
| Click | Palpate |
| Hold click | Keep your hand there: direct pressure, a pulse, or blanching a nail |
| E | Look closely, including inside the nostrils, mouth and ears |
| R | Move clothing aside |
| V | Cut clothing with the shears |
| Z | Slide a hand underneath |
| G | Lift your hands and check your palms for blood |

- **CSM:** "Which finger am I touching?", "Wiggle your fingers" and "Squeeze my hands" move to the general Talk list. The hand menu currently offers some of these, which is a prompt.

### Scope points to settle
- **Pelvis:** some protocols advise against pressing it, or against repeating it once it's unstable. Please check what your St. John manual says.

**Waiting on the player:** whether the on-screen list is identical for every body part, then the pelvis. Nothing gets built until the player says so.
