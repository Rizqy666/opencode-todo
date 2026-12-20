import { SparklesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatAgent, ChatCommand, ChatSession, ModelOption } from "@/lib/invoke";
import { BackgroundProcessIndicator } from "./BackgroundProcessIndicator";
import { backgroundTotal, type BackgroundBreakdown } from "./backgroundTools";
import { ChatToolbar } from "./ChatToolbar";
import { TodoQueueIndicator } from "./TodoQueueIndicator";
import { Composer } from "./Composer";

const SUGGESTIONS = [
  "Buatkan halaman login",
  "Buat plan fitur auth",
  "Jelaskan struktur project ini",
];

type ChatEmptyStateProps = {
  recentSession: ChatSession | null;
  showShortcutHints: boolean;
  commands: ChatCommand[];
  agents: ChatAgent[];
  currentAgent: string;
  currentMode: AgentMode;
  models: ModelOption[];
  model: string;
  variants: string[];
  variant: string;
  hasWorkspace: boolean;
  backgroundCount: number;
  background: BackgroundBreakdown;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
  onSelectSession: (id: string) => void;
  onOpenQueue: () => void;
  onOpenAdvanced: () => void;
  onOpenBackground: () => void;
  onModeChange: (next: AgentMode) => void;
  onAgentChange: (next: string) => void;
  onModelChange: (next: string) => void;
  onVariantChange: (next: string) => void;
  onOpenCompare: () => void;
  onOpenPrompts: () => void;
  onOpenTerminal?: () => void;
  onOpenFiles?: () => void;
  onOpenMemory?: () => void;
  onOpenHooks?: () => void;
};

export function ChatEmptyState({
  recentSession,
  showShortcutHints,
  commands,
  agents,
  currentAgent,
  currentMode,
  models,
  model,
  variants,
  variant,
  hasWorkspace,
  backgroundCount,
  background,
  onSend,
  onStop,
  onSelectSession,
  onOpenQueue,
  onOpenAdvanced,
  onOpenBackground,
  onModeChange,
  onAgentChange,
  onModelChange,
  onVariantChange,
  onOpenCompare,
  onOpenPrompts,
  onOpenTerminal,
  onOpenFiles,
  onOpenMemory,
  onOpenHooks,
}: ChatEmptyStateProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
        <SparklesIcon className="size-6" />
      </div>
      <div className="flex max-w-xl flex-col items-center gap-1 text-center">
        <h2 className="text-xl font-semibold tracking-tight">Mau kerjakan apa?</h2>
        <p className="text-sm text-muted-foreground">
          Hop bisa membaca project, mengubah file, dan menjalankan tool. Pilih agent build atau plan
          di bawah.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <Button key={suggestion} variant="outline" size="sm" onClick={() => void onSend(suggestion)}>
            {suggestion}
          </Button>
        ))}
      </div>
      {recentSession && (
        <Button variant="secondary" size="sm" onClick={() => onSelectSession(recentSession.id)}>
          Lanjutkan: {recentSession.title}
        </Button>
      )}
      {showShortcutHints && (
        <p className="text-center text-[11px] text-muted-foreground">
          Ctrl+K palette · Ctrl+/ shortcuts · Shift+Tab reasoning · Ctrl+V tempel gambar
        </p>
      )}
      <div className="flex w-full flex-col">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5">
          <TodoQueueIndicator />
          {backgroundTotal(background) > 0 && (
            <BackgroundProcessIndicator breakdown={background} onOpen={onOpenBackground} />
          )}
        </div>
        <Composer
          disabled={false}
          running={false}
          onSend={onSend}
          onStop={onStop}
          commands={commands}
          draftKey="new"
          toolbar={
            <ChatToolbar
              agents={agents}
              agent={currentAgent}
              onAgentChange={onAgentChange}
              usage={null}
              onOpenDiff={() => {}}
              showDiff={false}
              branch=""
              queueCount={0}
              onOpenQueue={onOpenQueue}
              onOpenAdvanced={onOpenAdvanced}
              backgroundCount={backgroundCount}
              onOpenBackground={onOpenBackground}
              mode={currentMode}
              onModeChange={onModeChange}
              models={models}
              model={model}
              onModelChange={onModelChange}
              variants={variants}
              variant={variant}
              onVariantChange={onVariantChange}
              onOpenCompare={onOpenCompare}
              onOpenPrompts={onOpenPrompts}
              onOpenTerminal={hasWorkspace ? onOpenTerminal : undefined}
              onOpenFiles={hasWorkspace ? onOpenFiles : undefined}
              onOpenMemory={hasWorkspace ? onOpenMemory : undefined}
              onOpenHooks={hasWorkspace ? onOpenHooks : undefined}
            />
          }
        />
      </div>
    </div>
  );
}
