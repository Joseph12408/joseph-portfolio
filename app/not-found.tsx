import Link from "next/link";

// Placeholder 404. The design plans to reuse the logo-window transition here later.
export default function NotFound() {
  return (
    <main className="nf">
      <Link href="/" className="logo" aria-label="Home">
        JS
      </Link>
      <p className="nf-big">404</p>
      <p className="lbl">This page doesn’t exist</p>
      <Link className="cta" href="/">
        Back home
      </Link>
    </main>
  );
}
