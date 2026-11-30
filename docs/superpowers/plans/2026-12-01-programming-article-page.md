# Programming Article Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a programming-specific article detail layout while leaving the current archive, homepage, and ordinary article layouts unchanged.

**Architecture:** Detect an explicit `layout: programming` frontmatter value in the post route. Render a dedicated server component that reuses the existing navbar, transition, glass-card visual language, content width, TOC and sidebar while presenting problem metadata and programming content more clearly.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, gray-matter, Node tests, Playwright Core

**Spec:** Approved design from the conversation: preserve the blog shell and ordinary article design; only programming articles receive a compact problem header, programming metadata, existing TOC, and a programming-focused article card.

## Global Constraints

- `/timeline` remains unchanged.
- Ordinary posts without `layout: programming` render exactly as before.
- Programming articles use the existing navbar, page transition, full-screen background, dark glass cards, gold accent, serif headings and mobile navigation.
- Use the existing two-column article width (`max-w-6xl`) and `320px` sidebar; do not add a third permanent column.
- Desktop: article card plus sidebar.
- Tablet: no horizontal overflow; sidebar stacks below the article.
- Mobile: one column, visible metadata near the title, collapsible/normal TOC behavior remains usable.
- Programming metadata: difficulty, time complexity, space complexity and problem source.
- Tables and code blocks scroll inside their own bounds, never make the page overflow horizontally.
- Do not change the content order of the example article.

---

## File Structure

- `lib/postLayout.ts`: Pure resolver for standard versus programming presentation.
- `components/ProgrammingArticleLayout.tsx`: Programming article page presentation.
- `app/posts/[slug]/page.tsx`: Reads programming metadata and chooses the appropriate layout.
- `posts/25zjgsu-e-programming.md`: Example programming article used to verify the layout.
- `public/images/posts/25zjgsu-e/`: Local article images.
- `tests/post-layout.test.mjs`: Unit tests for layout resolution.
- `tests/ziyeluo-config.test.mjs`: Source-contract and asset tests for the dedicated layout.

---

### Task 1: Add deterministic programming-layout detection

**Files:**
- Create: `XHBlogs/lib/postLayout.ts`
- Create: `XHBlogs/tests/post-layout.test.mjs`

**Interfaces:**
- Produces: `resolvePostLayout(frontmatter: { layout?: unknown; tags?: unknown }): "standard" | "programming"`
- Rule: explicit `layout: "programming"` wins.
- Rule: absent explicit layout but a `"程序设计"` tag is present returns `"programming"`.
- Rule: all other values return `"standard"`.

- [x] **Step 1: Write the failing layout test**

```js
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
  assert.equal(resolvePostLayout({}), "standard");
});
```

- [x] **Step 2: Run the test and verify failure**

```powershell
node --test tests/post-layout.test.mjs
```

Expected failure: module `lib/postLayout.ts` does not exist.

- [x] **Step 3: Implement the resolver**

```ts
export type PostLayout = "standard" | "programming";

export function resolvePostLayout(frontmatter: {
  layout?: unknown;
  tags?: unknown;
}): PostLayout {
  if (frontmatter.layout === "programming") return "programming";
  if (
    Array.isArray(frontmatter.tags) &&
    frontmatter.tags.map(String).includes("程序设计")
  ) {
    return "programming";
  }
  return "standard";
}
```

- [x] **Step 4: Verify GREEN**

```powershell
node --test tests/post-layout.test.mjs
```

Expected: 3 tests passing.

- [x] **Step 5: Commit**

```powershell
git add XHBlogs/lib/postLayout.ts XHBlogs/tests/post-layout.test.mjs
git commit -m "feat: resolve programming article layouts"
```

---

### Task 2: Add the programming article presentation

