# Smart Medical Assistant (Frontend)

This is the Next.js frontend for the Smart Medical Assistant. Users sign up
or log in, describe their symptoms, and get structured guidance back from
the API, which is backed by a local LLM.

This tool gives general information only. It is not a replacement for
professional medical advice.

## Setup

1. Copy the example env file and fill in the values:

       cp .env.example .env.local

2. Install dependencies and start the dev server:

       npm install
       npm run dev

The app runs at http://localhost:3000. It expects the API server (see
`../server`) to be running and reachable at `API_URL`.

## Environment variables

Set these in `.env.local`:

- `API_URL`: URL of the Node.js API server, e.g. `http://localhost:3001`

## Authentication

Auth is handled by the API server: `app/actions.js` calls
`/api/auth/login` and `/api/auth/register`, then stores the returned JWT in
an `httpOnly` cookie. `proxy.js` reads that cookie on every request to
`/dashboard` and `/history` and redirects to `/login` if it's missing (and
away from `/login`/`/register` if the user is already signed in).

## Main files

- `app/page.js`: the landing page.
- `app/login/page.js`, `app/register/page.js`: auth pages.
- `app/dashboard/page.js`, `app/assistant.js`: the symptom-checker form and
  follow-up chat.
- `app/history/page.js`, `app/history/HistoryList.js`: past symptom checks.
- `app/actions.js`: server actions that call the API (auth, generate,
  history, follow-up).
- `proxy.js`: route protection based on the auth cookie.
