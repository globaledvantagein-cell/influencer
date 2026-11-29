# audio/

| File | What it does |
|---|---|
| `narrate.py` | Chatterbox reads the script sentence by sentence with `voices/ref.wav`; Kokoro is the fallback. Speeds up by `config/channel.json → voice.speed`. |
| `music.py` | Original music bed synthesised per video (seeded by id) + whoosh/pop SFX. No samples, no copyrighted music. |
| `mix.py` | Voice + ducked bed + SFX on the spoken word, two-pass loudnorm to −14 LUFS, peaks ≤ −1 dBTP. |
| `voices/ref.wav` | **Not added yet.** 10–15 s of clean speech in a voice we have the rights to (your own, or a voice actor's with written permission). Until it exists, Chatterbox's built-in default voice is used. |

The skipped-word guard lives in `render/pipeline/build.py`: Chatterbox → word match ≥ 85 %? → retry with a new seed →
Kokoro fallback. A video is never blocked by the voice.
