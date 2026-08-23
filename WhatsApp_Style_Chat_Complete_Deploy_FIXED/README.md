# WhatsApp_Style_Chat_Complete_Deploy

Production-ready Next.js + Supabase starter configured for the user's existing Supabase project.

## Supabase
Project URL:
https://rvugfixyhqrdgsvlfhpn.supabase.co

Do NOT commit API keys or .env.local. The included `.env.example` has placeholders.

## Database
1. Open Supabase SQL Editor.
2. Run `supabase/schema.sql`.
3. In Authentication > Providers, enable Email.
4. For easiest testing, configure email confirmation according to your desired policy.

## Local
Node.js 18.18+ is sufficient for this package.
npm install
npm run dev

## Vercel
Import this folder/repository into Vercel.
Add:
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
Then deploy.

Vercel environment variables are configured in Project Settings and changes require a redeploy.

## Included
- Supabase email authentication
- Secure RLS
- Profiles
- Conversations
- Conversation members
- Real-time messages
- Responsive WhatsApp-style UI
- New chat
- Search
- Mobile layout
- Vercel-ready build


## Build fix
This release explicitly defines the `@/*` TypeScript alias and also uses a relative import in `app/page.tsx`, avoiding the `Can't resolve '@/components/ChatApp'` deployment error.

## Render
Build Command:
`npm install && npm run build`

Start Command:
`npm start`

Environment variables:
`NEXT_PUBLIC_SUPABASE_URL`
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
