"use client";

import React from "react";

interface Props {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class Odontogram3DErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Gracefully degrade to the 2D FDI odontogram without crashing the page
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="space-y-3">
          <div
            role="status"
            className="rounded-md border border-border-strong bg-muted-surface px-3.5 py-2 text-xs text-ink-secondary"
          >
            3D WebGL preview is unavailable on this device — showing the 2D FDI
            chart instead.
          </div>
          {this.props.fallback}
        </div>
      );
    }
    return this.props.children;
  }
}
