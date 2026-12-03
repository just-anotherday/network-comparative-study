# Network comparative study website

Interactive publication for Jason Yap’s November 2026 wired LAN study. The public repository’s main branch at `cf7cf6bbd1bbf9b98f55740d47810398ecb21353` is the starting revision and source for the website’s measurements.

## Local preview

From the repository root with Node.js 24 and npm installed:

```powershell
cd website
npm ci
npm run build
npm run preview
```

Open the printed URL including `/network-comparative-study/`. Use `npm run dev` for live editing.

## Data and verification

`scripts/generate.ts` verifies the published summary and packet Markdown against their Git blob hashes. The parser checks tables, units, counts and invariants and writes the generated JSON. Unit tests independently aggregate the public redacted CSVs. Each download includes field definitions, source links and revision. A source revision change requires review of the blob pins, schema, prose, tests and citations together.

```powershell
node scripts/generate.ts --check
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
node scripts/check-artifact.mjs
```

To run Playwright with installed Microsoft Edge on Windows, set `$env:BROWSER_CHANNEL = 'msedge'` before `npm run e2e`. Screenshots are written under ignored `test-results/`.

## Publication

The workflow validates pull requests. After publication is authorized, configure GitHub Pages to use GitHub Actions and apply required-reviewer protection to the github-pages environment if an independent reviewer is required. Run the workflow manually from main and select the publication input. The deploy job receives Pages and OIDC write permissions. Only the validated dist directory is uploaded. Build outputs, browser screenshots and dependencies are ignored by Git.
