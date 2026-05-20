import Link from "next/link";

export function Header() {
  return (
    <header className="site-header container">
      <Link href="/" className="logo">
        Short<span>Forge</span>
      </Link>
      <nav className="site-nav">
        <Link href="/#pricing" className="nav-link">
          Tarifs
        </Link>
        <Link href="/create" className="btn btn-primary" style={{ padding: "0.5rem 1rem" }}>
          Studio
        </Link>
      </nav>
    </header>
  );
}
