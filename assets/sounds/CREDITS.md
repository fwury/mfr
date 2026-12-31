# Lung sounds

Real recordings of patients, shared under the Creative Commons Attribution 4.0 licence (https://creativecommons.org/licenses/by/4.0/). Changes made: one breath cut from each, trimmed, filtered below 70 Hz, faded, evened out in volume, and saved as MP3. `tools/lung-sounds.py` does all of this.

- `normal`, `crackles`, `rhonchi`, `stridor`: **HF_Lung_V1**, Heroic-Faith Medical Science Co. Ltd. and the Taiwan Society of Emergency and Critical Care Medicine. Hsu F.-S., Huang S.-R., Huang C.-W., et al. (2021), PLoS ONE 16(7): e0254134. https://gitlab.com/techsupportHF/HF_Lung_V1
  Recordings: `steth_20190815_10_00_37`, `steth_20190811_10_33_17`, `trunc_2019-08-21-10-35-06-L4_13`, `trunc_2019-08-21-10-05-00-L2_7`. Its makers say the labels aren't confirmed ground truth, so these four were also chosen by the shape of the sound.
- `wheeze`: **A dataset of lung sounds recorded from the chest wall using an electronic stethoscope**, Fraiwan M., Fraiwan L., Khassawneh B., Ibnian A. (2021), Mendeley Data V3. https://doi.org/10.17632/jwyy9np4gv.3
  Recording: `DP64`, asthma, expiratory wheeze.

Both were downloaded from a public copy (https://huggingface.co/datasets/test-authoring/lung-sound-flags-pooled-annotation-schemes). The second one's checksum matches the publisher's; the first was repacked by whoever made the copy, so it couldn't be checked that way.

# Around you

The background recordings in `around/` are by Joseph Sardin, BigSoundBank.com, released under CC0 1.0 (https://bigsoundbank.com/licenses.html). Changes made: half a minute cut from each, rumble and the highest treble filtered out, evened in volume, and saved as MP3. `tools/ambience.py` lists which recording each one comes from and does all of this.
