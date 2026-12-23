#!/usr/bin/env node
// vasat: Reports id attributes used twice in one HTML document, ids containing spaces, and labels pointing at missing ids.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

export function check(text: string, base = "."): Finding[] {
  const out: Finding[] = [];
  const ids = new Map<string, number>();
  const labels: [string, number][] = [];
  text.split(/\r?\n/).forEach((l, i) => {
    const line = i + 1;
    for (const m of l.matchAll(/\sid\s*=\s*["']([^"']*)["']/gi)) {
      const id = m[1];
      if (!id.trim() || /\s/.test(id)) out.push({ line, message: `id "${id}" is empty or contains whitespace` });
      if (ids.has(id)) out.push({ line, message: `id "${id}" already used on line ${ids.get(id)}` });
      else ids.set(id, line);
    }
    for (const m of l.matchAll(/<label\b[^>]*\sfor\s*=\s*["']([^"']*)["']/gi)) labels.push([m[1], line]);
  });
  for (const [target, line] of labels) {
    if (!ids.has(target)) out.push({ line, message: `label for="${target}" has no matching id` });
  }
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`vasat: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
