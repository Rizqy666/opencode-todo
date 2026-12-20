import { GitBranchIcon } from "lucide-react";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { MessageScrollerItem } from "@/components/ui/message-scroller";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { diffFileCount, diffToText } from "./format";

export function DiffTraceItem({ diff }: { diff?: unknown }) {
  if (diffFileCount(diff) <= 0) return null;
  return (
    <MessageScrollerItem messageId="diff" scrollAnchor={false}>
      <Trace>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <GitBranchIcon />
              </TraceIcon>
              <TraceTitle>Perubahan</TraceTitle>
              <TraceDescription>{diffFileCount(diff)} file</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <CodeBlock size="sm">
              <CodeBlockHeader>
                <CodeBlockTitle>diff</CodeBlockTitle>
              </CodeBlockHeader>
              <CodeBlockContent className="max-h-64">{diffToText(diff)}</CodeBlockContent>
            </CodeBlock>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    </MessageScrollerItem>
  );
}
