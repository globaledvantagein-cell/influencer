# Sessions and scheduled tasks

| Chat | Session id | Role |
|---|---|---|
| **Mind** | session_01G6gkTWqbtKLgzAWqxCfR8c | The brain: owner's main chat; rules, kit, schedule, weekly decisions |
| **EJG · Dispatcher** | session_01G6gkTWMeNcWpPkenQtPv2K | Receives video/analyst timers and `approve <video-id>`; starts fresh job chats |
| **EJG · Research** | session_01G6gkTTofyTV2w879eDKxEE | Weekly research: own numbers + what wins for others; applies low-risk improvements, sends bigger ones to Mind |
| **EJG · Social** | session_01G6gkTXLyEacGAFM8J13tYT | Instagram + Facebook: daily image post, Short cross-posts, safety net; owner approves posts here |

Connected accounts (vidIQ): Instagram @globaledvantagein (29331937216433987), Facebook Page "English Jobs Germany"
(1397216923483239).

Scheduled tasks (cron in Europe/Berlin; the weekday lives here, never in the job text):

| Task | Cron | Fires into | Message | Id |
|---|---|---|---|---|
| Video Short (for tomorrow) | `40 18 * * 0-5` | Dispatcher | `DISPATCH video-short` | trig_01QnqN5NW7ryZcaiR6NEFAvf |
| Long video + teaser (for Sunday) | `10 16 * * 6` | Dispatcher | `DISPATCH video-long` | trig_01H8XwDcuKkodQPA1EForJ4h |
| Weekly research | `40 19 * * 0` | Research | `DISPATCH weekly-research` | trig_01GMfhSGhWw8FxRYLzhH76b7 |
| (off) old weekly review | `40 19 * * 0` | Dispatcher | `DISPATCH weekly-review` | trig_01N2wuLWZKQHjizpLFKreJrk, disabled |
| Research data | Sun 17:20 | GitHub Actions | `research.yml` | — |
| Image post | `40 11 * * *` | Social | `DISPATCH ig-post` | trig_01TsW96q8c33XrJgbtKb4noy |
| Short cross-post | `10 17 * * *` | Social | `DISPATCH social-short` | trig_017WGkdo9P17tjS6MnXB4naX |
| Safety net | `10 21 * * *` | Social | `DISPATCH social-safety-net` | trig_018dE3yrCQEe3dFuz1PU25jQ |
| Weekly oversight | `40 20 * * 0` | Mind | check Research's changes | trig_01Atn8gc5PicPmKDtgGQk7jn |
| Video check for tomorrow (safety net) | `40 22 * * *` | Dispatcher | `DISPATCH video-check` | trig_01CgPtk47aUf9rfNgf53FPqj |

The DB snapshot (05:10) runs in GitHub Actions (`data.yml`), not as a chat.

## Dispatcher log (last 30)
- 2026-11-29 19:40 weekly-review → session_01G6gkTVPxWjYxzkJwCTpw7j · EJG · weekly-review · 2026-11-29
- 2026-11-29 20:26 video-short (test run, from Mind) → session_01G6gkTXHFUxkxQp9iehLxpr · EJG · video-short · 2026-11-29 eg001-product-this-week
- 2026-11-30 08:40 video-short (launch override) → session_01G6gkTU5EM2hYrMXgXvw6i2 · EJG · video-short · 2026-11-30 launch
- 2026-11-30 session_01G6gkTU5EM2hYrMXgXvw6i2 died (5-hour usage limit) before render
- 2026-12-01 08:40 video-short (finish eg002, override) → session_01G6gkTVwV4vXqqmU3tD7k1u · EJG · video-short · 2026-12-01 eg002 finish
- 2026-12-02 08:41 video-short → session_01G6gkTUnQrL1cpoxRLfLWcU · EJG · video-short · 2026-12-02 news
- 2026-12-02 18:41 video-short (for 2026-12-03) → session_01G6gkTWsi99t1xh9JwRvqao · EJG · video-short · 2026-12-03 role-spotlight
- 2026-12-03 18:41 video-short (for 2026-12-04) → session_01G6gkTUhTgqR8pLbCxpm9hY · EJG · video-short · 2026-12-04 study
- 2026-12-04 18:40 video-short (for 2026-12-05) → session_01G6gkTWw6YNFsvc42BKjYZL · EJG · video-short · 2026-12-05 living
- 2026-12-05 16:10 video-long (for 2026-12-06) → session_01G6gkTXXcC3RWsHheWgtiLT · EJG · video-long · 2026-12-06 product
- 2026-12-06 18:40 video-short (for 2026-12-07) → session_01G6gkTUUz6fqecGZ2xNMb1U · EJG · video-short · 2026-12-07 jobs-week
- 2026-12-06 22:40 video-check: eg008-jobs-week-visa-sponsorship rendered, NOT uploaded (YouTube token expired; owner action needed)
- 2026-12-07 18:40 video-short (for 2026-12-08) → session_01G6gkTVpqUN2rdU2pvmHGEQ · EJG · video-short · 2026-12-08 career-guide
- 2026-12-07 22:40 video-check: eg009-career-guide-probezeit rendered, NOT uploaded (YouTube token expired)
- 2026-12-08 18:40 video-short (for 2026-12-09) → session_01G6gkTWZZjrSdH8rwnsPRGK · EJG · video-short · 2026-12-09 news
- 2026-12-08 22:40 video-check: eg010-news-chancenkarte-points rendered, NOT uploaded (YouTube token expired)
- 2026-12-09 18:40 video-short (for 2026-12-10) → session_01G6gkTVWzfcAQGbN17mVh83 · EJG · video-short · 2026-12-10 role-spotlight
- 2026-12-09 22:40 video-check: eg011-role-spotlight-mechanical-engineer rendered, NOT uploaded (YouTube token expired)
- 2026-12-10 18:40 video-short (for 2026-12-11) → session_01G6gkTXHQvDUJANUx2HtVZa · EJG · video-short · 2026-12-11 study
- 2026-12-11 backlog: eg008 public 11 Dec; eg009 12th, eg010 14th, eg011 15th, eg012 16th scheduled (overrides)
- 2026-12-12 16:10 video-long (for 2026-12-13) → session_01G6gkTX5yLJ3fiEzCCpB3d5 · EJG · video-long · 2026-12-13 product
