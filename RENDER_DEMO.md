# Free demo deployment: Render + Neon

One Render web service runs the API and serves the frontend. Neon hosts PostgreSQL. No Docker is needed.
This setup is for demos and testing only. The client portal app is not included.

## 1. Create the database (Neon)

1. Sign up at <https://neon.com> and create a project in **AWS Singapore**, with PostgreSQL 17.
2. Open **Connect**, turn **Connection pooling off**, and note the host, database, user and password.
   The host must not contain `-pooler`: Worklenz uses `LISTEN`, which does not work through the pooler.

## 2. Deploy (Render)

1. Push this branch to GitHub.
2. In <https://dashboard.render.com>, choose **New > Blueprint** and select the repository and branch.
3. Enter `DB_HOST`, `DB_NAME`, `DB_USER` and `DB_PASSWORD` from Neon. The other settings come from `render.yaml`.
4. Apply. The build also creates the database tables. Later deploys keep existing data.
5. Open the `https://....onrender.com` address and sign up.

If you use another Neon region, change `region` in `render.yaml` before the first deploy.

## Limits

- The service sleeps after 15 minutes without traffic and takes about a minute to wake. Scheduled jobs do not run while it sleeps.
- Uploaded files are lost on every restart, sleep and redeploy.
- Do not keep the service awake with pings: that uses up Neon's monthly compute hours.
- Email is off. Render's free plan blocks ports 25, 465 and 587, so use an SMTP provider that offers port 2525:
  set `EMAIL_PROVIDER=smtp`, `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT=2525`, `SMTP_SECURE=false`, `SMTP_USER` and `SMTP_PASSWORD`.
- Automatic deploys are off. Use **Manual Deploy** in Render after pushing changes.

## Troubleshooting

- **Clone fails on the `docs` submodule:** it points to a private repository. On the deploy branch only, run
  `git rm --cached docs`, delete `.gitmodules`, commit and push.
- **"Existing database has no recorded Node migration history":** the database already has tables but no migration history. Use a new, empty Neon database.
- **Out of memory at runtime:** the free plan has 512 MB. Use a larger plan or a VM.
