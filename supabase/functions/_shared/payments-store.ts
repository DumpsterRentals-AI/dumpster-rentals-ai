/**
 * The database side of the order payment functions.
 *
 * Uses the service role, which only exists inside Supabase functions. The
 * public site key cannot read or write the payments table, and cannot read an
 * order beyond its number and total.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import type { OrderForPayment, PaymentRow, Store } from "./payments.ts";

type Result<T> = { data: T | null; error: { message: string } | null };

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
          .select("id,order_number,status,zip_code,size_yards,pricing_id,total_est,customer_email,checkout_token")
          .eq("id", id)
          .maybeSingle(),
      );
      if (!row) return null;
      return { ...row, size_yards: Number(row.size_yards), total_est: Number(row.total_est) } as OrderForPayment;
    },

    // Mirrors the quote_engine_results view the booking page reads: active
    // prices for a ZIP that has a service area, with that area's tax rate.
    async getPricing(zip, sizeYards) {
      const area = must<{ tax_rate: number | null }>(
        await db.from("service_areas").select("tax_rate").eq("zip_code", zip).maybeSingle(),
      );
      if (!area) return { rows: [], taxRate: 0 };
      const rows = must<{ id: string; sell_price: number | null }[]>(
        await db
          .from("dra_pricing")
          .select("id,sell_price")
          .eq("zip_code", zip)
          .eq("size_yards", sizeYards)
          .eq("is_active", true),
      );
      return {
        rows: (rows ?? []).map((r) => ({ id: r.id, sell_price: Number(r.sell_price) })),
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
  };
}
