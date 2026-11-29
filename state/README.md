# state/ — the pipeline's memory

Chats forget everything, so every record lives here.

| File | What it is |
|---|---|
| `videos.json` | Every video: id, slot, format, status (`scripted` → `produced` → `private` → `live`), YouTube id, publish time. Used to avoid repeats and double posts. |
| `topics.json` | Topic ideas per slot, and when each was last used. |
| `data/latest.json` | Today's database snapshot (public job/service fields only). Written by `data.yml`. |
| `data/<date>.json` | Daily snapshots, kept 30 days. |
| `learnings.md` | What worked and what didn't, newest first. Every chat reads the top 20 lines. |
| `sessions.md` | Long-running chats (dispatcher, Instagram) and scheduled tasks. |
| `instagram_posts.json` | Log of every Instagram post. |
| `music_registry.json` | Music seeds already used. |
| `analytics/` | Weekly YouTube + Instagram snapshots. |
