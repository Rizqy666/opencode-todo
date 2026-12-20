import {
  ActivityIcon,
  BookOpenIcon,
  BrainIcon,
  Columns2Icon,
  FolderTreeIcon,
  GitBranchIcon,
  ListOrderedIcon,
  MoreHorizontalIcon,
  RefreshCwIcon,
  SlidersHorizontalIcon,
  TerminalIcon,
  WebhookIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { RotateKeyDialog } from "./RotateKeyDialog";
import { useRotateKey } from "./useRotateKey";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ChatMoreMenuProps = {
  showDiff?: boolean;
  onOpenDiff?: () => void;
  queueCount?: number;
  onOpenQueue?: () => void;
  backgroundCount?: number;
  onOpenBackground?: () => void;
  onOpenAdvanced?: () => void;
  onOpenCompare?: () => void;
  onOpenPrompts?: () => void;
  onOpenTerminal?: () => void;
  onOpenFiles?: () => void;
  onOpenMemory?: () => void;
  onOpenHooks?: () => void;
};

function Count({ value }: { value: number }) {
  return (
    <span className="ml-auto rounded-full bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
      {value}
    </span>
  );
}

export function ChatMoreMenu({
  showDiff,
  onOpenDiff,
  queueCount = 0,
  onOpenQueue,
  backgroundCount = 0,
  onOpenBackground,
  onOpenAdvanced,
  onOpenCompare,
  onOpenPrompts,
  onOpenTerminal,
  onOpenFiles,
  onOpenMemory,
  onOpenHooks,
}: ChatMoreMenuProps) {
  const showQueue = onOpenQueue && (queueCount > 0 || showDiff);
  const showTools = Boolean(
    onOpenCompare ||
      onOpenPrompts ||
      onOpenTerminal ||
      onOpenFiles ||
      onOpenMemory ||
      onOpenHooks,
  );
  const rotateKey = useRotateKey();
  const showSession = showQueue || (showDiff && onOpenDiff) || onOpenBackground || onOpenAdvanced;
  const hasNotice = queueCount > 0 || backgroundCount > 0;

  return (
    <>
      <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="relative rounded-full"
            aria-label="Menu chat dan alat"
            title="Menu chat & alat"
          />
        }
      >
        <MoreHorizontalIcon />
        {hasNotice && (
          <span className="absolute top-1 right-1 size-1.5 rounded-full bg-primary" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" sideOffset={6} className="w-56">
        {showSession && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Sesi</DropdownMenuLabel>
            {showQueue && (
              <DropdownMenuItem onClick={onOpenQueue}>
                <ListOrderedIcon />
                Antrean
                {queueCount > 0 && <Count value={queueCount} />}
              </DropdownMenuItem>
            )}
            {showDiff && onOpenDiff && (
              <DropdownMenuItem onClick={onOpenDiff}>
                <GitBranchIcon />
                Perubahan
              </DropdownMenuItem>
            )}
            {onOpenBackground && (
              <DropdownMenuItem onClick={onOpenBackground}>
                <ActivityIcon />
                Proses latar
                {backgroundCount > 0 && <Count value={backgroundCount} />}
              </DropdownMenuItem>
            )}
            {onOpenAdvanced && (
              <DropdownMenuItem onClick={onOpenAdvanced}>
                <SlidersHorizontalIcon />
                Lanjutan
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        )}
        {showSession && showTools && <DropdownMenuSeparator />}
        {showTools && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Alat workspace</DropdownMenuLabel>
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
        )}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Akun</DropdownMenuLabel>
          <DropdownMenuItem disabled={rotateKey.rotating} onClick={rotateKey.request}>
            <RefreshCwIcon />
            Rotasi key sekarang
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
      </DropdownMenu>
      <RotateKeyDialog
        open={rotateKey.open}
        onConfirm={() => void rotateKey.confirm()}
        onCancel={rotateKey.cancel}
      />
    </>
  );
}
