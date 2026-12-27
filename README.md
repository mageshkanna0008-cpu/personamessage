# PersonaMessage AI

Personalised AI roleplay messages in English and Tamil. React + TypeScript + Tailwind, Supabase, Gemini, Vercel, installable PWA.

## Go live (about 30 minutes)

You need free accounts at GitHub, Supabase, Google AI Studio and Vercel.

**1. Supabase (accounts, history, public links)**
1. Create a project at supabase.com.
2. SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
3. Project Settings > API Keys: note the Project URL, the publishable (anon) key and the secret (service_role) key.

**2. Gemini key**
Create one at https://aistudio.google.com/apikey.

**3. GitHub**
Unzip, create an empty repository, and upload the contents of the `personamessage` folder (so `package.json` is at the top).

**4. Vercel**
1. Add New > Project > import the repository. Leave the framework as "Other".
2. Add these Environment Variables, then Deploy:

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | your Gemini key |
| `GEMINI_MODEL` | `gemini-3.8-flash` |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | secret / service_role key (**never** share or commit) |
| `SHARE_SECRET` | a random string of 32+ characters |
| `DAILY_LIMIT` | `30` (messages per visitor IP per day) |

The `SUPABASE_URL` and `SUPABASE_ANON_KEY` values are built into the app, so redeploy after changing them.

**5. Back in Supabase**
Authentication > URL Configuration > set Site URL to your Vercel address, so confirmation emails point to it.
Supabase's built-in email sender is heavily limited; set up your own SMTP before inviting many people.

## Install on Android
Open your URL in Chrome > menu (⋮) > **Add to Home screen** / **Install app**.

## Check after deploying
- [ ] Get a message in English and one in Tamil from a real Gemini key
- [ ] Create an account, confirm by email, sign in on a second device and see your history
- [ ] Open a public link in a private window
- [ ] WhatsApp, Instagram, card download, Listen and music on your phone
- [ ] Install on Android

## Run locally
Node 22+. `cp .env.example .env`, fill it in, `npm install`, `npm run dev`, open http://localhost:3000.
Without Supabase keys the app runs in guest mode (history in the browser, no public links).

`npm test` runs backend tests. `tests/rls.sql` checks database privacy on an empty local Postgres (not on Supabase).
`node tests/e2e.mjs` is a browser run-through with stand-in AI and database (needs Playwright; it rebuilds `dist` with test settings, so run `npm run build` afterwards).

## Behaviour you should know
- Every message is labelled AI-generated roleplay; religious ones are called devotional reflections.
- Allah, Prophet Muhammad and the Sikh Gurus are not voiced (`shared/safety.ts`). The AI is told to refuse living real people and private individuals. That second rule relies on the model, so test it.
- Self-harm wording shows helplines (Tele-MANAS 14416, 112) instead of a character. Keyword matching can miss things.
- Public links can only be made from text the server itself generated. Anyone with a link can read it, including the name in it. To remove one, delete its row in `shared_messages`.
- Topics and feelings are sent to Google. On Gemini's free tier Google may use them to improve its products; publish a privacy notice.
- Listen uses the device's voices; Tamil needs a Tamil voice installed.
- Uploaded pictures are resized and stored with the character, private to the account.

## Not included
Password reset screen, account deletion button, moderation dashboard, native Android APK.
Before a commercial launch, check rights for franchise character names and Vercel's plan terms.
