import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Phone, Mail, Clock, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Contact = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) {
      toast.error("Please fill in your name and email.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("contact_submissions").insert({
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      email: email.trim(),
      phone: phone.trim() || null,
      subject: subject || null,
      message: message.trim() || null,
    });
    setLoading(false);

    if (error) {
      toast.error("Something went wrong. Please try again.");
      return;
    }

    setSubmitted(true);
    toast.success("Message sent!");
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        <div className="text-center mb-14">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Contact Us</h1>
          <p className="text-muted-foreground text-lg">Have a question? We're here to help.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 mb-16">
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

          {submitted ? (
            <div className="flex flex-col items-center justify-center gap-4 bg-card border border-border rounded-xl p-10 text-center">
              <CheckCircle className="h-12 w-12 text-primary" />
              <h3 className="text-xl font-bold text-foreground">Message Sent!</h3>
              <p className="text-muted-foreground">We'll get back to you shortly.</p>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="bg-card border-border text-foreground" required />
                <Input placeholder="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="bg-card border-border text-foreground" />
              </div>
              <Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-card border-border text-foreground" required />
              <Input placeholder="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-card border-border text-foreground" />
              <Select value={subject} onValueChange={setSubject}>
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
              <Textarea placeholder="Message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="bg-card border-border text-foreground" />
              <Button className="w-full text-primary-foreground font-bold" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Sending...</> : "Send Message"}
              </Button>
            </form>
          )}
        </div>

        <div className="rounded-xl bg-card border border-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h3 className="text-xl font-bold text-foreground mb-1">Ready to Plan?</h3>
            <p className="text-muted-foreground">Get a local quote and AI-guided dumpster recommendation.</p>
          </div>
          <a href="/#sizes">
            <Button className="text-primary-foreground font-bold px-8">Start Quote</Button>
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