**Files:**
- Create: `XHBlogs/components/ProgrammingArticleLayout.tsx`
- Modify: `XHBlogs/app/posts/[slug]/page.tsx`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes: `resolvePostLayout` from Task 1.
- Consumes: `PostSummary`, `ContentAuthorProfile`, rendered HTML and TOC items.
- Produces: `ProgrammingArticleLayout` with compact technical header, metadata cards, article body and sidebar.

- [x] **Step 1: Write the failing source contract test**

Append to `tests/ziyeluo-config.test.mjs`:

```js
test("offers a dedicated programming article layout", () => {
  const page = fs.readFileSync(
    path.join(root, "app", "posts", "[slug]", "page.tsx"),
    "utf8",
  );
  const componentPath = path.join(
    root,
    "components",
    "ProgrammingArticleLayout.tsx",
  );

  assert.ok(fs.existsSync(componentPath));
  const component = fs.readFileSync(componentPath, "utf8");
  assert.match(page, /resolvePostLayout/);
  assert.match(page, /ProgrammingArticleLayout/);
  assert.match(page, /layout === "programming"/);
  assert.match(component, /timeComplexity/);
  assert.match(component, /spaceComplexity/);
  assert.match(component, /difficulty/);
  assert.match(component, /problemUrl/);
  assert.match(component, /ClientTOC/);
  assert.match(component, /article-content/);
});
```

- [x] **Step 2: Run the focused test and verify failure**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

Expected: FAIL because `ProgrammingArticleLayout.tsx` does not exist.

- [x] **Step 3: Extend post metadata parsing**

In `app/posts/[slug]/page.tsx`, import `resolvePostLayout`, read these optional
frontmatter values, and return them from `getPostData`:

```ts
layout: resolvePostLayout(data),
difficulty: String(data.difficulty || ""),
timeComplexity: String(data.timeComplexity || ""),
spaceComplexity: String(data.spaceComplexity || ""),
problemUrl: String(data.problemUrl || ""),
```

- [x] **Step 4: Create the dedicated layout**

Create a server component that:

- receives `contentHtml`, `toc`, `recentPosts`, author and metadata
- renders `Navbar` and `PageTransition`
- uses `w-[95%] md:w-[90%] max-w-6xl`
- keeps the same article card plus `lg:w-[320px]` sidebar
- replaces the large 16:9 hero with a compact technical header
- shows title, description, difficulty, time, space, source and tags
- renders the existing markdown through `<div id="article-content">`
- keeps `ClientTOC` and recommended posts in the sidebar
- adds a problem metadata card above TOC
- stacks safely below `lg`

The article header must use existing palette classes such as
`text-indigo-300`, `border-white/10`, `bg-[#23241d]/55` and
`backdrop-blur-xl`.

- [x] **Step 5: Select the layout in the route**

```tsx
if (postData.layout === "programming") {
  return (
    <ProgrammingArticleLayout
      post={postData}
      recentPosts={recentPosts}
    />
  );
}
```

Keep the existing standard article markup as the fallback.

- [x] **Step 6: Verify focused tests and TypeScript**

```powershell
node --test tests/post-layout.test.mjs tests/ziyeluo-config.test.mjs
$env:CI='true'; pnpm exec tsc --noEmit
```

Expected: all focused tests pass and TypeScript is clean.

- [x] **Step 7: Commit**

```powershell
git add XHBlogs/components/ProgrammingArticleLayout.tsx XHBlogs/app/posts/[slug]/page.tsx XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "feat: add programming article layout"
```

---

### Task 3: Add and verify the example programming article

**Files:**
- Create: `XHBlogs/posts/25zjgsu-e-programming.md`
- Create: `XHBlogs/public/images/posts/25zjgsu-e/problem.png`
- Create: `XHBlogs/public/images/posts/25zjgsu-e/largest-rectangle.gif`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes the new layout from Task 2.
- Produces a real `/posts/25zjgsu-e-programming/` page for browser verification.

- [x] **Step 1: Add the example Markdown post**

Use frontmatter:

