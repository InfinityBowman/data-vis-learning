# Datasets

Prefetched snapshots of the [oss-slu](https://github.com/oss-slu) GitHub org, used by every demo. Import these JSON files directly — no runtime API calls.

## Files

### `repos.json`

69 non-archived repos from the oss-slu org. One entry per repo:

```ts
type Repo = {
  name: string
  full_name: string
  description: string | null
  language: string | null        // primary language
  stars: number
  forks: number
  open_issues: number            // includes open PRs
  size: number                   // KB
  created_at: string             // ISO 8601
  updated_at: string
  pushed_at: string
  license: string | null         // SPDX id
  topics: string[]
  default_branch: string
}
```

Languages present: C, CSS, HTML, Java, JavaScript, Jinja, Jupyter Notebook, Kotlin, MATLAB, Python, R, Ruby, Rust, Shell, TypeScript.

Good for: bar charts, scatter plots (stars vs issues, size vs activity), language distribution, scale/axis comparisons, color palettes over categorical values.

### `pi4micronaut-issues.json`

487 issues + PRs from `oss-slu/Pi4Micronaut` (the most active repo), spanning 2022-10 to 2026-04. One entry per issue/PR:

```ts
type Item = {
  number: number
  state: 'open' | 'closed'
  title: string
  created_at: string             // ISO 8601
  closed_at: string | null
  is_pr: boolean                 // true if this is a PR, false if a plain issue
  labels: string[]
  comments: number
}
```

Good for: time-series charts (opens/closes per week), lifetime-to-close histograms, annotation demos (mark release dates, contributor surges), axis demos (linear vs log on skewed distributions).

## Regenerating

See `scripts/` (if present) or use `gh api` directly:

```sh
gh api "orgs/oss-slu/repos?per_page=100&type=public" --jq '[.[] | ...]' > src/lib/data/repos.json
gh api "repos/oss-slu/Pi4Micronaut/issues?state=all&per_page=100" --paginate --slurp > /tmp/raw.json
# then flatten pages
```
