// VELOCE store — router with AnimatePresence page transitions on every route.
// Lenis smooth scroll starts here (disabled under prefers-reduced-motion).
import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, CartProvider, ToastProvider, WishlistProvider, useCart } from './store/AppContext';
import { ApiBanner, Footer, Header } from './components/Layout';
import { initSmoothScroll } from './motion';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetailPage from './pages/ProductDetail';
import Configure from './pages/Configure';
import Workshop from './pages/Workshop';
import CartPage from './pages/CartPage';
import Checkout from './pages/Checkout';
import { OrderConfirmation, OrderDetailPage } from './pages/Orders';
import { Account, Track } from './pages/Account';
import { Stories, StoryDetail } from './pages/Stories';
import { Login, Register } from './pages/Auth';
import Admin from './pages/Admin';

function Page({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0.01, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Page><Home /></Page>} />
        <Route path="/shop" element={<Page><Shop /></Page>} />
        <Route path="/product/:slug" element={<Page><ProductDetailPage /></Page>} />
        <Route path="/configure" element={<Page><Configure /></Page>} />
        <Route path="/workshop" element={<Page><Workshop /></Page>} />
        <Route path="/cart" element={<Page><CartPage /></Page>} />
        <Route path="/checkout" element={<Page><Checkout /></Page>} />
        <Route path="/order-confirmation/:id" element={<Page><OrderConfirmation /></Page>} />
        <Route path="/account" element={<Page><Account /></Page>} />
        <Route path="/orders/:id" element={<Page><OrderDetailPage /></Page>} />
        <Route path="/track" element={<Page><Track /></Page>} />
        <Route path="/stories" element={<Page><Stories /></Page>} />
        <Route path="/stories/:slug" element={<Page><StoryDetail /></Page>} />
        <Route path="/login" element={<Page><Login /></Page>} />
        <Route path="/register" element={<Page><Register /></Page>} />
        <Route path="/admin" element={<Page><Admin /></Page>} />
        <Route path="*" element={<Page><NotFound /></Page>} />
      </Routes>
    </AnimatePresence>
  );
}

function NotFound() {
  return (
    <div className="container section-tight">
      <h1 style={{ fontSize: 44 }}>Page not found.</h1>
      <p>The page you are looking for does not exist — or it moved.</p>
      <a href="/" className="btn">Back home</a>
    </div>
  );
}

function Shell() {
  const { apiDown } = useCart();
  return (
    <>
      <ApiBanner show={apiDown} />
      <Header />
      <main>
        <AnimatedRoutes />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  useEffect(() => initSmoothScroll(), []);
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <Shell />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
