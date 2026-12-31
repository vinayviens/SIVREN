import Link from 'next/link';
import { PreviewProvider, StoreHeader } from './store';
import '@fontsource-variable/instrument-sans';
import './styles.css';
import './runway.css';
import { storefrontConfig } from '../lib/config.mjs';

export const metadata = {
  title: { default: 'SIVREN — First Drop', template: '%s | SIVREN' },
  description: 'Discover SIVREN heavyweight, boxy-fit T-shirts. Based in Gwalior, India.',
  robots: { index: storefrontConfig().index, follow: storefrontConfig().index }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN">
      <body>
        <PreviewProvider>
          <StoreHeader />
          <main id="main">{children}</main>
          <footer className="shell footer">
            <Link href="/" className="wordmark">SIVREN</Link>
            <nav aria-label="Footer links"><Link href="/first-drop">First Drop</Link><Link href="/policies">Store policies</Link></nav>
          </footer>
        </PreviewProvider>
      </body>
    </html>
  );
}
