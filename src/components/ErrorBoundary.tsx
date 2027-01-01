import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

/** Keeps the menu usable when one page fails to draw, instead of a blank window. */
export class ErrorBoundary extends Component<Props, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (error === undefined) return this.props.children;
    return (
      <div className="page" role="alert">
        <header className="page__head">
          <h1>This page could not be shown</h1>
          <p className="page__lede">
            Your project data is still stored on this device. Reload the page, or open Settings and
            backup to download a copy.
          </p>
        </header>
        <p className="notice notice--error">{error.message}</p>
        <p>
          <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
            Reload the page
          </button>
        </p>
      </div>
    );
  }
}
