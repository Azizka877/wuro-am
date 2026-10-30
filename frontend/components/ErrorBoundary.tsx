"use client";

import { Component, ReactNode } from "react";

export default class ErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any, info: any) {
    console.error("Wuro Am Error:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <button
            onClick={() => {
              caches.keys().then((n) => n.forEach((c) => caches.delete(c)));
              window.location.reload();
            }}
            className="px-6 py-3 bg-primary text-white rounded-xl"
          >
            Recharger la page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}