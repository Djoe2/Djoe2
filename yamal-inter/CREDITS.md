# Credits and sources

| Asset | Source | Licence |
|---|---|---|
| Player bodies, skin, eyes, brows, short hair, clothing base | MakeHuman base mesh and system assets via MPFB; faces reshaped, shirts cloth-simulated, kits recoloured and curls made for this project | CC0 |
| All player movement (sprints, cuts, spin, defensive shuffles, kick, celebration run) | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH conversions from github.com/una-dinosauria/cmu-mocap; about 420 captures matched and joined per player in `tools/motion.py`. Arms in the celebration, Thuram's hands and the keeper's reach are posed on top | Free to use |
| Fonts | Anton, Barlow Condensed, Libre Baskerville | SIL OFL 1.1 |
| Renderer | three.js | MIT |
| Voice | ElevenLabs, "Russell - Dramatic British TV" | ElevenLabs account terms |
| Real footage inserts (boots dribbling, penalty strike, goal net) | Mixkit: [43484](https://mixkit.co/free-stock-video/player-dribbling-in-a-one-on-one-in-a-soccer-43484/), [43494](https://mixkit.co/free-stock-video/close-shot-of-a-soccer-player-shooting-a-penalty-43494/), [43495](https://mixkit.co/free-stock-video/penalty-kick-seen-from-behind-the-goal-nets-43495/). Fetched by `tools/clips.sh`, labelled STOCK FOOTAGE on screen | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) |
| Shirt folds | Simulated cloth, `tools/drape_kits.py` (Blender) | Original |
| Music, crowd and sound effects | Synthesised in `tools/mix.py` | Original |
| Stadium, pitch, ball, goal, graphics | Made in code for this project | Original |

No match broadcast footage, club crests or competition marks are used. The stock clips do not show Yamal or this match; manufacturer marks on their boots, ball and pitchside boards are visible for moments. Players are stylised 3D characters.

## Match facts
Barcelona 3-3 Inter, Champions League semi-final first leg, 30 April 2025. Yamal, 17, made it 1-2 in the 24th minute, off the far post.

| Claim in the reel | Basis |
|---|---|
| He beats Thuram, then Mkhitaryan, and cuts inside | AFP / France 24; EFE ("una duda de Mkhitaryan") |
| Four Inter players around him | Semana ("marcado por cuatro hombres de Inter"); EFE adds two who did not get across in time |
| Calhanoglu (20) nearest at the strike; 32 and 15 close by; nobody on the ground | Public preview frames of the goal on YouTube (LMu9x6HsSQc, rLg_xkttk5U) |
| Inside the box, curled, in off the far post | ESPN match report; AFP / France 24 |
| Youngest Champions League semi-final scorer at the time | ESPN, France 24, beIN Sports |
| 17 years 291 days; previous record Mbappé, 18 years 140 days | Opta Analyst, beIN Sports |
| His 100th Barcelona appearance | UEFA.com; Opta Analyst |
| "We had to put three players on him" (Simone Inzaghi; shortened, the sentence continues "and keep an eye on him for the full 90 minutes") | [beIN Sports, 30 April 2025](https://www.beinsports.com/en-us/soccer/uefa-champions-league/articles-video/inzaghi-full-of-praise-for-lamine-yamal-he-s-a-once-in-50-years-talent-2025-04-30) |
| Goal mouth 7.32 m wide | IFAB Laws of the Game, Law 1 |

Reports differ on one point: ESPN Deportes names Barella, not Mkhitaryan, as a player he dribbled past.
The six-second length, distances, Sommer's exact movement and the precise defender positions are a dramatised reconstruction, not tracking data.

## Rebuild
```
npm install
# only to change the movement: clone una-dinosauria/cmu-mocap and put the .bvh files you want in one folder
node tools/dump_paths.js paths.json && python3 tools/motion.py <bvh folder> paths.json assets assets/motion.json
export NODE_PATH=$(npm root -g)
bash tools/clips.sh <work folder>
node tools/render.js out 0 1
python3 tools/mix.py assets/vo.mp3 mix.wav
ffmpeg -framerate 30 -i out/%05d.jpg -i mix.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest reel.mp4
```
