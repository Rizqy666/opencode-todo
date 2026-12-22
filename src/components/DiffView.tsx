import { diffStats, parseUnifiedDiff, type DiffLineKind } from "@/lib/diff";
import { cn } from "@/lib/utils";

const ROW_CLASS: Record<DiffLineKind, string> = {
  add: "border-l-2 border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  del: "border-l-2 border-destructive bg-destructive/10 text-destructive",
  hunk: "border-l-2 border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  meta: "border-l-2 border-transparent bg-muted/60 font-semibold text-muted-foreground",
  context: "border-l-2 border-transparent text-foreground",
};

const SIGN_CLASS: Record<DiffLineKind, string> = {
  add: "text-emerald-600 dark:text-emerald-400",
  del: "text-destructive",
  hunk: "text-sky-600 dark:text-sky-400",
  meta: "text-muted-foreground",
  context: "text-muted-foreground/60",
};

type DiffViewProps = {
  text: string;
  className?: string;
  maxHeightClass?: string;
  emptyText?: string;
};

export function DiffView({
  text,
  className,
  maxHeightClass = "max-h-[60vh]",
  emptyText = "Tidak ada diff.",
}: DiffViewProps) {
  const lines = parseUnifiedDiff(text);
  if (lines.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  const stats = diffStats(text);
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center gap-2 font-mono text-[10px]">
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-600 dark:text-emerald-400">
          +{stats.added}
        </span>
        <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-destructive">
          -{stats.removed}
        </span>
      </div>
      <div
        className={cn(
          "overflow-auto rounded-md border bg-card font-mono text-[11px] leading-relaxed",
          maxHeightClass,
        )}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className={ROW_CLASS[line.kind]}>
                <td className="w-9 min-w-9 px-1.5 text-right align-top text-[10px] text-muted-foreground/70 select-none">
                  {line.oldNo ?? ""}
                </td>
                <td className="w-9 min-w-9 px-1.5 text-right align-top text-[10px] text-muted-foreground/70 select-none">
                  {line.newNo ?? ""}
                </td>
                <td
                  className={cn(
                    "w-5 min-w-5 px-1 text-center align-top font-semibold select-none",
                    SIGN_CLASS[line.kind],
                  )}
                >
                  {line.sign}
                </td>
                <td className="min-w-0 pr-3 align-top whitespace-pre">{line.text || " "}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
