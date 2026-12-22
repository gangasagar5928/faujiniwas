import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ROUTES } from '../config/constants';
import { env } from '../config/env';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#10110f] text-[#f3f0e8] px-5 py-6 overflow-x-hidden">
      <Helmet>
        <title>404 Page Not Found — Fauji Niwas</title>
        <meta
          name="description"
          content="The page you requested could not be found on Fauji Niwas. Return to homepage or explore verified defence rentals."
        />
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <Link to={ROUTES.HOME} className="inline-flex items-center gap-2.5 no-underline text-[#f3f0e8] font-extrabold text-lg">
          <img
            src="/logo-dark.jpg"
            alt="Fauji Niwas"
            className="w-9 h-9 rounded-xl border border-[#d7ad63] object-cover"
          />
          <span>Fauji Niwas</span>
        </Link>
        <Link
          to={ROUTES.APP}
          className="px-4 py-2 rounded-full bg-[#d7ad63] text-[#10110f] text-xs font-extrabold no-underline"
        >
          Open Map →
        </Link>
      </header>

      <main className="max-w-xl w-full mx-auto my-10 p-6 sm:p-10 rounded-3xl border border-[#dcbe7d]/25 bg-[#171916]/90 text-center shadow-2xl">
        <p className="text-6xl sm:text-7xl font-black text-[#d7ad63] leading-none mb-3">404</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-3">Station Route Not Found</h1>
        <p className="text-sm sm:text-base text-[#b7b5ac] leading-relaxed mb-6">
          This URL does not match an active cantonment portal route. Jump back home or explore verified housing listings.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <Link
            to={ROUTES.HOME}
            className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#d7ad63] text-[#10110f] font-extrabold text-sm no-underline"
          >
            Return to Homepage
          </Link>
          <Link
            to={ROUTES.APP}
            className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-[#dcbe7d]/35 bg-white/5 text-[#f3f0e8] font-bold text-sm no-underline"
          >
            Explore Stays
          </Link>
          <a
            href="/locations.html"
            className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-[#dcbe7d]/25 bg-white/5 text-[#f3f0e8] font-bold text-sm no-underline"
          >
            23+ Stations
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#aaa99f]">
          <span>Need help?</span>
          <a href="tel:+919460075023" className="text-[#d7ad63] underline font-semibold">
            +91 94600 75023
          </a>
          <a href={`mailto:${env.supportEmail}`} className="text-[#d7ad63] underline font-semibold">
            {env.supportEmail}
          </a>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-4 border-t border-[#dcbe7d]/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8f8e86]">
        <span>© {new Date().getFullYear()} Fauji Niwas · Built for Indian Armed Forces families</span>
        <div className="flex flex-wrap justify-center gap-4">
          <a href="/privacy.html" className="text-[#c7c4ba] hover:text-[#d7ad63]">Privacy</a>
          <a href="/terms.html" className="text-[#c7c4ba] hover:text-[#d7ad63]">Terms</a>
          <a href="/faq.html" className="text-[#c7c4ba] hover:text-[#d7ad63]">FAQ</a>
          <a href="/contact.html" className="text-[#c7c4ba] hover:text-[#d7ad63]">Contact</a>
        </div>
      </footer>
    </div>
  );
}
