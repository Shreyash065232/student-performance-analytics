import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-bold text-ink-soft/50">404</p>
      <h1 className="mt-2 text-2xl font-bold">This page does not exist</h1>
      <p className="mt-1 text-ink-soft">The link may be old or typed wrong.</p>
      <Link to="/" className="btn btn-primary mt-5">
        Go to the dashboard
      </Link>
    </div>
  );
}
