#!/usr/bin/env python3
"""One-time Google login → refresh token for the channel. Run this ON YOUR OWN COMPUTER (it opens a browser).

1. Google Cloud Console → new project → enable "YouTube Data API v3" and "YouTube Analytics API".
2. OAuth consent screen: External, add your Google account as a test user. Then PUBLISH the app ("In production"),
   otherwise the refresh token expires after 7 days.
3. Credentials → Create OAuth client ID → Desktop app → download JSON as secrets/client_secret.json
4. pip install google-auth-oauthlib && python youtube/auth.py
   Log in with the Google account that owns the YouTube channel.
5. The token is saved to secrets/youtube_token.json (gitignored). It is NOT printed.
   Add three GitHub Actions secrets from that file: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN.
   Then delete the local file if you like.
"""
import json
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow

ROOT = Path(__file__).resolve().parents[1]
SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
]

if __name__ == "__main__":
    flow = InstalledAppFlow.from_client_secrets_file(str(ROOT / "secrets" / "client_secret.json"), SCOPES)
    creds = flow.run_local_server(port=0, prompt="consent", access_type="offline")
    out = ROOT / "secrets" / "youtube_token.json"
    out.write_text(json.dumps({"client_id": creds.client_id, "client_secret": creds.client_secret,
                               "refresh_token": creds.refresh_token}))
    out.chmod(0o600)
    print(f"Saved to {out}. Copy the three values into GitHub → Settings → Secrets → Actions as "
          "YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN. Never paste them into a chat.")
