import type { SearchHit } from "@/lib/invoke";

type ChatMessageHitsProps = {
  hits: SearchHit[];
  onSelect: (sessionId: string) => void;
};

export function ChatMessageHits({ hits, onSelect }: ChatMessageHitsProps) {
  if (hits.length === 0) return null;
  return (
    <div className="flex max-h-52 flex-col gap-1 overflow-y-auto rounded-lg border bg-muted/20 p-1.5">
      <span className="px-1 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
        Hasil di pesan ({hits.length})
      </span>
      {hits.map((hit) => (
        <button
          key={`${hit.sessionId}-${hit.messageId}`}
          type="button"
          onClick={() => onSelect(hit.sessionId)}
          className="flex flex-col gap-0.5 rounded-md px-2 py-1.5 text-left hover:bg-muted"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <span className="rounded bg-muted px-1 font-mono text-[9px] uppercase">
              {hit.role}
            </span>
            <span className="truncate">{hit.sessionTitle || hit.sessionId}</span>
          </span>
          <span className="line-clamp-2 text-[11px] text-muted-foreground">{hit.snippet}</span>
        </button>
      ))}
    </div>
  );
}
