# CLAUDE.md — Implementation Instructions for Claude Code

This file tells Claude Code exactly how to build the Spelling Bee Practice App.  
Read `SPEC.md` and `ARCHITECTURE.md` first, then follow the steps below in order.

---

## Constraints

- Output must be a **static site** (no server, no backend, no database)
- Do NOT use TypeScript — plain JavaScript + JSX only
- Do NOT install Tailwind — use CSS Modules only
- Do NOT use React Router — single-page, no URL routing needed
- Do NOT use any state management library (Redux, Zustand, etc.)
- Do NOT call any external API for speech — use only `window.speechSynthesis`
- All 112 words must come from `src/data/words.js` — do not hardcode words elsewhere
- Target browsers: Chrome 90+, Edge 90+, Safari 15+, Firefox 90+

---

## Step 1 — Scaffold the project

```bash
npm create vite@latest . -- --template react
npm install
```

Remove boilerplate: delete `src/App.css`, clear `src/index.css`, delete `src/assets/react.svg`.

Set up `vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',   // relative paths so it works on any static host sub-path
})
```

---

## Step 2 — Create the word list

Create `src/data/words.js` with all 112 words as a named export:

```js
export const WORDS = [
  "absence", "airport", "alphabet", "antibiotic", "basketball",
  "between", "blood", "bounce", "breakfast", "broccoli",
  "busy", "businessman", "butterfly", "Christmas", "chores",
  "claws", "coach", "comfortable", "community", "compass",
  "cough", "cracker", "crawl", "curtains", "daughter",
  "designer", "diamond", "dictionary", "dinosaurs", "drawing",
  "earache", "earrings", "eyebrows", "excellent", "excited",
  "exercise", "fingernails", "flippers", "forehead", "friendship",
  "grandparents", "greeting", "grumpy", "half", "handsome",
  "harmony", "headache", "hurt", "imagination", "juice",
  "kangaroo", "knock", "leaf", "leave", "lettuce",
  "mammal", "microwave", "mucus", "mushroom", "nephew",
  "niece", "ninety", "oatmeal", "once", "paragraph",
  "paws", "peanuts", "pineapple", "protein", "quarter",
  "referee", "reptile", "rhyme", "sanitizer", "sausage",
  "skeleton", "sneeze", "sore throat", "spikes", "spinach",
  "stomachache", "strawberry", "tennis", "subtraction", "surprised",
  "teaspoon", "temperature", "thermometer", "through", "tissue",
  "tomato", "tooth", "twice", "unhealthy", "usually",
  "vegetables", "virus", "volleyball", "yogurt", "zipper",
  "chest", "treasure", "cookie", "horn", "island",
  "across", "fever", "cold", "medicine", "kick",
  "catch", "throw"
];
```

---

## Step 3 — CSS variables and global reset

In `src/index.css` define CSS variables and a minimal reset:

```css
:root {
  --color-primary: #00A651;
  --color-primary-dark: #007A3D;
  --color-accent: #FFD600;
  --color-accent-dark: #F5C200;
  --color-bg: #FAFAF7;
  --color-surface: #FFFFFF;
  --color-text: #1A1A1A;
  --color-text-muted: #666666;
  --color-border: #E0E0E0;
  --color-highlight-bg: #FFD600;
  --color-highlight-text: #1A1A1A;
  --color-danger: #E53935;

  --radius-sm: 8px;
  --radius-md: 16px;
  --radius-lg: 24px;

  --shadow-card: 0 4px 20px rgba(0,0,0,0.08);
  --transition-fast: 150ms ease;
  --transition-normal: 250ms ease;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: 'Nunito', system-ui, sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
  min-height: 100vh;
}

@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;900&display=swap');

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

---

## Step 4 — Implement `useSpeech` hook

Create `src/hooks/useSpeech.js`.

Key requirements:
- Wrap each `SpeechSynthesisUtterance` in a Promise that resolves on `onend` / rejects on `onerror`
- Expose `speakWord(word)`, `spellWord(word, onLetter, onDone)`, `stop()`, `isSpeaking`, `isSupported`
- `spellWord`: speak the full word first → 600ms delay → then each letter individually with 400ms gap between letters, calling `onLetter(index)` before each letter utterance starts
- `stop()` calls `speechSynthesis.cancel()` and resets state
- Use `useRef` to track a `cancelledRef` flag so that if `stop()` is called mid-spell, the letter loop exits cleanly
- Prefer `en-US` locale voices; fall back to default if not available
- Load available voices on `voiceschanged` event (voices load asynchronously in Chrome)

---

## Step 5 — Implement `useProgress` hook

Create `src/hooks/useProgress.js`.

Key requirements:
- On mount: read `spellingbee_practice_list` from localStorage; parse as JSON array; default to `[]` on error
- `toggleWord(word)`: if word is in list, remove it; if not, add it. Save to localStorage after each change.
- `clearPracticeList()`: set list to `[]`, save to localStorage
- `isInPracticeList(word)`: returns boolean
- All state in a `useState` initialized from localStorage

---

## Step 6 — Implement `shuffle` utility

Create `src/utils/shuffle.js`:

```js
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

