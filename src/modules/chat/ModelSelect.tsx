import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ModelOption } from "@/lib/invoke";

type ModelSelectProps = {
  models: ModelOption[];
  model: string;
  onModelChange: (value: string) => void;
  variants?: string[];
  variant?: string;
  onVariantChange?: (value: string) => void;
};

export function ModelSelect({
  models,
  model,
  onModelChange,
  variants,
  variant,
  onVariantChange,
}: ModelSelectProps) {
  const options = variants ?? [];
  return (
    <div className="flex min-w-0 items-center gap-1">
      {models.length > 0 ? (
        <Select
          value={model}
          onValueChange={(next) => typeof next === "string" && onModelChange(next)}
        >
          <SelectTrigger size="sm" className="h-7 max-w-56 font-mono text-[11px]" title={model}>
            <SelectValue placeholder="Pilih model" />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            sideOffset={4}
            className="max-h-72 overscroll-contain"
          >
            <SelectGroup>
              {models.map((item) => {
                const value = `${item.providerId}/${item.modelId}`;
                return (
                  <SelectItem key={value} value={value} title={value}>
                    <span className="marquee-on-hover max-w-44">
                      <span>{value}</span>
                    </span>
                  </SelectItem>
                );
              })}
              {model && !models.some((item) => `${item.providerId}/${item.modelId}` === model) && (
                <SelectItem value={model} title={model}>
                  <span className="marquee-on-hover max-w-44">
                    <span>{model}</span>
                  </span>
                </SelectItem>
              )}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : (
        model && (
          <span className="max-w-56 truncate rounded-md border px-2 py-1 font-mono text-[11px]">
            {model}
          </span>
        )
      )}
      {options.length > 0 && onVariantChange && (
        <Select
          value={variant && options.includes(variant) ? variant : "default"}
          onValueChange={(next) =>
            typeof next === "string" && onVariantChange(next === "default" ? "" : next)
          }
        >
          <SelectTrigger size="sm" className="h-7 w-20 text-[11px]" title="Reasoning effort / variant">
            <SelectValue placeholder="varian" />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} sideOffset={4}>
            <SelectGroup>
              <SelectItem value="default">default</SelectItem>
              {options.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
