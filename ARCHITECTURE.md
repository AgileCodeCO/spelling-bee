# ARCHITECTURE.md — Spelling Bee Practice App

## 1. Tech Stack Decisions

| Concern        | Choice              | Rationale |
|----------------|---------------------|-----------|
| Framework      | React 18            | Component model maps cleanly to UI pieces; wide ecosystem |
| Build tool     | Vite 5              | Near-instant dev server; optimized static output |
| Language       | JavaScript (JSX)    | No TS overhead for a small app; faster to iterate |
| Styling        | CSS Modules         | Scoped styles per component; no runtime CSS-in-JS cost |
| State          | React `useState` + `useReducer` | No external state library needed at this scale |
| Persistence    | `localStorage`      | Zero-backend, works offline, sufficient for one device |
| Speech         | Web Speech API      | Native browser API; no API key, no cost, offline-capable |
| Deployment     | Static (Vite build) | `dist/` folder deployable to GitHub Pages, Netlify, Vercel |

---

## 2. Project File Structure

```
spelling-bee/
├── index.html                    # Vite entry point
├── package.json
├── vite.config.js
│
├── public/
│   └── favicon.svg               # Bee emoji or CBE icon
│
└── src/
    ├── main.jsx                  # React root mount
    ├── App.jsx                   # Root component: mode state, current word, layout
    ├── index.css                 # Global reset + CSS variables
    │
    ├── data/
    │   └── words.js              # export const WORDS = [ "absence", "airport", ... ]
    │
    ├── hooks/
    │   ├── useSpeech.js          # Web Speech API wrapper
    │   └── useProgress.js        # localStorage read/write for practice list
    │
    └── components/
        ├── WordCard/
        │   ├── WordCard.jsx      # Renders word with per-letter <span>s
        │   └── WordCard.module.css
        │
        ├── SpeechControls/
        │   ├── SpeechControls.jsx  # "Hear Word", "Hear Spelling", Stop buttons
        │   └── SpeechControls.module.css
        │
        ├── NavigationBar/
        │   ├── NavigationBar.jsx   # Previous, Next, mode toggle, practice badge
        │   └── NavigationBar.module.css
        │
        ├── ProgressBar/
        │   ├── ProgressBar.jsx     # Top linear progress indicator
        │   └── ProgressBar.module.css
        │
        ├── ModeToggle/
        │   ├── ModeToggle.jsx      # "All Words" vs "Practice List" switcher
        │   └── ModeToggle.module.css
        │
        └── Toast/
            ├── Toast.jsx           # Temporary notification (cycle complete, etc.)
            └── Toast.module.css
```

---

## 3. State Architecture

All state lives in `App.jsx` and is passed down via props.  
No context or global store is needed at this scale.

```
App
│
├── mode: 'all' | 'practice'          // which word pool is active
├── wordQueue: string[]               // shuffled list for current cycle
├── currentIndex: number              // position in wordQueue
├── practiceList: string[]            // words marked as struggling (from localStorage)
├── isSpeaking: boolean               // speech in progress flag
├── highlightedLetterIndex: number    // -1 = none highlighted
└── toast: string | null              // message to show in Toast
```

State transitions:

| Action                    | State change |
|---------------------------|--------------|
| Next word                 | `currentIndex + 1`; if at end → reshuffle + toast |
| Previous word             | `currentIndex - 1`; clamp at 0 |
| Toggle practice mark      | add/remove word from `practiceList`; persist to localStorage |
| Switch mode               | reset `wordQueue` from new pool, `currentIndex = 0` |
| Hear Spelling pressed     | `isSpeaking = true`; iterate letters; `isSpeaking = false` on done |
| Letter spoken             | `highlightedLetterIndex = n` |
| Speech complete/cancelled | `highlightedLetterIndex = -1`, `isSpeaking = false` |

---

## 4. `useSpeech` Hook

```js
// src/hooks/useSpeech.js
// Returns:
{
  speakWord(word),          // speaks the full word
  spellWord(word, onLetter, onDone),  // speaks letter by letter, calls onLetter(index) per letter
  stop(),                   // cancels current speech
  isSpeaking,               // boolean
  isSupported,              // boolean — false if speechSynthesis unavailable
}
```

**Letter spacing implementation:**

