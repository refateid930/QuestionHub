# Sources: put your site online

## 1. Get a free API key
Go to https://aistudio.google.com, sign in with a Google account and create an API key. Don't add billing.
Keep the key secret. On the free tier Google may use what is sent to improve its products, so don't upload private documents.

## 2. Try it on your computer
Install Node.js (18 or newer), open a terminal in this folder, then:

    Mac/Linux:           GEMINI_API_KEY=your-gemini-key node server.js
    Windows PowerShell:  $env:GEMINI_API_KEY="your-gemini-key"; node server.js

Open http://localhost:3000

## 3. Put it online (example: Render)
1. Create a GitHub repository and upload these files, keeping the `public` folder.
2. At https://render.com choose New > Web Service and pick the repository.
3. Build command: `npm install`. Start command: `npm start`.
Choose the **Free** plan.
4. Add the environment variable GEMINI_API_KEY.
5. Deploy. You get a public address to share.

## Optional settings (environment variables)
- PER_USER_DAILY (default 20): AI requests per visitor per day
- TOTAL_DAILY (default 200): AI requests for the whole site per day
- MODEL (default gemini-3.5-flash-lite): other free-tier models are listed at https://ai.google.dev/gemini-api/docs/pricing

Free hosting sleeps after 15 minutes without visitors; the next visit takes about a minute to load.
The free AI tier has its own request limits, shared by all visitors.
