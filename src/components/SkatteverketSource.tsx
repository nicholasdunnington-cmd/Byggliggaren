import { SKATTEVERKET_LINKS, type SkatteverketTopic } from "@/lib/skatteverket-links";

export function SkatteverketLink({ topic = "construction" }: { topic?: SkatteverketTopic }) {
  const source = SKATTEVERKET_LINKS[topic];
  return (
    <a href={source.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:opacity-80">
      {source.label}
    </a>
  );
}

export function SkatteverketSource({ topic = "construction" }: { topic?: SkatteverketTopic }) {
  return <p className="mt-3 text-sm text-muted-foreground">Läs reglerna hos Skatteverket: <SkatteverketLink topic={topic} />.</p>;
}