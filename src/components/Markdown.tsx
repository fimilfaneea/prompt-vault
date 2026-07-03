import { useEffect, useState } from 'preact/hooks';
import { getMarkdownRenderer } from '../lib/markdown';

export function Markdown({ source }: { source: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getMarkdownRenderer().then((render) => {
      if (alive) setHtml(render(source));
    });
    return () => {
      alive = false;
    };
  }, [source]);

  if (html === null) {
    // While the renderer chunk loads, show the raw text so nothing flashes empty.
    return <pre class="snippet-body">{source}</pre>;
  }
  return (
    <div class="snippet-body markdown" dangerouslySetInnerHTML={{ __html: html }} />
  );
}
