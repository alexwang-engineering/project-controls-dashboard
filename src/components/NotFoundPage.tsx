import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="page">
      <header className="page__head">
        <h1>Page not found</h1>
        <p className="page__lede">There is no page at this address. Your project data is not affected.</p>
      </header>
      <p><Link to="/">Open the weekly position</Link></p>
    </div>
  );
}