---

## Step 7 — Build components

Build each component in its own folder with a `.jsx` file and a `.module.css` file.

### `ProgressBar`
- Props: `current` (number), `total` (number)
- Renders a `<div>` with a fill width of `(current/total * 100)%`
- Fixed to top of viewport, full width, height 6px
- Color: `var(--color-primary)`
- Transition: `width 400ms ease`

### `ModeToggle`
- Props: `mode` ('all' | 'practice'), `practiceCount` (number), `onToggle` (fn)
- Two pill buttons: "All Words" and "⭐ Practice (N)"
- Active mode button is filled with `var(--color-primary)` and white text
- Inactive is outlined

### `WordCard`
- Props: `word` (string), `highlightedIndex` (number, -1 = none), `wordNumber` (number), `totalWords` (number)
- Render each letter as a `<span>` with a unique key
- Highlighted letter gets class `.highlighted` → scale 1.2, background accent, border-radius
- Word counter shown below as muted text
- On word change: apply a fade + slide-up CSS animation to the word container
- Handle multi-word entries like "sore throat" — highlight works character by character across the full string

### `SpeechControls`
- Props: `onHearWord` (fn), `onHearSpelling` (fn), `onStop` (fn), `isSpeaking` (bool), `isSupported` (bool)
- Two large buttons: "🔊 Hear Word" and "🔤 Hear Spelling"
- When `isSpeaking` is true: both buttons are disabled + show "⏹ Stop" button
- Buttons must be large (min 56px height) with clear icons + labels
- If `isSupported` is false: show a warning banner instead of buttons

### `NavigationBar`
- Props: `onPrev`, `onNext`, `canGoPrev` (bool), `isWordInPractice` (bool), `onTogglePractice` (fn)
- "← Previous" button (disabled if `canGoPrev` is false)
- Star/bookmark toggle for practice list (filled ⭐ if marked, outlined ☆ if not)
- "Next →" button

### `Toast`
- Props: `message` (string | null), `onDismiss` (fn)
- Appears at bottom-center of screen, auto-dismisses after 2500ms
- Subtle slide-up animation on appear

---

## Step 8 — Build `App.jsx`

`App.jsx` manages all top-level state. Implement:

1. Initialize `wordQueue` using `shuffle(WORDS)` on mount
2. `currentIndex` starts at `0`
3. On "Next": increment index; if `currentIndex >= wordQueue.length`, reshuffle, reset to 0, show toast "Great job! Starting over 🎉"
4. On "Previous": decrement, clamp at 0
5. On mode switch: if switching to 'practice' and `practiceList.length === 0`, show a toast "No words marked yet — add some with ⭐"; stay in 'all' mode
6. On mode switch to 'practice': reshuffle `practiceList` into new `wordQueue`, `currentIndex = 0`
7. `highlightedLetterIndex` state: passed to `WordCard`; updated by `spellWord`'s `onLetter` callback
8. Wire keyboard shortcuts with a `useEffect` + `keydown` listener on `window`
9. Layout structure:
   ```
   <ProgressBar />
   <main>
     <ModeToggle />
     <WordCard />
     <SpeechControls />
     <NavigationBar />
   </main>
   <Toast />
   ```

---

## Step 9 — Wire everything together and verify

After building all components, verify:

- [ ] All 112 words appear across a full cycle with no duplicates
- [ ] Hear Word speaks the word clearly
- [ ] Hear Spelling: word is spoken first, then letters one by one with highlight sync
- [ ] Stop button cancels speech immediately and clears highlight
- [ ] Star toggle persists across page refresh (localStorage)
- [ ] Switching to Practice mode with 0 words shows the correct empty state
- [ ] Progress bar advances with each Next press and resets on new cycle
- [ ] All keyboard shortcuts work
- [ ] `prefers-reduced-motion` disables animations
- [ ] No console errors in Chrome or Firefox

---

## Step 10 — Final polish

- Add `<title>Spelling Bee 🐝 — CBE Second Grade</title>` in `index.html`
- Add a `<meta name="viewport" content="width=device-width, initial-scale=1">` tag
- Add a bee emoji favicon: `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🐝</text></svg>">`
- Ensure all buttons have `aria-label` attributes
- Run `npm run build` and confirm the `dist/` folder is clean with no errors

---

## Step 11 — Vercel deployment setup

### Create `vercel.json` at project root

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Create `.gitignore`

```
node_modules/
dist/
.vercel/
.DS_Store
```

### Update `vite.config.js` to use relative base path

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
})
```

### First deploy via CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

Vercel will output the production URL on success. The app is live.

### Continuous deployment (after GitHub push)

Once the repo is on GitHub, connect it in the Vercel dashboard:
1. [vercel.com/new](https://vercel.com/new) → Import repo
2. Confirm settings: Framework = Vite, Output = `dist`, Node = 20.x
3. Deploy — every future push to `main` auto-deploys
