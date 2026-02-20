import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Phone, Mail, Clock } from "lucide-react";

const Contact = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-14">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Contact Us</h1>
          <p className="text-muted-foreground text-lg">Have a question? We're here to help.</p>
        </div>

        {/* Two columns */}
        <div className="grid md:grid-cols-2 gap-12 mb-16">
          {/* Left — Contact Info */}
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <Phone className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-foreground">Phone</p>
                <p className="text-muted-foreground">(888) 555-1234</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Mail className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-foreground">Email</p>
                <p className="text-muted-foreground">support@dumpsterrentals.ai</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Clock className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-foreground">Hours</p>
                <p className="text-muted-foreground">Mon–Fri 7am–7pm, Sat 8am–5pm</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground border-l-2 border-primary pl-4 mt-4">
              Need immediate help? Call us for same-day service availability.
            </p>
          </div>

          {/* Right — Contact Form */}
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="First Name" className="bg-card border-border text-foreground" />
              <Input placeholder="Last Name" className="bg-card border-border text-foreground" />
            </div>
            <Input placeholder="Email" type="email" className="bg-card border-border text-foreground" />
            <Input placeholder="Phone" type="tel" className="bg-card border-border text-foreground" />
            <Select>
              <SelectTrigger className="bg-card border-border text-foreground">
                <SelectValue placeholder="What can we help you with?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quote">Get a Quote</SelectItem>
                <SelectItem value="order">Existing Order</SelectItem>
                <SelectItem value="billing">Billing</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder="Message" rows={5} className="bg-card border-border text-foreground" />
            <Button className="w-full text-primary-foreground font-bold">Send Message</Button>
          </form>
        </div>

        {/* Bottom Banner */}
        <div className="rounded-xl bg-card border border-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h3 className="text-xl font-bold text-foreground mb-1">Ready to Book?</h3>
            <p className="text-muted-foreground">Get an instant quote online in under 60 seconds.</p>
          </div>
          <a href="/#sizes">
            <Button className="text-primary-foreground font-bold px-8">Get AI Quote</Button>
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
