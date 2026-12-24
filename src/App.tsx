import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CityProvider } from "@/context/CityContext";
import { Analytics } from "@vercel/analytics/react";
import Index from "./pages/Index";
import FAQs from "./pages/FAQs";
import Contact from "./pages/Contact";
import Reviews from "./pages/Reviews";
import About from "./pages/About";
import Blog from "./pages/Blog";
import DumpsterSizes from "./pages/DumpsterSizes";
import DumpsterSizeDetail from "./pages/DumpsterSizeDetail";
import DumpsterPrices from "./pages/DumpsterPrices";
import HowItWorks from "./pages/HowItWorks";
import JobType from "./pages/JobType";
import Book from "./pages/Book";
import Cart from "./pages/Cart";
import SizeHelper from "./pages/SizeHelper";
import PlacementView from "./pages/PlacementView";
import OrderPayment from "./pages/OrderPayment";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <CityProvider>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/faqs" element={<FAQs />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/dumpster-sizes" element={<DumpsterSizes />} />
          <Route path="/dumpster-sizes/:size" element={<DumpsterSizeDetail />} />
          <Route path="/dumpster-prices" element={<DumpsterPrices />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/job-type" element={<JobType />} />
          <Route path="/cart" element={<Cart />} />
          {/* Every "Check your price" link lands on the cart, which asks the same two questions and shows the prices. */}
          <Route path="/quote" element={<Cart />} />
          <Route path="/book" element={<Book />} />
          <Route path="/size-helper" element={<SizeHelper />} />
          <Route path="/placement" element={<PlacementView />} />
          <Route path="/order/payment" element={<OrderPayment />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <Analytics />
    </TooltipProvider>
  </QueryClientProvider>
  </CityProvider>
);

export default App;
