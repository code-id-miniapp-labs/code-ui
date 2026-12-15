import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = resolve(__dirname, "../../..");

const PRESERVED_PREFIXES = [
  "data-",
  "aria-",
  "wx:",
  "bind:",
  "catch:",
  "mark:",
  "mut-bind:",
  "capture-bind:",
  "capture-catch:",
  "model:",
];

function walkFiles(dir: string, exts: string[], out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === "dist" ||
      entry.name === ".nuxt"
    ) {
      continue;
    }
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function findTagEnd(src: string, start: number): number {
  let i = start;
  let quote: string | null = null;
  let mustacheDepth = 0;

  while (i < src.length) {
    if (src[i] === "{" && src[i + 1] === "{") {
      mustacheDepth++;
      i += 2;
      continue;
    }
    if (mustacheDepth > 0 && src[i] === "}" && src[i + 1] === "}") {
      mustacheDepth--;
      i += 2;
      continue;
    }
    const ch = src[i];
    if (quote) {
      if (ch === quote && mustacheDepth === 0) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i++;
      continue;
    }
    if (ch === ">" && mustacheDepth === 0) {
      return i + 1;
    }
    i++;
  }
  return -1;
}

function collectKebabProps(filePath: string): string[] {
  const src = readFileSync(filePath, "utf8");
  const rel = relative(REPO_ROOT, filePath);
  const violations: string[] = [];
  const openTagRe = /<c-[a-z][a-z0-9-]*(?=[\s/>])/g;

  let pos = 0;
  while (pos < src.length) {
    openTagRe.lastIndex = pos;
    const match = openTagRe.exec(src);
    if (!match) break;

    const tagStart = match.index;
    const tagEnd = findTagEnd(src, tagStart);
    if (tagEnd === -1) break;

    const tag = src.slice(tagStart, tagEnd);
    const nameMatch = /^<c-[a-z][a-z0-9-]*/.exec(tag);
    if (nameMatch) {
      let i = nameMatch[0].length;
      while (i < tag.length) {
        const ch = tag[i] ?? "";
        if (/\s/.test(ch) || ch === "/" || ch === ">") {
          i++;
          continue;
        }

        const attrStart = i;
        while (i < tag.length && !/[\s=/>]/.test(tag[i] ?? "")) {
          i++;
        }
        const attrName = tag.slice(attrStart, i);

        let eqPos = i;
        while (eqPos < tag.length && /\s/.test(tag[eqPos] ?? "")) eqPos++;
        const hasEquals = tag[eqPos] === "=";

        if (
          /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(attrName) &&
          !PRESERVED_PREFIXES.some((prefix) => attrName.startsWith(prefix))
        ) {
          const line = src.slice(0, tagStart + attrStart).split("\n").length;
          violations.push(
            `${rel}:${line} (${nameMatch[0]}> ${attrName}${hasEquals ? "=..." : ""})`,
          );
        }

        if (!hasEquals) continue;

        i = eqPos + 1;
        while (i < tag.length && /\s/.test(tag[i] ?? "")) i++;

        const quote = tag[i];
        if (quote === '"' || quote === "'") {
          i++;
          let mustacheDepth = 0;
          while (i < tag.length) {
            if (tag[i] === "{" && tag[i + 1] === "{") {
              mustacheDepth++;
              i += 2;
              continue;
            }
            if (mustacheDepth > 0 && tag[i] === "}" && tag[i + 1] === "}") {
              mustacheDepth--;
              i += 2;
              continue;
            }
            const c = tag[i];
            i++;
            if (c === quote && mustacheDepth === 0) break;
          }
        } else {
          while (i < tag.length && !/[\s/>]/.test(tag[i] ?? "")) i++;
        }
      }
    }

    pos = tagEnd;
  }

  return violations;
}

describe("WXML custom component prop casing (camelCase)", () => {
  it("uses camelCase props on <c-*> tags in runtime WXML and specs", () => {
    const files = walkFiles(resolve(REPO_ROOT, "packages/components/src/runtime"), [
      ".wxml",
      ".md",
    ]);
    const violations = files.flatMap(collectKebabProps);
    expect(violations).toEqual([]);
  });

  it("uses camelCase props on <c-*> tags in docs", () => {
    const files = walkFiles(resolve(REPO_ROOT, "docs/content"), [".md"]);
    const violations = files.flatMap(collectKebabProps);
    expect(violations).toEqual([]);
  });

  it("uses camelCase props on <c-*> tags in examples/weapp-code-ui", () => {
    const files = walkFiles(resolve(REPO_ROOT, "examples/weapp-code-ui/src"), [
      ".wxml",
    ]);
    const violations = files.flatMap(collectKebabProps);
    expect(violations).toEqual([]);
  });
});
