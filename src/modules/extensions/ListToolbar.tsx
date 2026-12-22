import { SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ListToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder: string;
  page: number;
  pageCount: number;
  filteredCount: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function ListToolbar({
  query,
  onQueryChange,
  placeholder,
  page,
  pageCount,
  filteredCount,
  total,
  onPageChange,
}: ListToolbarProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          className="pl-8"
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {filteredCount === total
            ? `${total} item`
            : `${filteredCount} dari ${total} item cocok`}
        </span>
        {pageCount > 1 && (
          <span className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
            >
              Sebelumnya
            </Button>
            <span className="font-mono text-[11px]">
              {page + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageCount - 1}
              onClick={() => onPageChange(Math.min(pageCount - 1, page + 1))}
            >
              Berikutnya
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}