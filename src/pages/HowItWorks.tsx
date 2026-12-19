import { useEffect } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceCta from "@/components/PriceCta";

const inline = "font-semibold text-primary hover:underline";

type Step = {
  /** Two or three words for the strip at the top of the page. */
  short: string;
  title: string;
  body: ReactNode;
};

/**
 * The rental from start to finish. Every statement here describes something
 * this site or the FAQs already say; prices and policies are not restated.
 */
const ONLINE: Step[] = [
  {
    short: "Price",
    title: "Check your price",
    body: (
      <>
        Enter your delivery address or ZIP code and choose what you're throwing away. You'll see the price of each
        size we deliver there.{" "}
        <Link to="/quote" className={inline}>
          Check your price
        </Link>
      </>
    ),
  },
  {
    short: "Size",
    title: "Pick a size",
    body: (
      <>
        If you're not sure which one, the{" "}
        <Link to="/size-helper" className={inline}>
          size helper
        </Link>{" "}
        works it out from your project, a description or a list of items. Add rough driveway measurements and it
        draws the dumpster in your driveway to scale, with room for the truck and the rear door. You can also{" "}
        <Link to="/dumpster-sizes" className={inline}>
          compare every size
        </Link>
        .
      </>
    ),
  },
  {
    short: "Booking",
    title: "Book online",
    body: (
      <>
        Choose a delivery date and time, say how long you expect to need the dumpster, and tell the driver where to
        put it. Before you place the order you'll see the rental period and the weight your price includes. We then
        contact you to confirm delivery.
      </>
    ),
  },
];

const ON_SITE: Step[] = [
  {
    short: "Delivery",
    title: "We deliver the dumpster",
    body: (
      <>
        The driver sets it where you asked. You don't need to be home if the spot is clear and easy to reach. Plywood
        under the dumpster is a common way to protect a driveway, and a dumpster on a street or sidewalk may need a
        local permit.
      </>
    ),
  },
  {
    short: "Pickup",
    title: "Fill it, and we pick it up",
    body: (
      <>
        Load the dumpster during your rental period. Some things can't go in; the list is in our{" "}
        <Link to="/faqs" className={inline}>
          FAQs
        </Link>
        . After pickup the load is weighed, and weight above what your price includes is billed by the ton. Finished
        early or need more time?{" "}
        <Link to="/contact" className={inline}>
          Contact us
        </Link>{" "}
        to change your pickup.
      </>
    ),
  },
];

const ALL_STEPS = [...ONLINE, ...ON_SITE];

const StepList = ({ steps, start }: { steps: Step[]; start: number }) => (
  <ol start={start} className="mt-6">
    {steps.map((step, i) => {
      const n = start + i;
      const last = i === steps.length - 1;
      return (
        <li key={step.title} id={`step-${n}`} className="relative flex scroll-mt-24 gap-5 pb-10 last:pb-0">
          {!last && <span aria-hidden="true" className="absolute bottom-0 left-[1.375rem] top-11 w-px bg-border" />}
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold tabular-nums text-primary-foreground">
            {n}
          </span>
          <div className="pt-1.5">
            <h3 className="text-xl font-bold text-foreground">{step.title}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
          </div>
        </li>
      );
    })}
  </ol>
);

const HowItWorks = () => {
  useEffect(() => {
    document.title = "How to Rent a Dumpster | DumpsterRentals.AI";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto max-w-3xl px-4 py-16 md:py-24">
        <h1 className="text-3xl font-bold text-foreground md:text-4xl">How to rent a dumpster</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Five steps. The first three happen on this site, and the last two happen at your address.
        </p>

        {/* The whole rental on one line, each stop a jump to its step. */}
        <nav aria-label="Steps" className="mt-10 hidden md:block">
          <ol className="grid grid-cols-5">
            {ALL_STEPS.map((step, i) => (
              <li key={step.title} className="relative text-center">
                {i > 0 && (
                  <span aria-hidden="true" className="absolute right-1/2 top-[1.0625rem] h-0.5 w-full bg-primary/25" />
                )}
                <a
                  href={`#step-${i + 1}`}
                  className="group relative inline-flex flex-col items-center gap-2 rounded-md px-2 pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-primary bg-background text-sm font-bold tabular-nums text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium text-foreground group-hover:text-primary">{step.short}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="online-steps" className="mt-14">
          <h2 id="online-steps" className="text-2xl font-bold text-foreground">
            On this site
          </h2>
          <StepList steps={ONLINE} start={1} />
        </section>

        <section aria-labelledby="on-site-steps" className="mt-14">
          <h2 id="on-site-steps" className="text-2xl font-bold text-foreground">
            At your address
          </h2>
          <StepList steps={ON_SITE} start={ONLINE.length + 1} />
        </section>

        <p className="mt-12 text-muted-foreground">
          More questions? The{" "}
          <Link to="/faqs" className={inline}>
            FAQs
          </Link>{" "}
          cover permits, weight and what can't go in a dumpster.
        </p>

        <PriceCta className="mt-10" />
      </main>
      <Footer />
    </div>
  );
};

export default HowItWorks;
