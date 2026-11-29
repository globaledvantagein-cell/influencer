# youtube/ — YouTube

| File | What it does |
|---|---|
| `auth.py` | One-time login on your own computer → refresh token (instructions at the top of the file). |
| `client.py` | Upload, thumbnail, captions, status, comments, stats, trending tags. Keys from env vars only. |
| `publish.py` | `upload` (private while approval is on) · `make-public` · `after-live` (comment + `live`). |

Runs inside `.github/workflows/publish.yml`. Notes:
- Custom thumbnails need a phone-verified channel (YouTube → Settings → Channel → Feature eligibility).
- The API can't pin comments — pin the question comment in YouTube Studio.
- New Google Cloud projects get 10,000 API units a day; an upload costs far more than other calls (check the current quota table) — one video a day is well inside it.
