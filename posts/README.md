# posts/ — one folder per Instagram image post

Instagram gets **image posts only** (single images and carousels) plus the **same Shorts** as Reels.
No Instagram-only videos; the Sunday long video is never posted there.

Folder name = post id: `ig<YYYYMMDD>-<type>`, e.g. `ig20261207-jobs`. Types follow `config/calendar.json` →
`instagram_image_posts` (jobs, checklist, news, salary, student, mythfact, numbers, new-service).

| File | What it is |
|---|---|
| `spec.json` | `{"series", "source", "slides": [...]}` — slide types and fields: `render/remotion/KIT.md` → "Instagram posts" |
| `caption.md` | The caption: hook on line 1, 3–6 short lines, CTA "Link in bio → englishjobsgermany.com", then 3–8 hashtags |
| `factsheet.md` | Same table as videos (`videos/README.md`); every number on a slide must be in it or in `state/data/` |

Make the Monday jobs carousel straight from the DB snapshot:

```bash
python render/pipeline/render_post.py --jobs-from state/data/latest.json --spec-only --out posts/ig<date>-jobs
```

Check: `python meta/check_post.py posts/<post-id>` → must print PASS. Push to `main`: `post.yml` renders the
slides on GitHub Actions and pushes them to the `handoff/<post-id>` branch. Public slide URLs (the Meta Graph API fetches these):
`https://raw.githubusercontent.com/globaledvantagein-cell/influencer/handoff/<post-id>/slide_01.jpg`
