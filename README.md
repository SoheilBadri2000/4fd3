# Smart Medical Assistant

A web app that turns a plain-language description of symptoms into
structured, calm guidance instead of a wall of search results: an urgency
level, possible explanations, warning signs to watch for, and suggested next
steps. Every check is saved to the user's account, and users can ask
follow-up questions about their result in a simple chat.

This tool provides general information only. It is not a substitute for
professional medical advice, diagnosis, or treatment.

## How it works

The app is split into three services:

- **web** - Next.js frontend. Handles the UI, authentication cookies, and
  talks to the API server.
- **server** - Node/Express API backed by MongoDB. Handles user accounts
  (JWT auth) and proxies symptom requests to the local model.
- **app.py** - a small Flask service that loads a quantized
  [Qwen2.5-3B-Instruct](https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF)
  model with `llama.cpp` and exposes a `/generate` endpoint. No external API
  keys or paid LLM providers are required.

```
web (Next.js, :3000) -> server (Express, :3001) -> app.py (Flask + llama.cpp, :8000)
                              |
                          MongoDB
```

## Tech stack

- **Frontend**: Next.js 16 (App Router), React 19
- **Backend**: Node.js, Express, Mongoose/MongoDB, JWT auth (bcrypt + jsonwebtoken)
- **Model server**: Python, Flask, llama-cpp-python
- **Infra**: Docker Compose

## Getting started

### With Docker (recommended)

This spins up MongoDB, the model server, the API, and the frontend together.

```
cp server/.env.example server/.env   # fill in JWT_SECRET
docker compose up --build
```

The app will be available at http://localhost:3000.

### Running locally without Docker

Each service needs its own dependencies installed and env file. See each
`.env.example` for details.

```
# 1. Model server (Python)
pip install -r requirements.txt
python app.py                # http://localhost:8000

# 2. API server (Node)
cd server
cp .env.example .env         # fill in JWT_SECRET
npm install
npm run dev                  # http://localhost:3001

# 3. Frontend (Next.js)
cd web
cp .env.example .env.local
npm install
npm run dev                  # http://localhost:3000
```

MongoDB must be running locally (or point `MONGODB_URI` at a hosted
instance).

## Project structure

```
app.py                          Flask server that loads the local llama.cpp model and exposes POST /generate
docker-compose.yml               Spins up mongodb, local-model, server, and web together

server/                         API service
  index.js                       Express app entry point: connects to MongoDB, mounts routes
  routes/auth.js                 POST /api/auth/register, /login — issues JWT on success
  routes/symptoms.js             POST /generate (calls the model, saves a SymptomCheck),
                                  GET /history, DELETE /:id, POST /followup
  models/User.js                 Mongoose schema: email + hashed password
  models/SymptomCheck.js         Mongoose schema: symptoms text + structured model response
  middleware/auth.js             Verifies the JWT on protected routes, attaches req.user

web/                             Next.js frontend
  app/layout.js                  Root layout: wraps every page with the Navbar
  app/page.js                    Public landing page
  app/actions.js                 Server actions: login/register/logout, generate, getHistory,
                                  deleteEntry, followUp — all fetch calls to the API server
  app/assistant.js                Client component: symptom input form, result card, follow-up chat
  app/Navbar.js                  Top nav bar, shows login state and logout button
  app/dashboard/page.js          Protected page hosting the Assistant component
  app/history/page.js            Protected page that loads and renders past symptom checks
  app/history/HistoryList.js     Client component: list of history entries with delete
  app/login/page.js              Login form
  app/register/page.js           Registration form
  proxy.js                        Next.js middleware: redirects based on the auth cookie
                                  (protects /dashboard, /history; blocks /login, /register when logged in)
```

## Environment variables

See `.env.example` at the root, plus `server/.env.example` and
`web/.env.example` for the full list of variables each service needs.

## Team

- Masoumeh Mirzaeepour Gelvarzkhah
- Soheil Badri
- Kamal Mohamud
- Mohammad Alhawamdeh
