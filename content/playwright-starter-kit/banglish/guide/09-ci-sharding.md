---
title: "GitHub Actions: lint, 4 shard, ekta merge kora report"
summary: "Tin ta job, shard matrix, proti shard e blob report, ar merge-reports diye ekta HTML artifact. Secret bonam variable."
---

`.github/workflows/playwright.yml` chole `main` e push hole, protiti pull request e, ar hate (`workflow_dispatch`).

```yaml
# .github/workflows/playwright.yml
concurrency:
  group: e2e-${{ github.ref }}
  cancel-in-progress: true
```

Eki branch e notun push hole purono run cancel hoy, tai purono code er jonno CI minute nosto hoy na.

## Job 1: lint

`npm ci`, tarpor `npm run lint`, `npm run typecheck`, `npm run format:check`. Shosta check, taratari fail kore.

## Job 2: test (shard matrix)

```yaml
# .github/workflows/playwright.yml
strategy:
  fail-fast: false
  matrix:
    shardIndex: [1, 2, 3, 4]
    shardTotal: [4]
steps:
  # checkout, setup-node 22, npm ci
  - name: Install Playwright browser
    run: npx playwright install --with-deps chromium
  - name: Run shard ${{ matrix.shardIndex }} of ${{ matrix.shardTotal }}
    run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
  - name: Upload blob report
    if: ${{ !cancelled() }}
    uses: actions/upload-artifact@v7
    with:
      name: blob-report-${{ matrix.shardIndex }}
      path: blob-report
      retention-days: 1
```

- **Sharding** test gulo ke 4 bhage bhag kore, protiti alada machine e, ek shathe. Mot shomoy ≈ shobcheye slow shard.
- **`fail-fast: false`**: shard 2 fail korleo 1, 3, 4 cholte thake, tai ek run e shob failure dekha jay.
- Shudhu Chromium install hoy (`--with-deps` Linux er system library o dey).
- `if: !cancelled()` test fail korleo **report upload kore**; thik tokhoni eta dorkar.
- Protiti shard er report temporary artifact (1 din).

## Job 3: merge-reports

```yaml
# .github/workflows/playwright.yml
- name: Download blob reports
  uses: actions/download-artifact@v8
  with:
    path: all-blob-reports
    pattern: blob-report-*
    merge-multiple: true
- name: Merge into one HTML report
  run: npx playwright merge-reports --reporter html ./all-blob-reports
```

Eta `needs: [test]`, 4 ta blob report ek folder e ane, ar **ekta HTML report** banay, `playwright-report` artifact hishebe upload (14 din thake). Eta na thakle 4 ta alada report khulte hoto.

Keno `blob`? HTML report jora jay na, blob jay. Tai config CI te `blob`, local e `html`.

## Configuration

```yaml
# .github/workflows/playwright.yml
env:
  TEST_ENV: ci
  BASE_URL: ${{ vars.BASE_URL }}
  CUSTOMER_PASSWORD: ${{ secrets.CUSTOMER_PASSWORD }}
  # Off by default on CI, so scheduled runs do not fill the shop with test orders.
  PLACE_ORDERS: ${{ inputs.place_orders || vars.PLACE_ORDERS || 'false' }}
```

- URL ar email repository **variable**; password repository **secret** (log e mask hoy).
- Khali variable hole `env.ts` er `ci` preset e fallback.

## Mone rakhar point

- `setup` **protiti shard e** chole (eta dependency), tai protiti machine nije login kore.
- `CI` set thakle config `blob` + `github` reporter, 1 retry, 2 worker e jay.
- Shard shonkha bodlate `shardIndex` ar `shardTotal` duitai edit koro. README bole 20 test er jonno 2 shard e jothesto; suite koyek minute er beshi nile shard er labh.
