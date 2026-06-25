import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CityProvider } from "@/context/CityContext";
import Index from "./pages/Index";
import FAQs from "./pages/FAQs";
import Contact from "./pages/Contact";
import Reviews from "./pages/Reviews";
import About from "./pages/About";
import Blog from "./pages/Blog";
import DumpsterSizes from "./pages/DumpsterSizes";
import DumpsterSizeDetail from "./pages/DumpsterSizeDetail";
import JobType from "./pages/JobType";
import Book from "./pages/Book";
import NotFound from "./pages/NotFound";
import StickyMobileCta from "@/components/StickyMobileCta";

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
          <Route path="/job-type" element={<JobType />} />
          <Route path="/book" element={<Book />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <StickyMobileCta />
    </TooltipProvider>
  </QueryClientProvider>
  </CityProvider>
);

export default App;
