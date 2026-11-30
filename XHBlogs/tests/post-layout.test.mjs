import assert from "node:assert/strict";
import test from "node:test";

import { resolvePostLayout } from "../lib/postLayout.ts";

test("prefers an explicit programming layout", () => {
  assert.equal(resolvePostLayout({ layout: "programming" }), "programming");
});

test("supports the programming tag as a fallback", () => {
  assert.equal(
    resolvePostLayout({ tags: ["算法", "程序设计"] }),
    "programming",
  );
});

test("keeps ordinary posts on the standard layout", () => {
  assert.equal(resolvePostLayout({ tags: ["随笔"] }), "standard");
  assert.equal(resolvePostLayout({ layout: "standard" }), "standard");
  assert.equal(
    resolvePostLayout({
      layout: "standard",
      tags: ["程序设计"],
    }),
    "standard",
  );
  assert.equal(resolvePostLayout({}), "standard");
});