```yaml
---
title: "大杨的原画集之争：最大棋盘矩形"
description: "用坐标奇偶异或把棋盘约束转成同色矩形，再用高度数组和单调栈求解。"
date: "2026-12-01"
author: "joint"
tags: ["程序设计", "单调栈", "奇偶转换"]
cover: "/images/posts/25zjgsu-e/problem.png"
layout: "programming"
difficulty: "中等"
timeComplexity: "O(nm)"
spaceComplexity: "O(m)"
problemUrl: "https://ac.nowcoder.com/acm/contest/144812/E"
---
```

Copy the refined article body from
`D:\cc\zixue\ti\25zjgsu新生赛 E理解.md`, removing its top-level article
title because the page already renders the title. Change image paths to
`/images/posts/25zjgsu-e/...`.

Use the `joint` author profile so the article is attributed to
`梓叶落 × 哦鲸鲸` with the existing author-card presentation.

- [x] **Step 2: Copy local article assets**

```powershell
New-Item -ItemType Directory -Force XHBlogs/public/images/posts/25zjgsu-e | Out-Null
Copy-Item 'D:\cc\zixue\ti\assets\25zjgsu-E\problem.png' 'XHBlogs/public/images/posts/25zjgsu-e/problem.png' -Force
Copy-Item 'D:\cc\zixue\ti\assets\25zjgsu-E\largest-rectangle.gif' 'XHBlogs/public/images/posts/25zjgsu-e/largest-rectangle.gif' -Force
```

- [x] **Step 3: Add asset and layout contract tests**

```js
test("ships the programming article example with local assets", () => {
  const postPath = path.join(
    root,
    "posts",
    "25zjgsu-e-programming.md",
  );
  assert.ok(fs.existsSync(postPath));
  const post = fs.readFileSync(postPath, "utf8");
  assert.match(post, /layout:\s*"programming"/);
  assert.match(post, /difficulty:\s*"中等"/);
  assert.match(post, /timeComplexity:\s*"O\(nm\)"/);
  assert.match(post, /spaceComplexity:\s*"O\(m\)"/);
  assert.ok(
    fs.existsSync(
      path.join(
        root,
        "public",
        "images",
        "posts",
        "25zjgsu-e",
        "problem.png",
      ),
    ),
  );
  assert.ok(
    fs.existsSync(
      path.join(
        root,
        "public",
        "images",
        "posts",
        "25zjgsu-e",
        "largest-rectangle.gif",
      ),
    ),
  );
});
```

- [x] **Step 4: Run full verification**

```powershell
$env:CI='true'; pnpm test
$env:CI='true'; pnpm exec tsc --noEmit
$env:CI='true'; pnpm build
```

Expected: all tests pass, TypeScript is clean, and static generation includes
`/posts/25zjgsu-e-programming`.

- [x] **Step 5: Verify the real page in browsers**

Start the dev server and verify:

- desktop: article card is left, sidebar is right, no third column
- the programming header shows difficulty/complexity/source
- the right problem card and TOC are present
- normal article `/posts/the-beginning/` remains unchanged
- mobile: one column, metadata visible near the title, page width equals viewport
- code blocks and tables do not cause page-wide horizontal overflow
- images and GIF load

Save desktop and mobile screenshots under the system temp directory.

- [x] **Step 6: Commit**

```powershell
git add XHBlogs/posts/25zjgsu-e-programming.md XHBlogs/public/images/posts/25zjgsu-e XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "content: add programming article example"
```

---

## Self-review checklist

- [ ] Standard posts still use their previous layout.
- [ ] Programming layout detection has explicit and tag-fallback tests.
- [ ] Explicit `layout: "standard"` overrides the programming tag fallback.
- [ ] Joint authors appear in the existing author-card style.
- [ ] The article detail width remains `max-w-6xl` with a `320px` sidebar.
- [ ] Existing background, navbar, transition and card language are reused.
- [ ] Mobile metadata is available before the long article body.
- [ ] All local images exist and use relative URLs.
- [ ] Full tests, TypeScript and build pass.
