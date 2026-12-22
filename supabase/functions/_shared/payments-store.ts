/**
 * The database side of the order payment functions.
 *
 * Uses the service role, which only exists inside Supabase functions. The
 * public site key cannot read or write the payments table, and cannot read an
 * order beyond its number and total.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import type { OrderForPayment, OverageRow, PaymentRow, SavedCardRow, Store } from "./payments.ts";

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

const ORDER_COLUMNS = "id,order_number,status,zip_code,size_yards,pricing_id,total_est,customer_email,checkout_token";
const OVERAGE_COLUMNS =
  "id,order_id,request_id,extra_tons,extra_days,amount,repeat_seq,status,processor_txn_id,failure_code,failure_message,created_at";
/** Postgres's code for "this would be a second copy of a row that must be unique". */
const ALREADY_THERE = "23505";

const toOrder = (row: Record<string, unknown>): OrderForPayment =>
  ({ ...row, size_yards: Number(row.size_yards), total_est: Number(row.total_est) }) as OrderForPayment;

const numberOrNull = (value: unknown): number | null => (value == null ? null : Number(value));

const toOverage = (row: Record<string, unknown>): OverageRow =>
  ({
    ...row,
    extra_tons: Number(row.extra_tons),
    extra_days: Number(row.extra_days),
    amount: Number(row.amount),
    repeat_seq: Number(row.repeat_seq),
  }) as OverageRow;

function must<T>(result: Result<T>): T | null {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export function paymentsStore(): Store {
  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    async getOrder(id) {
      const row = must<Record<string, unknown>>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .eq("id", id)
          .maybeSingle(),
      );
      return row ? toOrder(row) : null;
    },

    // Mirrors the quote_engine_results view the booking page reads: active
    // prices for a ZIP that has a service area, with that area's tax rate.
    async getPricing(zip, sizeYards) {
      const area = must<{ tax_rate: number | null }>(
        await db.from("service_areas").select("tax_rate").eq("zip_code", zip).maybeSingle(),
      );
      if (!area) return { rows: [], taxRate: 0 };
      const rows = must<Record<string, unknown>[]>(
        await db
          .from("dra_pricing")
          .select("id,sell_price,tonnage_overage_rate,rental_period_overage,tonnage_included,rental_period_days")
          .eq("zip_code", zip)
          .eq("size_yards", sizeYards)
          .eq("is_active", true),
      );
      return {
        rows: (rows ?? []).map((r) => ({
          id: String(r.id),
          sell_price: Number(r.sell_price),
          tonRate: numberOrNull(r.tonnage_overage_rate),
          dayRate: numberOrNull(r.rental_period_overage),
          tonsIncluded: numberOrNull(r.tonnage_included),
          daysIncluded: numberOrNull(r.rental_period_days),
        })),
        taxRate: Number(area.tax_rate) || 0,
      };
    },

    async listPayments(orderId) {
      const rows = must<PaymentRow[]>(
        await db.from("payments").select("id,status,processor_ref").eq("order_id", orderId).order("created_at"),
      );
      return rows ?? [];
    },

    async findPaymentBySession(sessionId) {
      const rows = must<PaymentRow[]>(
        await db
          .from("payments")
          .select("id,status,processor_ref")
          .eq("processor_ref", sessionId)
          .order("created_at")
          .limit(1),
      );
      return rows?.[0] ?? null;
    },

    async insertPayment(row) {
      must(await db.from("payments").insert({ ...row, currency: "usd", payment_method: "card", processor: "stripe" }));
    },

    async updatePayment(id, patch) {
      must(await db.from("payments").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id));
    },

    async saveCard(card) {
      const { customerId, paymentMethodId, terms, ...rest } = card;
      must(
        await db.from("order_cards").upsert(
          {
            ...rest,
            stripe_customer_id: customerId,
            stripe_payment_method_id: paymentMethodId,
            ton_rate: terms.tonRate,
            day_rate: terms.dayRate,
            tons_included: terms.tonsIncluded,
            days_included: terms.daysIncluded,
          },
          // The first card saved for an order, and the terms agreed with it, are never overwritten.
          { onConflict: "order_id", ignoreDuplicates: true },
        ),
      );
    },

    async getSavedCard(orderId) {
      const row = must<Record<string, unknown>>(
        await db.from("order_cards").select("*").eq("order_id", orderId).maybeSingle(),
      );
      if (!row) return null;
      return {
        order_id: String(row.order_id),
        customerId: String(row.stripe_customer_id),
        paymentMethodId: String(row.stripe_payment_method_id),
        terms: {
          tonRate: numberOrNull(row.ton_rate),
          dayRate: numberOrNull(row.day_rate),
          tonsIncluded: numberOrNull(row.tons_included),
          daysIncluded: numberOrNull(row.days_included),
        },
        card_brand: (row.card_brand as string | null) ?? null,
        card_last4: (row.card_last4 as string | null) ?? null,
        consent_text: String(row.consent_text),
        consented_at: String(row.consented_at),
      } satisfies SavedCardRow;
    },

    async findOrderByNumber(orderNumber) {
      const rows = must<Record<string, unknown>[]>(
        await db.from("orders").select(ORDER_COLUMNS).eq("order_number", orderNumber).limit(2),
      );
      // Two orders with one number would mean charging a guess. Refuse instead.
      return rows?.length === 1 ? toOrder(rows[0]) : null;
    },

    async findOverageByRequest(requestId) {
      const row = must<Record<string, unknown>>(
        await db.from("overage_charges").select(OVERAGE_COLUMNS).eq("request_id", requestId).maybeSingle(),
      );
      return row ? toOverage(row) : null;
    },

    async listOverages(orderId) {
      const rows = must<Record<string, unknown>[]>(
        await db.from("overage_charges").select(OVERAGE_COLUMNS).eq("order_id", orderId).order("created_at"),
      );
      return (rows ?? []).map(toOverage);
    },

    async insertOverage(row) {
      const result: Result<Record<string, unknown>> = await db
        .from("overage_charges")
        .insert({ ...row, status: "pending" })
        .select(OVERAGE_COLUMNS)
        .single();
      if (result.error?.code === ALREADY_THERE) return null;
      const saved = must(result);
      return saved ? toOverage(saved) : null;
    },

    async updateOverage(id, patch) {
      must(await db.from("overage_charges").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id));
    },
  };
}
