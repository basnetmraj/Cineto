// ============================================================
// Site footer — brand blurb, quick links, social, legal.
// ============================================================
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-obsidian-lighter bg-obsidian">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm text-slateui">
        <div>
          <h3 className="text-lg font-bold brand-gradient mb-2">Cineto</h3>
          <p>Cinema without limits. Discover movies & series from Nepal, Bollywood, Hollywood, and every country worldwide.</p>
        </div>
        <div>
          <h4 className="text-slateui-light font-semibold mb-3">Explore</h4>
          <ul className="space-y-2">
            <li><Link href="/browse" className="hover:text-gold">Browse All</Link></li>
            <li><Link href="/browse?sort=trending" className="hover:text-gold">Trending</Link></li>
            <li><Link href="/browse?sort=top_rated" className="hover:text-gold">Top Rated</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-slateui-light font-semibold mb-3">Account</h4>
          <ul className="space-y-2">
            <li><Link href="/login" className="hover:text-gold">Sign In</Link></li>
            <li><Link href="/admin" className="hover:text-gold">Admin Panel</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-slateui-light font-semibold mb-3">Legal</h4>
          <ul className="space-y-2">
            <li>Privacy Policy</li>
            <li>Terms of Service</li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-slateui-dark pb-6">
        © {new Date().getFullYear()} Cineto. All rights reserved.
      </div>
    </footer>
  );
}
