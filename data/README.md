# data/ — the site's database, read-only

`fetch.py` runs only in `.github/workflows/data.yml` with the `MONGODB_URI` secret.

1. Run the **data** workflow by hand with mode **discover** → the log lists collection and field **names**
   (never values).
2. Fill `config/mongo_map.json` with the right database, collections and field names.
3. The daily run writes `state/data/latest.json`: active/new job counts, top cities and categories, up to 25 new
   jobs (public ad fields only), and services that are new since the last run.

Privacy: only fields listed in `mongo_map.json` are requested from the DB, and every value is scrubbed of email
addresses and phone numbers. Use a database user with the `read` role on one database only.

`python data/fetch.py fetch --demo` builds `state/data/demo.json` from fake data for testing (not committed).
