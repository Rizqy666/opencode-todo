import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ModelOption } from "@/lib/invoke";
import { cn } from "@/lib/utils";
import { formatTokenCount } from "./contextFormat";

type ModelSelectProps = {
  models: ModelOption[];
  model: string;
  onModelChange: (value: string) => void;
  variants?: string[];
  variant?: string;
  onVariantChange?: (value: string) => void;
  side?: "top" | "bottom";
};

function splitModel(value: string): { provider: string; name: string } {
  const index = value.indexOf("/");
  if (index <= 0) return { provider: "", name: value };
  return { provider: value.slice(0, index), name: value.slice(index + 1) };
}

export function ModelSelect({
  models,
  model,
  onModelChange,
  variants,
  variant,
  onVariantChange,
  side = "bottom",
}: ModelSelectProps) {
  const options = variants ?? [];
  const { provider, name } = splitModel(model);
  const current = models.find((item) => `${item.providerId}/${item.modelId}` === model);
  const known = Boolean(current);
  const contextLabel = current && current.contextLimit > 0 ? formatTokenCount(current.contextLimit) : "";

  if (models.length === 0) {
    return model ? (
      <span className="max-w-56 truncate rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 font-mono text-[11px]">
        {model}
      </span>
    ) : null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 max-w-[min(16rem,68vw)] gap-1 rounded-full border-border/60 bg-muted/30 px-2.5 text-[11px] font-normal shadow-none hover:bg-muted/60"
            title={
              model
                ? `${model}${contextLabel ? ` · ${contextLabel} token context` : ""}`
                : "Pilih model dan effort"
            }
            aria-label="Pilih model dan effort"
          />
        }
      >
        <span className="flex min-w-0 items-center gap-1">
          {provider && (
            <span className="hidden max-w-20 truncate text-[10px] text-muted-foreground md:inline">
              {provider}/
            </span>
          )}
          <span className="max-w-32 truncate font-mono text-foreground">{name || "Pilih model"}</span>
          {contextLabel && (
            <span className="hidden rounded-full bg-muted px-1.5 py-px text-[9px] text-muted-foreground sm:inline">
              {contextLabel}
            </span>
          )}
          {variant && (
            <span className="rounded-full bg-primary/15 px-1.5 py-px text-[9px] font-medium text-primary">
              {variant}
            </span>
          )}
          <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side={side} sideOffset={6} className="w-72 max-w-[calc(100vw-1.5rem)] p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Model</DropdownMenuLabel>
          <div className="max-h-60 overflow-y-auto">
            {models.map((item) => {
              const value = `${item.providerId}/${item.modelId}`;
              const active = value === model;
              return (
                <DropdownMenuItem
                  key={value}
                  onClick={() => onModelChange(value)}
                  className="gap-2 py-1.5"
                >
                  <CheckIcon
                    className={cn("size-3.5 shrink-0", active ? "opacity-100" : "opacity-0")}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-mono text-[11px]">{item.modelId}</span>
                    <span className="truncate font-mono text-[10px] text-muted-foreground">
                      {item.providerId}
                      {item.contextLimit > 0 ? ` · ${formatTokenCount(item.contextLimit)} context` : ""}
                    </span>
                  </span>
                </DropdownMenuItem>
              );
            })}
            {model && !known && (
              <DropdownMenuItem onClick={() => onModelChange(model)} className="gap-2 py-1.5">
                <CheckIcon className="size-3.5 shrink-0" />
                <span className="truncate font-mono text-[11px]">{model}</span>
              </DropdownMenuItem>
            )}
          </div>
        </DropdownMenuGroup>
        {options.length > 0 && onVariantChange && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Effort / variant</DropdownMenuLabel>
              {["", ...options].map((item) => {
                const active = (variant ?? "") === item;
                return (
                  <DropdownMenuItem
                    key={item || "default"}
                    onClick={() => onVariantChange(item)}
                    className="gap-2 py-1.5"
                  >
                    <CheckIcon
                      className={cn("size-3.5 shrink-0", active ? "opacity-100" : "opacity-0")}
                    />
                    <span className="font-mono text-[11px]">{item || "default"}</span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
