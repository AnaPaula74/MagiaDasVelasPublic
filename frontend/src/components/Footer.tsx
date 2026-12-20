import { Link } from "react-router-dom";

function InstagramIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.7" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20l.9-4.7a8.5 8.5 0 1 1 16.6-3.6Z" />
      <path d="M8.5 8.5c.3-.6.6-.6 1-.6h.4c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .7.5.8 1.2 1.5 2.1 1.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .5-.2 1-.6 1.3-.5.4-1.2.6-1.9.4-1.1-.3-2.4-.9-3.7-2.1-1.1-1-1.8-2.2-2.1-3.2-.3-.7-.1-1.3.4-1.8Z" />
    </svg>
  );
}

const footerLinkClass = "block w-fit text-sm text-[#fffaf4] transition-colors hover:text-[#e6c994] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e6c994]";

export function Footer() {
  return (
    <footer className="border-t-2 border-[#b89562] bg-[#741f30] text-[#fffaf4]">
      <div className="mx-auto max-w-[1760px] px-5 py-8 sm:px-8 lg:px-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          <section aria-labelledby="footer-brand-title">
            <Link to="/" className="mb-3 inline-flex items-center gap-3 text-[#fffaf4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e6c994]">
              <img src="/logo-magia-das-velas.png" alt="" className="h-9 w-9 rounded-full object-cover" />
              <span id="footer-brand-title" className="font-display text-xl font-semibold">Magia das Velas</span>
            </Link>
            <p className="text-sm text-[#fffaf4]/95">Artigos religiosos em Araruama, RJ</p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm text-[#fffaf4]">
              <InstagramIcon />
              Instagram
            </p>
          </section>

          <nav aria-labelledby="footer-store-title">
            <h2 id="footer-store-title" className="mb-3 font-display text-lg font-semibold text-[#e6c994]">A loja</h2>
            <div className="space-y-2.5">
              <Link to="/about" className={footerLinkClass}>Sobre a loja</Link>
              <Link to="/?allProducts=true" className={footerLinkClass}>Todos os produtos</Link>
              <Link to="/contact" className={footerLinkClass}>Contato e retirada</Link>
            </div>
          </nav>

          <nav aria-labelledby="footer-account-title">
            <h2 id="footer-account-title" className="mb-3 font-display text-lg font-semibold text-[#e6c994]">Minha conta</h2>
            <div className="space-y-2.5">
              <Link to="/orders" className={footerLinkClass}>Meus pedidos</Link>
              <Link to="/wishlist" className={footerLinkClass}>Favoritos</Link>
              <Link to="/cart" className={footerLinkClass}>Carrinho</Link>
            </div>
          </nav>

          <section aria-labelledby="footer-support-title">
            <h2 id="footer-support-title" className="mb-3 font-display text-lg font-semibold text-[#e6c994]">Atendimento</h2>
            <a href="https://wa.me/5522981542972" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[#fff8ed] px-4 text-sm text-[#741f30] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e6c994]">
              <WhatsAppIcon />
              WhatsApp (22) 98154-2972
            </a>
            <p className="mt-3 text-sm text-[#fffaf4]/95">Retirada na loja em Araruama</p>
          </section>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-[#fffaf4]/25 pt-4 text-xs text-[#fffaf4]/95 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Magia das Velas. Todos os direitos reservados.</p>
          <p className="flex items-center gap-3">
            <span>Política de privacidade</span>
            <span aria-hidden="true">·</span>
            <span>Termos de uso</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
