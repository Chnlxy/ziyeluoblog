export default function ArticleContent({
  contentHtml,
}: {
  contentHtml: string;
}) {
  return (
    <div
      id="article-content"
      className="article-prose prose prose-slate dark:prose-invert prose-base md:prose-lg max-w-none text-slate-800 transition-colors duration-700 scroll-smooth dark:text-slate-200"
      dangerouslySetInnerHTML={{ __html: contentHtml }}
    />
  );
}
