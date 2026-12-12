# AzerothBench

Standalone interactive research publication for **AzerothBench: Playing a Live Game with No Privileged Access** (Part 2 of the code-as-policy RPG series, paired with [MMObench](https://ryan-foo.github.io/mmobench/)).

## Six yards from the trainer

[Read AzerothBench v2](https://ryan-foo.github.io/azerothbench/v2/). The static study lives in `v2/` alongside the original export. Keep that directory when updating v1. Run `python3 .github/check-study.py` from the root to check the measurements. To preview the figures, serve the root over HTTP and visit `/v2/`.

## Local Preview

```bash
python3 -m http.server 4410 --bind 127.0.0.1
```

## GitHub Pages Deployment

Static site at repository root (`index.html`, `limits.html`, `.nojekyll`, and `.github/workflows/pages.yml`).
Hosted at `https://ryan-foo.github.io/azerothbench/`.
