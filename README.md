# Kurip: a smart twin of your paper notebook

Kurip is the digital front of a plain A6 spiral notebook. You keep writing ideas and tasks
on paper. Kurip scans each page, keeps the **original photo as the page** so it looks exactly
like your notebook, reads the handwriting with Claude, and drops small numbered
**pointers** on the page. Tapping a pointer opens supporting links and a short research note.
A home-screen widget adds an idea in one tap.

## How syncing works

1. **Scan**: camera with automatic edge detection and crop (Google ML Kit on Android), several pages at once.
2. **Read**: the photo is resized to the largest size Claude reads without shrinking, uploaded to Supabase Storage, and Claude (Opus 5.5) transcribes it, splits it into ideas, tasks and notes, and returns where each one sits on the photo.
3. **Pointers**: each item gets a pointer at its position. Ideas are red, tasks blue, notes grey. A yellow dot means research is ready.
4. **Research**: items worth researching are searched on the web in the background (Claude web search). Sources Claude cites become the links.
5. **Quick ideas**: typed (or dictated with the keyboard mic) on the phone. They show as a handwritten-style page and get the same pointers and research.
6. **Search**: full-text search across every page.

Paper habits that help: write the date and page number in a corner, use ☐ for tasks and ★ for ideas.

## Stack

| Part | Tech |
|---|---|
| App | Expo SDK 58 (React Native), Expo Router, TypeScript. Android first, iOS and web from the same code |
| Widget | `react-native-android-widget` (`QuickCapture`: "＋ Idea" opens `kurip://capture`, 📷 opens `kurip://scan`) |
| Backend | Supabase: Postgres with row-level security, Storage, Realtime, Edge Function `process-page` |
| AI | Claude Opus 5.5 with structured outputs (page reading) and web search (research), with server-side refusal fallback |

```
src/app/            screens: notebook, page/[id], scan, capture, login
src/components/     NotebookFrame, ScanPageView (photo + pointers), QuickPageView, Pin, ItemSheet
src/lib/            supabase client, api, image sizing, types, theme
src/widget/         Android home-screen widget
supabase/           migrations/ (tables, policies, storage) and functions/ (process-page)
```

## Setup (one time, about 20 minutes)

### 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Install the CLI and link it: `npx supabase login` then `npx supabase link --project-ref <your-ref>`.
3. Create the tables and storage: `npx supabase db push`.
4. Add your Claude API key (from [console.anthropic.com](https://console.anthropic.com)): `npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...`
5. Deploy the function: `npx supabase functions deploy process-page`.
6. In Authentication > Providers, keep Email on. In Authentication > Email Templates > Magic Link, include `{{ .Token }}` so the email shows a 6-digit code.

### 2. App

```bash
npm install
cp .env.example .env      # paste your Supabase URL and anon key
```

The scanner and widget are native, so Expo Go can't run them. Build a development APK once:

```bash
npm i -g eas-cli && eas login
eas build --profile development --platform android
```

Install the APK from the link on your phone, then run `npx expo start` and open it. After that, JS changes load instantly.
For a standalone app without the dev server, use `eas build --profile preview --platform android`.

### 3. Widget

Long-press the home screen > Widgets > Kurip > drag "Kurip quick idea" out.

## Roadmap

- Offline queue for scans and ideas made without signal
- Reminders and due dates for tasks, with notifications
- Tags, notebooks and a weekly review page
- Voice capture straight from the widget
- Link a scanned item to a later quick idea (threads across pages)
- iOS widget, desktop web view
