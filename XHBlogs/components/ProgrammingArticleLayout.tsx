import Link from "next/link";

import type { ContentAuthorProfile } from "../data/authors";
import ArticleContent from "./ArticleContent";
import BackButton from "./BackButton";
import ClientTOC from "./ClientTOC";
import Navbar from "./Navbar";
import PageTransition from "./PageTransition";

type TocItem = {
  level: number;
  text: string;
  id: string;
};

type RecentPost = {
  slug: string;
  title: string;
  date: string;
};

export interface ProgrammingPost {
  title: string;
  description: string;
  date: string;
  tags: string[];
  cover: string;
  author: ContentAuthorProfile;
  contentHtml: string;
  toc: TocItem[];
  layout: "programming";
  difficulty: string;
  timeComplexity: string;
  spaceComplexity: string;
  problemUrl: string;
}

export default function ProgrammingArticleLayout({
  post,
  recentPosts,
}: {
  post: ProgrammingPost;
  recentPosts: RecentPost[];
}) {
  const metadata = [
    { label: "难度", value: post.difficulty },
    { label: "时间", value: post.timeComplexity },
    { label: "空间", value: post.spaceComplexity },
  ].filter((item) => item.value);

  return (
    <div className="relative min-h-screen pb-20">
      <Navbar />
      <PageTransition>
        <main className="relative z-10 mx-auto mt-24 flex w-[95%] max-w-6xl flex-col gap-6 md:mt-28 md:w-[90%] md:gap-8 lg:flex-row">
          <article className="flex-1 overflow-hidden rounded-3xl border border-white/40 bg-white/60 shadow-2xl backdrop-blur-xl transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50">
            <div className="p-5 md:p-10">
              <BackButton />

              <header className="mb-7 rounded-3xl border border-white/10 bg-[#20221c]/75 p-5 shadow-inner md:mb-9 md:p-7">
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.32em] text-indigo-300">
                      Programming Note
                    </p>
                    <h1 className="mt-3 text-2xl font-black leading-snug tracking-tight text-white md:text-4xl">
                      {post.title}
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                      {post.description}
                    </p>
                  </div>

                  {post.problemUrl && (
                    <Link
                      href={post.problemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-max shrink-0 items-center gap-2 rounded-full border border-indigo-300/25 bg-indigo-400/10 px-4 py-2 text-xs font-bold text-indigo-200 transition hover:border-indigo-300/45 hover:bg-indigo-400/15"
                    >
                      查看原题
                      <span aria-hidden="true">↗</span>
                    </Link>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-[#171812]/55 px-3 py-1.5 text-[10px] font-bold text-slate-400">
                    写作时间：{post.date}
                  </span>
                  {metadata.map((item) => (
                    <span
                      key={item.label}
                      className="rounded-full border border-white/10 bg-[#171812]/55 px-3 py-1.5 text-[10px] font-bold text-slate-300"
                    >
                      <span className="text-slate-500">{item.label} </span>
                      {item.value}
                    </span>
                  ))}
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-indigo-300/15 bg-indigo-400/8 px-3 py-1.5 text-[10px] font-bold text-indigo-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </header>

              <ArticleContent contentHtml={post.contentHtml} />
            </div>
          </article>

          <aside className="flex w-full flex-col gap-6 lg:w-[320px] lg:flex-shrink-0">
            {recentPosts.length > 0 && (
              <section className="glass-card z-20 max-h-40 overflow-y-auto p-5 lg:sticky lg:top-28">
                <h2 className="border-l-4 border-indigo-500 pl-2 text-sm font-black uppercase tracking-widest text-white">
                  Continue Reading
                </h2>
                <div className="mt-4 space-y-4">
                  {recentPosts.map((recentPost) => (
                    <Link
                      key={recentPost.slug}
                      href={`/posts/${recentPost.slug}`}
                      className="group block"
                    >
                      <h3 className="line-clamp-1 text-sm font-bold text-slate-200 transition group-hover:text-indigo-300">
                        {recentPost.title}
                      </h3>
                      <p className="mt-1 font-mono text-[10px] font-bold text-slate-500">
                        {recentPost.date}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-3xl border border-white/40 bg-white/60 p-6 text-center shadow-xl backdrop-blur-xl transition-colors duration-700 dark:border-white/10 dark:bg-slate-800/50">
              <div className="relative mx-auto mb-4 h-20 w-20">
                <img
                  src={post.author.avatarUrl}
                  alt={`${post.author.name}头像`}
                  className={`relative z-10 h-20 w-20 rounded-full border border-white/10 bg-white object-cover shadow-md ${
                    post.author.secondaryAvatarUrl
                      ? "translate-x-[-14px]"
                      : "mx-auto"
                  }`}
                />
                {post.author.secondaryAvatarUrl && (
                  <img
                    src={post.author.secondaryAvatarUrl}
                    alt={`${post.author.name}联合作者头像`}
                    className="absolute bottom-0 right-[-14px] h-14 w-14 rounded-full border-2 border-[#24261f] bg-[#171812] object-cover shadow-lg"
                  />
                )}
              </div>
              <h2 className="text-xl font-black text-white">
                {post.author.name}
              </h2>
              <p className="mt-2 text-xs font-medium leading-relaxed text-slate-300">
                {post.author.bio}
              </p>
            </section>

            <section className="glass-card p-6">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-indigo-300">
                Problem File
              </p>
              <h2 className="mt-2 text-xl font-black text-white">题目档案</h2>
              <dl className="mt-5 space-y-3 text-xs">
                {metadata.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 border-b border-white/8 pb-3"
                  >
                    <dt className="text-slate-500">{item.label}</dt>
                    <dd className="font-mono font-bold text-slate-200">
                      {item.value}
                    </dd>
                  </div>
                ))}
                {post.problemUrl && (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">题面</dt>
                    <dd>
                      <Link
                        href={post.problemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-indigo-300 hover:text-indigo-200"
                      >
                        NowCoder
                      </Link>
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {post.toc.length > 0 && (
              <ClientTOC
                toc={post.toc}
                className="lg:sticky lg:top-[19rem] lg:max-h-[calc(100vh-21rem)]"
              />
            )}
          </aside>
        </main>
      </PageTransition>
    </div>
  );
}
