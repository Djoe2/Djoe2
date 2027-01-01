# Credits and sources

| Asset | Source | Licence |
|---|---|---|
| Player bodies | MakeHuman base mesh via MPFB, kits and hair made for this project | CC0 |
| Running and kicking motion | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH conversions | Free to use |
| Fonts | Anton, Barlow Condensed, Libre Baskerville | SIL OFL 1.1 |
| Renderer | three.js | MIT |
| Voice | ElevenLabs, "Russell - Dramatic British TV" | ElevenLabs account terms |
| Music, crowd and sound effects | Synthesised in `tools/mix.py` | Original |
| Stadium, pitch, ball, goal, graphics | Made in code for this project | Original |

No broadcast footage, club crests, sponsor logos or competition marks are used. Players are stylised 3D characters.

## Match facts
Barcelona 3-3 Inter, Champions League semi-final first leg, 30 April 2025. Yamal, 17, made it 1-2 in the 24th minute, off the far post.
Sources: France 24, AFP via Prothom Alo, beIN Sports, ESPN.

The six-second length, distances and defender positions are a dramatised reconstruction, not tracking data.

## Rebuild
```
npm install
export NODE_PATH=$(npm root -g)
node tools/render.js out 0 1
python3 tools/mix.py assets/vo.mp3 mix.wav
ffmpeg -framerate 30 -i out/%05d.jpg -i mix.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest reel.mp4
```
