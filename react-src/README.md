# React Notes

Structured notes on how React works. Each chapter has interactive diagrams you can click, toggle and step through.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Your progress and quiz answers are saved in your browser's localStorage.

This is the source for the **React** section of the System Design site. `npm run build` writes the static app to `../react/`, which the main site links to and Vercel serves at `/react/`. Rebuild after changing anything here, then deploy from the site root:

```bash
npm run build
cd .. && vercel --prod
```

## Layout

- `src/chapters/` — one file per chapter (notes, figures and a `quiz` export). The chapter list and order live in `chapters/index.js`.
- `src/interview/` — the Interview prep section. Questions live in `questions/<topic>.jsx`; each one has a short spoken answer, a `Picture`, `Details`, code, common mistakes, follow-ups and links to chapters. `InterviewPage.jsx` has the Browse and Practice (flashcards) modes.
- `src/kit/` — shared building blocks: `Section`, `Callout`, `Figure`, `useStepper`/`StepControls`, `Flash`, `Summary`, `Quiz`, and others.
- `src/styles.css` — design tokens (light and dark themes) and the diagram palette (`--c-blue`, `--c-blue-soft`, …).

To add a chapter, create a file in `src/chapters/` and register it in `index.js`. To add an interview question, add an object to the matching file in `src/interview/questions/`.
