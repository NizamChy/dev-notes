---
title: "GitHub Actions: lint, 4 shard, একটা merge করা report"
summary: "তিনটা job, shard matrix, প্রতি shard এ blob report, আর merge-reports দিয়ে একটা HTML artifact। Secret বনাম variable।"
---

`.github/workflows/playwright.yml` চলে `main` এ push হলে, প্রতিটা pull request এ, আর হাতে (`workflow_dispatch`)।

```yaml
# .github/workflows/playwright.yml
concurrency:
  group: e2e-${{ github.ref }}
  cancel-in-progress: true
```

একই branch এ নতুন push হলে পুরনো run cancel হয়, তাই পুরনো code এর জন্য CI minute নষ্ট হয় না।

## Job 1: lint

`npm ci`, তারপর `npm run lint`, `npm run typecheck`, `npm run format:check`। সস্তা check, তাড়াতাড়ি fail করে।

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

- **Sharding** test গুলোকে 4 ভাগে ভাগ করে, প্রতিটা আলাদা machine এ, একসাথে। মোট সময় ≈ সবচেয়ে slow shard।
- **`fail-fast: false`**: shard 2 fail করলেও 1, 3, 4 চলতে থাকে, তাই এক run এ সব failure দেখা যায়।
- শুধু Chromium install হয় (`--with-deps` Linux এর system library ও দেয়)।
- `if: !cancelled()` test fail করলেও **report upload করে**; ঠিক তখনই এটা দরকার।
- প্রতিটা shard এর report temporary artifact (1 দিন)।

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

এটা `needs: [test]`, 4টা blob report এক folder এ আনে, আর **একটা HTML report** বানায়, `playwright-report` artifact হিসেবে upload (14 দিন থাকে)। এটা না থাকলে 4টা আলাদা report খুলতে হতো।

কেন `blob`? HTML report জোড়া যায় না, blob যায়। তাই config CI তে `blob`, local এ `html`।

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

- URL আর email repository **variable**; password repository **secret** (log এ mask হয়)।
- খালি variable হলে `env.ts` এর `ci` preset এ fallback।

## মনে রাখার point

- `setup` **প্রতিটা shard এ** চলে (এটা dependency), তাই প্রতিটা machine নিজে login করে।
- `CI` set থাকলে config `blob` + `github` reporter, 1 retry, 2 worker এ যায়।
- Shard সংখ্যা বদলাতে `shardIndex` আর `shardTotal` দুইটাই edit করো। README বলে 20 test এর জন্য 2 shard ই যথেষ্ট; suite কয়েক মিনিটের বেশি নিলে shard এর লাভ।
