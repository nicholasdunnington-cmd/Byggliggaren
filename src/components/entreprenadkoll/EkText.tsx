type Block = { points: string[] } | { text: string };

/**
 * Agreement text for reading on a phone: lines that start with "- " become a real list and other lines their own
 * paragraphs, instead of one dense block. The words themselves are never changed.
 */
export function EkText({ text, className = "" }: { text: string; className?: string }) {
  const blocks: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const point = /^[-•*]\s+(.*)$/.exec(line)?.[1];
    const last = blocks[blocks.length - 1];
    if (point == null) blocks.push({ text: line });
    else if (last && "points" in last) last.points.push(point);
    else blocks.push({ points: [point] });
  }
  return <div className={`space-y-2 leading-relaxed ${className}`}>
    {blocks.map((block, index) => "points" in block
      ? <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{block.points.map((point, i) => <li key={i} className="pl-1">{point}</li>)}</ul>
      : <p key={index} className="break-words">{block.text}</p>)}
  </div>;
}