```js
async function spellWord(word, onLetter, onDone) {
  // 1. Speak full word first
  await speak(word, { rate: 0.85 });
  await delay(600);

  // 2. Speak each letter individually
  for (let i = 0; i < word.length; i++) {
    onLetter(i);
    await speak(word[i], { rate: 0.75 });
    await delay(400);
  }

  onLetter(-1);  // clear highlight
  onDone();
}
```

> ⚠️ `speechSynthesis` queues utterances but doesn't return Promises natively.  
> Wrap each `speak()` call in a Promise that resolves on the `onend` event.  
> Cancel all pending utterances on `stop()` via `speechSynthesis.cancel()`.

---

## 5. `useProgress` Hook

```js
// src/hooks/useProgress.js
const STORAGE_KEY = 'spellingbee_practice_list';

// Returns:
{
  practiceList: string[],
  toggleWord(word),         // add if not in list, remove if already in list
  isInPracticeList(word),   // boolean
  clearPracticeList(),      // empties list after confirmation
}
```

Reads from `localStorage` on mount. Writes on every toggle. Handles JSON parse errors gracefully (defaults to `[]`).

---

## 6. Shuffle Algorithm

Use a **Fisher-Yates shuffle** on a copy of the word array.  
Never mutate the source `WORDS` array.

```js
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

---

## 7. Keyboard Shortcut Implementation

Use a single `useEffect` in `App.jsx` with a `keydown` listener on `window`.  
Dispatch to the appropriate handler functions.

```js
useEffect(() => {
  const handler = (e) => {
    if (e.target.tagName === 'INPUT') return; // don't fire if typing in input
    switch (e.key) {
      case 'ArrowRight':
      case ' ':          handleNext(); break;
      case 'ArrowLeft':  handlePrev(); break;
      case 'h':
      case 'H':          handleHearWord(); break;
      case 's':
      case 'S':          handleHearSpelling(); break;
      case 'p':
      case 'P':          handleTogglePractice(); break;
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}, [/* stable handler references */]);
```

---

## 8. Deployment

```bash
npm run build        # outputs to dist/
```

---

### Vercel (primary deployment target)

#### One-time setup — Vercel CLI

```bash
npm install -g vercel
vercel login          # opens browser for auth
vercel                # first deploy — creates project in Vercel dashboard
vercel --prod         # promote current build to production URL
```

After the first `vercel` run, a `.vercel/` folder is created locally with the project binding.  
Add `.vercel/` to `.gitignore` — it contains environment-specific metadata, not source code.

```
# .gitignore additions
node_modules/
dist/
.vercel/
```

#### Continuous Deployment via GitHub

1. Push repo to GitHub (`git push origin main`)
2. Go to [vercel.com/new](https://vercel.com/new) → **Import Git Repository**
3. Select the repo
4. Confirm auto-detected settings:

| Setting           | Value           |
|-------------------|-----------------|
| Framework Preset  | Vite            |
| Root Directory    | `./`            |
| Build Command     | `npm run build` |
| Output Directory  | `dist`          |
| Install Command   | `npm install`   |
| Node.js Version   | 20.x            |

5. Click **Deploy**

After this, every `git push` to `main` triggers a production deploy.  
Pull requests automatically receive a unique preview URL (e.g. `spelling-bee-git-fix-speech-yourteam.vercel.app`).

#### `vercel.json`

Add to project root for explicit config (prevents any auto-detection ambiguity):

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

> The `rewrites` rule ensures that if a user navigates directly to any URL, Vite's `index.html` is served.  
> Not strictly needed for a single-page app with no routing, but good practice.

#### Environment variables

This app has no secrets or API keys. No `.env` file is required.  
If you ever add analytics or a backend in v2, set variables in:  
**Vercel Dashboard → Project → Settings → Environment Variables**  
and prefix them with `VITE_` to expose them to the browser bundle.

#### Production URL

After first deploy, Vercel assigns a permanent URL:
```
https://spelling-bee-<hash>.vercel.app
```

You can add a custom domain under **Project → Settings → Domains** (e.g. `spellingbee.yourdomain.com`).

#### Deployment checklist

- [ ] `vite.config.js` has `base: './'` (relative asset paths — works on any sub-path)
- [ ] `vercel.json` is committed to the repo root
- [ ] `.vercel/` is in `.gitignore`
- [ ] Node.js version set to **20.x** in Vercel project settings
- [ ] Run `npm run build` locally once before first deploy to catch any build errors
- [ ] Visit the Vercel preview URL and test speech in Chrome before promoting to `--prod`
