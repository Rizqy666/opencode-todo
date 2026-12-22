import { GitBranchIcon } from "lucide-react";

import { DiffView } from "@/components/DiffView";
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
            <DiffView text={diffToText(diff)} maxHeightClass="max-h-64" />
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    </MessageScrollerItem>
  );
}
