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
app.py              Flask + llama.cpp model server
server/              Express API (auth, symptom checks)
  routes/            /api/auth, /api/symptoms
  models/             Mongoose schemas (User, SymptomCheck)
  middleware/          JWT auth middleware
web/                 Next.js frontend
  app/                pages and server actions
  proxy.js             route protection (redirects based on auth cookie)
```

## Environment variables

See `.env.example` at the root, plus `server/.env.example` and
`web/.env.example` for the full list of variables each service needs.

## Team

- Masoumeh Mirzaeepour Gelvarzkhah
- Soheil Badri
- Kamal Mohamud
- Mohammad Alhawamdeh
