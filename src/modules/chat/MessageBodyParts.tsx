import { PaperclipIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ChatMessage, MessagePart } from "@/lib/invoke";
import { CompactionBlock, PatchBlock } from "./MessagePatchParts";
import { ReasoningBlock, TextBlocks } from "./MessageTextParts";
import { ToolBlock } from "./MessageToolBlock";
import { QuestionBlock, ToolCallRow } from "./MessageToolRow";

export function PartsBody({ parts }: { parts: MessagePart[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {parts.map((part, index) => {
        if (part.kind === "reasoning") return <ReasoningBlock key={index} part={part} />;
        if (part.kind === "tool") {
          if (part.name === "question") return <QuestionBlock key={index} part={part} />;
          return <ToolBlock key={index} part={part} />;
        }
        if (part.kind === "patch") return <PatchBlock key={index} part={part} />;
        if (part.kind === "compaction") return <CompactionBlock key={index} part={part} />;
        if (part.kind === "toolcall") return <ToolCallRow key={index} part={part} />;
        if (part.kind === "image" && part.output) {
          return (
            <img
              key={index}
              src={part.output}
              alt={part.text ?? "lampiran"}
              className="max-h-64 max-w-full rounded-md border object-contain"
            />
          );
        }
        if (part.kind === "file") {
          return (
            <Badge key={index} variant="secondary" className="w-fit gap-1">
              <PaperclipIcon className="size-3" />
              {part.text ?? "file"}
            </Badge>
          );
        }
        return part.text ? <TextBlocks key={index} text={part.text} /> : null;
      })}
    </div>
  );
}

export function MessageBody({ message }: { message: ChatMessage }) {
  const text = (message.parts ?? [])
    .map((part) => part.text ?? "")
    .filter(Boolean)
    .join("\n\n");
  return <p className="whitespace-pre-wrap">{text || "(tanpa teks)"}</p>;
}
