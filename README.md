# vasat

vasat checks HTML documents for duplicate id attributes: a small TypeScript CLI tool with no dependencies that exits non-zero when it finds any.

Reports id attributes used twice in one HTML document, ids containing spaces, and labels pointing at missing ids.

## Install

```sh
git clone https://github.com/tahuq/vasat
cd vasat
```

It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.html
```

Pass several files at once, or `-` to read standard input. From your own code:

```ts
import { readFileSync } from "node:fs";
import { check } from "./index.ts";

for (const f of check(readFileSync("sample.html", "utf8"))) console.log(f.line, f.message);
```

## What it checks

- An `id` value already used earlier in the document; the report names the first line.
- An `id` that is empty or contains whitespace.
- A `<label for=...>` whose target id does not exist.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.html` file in this repository prints:

```text
sample.html:4: label for="phone" has no matching id
sample.html:5: id "email" already used on line 3
sample.html:6: id "main content" is empty or contains whitespace
```

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when vasat finds duplicate id attributes in your HTML documents, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. vasat only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

getElementById returns only the first element with an id, so the second is unreachable. HTML requires ids to be unique in the document and to contain no whitespace. A label whose for attribute misses its input breaks click-to-focus and screen reader names. Duplicate ids usually come from repeating a component or template.

## Limitations

It reads markup with patterns, so ids built by scripts are not seen.

## License

MIT. See [LICENSE](LICENSE).
