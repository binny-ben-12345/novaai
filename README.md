# NovaChat — Groq edition

A responsive AI chat website powered by Groq's OpenAI-compatible chat completions API.

## 1. Create a free Groq API key
1. Visit https://console.groq.com/
2. Sign in and open API Keys.
3. Create a key and copy it somewhere safe. Do not share it.

Groq's free plan has usage limits. Limits can change and vary by model/account. Check https://console.groq.com/docs/rate-limits for the current limits.

## 2. Run on macOS
1. Install Node.js 18+ from https://nodejs.org/ (LTS).
2. Extract this ZIP.
3. Open Terminal and `cd` into the extracted `novachat-groq` folder.
4. Run `npm install`.
5. Copy the example environment file: `cp .env.example .env`
6. Open it: `open -e .env`
7. Replace `paste_your_groq_api_key_here` with your key, then save.
8. Run `npm start`.
9. Visit http://localhost:3000

## Configuration
- `GROQ_API_KEY`: your private Groq API key.
- `GROQ_MODEL`: defaults to `openai/gpt-oss-120b`. You can change it to another model available to your account.
- `PORT`: defaults to 3000.

## Security and deployment
The API key is read only by the server and is never sent to browser JavaScript. Keep `.env` private and never commit it. Before deploying publicly, add authentication, rate limiting, abuse prevention, and a privacy policy. Free API access is rate-limited and is not unlimited.
