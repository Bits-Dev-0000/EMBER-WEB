import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import NotFound from '@/components/NotFound';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <NotFound />
      </main>
      <Footer />
    </div>
  );
}
