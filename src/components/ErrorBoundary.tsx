import { Component, type ErrorInfo, type ReactNode } from "react";
import { CopyIcon, RotateCcwIcon, TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { error: Error | null; info: string };

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, info: "" };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ error, info: info.componentStack ?? "" });
  }

  copyDiagnostics = async () => {
    const payload = [
      "opencode-todo diagnostics",
      new Date().toISOString(),
      this.state.error?.message ?? "",
      this.state.error?.stack ?? "",
      this.state.info,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      // ignore
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex flex-col gap-3">
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>Terjadi kesalahan di tampilan ini</AlertTitle>
          <AlertDescription>{this.state.error.message}</AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void this.copyDiagnostics()}>
            <CopyIcon data-icon="inline-start" />
            Salin diagnostik
          </Button>
          <Button size="sm" onClick={() => window.location.reload()}>
            <RotateCcwIcon data-icon="inline-start" />
            Muat ulang
          </Button>
        </div>
        <pre className="max-h-64 overflow-auto rounded-lg border bg-muted p-3 font-mono text-[11px] whitespace-pre-wrap">
          {this.state.error.stack}
        </pre>
      </div>
    );
  }
}
