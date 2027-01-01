# Contributing to Doodlez Bits

Doodlez Bits is in private development. These are proposed standards for contributors. Public contributions will be enabled once artwork and quality standards are stable. Review the public project README and any available asset guidelines before beginning.

## Asset workflow

1. Identify a useful subject and its collection. Search existing assets to avoid near-duplicates.
2. Create an original concept and editable SVG using the approved style guide.
3. Record provenance, intended description, useful tags and synonyms, supported variants and color roles.
4. Place authored source and metadata in the canonical `assets/<collection>/<slug>/` directory.
5. Run `pnpm run validate`, `pnpm run generate`, and `pnpm run check`.
6. Inspect the generated component, plain/sticker variants, transparent exports, light/dark backgrounds and representative sizes.
7. Run `pnpm run review:contrast --sheets /tmp/doodlez-review` with Pillow and `rsvg-convert` available. Inspect all supported presets at 48px and 96px (and larger sizes as needed); do not accept low-contrast subjects merely because generation passes. Classify every canonical ink paint: exposed ink, exterior filled outline, or fixed interior detail. Never recolor all strokes or force sticker mode to hide a dark-plain issue.
8. Submit the source, relevant generated changes according to repository policy, and visual examples or test evidence for review.

Do not manually modify generated components when the intended fix belongs in source art, metadata or generation templates. Do not submit copyrighted characters, externally sourced artwork, unlicensed fonts, traced third-party images or code that the project lacks permission to redistribute. Track any approved non-original input and its licensing requirements.

## Code workflow

- Check current project scope and relevant decisions.
- Create a focused change and use established conventions.
- Use TypeScript and keep runtime code maintainable.
- Update relevant docs and tests.
- Verify the change locally using existing project scripts.
- Review the diff and distinguish generated outputs from canonical sources.
- Preserve public interfaces once released. Document any deliberate compatibility change.
- Do not make unrelated refactors, add speculative infrastructure or commit private credentials.
- Use short meaningful commits and clear PR descriptions when working in Git.

For website changes, also run `pnpm run web:check` and `pnpm run web:build`. The GitHub CI workflow runs these checks and the package checks on pull requests and main; the fresh consumer matrix is available through manual workflow dispatch. See [Deployment](docs/DEPLOYMENT.md) for static hosting and [Security policy](SECURITY.md) for vulnerability reports.

## Review checklist

A code or artwork change should explain its purpose, affected assets or API, visual/functional results, validation steps, known limitations and licensing status where relevant. Maintain an actionable review process that catches visual inconsistency, package regressions and bugs without unnecessary bureaucracy.

## Feedback

When the repository becomes public, use issues for reproducible bugs, asset requests and feature suggestions. Include examples, expected behavior and relevant environment versions. For a proposed new feature, describe the real user problem, the intended scope and whether existing functionality already solves it.

## License

The selected project license is [MIT](LICENSE) for code and artwork that Doodlez Bits has permission to license. Before public contributions open, confirm that contributors have permission to submit their work under the project license and record any applicable third-party terms. New assets stay at `pending-review` until the owner records explicit authorization as `mit-owner-approved`. Before release, run `python -B -m scripts.svg_engine.generate --release-check`; it checks approval records and generated freshness, not legal rights independently. The `doodlez-bits@1.0.0` package is published on npm; public contributions remain closed.
