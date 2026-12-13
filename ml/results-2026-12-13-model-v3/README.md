# Model v3 (YOLO11n) trained on the owner's own parts, 2026-12-13

Numbers only. No image or video of the owner is stored in this repository (her rule).

## Training data
- 184 frames from 3 iPad Camera-app clips of her own board, LED and blue resistor (labels were drafted from colour, then checked by eye), plus the public training set (sparaj333 dataset) twice.
- yolo11n.pt, 30 epochs, 640 px, CPU, seed 0.
- Rollback: `lab/miras-parts-v2.onnx` is the previous model (the live one before this change). `lab/miras-parts-v1.onnx` is still v1.

## Held-out test: a 4th clip she filmed separately (IMG_5715), never used for training
104 frames sampled (1 per second). A frame counts only if the box is on the right object (the same size filter as the lab page).

| | v2 (old) conf>=0.35 | v3 (new) conf>=0.35 | v2 conf>=0.6 | v3 conf>=0.6 |
|---|---|---|---|---|
| Her blue resistor found (24 frames) | 0 / 24 | 20 / 24 | 0 / 24 | 18 / 24 |
| Her LED found (44 frames) | 27 / 44 | 21 / 44 | 9 / 44 | 8 / 44 |
| LED box in the wrong place (frames) | 6 | 0 | 1 | 0 |
| Resistor box in the wrong place (frames) | 1 | 0 | 0 | 0 |
| "LED" seen when no LED is in view (25 frames) | 2 | 0 | 0 | 0 |

## Same held-out clip, all 414 frames (4 per second), frames with any box at conf>=0.35 (no Arduino and no wires are in this clip)
| | v2 | v3 |
|---|---|---|
| board found | 272 | 325 |
| "arduino" (none in view, so all false) | 166 | 20 |
| "wire" (none in view, so all false) | 180 | 163 |

## Public test split (14 images, other people's setup), mAP50 from ONNX
| class | v2 | v3 |
|---|---|---|
| board | 0.931 | 0.968 |
| led | 0.926 | 0.923 |
| arduino | 0.972 | 0.958 |
| resistor | 0.944 | 0.901 |
| wire | 0.899 | 0.865 |
| all | 0.934 | 0.923 |

## Honest limits
- One test clip, one room, one light. Arduino and wires of her setup were not in her clips, so they were not trained on her parts.
- LED recall on her LED went down (27 -> 21 at 0.35) while wrong LED boxes went to zero.
- Not yet tried live on the iPad.
- Coach browser tests on the DRAWN (cartoon) board: v3 does not call the drawn board a board (v2 did, at 0.60). Over 3 runs each: steady.js failed 2/3 with v3 vs 0/3 with v2 (the re-pin after a board shift), rail-errors.js "hand moving" check failed 3/3 with v3 vs 1/3 with v2. Logic tests, any-column (30/30) unchanged. On the real clip v3 finds the board more often (table above).
