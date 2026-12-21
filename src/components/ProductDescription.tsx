import { Fragment, useMemo } from "react";

/**
 * Renders a product description written in a small Markdown subset:
 *   ## Heading      - bullet (or * bullet)      ![alt](https://...)      plain paragraphs
 * Plain-text descriptions (no markers) render as before. Text is never injected as HTML,
 * and only https images are shown.
 */
type Block =
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "image"; alt: string; src: string }
  | { type: "paragraph"; text: string };

const HEADING = /^#{1,6}\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const IMAGE = /^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)$/;

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join("\n") });
    if (list.length) blocks.push({ type: "list", items: list });
    paragraph = [];
    list = [];
  };

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = HEADING.exec(line);
    const image = IMAGE.exec(line);
    const bullet = BULLET.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: "heading", text: heading[1] });
    } else if (image) {
      flush();
      blocks.push({ type: "image", alt: image[1], src: image[2] });
    } else if (bullet) {
      if (paragraph.length) flush();
      list.push(bullet[1]);
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

export function ProductDescription({ text }: { text: string }) {
  const blocks = useMemo(() => parse(text), [text]);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-600">
      {blocks.map((block, i) => (
        <Fragment key={i}>
          {block.type === "heading" && (
            <h3 className="pt-2 text-base font-semibold text-slate-900">{block.text}</h3>
          )}
          {block.type === "paragraph" && <p className="whitespace-pre-line">{block.text}</p>}
          {block.type === "list" && (
            <ul className="list-disc space-y-1 pl-5 marker:text-[var(--color-primary)]">
              {block.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          )}
          {block.type === "image" && (
            <figure className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
              <img
                src={block.src}
                alt={block.alt}
                loading="lazy"
                className="mx-auto max-h-96 w-auto object-contain"
              />
            </figure>
          )}
        </Fragment>
      ))}
    </div>
  );
}

export default ProductDescription;
