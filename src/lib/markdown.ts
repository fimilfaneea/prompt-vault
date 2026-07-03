// Lazy-loaded markdown rendering. marked + DOMPurify are only pulled in when a
// markdown-flagged snippet is actually rendered, keeping them out of the main
// bundle. Sanitizing matters: snippet bodies may contain raw HTML/script text.

let rendererPromise: Promise<(md: string) => string> | null = null;

async function loadRenderer(): Promise<(md: string) => string> {
  const [{ marked }, DOMPurifyModule] = await Promise.all([
    import('marked'),
    import('dompurify'),
  ]);
  const DOMPurify = DOMPurifyModule.default;
  return (md: string) => {
    const html = marked.parse(md, { async: false }) as string;
    return DOMPurify.sanitize(html);
  };
}

export function getMarkdownRenderer(): Promise<(md: string) => string> {
  if (!rendererPromise) rendererPromise = loadRenderer();
  return rendererPromise;
}
