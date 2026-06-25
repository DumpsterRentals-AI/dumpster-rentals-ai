import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqSections = [
  {
    title: "Ordering & Pricing",
    items: [
      { q: "How do I get a quote?", a: "Simply enter your zip code and select your waste type on our homepage quote form. You'll receive an instant price based on your location and dumpster size — no phone calls or waiting required." },
      { q: "What does the price include?", a: "Our pricing includes delivery, pickup, a set rental period, and a specified weight allowance. There are no surprise charges — everything is outlined upfront before you confirm your order." },
      { q: "Are there any hidden fees?", a: "No. We pride ourselves on transparent pricing. The only additional charges would be for exceeding the included weight limit or extending your rental period beyond the standard timeframe." },
      { q: "What are my payment options?", a: "Payment options are confirmed during scheduling. Online quote results help you estimate cost before support finalizes the order." },
    ],
  },
  {
    title: "Sizing & Weight",
    items: [
      { q: "How do I choose the right dumpster size?", a: "Check our Dumpster Sizes section for detailed descriptions and dimensions. As a rule of thumb, a 10-yard is great for a garage cleanout, a 20-yard handles most remodels, and 30–40-yard dumpsters are best for large construction or commercial projects." },
      { q: "How many tons can I put in my dumpster?", a: "Each dumpster size comes with an included weight allowance ranging from 2 tons (10-yard) up to 5 tons (40-yard). You can find the exact allowance on each size card." },
      { q: "Will I be billed for extra weight?", a: "Yes. If your debris exceeds the included weight allowance, you'll be charged a per-ton overage fee. We'll notify you of the exact rate before you book so there are no surprises." },
      { q: "How is the weight of my debris determined?", a: "Your dumpster is weighed at a certified scale facility after pickup. You'll receive a weight ticket as part of your final invoice." },
    ],
  },
  {
    title: "Delivery & Rental Period",
    items: [
      { q: "How far in advance do I need to order?", a: "We recommend booking at least 24–48 hours in advance, though same-day and next-day delivery is often available depending on your area." },
      { q: "How long can I keep the dumpster?", a: "Rental periods range from 7 to 14 days depending on the dumpster size. Extensions are available if you need more time." },
      { q: "What if I need it longer or shorter than expected?", a: "No problem. You can request an early pickup at no extra charge, or extend your rental for a small daily fee. Just contact us to adjust your schedule." },
      { q: "Is someone required to be present at delivery?", a: "Not necessarily. As long as the placement location is accessible and clearly communicated during booking, our driver can drop off the dumpster without anyone present." },
    ],
  },
  {
    title: "Rules & Restrictions",
    items: [
      { q: "What materials are prohibited?", a: "Hazardous materials such as paint, chemicals, batteries, tires, and asbestos are not allowed. A full list of prohibited items is provided during the booking process." },
      { q: "Do I need a permit?", a: "If the dumpster is placed on your private property (driveway, yard), a permit is typically not required. Placing it on a public street or sidewalk may require a local permit — we can help you navigate that." },
      { q: "Will the dumpster damage my driveway?", a: "We take precautions to protect your property. Placing plywood under the dumpster is a common practice, and our drivers are trained to position the container carefully." },
      { q: "What if my dumpster is full and I need another?", a: "Just let us know! We can schedule a swap — we'll pick up the full dumpster and drop off an empty one so your project keeps moving." },
    ],
  },
];

const FAQs = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-3xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Frequently Asked Questions
          </h1>
          <p className="text-muted-foreground text-lg">
            Everything you need to know about renting a dumpster.
          </p>
        </div>

        <div className="space-y-10">
          {faqSections.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-semibold text-primary mb-4">{section.title}</h2>
              <Accordion type="multiple" className="space-y-2">
                {section.items.map((item, i) => (
                  <AccordionItem
                    key={i}
                    value={`${section.title}-${i}`}
                    className="border border-border rounded-lg bg-card px-4"
                  >
                    <AccordionTrigger className="text-foreground text-left hover:text-primary [&>svg]:text-primary">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <QuoteForm />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default FAQs;
