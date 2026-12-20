import {
  BookOpenIcon,
  BrainIcon,
  Columns2Icon,
  FolderTreeIcon,
  TerminalIcon,
  WebhookIcon,
  WrenchIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ChatToolsMenuProps = {
  onOpenCompare?: () => void;
  onOpenPrompts?: () => void;
  onOpenTerminal?: () => void;
  onOpenFiles?: () => void;
  onOpenMemory?: () => void;
  onOpenHooks?: () => void;
};

export function ChatToolsMenu({
  onOpenCompare,
  onOpenPrompts,
  onOpenTerminal,
  onOpenFiles,
  onOpenMemory,
  onOpenHooks,
}: ChatToolsMenuProps) {
  const hasAny =
    onOpenCompare || onOpenPrompts || onOpenTerminal || onOpenFiles || onOpenMemory || onOpenHooks;
  if (!hasAny) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="Alat" title="Alat workspace" />
        }
      >
        <WrenchIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          {onOpenCompare && (
            <DropdownMenuItem onClick={onOpenCompare}>
              <Columns2Icon />
              Bandingkan model
            </DropdownMenuItem>
          )}
          {onOpenPrompts && (
            <DropdownMenuItem onClick={onOpenPrompts}>
              <BookOpenIcon />
              Prompt library
            </DropdownMenuItem>
          )}
          {onOpenTerminal && (
            <DropdownMenuItem onClick={onOpenTerminal}>
              <TerminalIcon />
              Terminal
            </DropdownMenuItem>
          )}
          {onOpenFiles && (
            <DropdownMenuItem onClick={onOpenFiles}>
              <FolderTreeIcon />
              Berkas workspace
            </DropdownMenuItem>
          )}
          {onOpenMemory && (
            <DropdownMenuItem onClick={onOpenMemory}>
              <BrainIcon />
              Memori workspace
            </DropdownMenuItem>
          )}
          {onOpenHooks && (
            <DropdownMenuItem onClick={onOpenHooks}>
              <WebhookIcon />
              Hooks
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
