---
title: "GitHub Actions: lint, 4 shards, one merged report"
summary: "Three jobs, a shard matrix, blob reports per shard, and merge-reports into one HTML artifact. Secrets vs variables."
---

`.github/workflows/playwright.yml` runs on push to `main`, on every pull request, and by hand (`workflow_dispatch`).

```yaml
# .github/workflows/playwright.yml
concurrency:
  group: e2e-${{ github.ref }}
  cancel-in-progress: true
```

A new push to the same branch cancels the old run, so CI minutes aren't wasted on outdated code.

## Job 1: lint

`npm ci`, then `npm run lint`, `npm run typecheck`, `npm run format:check`. Cheap checks that fail fast.

## Job 2: test (the shard matrix)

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

- **Sharding** splits the tests into 4 groups, each on its own machine, at the same time. Total time ≈ the slowest shard.
- **`fail-fast: false`**: if shard 2 fails, shards 1, 3, 4 keep running, so you see all failures in one run.
- Only Chromium is installed (`--with-deps` adds the Linux system libraries).
- `if: !cancelled()` uploads the report **even when tests fail**; that is exactly when you need it.
- Each shard's report is a temporary artifact (1 day).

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

It `needs: [test]`, collects all 4 blob reports into one folder, and builds a **single HTML report**, uploaded as the `playwright-report` artifact (kept 14 days). Without this you would have 4 separate reports to open.

Why `blob`? An HTML report can't be merged, a blob report can. That's why the config uses `blob` on CI and `html` locally.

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

- URLs and emails are repository **variables**; passwords are repository **secrets** (masked in logs).
- An empty variable falls back to the `ci` preset in `env.ts`.

## Points to remember

- `setup` runs on **every shard** (it is a dependency), so each machine logs in on its own.
- With `CI` set, the config switches to `blob` + `github` reporters, 1 retry, 2 workers.
- To change the shard count, edit both `shardIndex` and `shardTotal`. The README notes that for 20 tests, 2 shards are plenty; shards pay off once a suite takes more than a few minutes.
