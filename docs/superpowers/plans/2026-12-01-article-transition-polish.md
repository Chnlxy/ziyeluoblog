# Article Transition and Continue Reading Polish Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the small vertical jump during route transitions and pin the programming article's Continue Reading card to the top of its sidebar.

**Architecture:** Change only the shared `PageTransition` default so routes fade in place, and reorder/reposition the programming sidebar's Continue Reading card. Standard article structure and existing transition duration remain unchanged.

**Tech Stack:** React, Framer Motion, Tailwind CSS, Node tests, Playwright Core

**Spec:** User feedback on 2026-12-01: route changes should not visibly jump before animating; the Continue Reading card should be fixed at the top of the programming article sidebar.

## Global Constraints

- Do not change the global navigation, background, page widths or normal article layout.
- Page transitions must not translate the page vertically by default.
- Explicit `offsetY` behavior remains available for pages that intentionally use it.
- Continue Reading remains visible at the top of the desktop programming sidebar while scrolling.
- Continue Reading must not overlap the TOC or problem metadata cards.
- Mobile layout remains single-column with no fixed/sticky overlap.
- Reduced-motion behavior remains valid.

---

### Task 1: Remove the default transition jump

**Files:**
- Modify: `XHBlogs/components/PageTransition.tsx`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Produces: default `offsetY = 0`
- Preserves: explicit `offsetY` prop and existing fade duration

- [ ] **Step 1: Write the failing default-transition test**

Add to the existing PageTransition test:

```js
assert.match(transition, /offsetY\s*=\s*0/);
```

- [ ] **Step 2: Run the focused test and verify failure**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

Expected failure: the default is still `20`.

- [ ] **Step 3: Change the default**

```tsx
offsetY = 0,
```

- [ ] **Step 4: Verify GREEN**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

- [ ] **Step 5: Commit**

```powershell
git add XHBlogs/components/PageTransition.tsx XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "fix: remove page transition jump"
```

---

### Task 2: Pin Continue Reading to the top

**Files:**
- Modify: `XHBlogs/components/ProgrammingArticleLayout.tsx`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Produces: Continue Reading as the first sticky desktop sidebar card.
- Preserves: author card, problem metadata and TOC below.

- [ ] **Step 1: Write the failing sidebar test**

Add:

```js
assert.match(
  component,
  /Continue Reading[\s\S]*sticky[\s\S]*top-28/,
);
assert.ok(
  component.indexOf("Continue Reading") <
    component.indexOf("题目档案"),
);
```

- [ ] **Step 2: Run the focused test and verify failure**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

Expected failure: Continue Reading is currently after the problem card and TOC.

- [ ] **Step 3: Reorder and pin the card**

Move the Continue Reading `<section>` to the first position inside the
programming article `<aside>`. Give it:

```tsx
className="glass-card sticky top-28 z-20 max-h-40 overflow-y-auto p-5"
```

Keep the author card, problem metadata and TOC below it. The sticky card
must only be sticky on large screens:

```tsx
className="glass-card z-20 max-h-40 overflow-y-auto p-5 lg:sticky lg:top-28"
```

- [ ] **Step 4: Run focused tests and TypeScript**

```powershell
node --test tests/ziyeluo-config.test.mjs
$env:CI='true'; pnpm exec tsc --noEmit
```

- [ ] **Step 5: Browser verification**

At desktop width:

- scroll the programming article
- verify Continue Reading stays near the top of the viewport
- verify it does not overlap the TOC at its original position

At mobile width:

- verify Continue Reading scrolls normally with the document
- verify no fixed/sticky overlay covers content

- [ ] **Step 6: Commit**

```powershell
git add XHBlogs/components/ProgrammingArticleLayout.tsx XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "fix: pin programming continue reading"
```

