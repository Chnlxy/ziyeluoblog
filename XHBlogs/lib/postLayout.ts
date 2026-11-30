export type PostLayout = "standard" | "programming";

export function resolvePostLayout(frontmatter: {
  layout?: unknown;
  tags?: unknown;
}): PostLayout {
  if (frontmatter.layout !== undefined) {
    return frontmatter.layout === "programming" ? "programming" : "standard";
  }
  if (
    Array.isArray(frontmatter.tags) &&
    frontmatter.tags.map(String).includes("程序设计")
  ) {
    return "programming";
  }
  return "standard";
}
