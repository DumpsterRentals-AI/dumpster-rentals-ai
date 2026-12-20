import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CalendarPlus, CheckCircle, Clock, CreditCard, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { business } from "@/config/business";
import {
  type CheckoutProblem,
  cardLabel,
  fetchOrderBrief,
  fetchPaymentStatus,
  formatMoney,
  isOrderId,
  isSessionId,
  markOrderPaid,
  problemText,
  readOrderSummary,
  startCheckout,
} from "@/lib/payments";
import { downloadCalendar } from "@/lib/size-helper/calendar";

/**
 * Where card payment starts and ends.
 *
 * - /order/payment?order=<id>        the order is saved, payment is the last step
 * - /order/payment?order=<id>&cancelled=1   the customer left the payment page
 * - /order/payment?session_id=<id>   Stripe sent the customer back; ask how it ended
 */
const OrderPayment = () => {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const sessionParam = params.get("session_id");
  const sessionId = isSessionId(sessionParam) ? sessionParam : null;
  const orderParam = params.get("order");
  const orderFromLink = !sessionId && isOrderId(orderParam) ? orderParam.toLowerCase() : null;
  const cancelled = params.get("cancelled") === "1";

  const payment = useQuery({
    queryKey: ["order-payment", sessionId],
    queryFn: () => fetchPaymentStatus(sessionId as string),
    enabled: !!sessionId,
    refetchOnWindowFocus: false,
  });
  const orderId = payment.data?.orderId ?? orderFromLink;
  const [saved] = useState(readOrderSummary);
  // Only trust what this tab remembers when it is about this order.
  const summary = saved && saved.orderId === orderId ? saved : null;
  // The order's secret, as handed over by the booking page. Kept past the moment the page state is cleared below.
  const [handed] = useState(() => {
    const token = (location.state as { token?: unknown } | null)?.token;
    return orderFromLink && isOrderId(token) ? { orderId: orderFromLink, token } : null;
  });
  // Without it no payment page can be opened: this browser did not place the order, or the tab was closed since.
  const token = summary?.token ?? (handed && handed.orderId === orderId ? handed.token : null);
  const brief = useQuery({
    queryKey: ["order-brief", orderFromLink, token],
    queryFn: () => fetchOrderBrief(orderFromLink as string, token),
    enabled: !!orderFromLink,
    refetchOnWindowFocus: false,
  });
  const orderNumber = payment.data?.orderNumber ?? brief.data?.orderNumber ?? summary?.orderNumber ?? null;
  const total = payment.data?.total ?? brief.data?.total ?? summary?.total ?? null;

  // The booking page sends the customer here to pay straight away.
  const arrivedToPay = (location.state as { start?: boolean } | null)?.start === true && !!orderFromLink;
  const [cameFromBooking] = useState(arrivedToPay);
  const [opening, setOpening] = useState(arrivedToPay && !!token);
  const [problem, setProblem] = useState<CheckoutProblem | null>(null);

  const pay = useCallback(
    async (id: string) => {
      setOpening(true);
      setProblem(null);
      const started = await startCheckout(id, token);
      if ("url" in started) {
        window.location.assign(started.url);
        return;
      }
      setProblem(started.problem);
      setOpening(false);
    },
    [token],
  );

  const started = useRef(false);
  useEffect(() => {
    if (!arrivedToPay || !orderFromLink || started.current) return;
    started.current = true;
    // Drop the "pay now" flag first, so pressing Back on the payment page does not bounce the customer forward again.
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    if (token) void pay(orderFromLink);
  }, [arrivedToPay, orderFromLink, navigate, location.pathname, location.search, pay, token]);

  // A browser can bring this page back exactly as it was left: mid-redirect. Give the button back.
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) setOpening(false);
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  const paid = payment.data?.status === "paid";
  useEffect(() => {
    if (paid && orderId) markOrderPaid(orderId);
  }, [paid, orderId]);

  const saveCalendar = () => {
    if (!summary) return;
    const ok = downloadCalendar({
      deliveryDay: summary.deliveryDate,
      rentalDays: summary.rentalDays,
      sizeName: `${summary.sizeYards} yard`,
      spot: summary.spot,
      orderNumber: orderNumber ?? summary.orderNumber,
    });
    if (!ok) toast.error("We couldn't create the calendar file.");
  };

  const orderLabel = orderNumber ? `Order ${orderNumber}` : "Your order";
  const checkAgain = (
    <Button variant="outline" className="font-semibold" onClick={() => void payment.refetch()} disabled={payment.isFetching}>
      {payment.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Check again
    </Button>
  );

  const unpaid = (heading: string, lead: string) => {
    // No secret straight after booking means it could not be saved with the order. Later, it means the tab forgot it.
    const shown = problem ?? (token ? null : cameFromBooking ? "unavailable" : "locked");
    const trouble = shown ? problemText(shown) : null;
    // When paying again can't help, don't keep calling payment "the last step".
    const stuck = !!trouble && !trouble.canRetry;
    const title = !stuck ? heading : shown === "paid" ? "This order is already paid" : "Your order is saved";
    return (
      <Panel icon={<CreditCard className="h-14 w-14 text-primary mx-auto mb-4" />} heading={title}>
        {stuck ? <div className="mb-6" /> : <p className="text-muted-foreground mb-6">{lead}</p>}
        {orderNumber ? <OrderNumber value={orderNumber} /> : null}
        {trouble ? (
          <div
            role="alert"
            className="mx-auto mb-6 flex max-w-md items-start gap-2 rounded-lg border border-border bg-warn-soft p-3 text-left text-sm text-foreground"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-warn mt-0.5" />
            <span>{trouble.text}</span>
          </div>
        ) : null}
        {orderId && (!trouble || trouble.canRetry) ? (
          <>
            <Button variant="cta" className="font-bold text-base px-8 py-6" onClick={() => void pay(orderId)} disabled={opening}>
              {opening ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Opening secure payment…
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> Pay now{total ? ` · ${formatMoney(total)}` : ""}
                </>
              )}
            </Button>
            <p className="mt-3 text-xs text-muted-foreground">
              You'll pay by card on Stripe's secure page. This site never sees your card number.
            </p>
          </>
        ) : null}
      </Panel>
    );
  };

  let view: ReactNode;
  if (sessionId) {
    if (payment.isPending) {
      view = (
        <Panel icon={<Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />} heading="Checking your payment…">
          <p className="text-muted-foreground">This takes a few seconds. Please keep this page open.</p>
        </Panel>
      );
    } else if (!payment.data) {
      view = (
        <Panel icon={<AlertCircle className="h-14 w-14 text-warn mx-auto mb-4" />} heading="We couldn't check your payment">
          <p className="text-muted-foreground mb-6">
            If you finished paying, you don't need to pay again. Check again in a moment, or email us and we'll look it
            up.
          </p>
          {checkAgain}
        </Panel>
      );
    } else if (paid) {
      const card = cardLabel(payment.data.card);
      view = (
        <Panel icon={<CheckCircle className="h-14 w-14 text-ok mx-auto mb-4" />} heading="Payment received">
          <p className="text-muted-foreground mb-6">
            Thank you. Your dumpster is booked and paid for. We'll reach out shortly to confirm delivery.
          </p>
          {orderNumber ? <OrderNumber value={orderNumber} /> : null}
          <div className="max-w-sm mx-auto text-left text-sm text-muted-foreground space-y-1 mb-8">
            <Line label="Paid" value={formatMoney(payment.data.total)} />
            {summary ? <Line label="Dumpster" value={`${summary.sizeYards} yard`} /> : null}
            {card ? <Line label="Card" value={card} /> : null}
            {summary ? <Line label="Delivery date" value={summary.deliveryDate} /> : null}
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {summary ? (
              <Button variant="outline" className="font-semibold" onClick={saveCalendar}>
                <CalendarPlus /> Add delivery and pickup to my calendar
              </Button>
            ) : null}
            <Button className="font-bold" asChild>
              <Link to="/">Back to Home</Link>
            </Button>
          </div>
        </Panel>
      );
    } else if (payment.data.status === "processing") {
      view = (
        <Panel icon={<Clock className="h-14 w-14 text-primary mx-auto mb-4" />} heading="Your payment is going through">
          <p className="text-muted-foreground mb-6">
            {orderLabel} is saved and the payment has not finished yet. This usually takes under a minute.
          </p>
          {checkAgain}
        </Panel>
      );
    } else if (payment.data.status === "expired") {
      view = unpaid("That payment page timed out", `${orderLabel} is saved. Open a fresh payment page to finish.`);
    } else {
      view = unpaid("Payment not finished", `${orderLabel} is saved. Payment is the last step.`);
    }
  } else if (orderFromLink) {
    if (opening && !problem) {
      view = (
        <Panel icon={<Loader2 className="h-12 w-12 text-primary mx-auto mb-4 animate-spin" />} heading="Your order is saved">
          <p className="text-muted-foreground">Taking you to the secure payment page…</p>
        </Panel>
      );
    } else if (cancelled) {
      view = unpaid("Payment not finished", `${orderLabel} is saved. Pay whenever you're ready and we'll get it scheduled.`);
    } else {
      view = unpaid("One step left: payment", `${orderLabel} is saved. Payment is the last step.`);
    }
  } else {
    view = (
      <Panel icon={<CreditCard className="h-14 w-14 text-muted-foreground mx-auto mb-4" />} heading="No payment to show">
        <p className="text-muted-foreground mb-6">
          This page shows the result of a card payment. To rent a dumpster, start from the booking page.
        </p>
        <Button className="font-bold" asChild>
          <Link to="/book">Book a dumpster</Link>
        </Button>
      </Panel>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-12 md:py-16 max-w-3xl">
        {view}
        <p className="mt-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
          <Mail className="h-3 w-3" /> Questions about your order? Email{" "}
          <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
            {business.email}
          </a>
        </p>
      </main>
      <Footer />
    </div>
  );
};

const Panel = ({ icon, heading, children }: { icon: ReactNode; heading: string; children: ReactNode }) => (
  <div className="bg-card border border-border rounded-xl p-8 md:p-10 text-center shadow-lg">
    {icon}
    <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">{heading}</h1>
    {children}
  </div>
);

const OrderNumber = ({ value }: { value: string }) => (
  <div className="mb-6">
    <div className="inline-flex flex-col items-center gap-1 bg-background border border-border rounded-lg px-8 py-5">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">Order Number</span>
      <span className="text-2xl font-bold text-primary">{value}</span>
    </div>
  </div>
);

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4">
    <span>{label}</span>
    <span className="text-foreground font-medium text-right">{value}</span>
  </div>
);

export default OrderPayment;
