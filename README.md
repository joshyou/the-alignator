# THE ALIGNATOR

*Formerly the Federator. The dual mandate lives on.*

Ben Bernanke joined Anthropic's Long-Term Benefit Trust, and someone handed him a
GPU jetpack. A retro pixel side-scroller about the one tradeoff that matters:
**scale fast and the shoggoth grows; ease off and the field freezes over.**

An unofficial parody homage to the WSJ's
[The Federator](https://graphics.wsj.com/thefederator/) (2013). All code and pixel
art here are original. Not affiliated with the Fed, the WSJ, or (probably) Anthropic.

## Run it

Just open `index.html` in a browser — it's fully self-contained (no build, no
network). Or serve it:

```sh
python3 -m http.server 8917
# → http://localhost:8917
```

## Publish / share

`dist/the-alignator-artifact.html` is the whole game inlined into one
artifact-ready file (no doctype/head/body — the artifact wrapper adds those).
From any Claude Code session (e.g. under a Team account), just ask:

> Publish the-alignator/dist/the-alignator-artifact.html as an artifact
> (title THE ALIGNATOR, favicon 📎)

To regenerate it after changing `game.js`: keep everything before the
`<script>` line and after the closing `</script>`, and re-paste `game.js`
between them — or ask Claude to rebuild it. The same file also works for
GitHub Pages / itch.io / Netlify if renamed to `index.html` (or just deploy
this whole folder as-is).

## How to play

| Key | Action |
| --- | --- |
| **SPACE** (hold) | Fire the jetpack — scale compute, accelerate AI progress |
| release | Coast down — do safety research, cool the risk |
| **P** | Pause |
| **M** | Mute |
| **R** | Back to instructions |

### The mapping

| The Federator (2013) | The Alignator (2026) |
| --- | --- |
| Interest rate | Training compute (FLOP) |
| Inflation pufferfish, 2% target | **Risk shoggoth**, 2% target — grows as the smiley mask slips |
| Unemployment, 5% ideal | **Stagnation**, 5% ideal — too much caution brings AI winter |
| QE Chopper drops money | **GPU Chopper** airdrops chips (+progress, −stagnation, a little +risk) |
| — | **RSP scrolls** (−risk), **interp lenses** (−risk, slows the danger for 10s) |
| — | **Paperclips** — do NOT grab the paperclips |

Altitude is your policy stance: fly high to scale (progress and risk climb),
fly low to play it safe (risk cools, stagnation climbs). Difficulty scales with
your cumulative training compute — capabilities outpace safety, who knew.

### Endings

- **Risk hits 100%** → `ALIGNMENT FAILURE` — the mask slips.
- **Stagnation hits 100%** → `AI WINTER` — the GPUs gather dust.
- **Progress hits 100%** (the checkered flag) → `SAFE AGI ACHIEVED` — the
  long-term benefits flow to everyone.

Good luck, Chairman.
