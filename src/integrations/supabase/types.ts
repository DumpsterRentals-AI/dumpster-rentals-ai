export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      competitor_price_snapshots: {
        Row: {
          allowed_items: string | null
          appliances_allowed: boolean | null
          created_at: string | null
          dates_unavailable: string[] | null
          debris_type: string
          electronics_allowed: boolean | null
          has_flat_tax: boolean | null
          hauler_id: string | null
          id: string
          is_best_seller: boolean | null
          is_lowest_price: boolean | null
          is_lpp: boolean | null
          mattress_allowed: boolean | null
          mattress_note: string | null
          must_call: boolean | null
          other_note: string | null
          price: number
          pricing_model: string | null
          prohibited_items: string | null
          project_type: string
          rental_period_days: number | null
          rental_period_overage: number | null
          scrape_time: string
          sell_as_size: string | null
          size_yards: number
          source_mako_id: string | null
          source_netsuite_id: string | null
          source_netsuite_name: string | null
          source_salesforce_id: string | null
          stumps_allowed: boolean | null
          tax_amount: number | null
          tax_rate: number | null
          tonnage_included: number | null
          tonnage_overage_rate: number | null
          yard_waste_allowed: boolean | null
          yard_waste_note: string | null
          zip_code: string
        }
        Insert: {
          allowed_items?: string | null
          appliances_allowed?: boolean | null
          created_at?: string | null
          dates_unavailable?: string[] | null
          debris_type: string
          electronics_allowed?: boolean | null
          has_flat_tax?: boolean | null
          hauler_id?: string | null
          id?: string
          is_best_seller?: boolean | null
          is_lowest_price?: boolean | null
          is_lpp?: boolean | null
          mattress_allowed?: boolean | null
          mattress_note?: string | null
          must_call?: boolean | null
          other_note?: string | null
          price: number
          pricing_model?: string | null
          prohibited_items?: string | null
          project_type: string
          rental_period_days?: number | null
          rental_period_overage?: number | null
          scrape_time: string
          sell_as_size?: string | null
          size_yards: number
          source_mako_id?: string | null
          source_netsuite_id?: string | null
          source_netsuite_name?: string | null
          source_salesforce_id?: string | null
          stumps_allowed?: boolean | null
          tax_amount?: number | null
          tax_rate?: number | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          yard_waste_allowed?: boolean | null
          yard_waste_note?: string | null
          zip_code: string
        }
        Update: {
          allowed_items?: string | null
          appliances_allowed?: boolean | null
          created_at?: string | null
          dates_unavailable?: string[] | null
          debris_type?: string
          electronics_allowed?: boolean | null
          has_flat_tax?: boolean | null
          hauler_id?: string | null
          id?: string
          is_best_seller?: boolean | null
          is_lowest_price?: boolean | null
          is_lpp?: boolean | null
          mattress_allowed?: boolean | null
          mattress_note?: string | null
          must_call?: boolean | null
          other_note?: string | null
          price?: number
          pricing_model?: string | null
          prohibited_items?: string | null
          project_type?: string
          rental_period_days?: number | null
          rental_period_overage?: number | null
          scrape_time?: string
          sell_as_size?: string | null
          size_yards?: number
          source_mako_id?: string | null
          source_netsuite_id?: string | null
          source_netsuite_name?: string | null
          source_salesforce_id?: string | null
          stumps_allowed?: boolean | null
          tax_amount?: number | null
          tax_rate?: number | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          yard_waste_allowed?: boolean | null
          yard_waste_note?: string | null
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitor_price_snapshots_hauler_id_fkey"
            columns: ["hauler_id"]
            isOneToOne: false
            referencedRelation: "haulers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_price_snapshots_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      depots: {
        Row: {
          depot_address: string | null
          depot_id: string
          depot_name: string | null
          lat: number | null
          lng: number | null
          location: unknown
          primary_depot: boolean | null
        }
        Insert: {
          depot_address?: string | null
          depot_id: string
          depot_name?: string | null
          lat?: number | null
          lng?: number | null
          location?: unknown
          primary_depot?: boolean | null
        }
        Update: {
          depot_address?: string | null
          depot_id?: string
          depot_name?: string | null
          lat?: number | null
          lng?: number | null
          location?: unknown
          primary_depot?: boolean | null
        }
        Relationships: []
      }
      dra_pricing: {
        Row: {
          created_at: string | null
          debris_type: string
          display_name: string | null
          hauler_id: string | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          margin: number | null
          margin_pct: number | null
          our_cost: number
          project_type: string
          rental_period_days: number | null
          rental_period_overage: number | null
          sell_price: number
          size_yards: number
          tonnage_included: number | null
          tonnage_overage_rate: number | null
          updated_at: string | null
          zip_code: string
        }
        Insert: {
          created_at?: string | null
          debris_type: string
          display_name?: string | null
          hauler_id?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          margin?: number | null
          margin_pct?: number | null
          our_cost: number
          project_type: string
          rental_period_days?: number | null
          rental_period_overage?: number | null
          sell_price: number
          size_yards: number
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          updated_at?: string | null
          zip_code: string
        }
        Update: {
          created_at?: string | null
          debris_type?: string
          display_name?: string | null
          hauler_id?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          margin?: number | null
          margin_pct?: number | null
          our_cost?: number
          project_type?: string
          rental_period_days?: number | null
          rental_period_overage?: number | null
          sell_price?: number
          size_yards?: number
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          updated_at?: string | null
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "blizzard_pricing_hauler_id_fkey"
            columns: ["hauler_id"]
            isOneToOne: false
            referencedRelation: "haulers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blizzard_pricing_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      drivers: {
        Row: {
          active: boolean | null
          driver_id: string
          driver_name: string | null
          home_terminal_name: string | null
          license_class: string | null
          license_number: string | null
          license_state: string | null
          phone_number: string | null
        }
        Insert: {
          active?: boolean | null
          driver_id: string
          driver_name?: string | null
          home_terminal_name?: string | null
          license_class?: string | null
          license_number?: string | null
          license_state?: string | null
          phone_number?: string | null
        }
        Update: {
          active?: boolean | null
          driver_id?: string
          driver_name?: string | null
          home_terminal_name?: string | null
          license_class?: string | null
          license_number?: string | null
          license_state?: string | null
          phone_number?: string | null
        }
        Relationships: []
      }
      geocode_cache: {
        Row: {
          address_clean: string | null
          address_raw: string
          city: string | null
          geocoded_at: string | null
          lat: number | null
          lng: number | null
          source: string | null
          state: string | null
          status: string | null
          zip: string | null
        }
        Insert: {
          address_clean?: string | null
          address_raw: string
          city?: string | null
          geocoded_at?: string | null
          lat?: number | null
          lng?: number | null
          source?: string | null
          state?: string | null
          status?: string | null
          zip?: string | null
        }
        Update: {
          address_clean?: string | null
          address_raw?: string
          city?: string | null
          geocoded_at?: string | null
          lat?: number | null
          lng?: number | null
          source?: string | null
          state?: string | null
          status?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      haulers: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          mako_id: string | null
          name: string
          netsuite_id: string | null
          salesforce_id: string | null
          updated_at: string | null
          zone: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          mako_id?: string | null
          name: string
          netsuite_id?: string | null
          salesforce_id?: string | null
          updated_at?: string | null
          zone?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          mako_id?: string | null
          name?: string
          netsuite_id?: string | null
          salesforce_id?: string | null
          updated_at?: string | null
          zone?: string | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          actual_weight_tons: number | null
          acuity_id: string | null
          address_clean: string | null
          address_raw: string | null
          cal_id: string | null
          city: string | null
          created_at: string | null
          customer_name: string | null
          disposal_description: string | null
          driver_id: string | null
          dumpster_qty: number | null
          dumpster_size: string | null
          email: string | null
          end_time: string | null
          estimated_weight_tons: number | null
          geocode_status: string | null
          geocoded: boolean | null
          id: number
          job_date: string | null
          landfill_id: string | null
          lat: number | null
          lng: number | null
          location: unknown
          paid_online: number | null
          phone: string | null
          placement_notes: string | null
          price: number | null
          route_sequence: number | null
          route_type: string | null
          start_time: string | null
          state: string | null
          status: string | null
          summary_raw: string | null
          updated_at: string | null
          vehicle_id: string | null
          zip: string | null
        }
        Insert: {
          actual_weight_tons?: number | null
          acuity_id?: string | null
          address_clean?: string | null
          address_raw?: string | null
          cal_id?: string | null
          city?: string | null
          created_at?: string | null
          customer_name?: string | null
          disposal_description?: string | null
          driver_id?: string | null
          dumpster_qty?: number | null
          dumpster_size?: string | null
          email?: string | null
          end_time?: string | null
          estimated_weight_tons?: number | null
          geocode_status?: string | null
          geocoded?: boolean | null
          id?: number
          job_date?: string | null
          landfill_id?: string | null
          lat?: number | null
          lng?: number | null
          location?: unknown
          paid_online?: number | null
          phone?: string | null
          placement_notes?: string | null
          price?: number | null
          route_sequence?: number | null
          route_type?: string | null
          start_time?: string | null
          state?: string | null
          status?: string | null
          summary_raw?: string | null
          updated_at?: string | null
          vehicle_id?: string | null
          zip?: string | null
        }
        Update: {
          actual_weight_tons?: number | null
          acuity_id?: string | null
          address_clean?: string | null
          address_raw?: string | null
          cal_id?: string | null
          city?: string | null
          created_at?: string | null
          customer_name?: string | null
          disposal_description?: string | null
          driver_id?: string | null
          dumpster_qty?: number | null
          dumpster_size?: string | null
          email?: string | null
          end_time?: string | null
          estimated_weight_tons?: number | null
          geocode_status?: string | null
          geocoded?: boolean | null
          id?: number
          job_date?: string | null
          landfill_id?: string | null
          lat?: number | null
          lng?: number | null
          location?: unknown
          paid_online?: number | null
          phone?: string | null
          placement_notes?: string | null
          price?: number | null
          route_sequence?: number | null
          route_type?: string | null
          start_time?: string | null
          state?: string | null
          status?: string | null
          summary_raw?: string | null
          updated_at?: string | null
          vehicle_id?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      landfills: {
        Row: {
          accepted_waste: string[] | null
          active: boolean | null
          facility_type: string | null
          hours_open: string | null
          landfill_address: string | null
          landfill_id: string
          landfill_name: string
          lat: number | null
          lng: number | null
          location: unknown
          min_charge: number | null
          notes: string | null
          rate_per_ton: number | null
        }
        Insert: {
          accepted_waste?: string[] | null
          active?: boolean | null
          facility_type?: string | null
          hours_open?: string | null
          landfill_address?: string | null
          landfill_id: string
          landfill_name: string
          lat?: number | null
          lng?: number | null
          location?: unknown
          min_charge?: number | null
          notes?: string | null
          rate_per_ton?: number | null
        }
        Update: {
          accepted_waste?: string[] | null
          active?: boolean | null
          facility_type?: string | null
          hours_open?: string | null
          landfill_address?: string | null
          landfill_id?: string
          landfill_name?: string
          lat?: number | null
          lng?: number | null
          location?: unknown
          min_charge?: number | null
          notes?: string | null
          rate_per_ton?: number | null
        }
        Relationships: []
      }
      order_status_history: {
        Row: {
          changed_at: string | null
          changed_by: string | null
          id: string
          note: string | null
          order_id: string
          status: string
        }
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          base_price: number
          city: string | null
          company_name: string | null
          created_at: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          debris_type: string
          delivery_date: string
          delivery_fee: number | null
          disposal_est: number | null
          fuel_surcharge: number | null
          id: string
          internal_notes: string | null
          lat: number | null
          lng: number | null
          order_number: string | null
          placement_notes: string | null
          pricing_id: string | null
          project_type: string
          quote_request_id: string | null
          rental_days: number
          rush_fee: number | null
          service_type: string
          session_id: string | null
          size_yards: number
          source: string | null
          state: string | null
          status: string
          street_permit_needed: boolean | null
          tax_amount: number | null
          time_preference: string | null
          tonnage_included: number | null
          tonnage_overage_rate: number | null
          total_est: number
          updated_at: string | null
          zip_code: string
        }
        Insert: {
          address: string
          base_price: number
          city?: string | null
          company_name?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          debris_type: string
          delivery_date: string
          delivery_fee?: number | null
          disposal_est?: number | null
          fuel_surcharge?: number | null
          id?: string
          internal_notes?: string | null
          lat?: number | null
          lng?: number | null
          order_number?: string | null
          placement_notes?: string | null
          pricing_id?: string | null
          project_type: string
          quote_request_id?: string | null
          rental_days?: number
          rush_fee?: number | null
          service_type?: string
          session_id?: string | null
          size_yards: number
          source?: string | null
          state?: string | null
          status?: string
          street_permit_needed?: boolean | null
          tax_amount?: number | null
          time_preference?: string | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          total_est: number
          updated_at?: string | null
          zip_code: string
        }
        Update: {
          address?: string
          base_price?: number
          city?: string | null
          company_name?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          debris_type?: string
          delivery_date?: string
          delivery_fee?: number | null
          disposal_est?: number | null
          fuel_surcharge?: number | null
          id?: string
          internal_notes?: string | null
          lat?: number | null
          lng?: number | null
          order_number?: string | null
          placement_notes?: string | null
          pricing_id?: string | null
          project_type?: string
          quote_request_id?: string | null
          rental_days?: number
          rush_fee?: number | null
          service_type?: string
          session_id?: string | null
          size_yards?: number
          source?: string | null
          state?: string | null
          status?: string
          street_permit_needed?: boolean | null
          tax_amount?: number | null
          time_preference?: string | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          total_est?: number
          updated_at?: string | null
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "dra_pricing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "pricing_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "quote_engine_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: false
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      quote_requests: {
        Row: {
          converted: boolean | null
          created_at: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          debris_type: string | null
          id: string
          order_id: string | null
          project_type: string | null
          quoted_price: number | null
          session_id: string | null
          size_yards: number | null
          zip_code: string
        }
        Insert: {
          converted?: boolean | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          debris_type?: string | null
          id?: string
          order_id?: string | null
          project_type?: string | null
          quoted_price?: number | null
          session_id?: string | null
          size_yards?: number | null
          zip_code: string
        }
        Update: {
          converted?: boolean | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          debris_type?: string | null
          id?: string
          order_id?: string | null
          project_type?: string | null
          quoted_price?: number | null
          session_id?: string | null
          size_yards?: number | null
          zip_code?: string
        }
        Relationships: []
      }
      samsara_fuel_energy: {
        Row: {
          created_at: string | null
          distance_miles: number | null
          efficiency_mpg: number | null
          engine_run_time_min: number | null
          est_carbon_emissions_kg: number | null
          est_fuel_cost_usd: number | null
          fuel_used_gal: number | null
          id: number
          idle_time_min: number | null
          idle_time_pct: number | null
          report_week: string | null
          truck_id: string | null
          truck_name: string | null
        }
        Insert: {
          created_at?: string | null
          distance_miles?: number | null
          efficiency_mpg?: number | null
          engine_run_time_min?: number | null
          est_carbon_emissions_kg?: number | null
          est_fuel_cost_usd?: number | null
          fuel_used_gal?: number | null
          id?: number
          idle_time_min?: number | null
          idle_time_pct?: number | null
          report_week?: string | null
          truck_id?: string | null
          truck_name?: string | null
        }
        Update: {
          created_at?: string | null
          distance_miles?: number | null
          efficiency_mpg?: number | null
          engine_run_time_min?: number | null
          est_carbon_emissions_kg?: number | null
          est_fuel_cost_usd?: number | null
          fuel_used_gal?: number | null
          id?: number
          idle_time_min?: number | null
          idle_time_pct?: number | null
          report_week?: string | null
          truck_id?: string | null
          truck_name?: string | null
        }
        Relationships: []
      }
      samsara_start_stop: {
        Row: {
          created_at: string | null
          date: string | null
          distance_miles: number | null
          driver_id: string | null
          driver_name: string | null
          driving_time_hours: number | null
          early_end: boolean | null
          end_address: string | null
          end_odometer: number | null
          id: number
          late_start: boolean | null
          report_week: string | null
          shift_end_time: string | null
          shift_start_time: string | null
          start_address: string | null
          start_odometer: number | null
          stops: number | null
          total_time_hours: number | null
          truck_id: string | null
          truck_name: string | null
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          distance_miles?: number | null
          driver_id?: string | null
          driver_name?: string | null
          driving_time_hours?: number | null
          early_end?: boolean | null
          end_address?: string | null
          end_odometer?: number | null
          id?: number
          late_start?: boolean | null
          report_week?: string | null
          shift_end_time?: string | null
          shift_start_time?: string | null
          start_address?: string | null
          start_odometer?: number | null
          stops?: number | null
          total_time_hours?: number | null
          truck_id?: string | null
          truck_name?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string | null
          distance_miles?: number | null
          driver_id?: string | null
          driver_name?: string | null
          driving_time_hours?: number | null
          early_end?: boolean | null
          end_address?: string | null
          end_odometer?: number | null
          id?: number
          late_start?: boolean | null
          report_week?: string | null
          shift_end_time?: string | null
          shift_start_time?: string | null
          start_address?: string | null
          start_odometer?: number | null
          stops?: number | null
          total_time_hours?: number | null
          truck_id?: string | null
          truck_name?: string | null
        }
        Relationships: []
      }
      samsara_time_on_site: {
        Row: {
          avg_time_per_visit: unknown
          created_at: string | null
          id: number
          report_week: string | null
          site_name: string | null
          total_visits: number | null
          unique_trucks: number | null
        }
        Insert: {
          avg_time_per_visit?: unknown
          created_at?: string | null
          id?: number
          report_week?: string | null
          site_name?: string | null
          total_visits?: number | null
          unique_trucks?: number | null
        }
        Update: {
          avg_time_per_visit?: unknown
          created_at?: string | null
          id?: number
          report_week?: string | null
          site_name?: string | null
          total_visits?: number | null
          unique_trucks?: number | null
        }
        Relationships: []
      }
      samsara_trip_history: {
        Row: {
          created_at: string | null
          distance_miles: number | null
          driver: string | null
          end_timestamp: string | null
          id: number
          report_week: string | null
          start_timestamp: string | null
          stop_duration_minutes: number | null
          trip_duration_minutes: number | null
          trip_end_location: string | null
          trip_start_location: string | null
          truck_id: string | null
          vehicle_name: string | null
        }
        Insert: {
          created_at?: string | null
          distance_miles?: number | null
          driver?: string | null
          end_timestamp?: string | null
          id?: number
          report_week?: string | null
          start_timestamp?: string | null
          stop_duration_minutes?: number | null
          trip_duration_minutes?: number | null
          trip_end_location?: string | null
          trip_start_location?: string | null
          truck_id?: string | null
          vehicle_name?: string | null
        }
        Update: {
          created_at?: string | null
          distance_miles?: number | null
          driver?: string | null
          end_timestamp?: string | null
          id?: number
          report_week?: string | null
          start_timestamp?: string | null
          stop_duration_minutes?: number | null
          trip_duration_minutes?: number | null
          trip_end_location?: string | null
          trip_start_location?: string | null
          truck_id?: string | null
          vehicle_name?: string | null
        }
        Relationships: []
      }
      service_areas: {
        Row: {
          city: string
          created_at: string | null
          is_active: boolean | null
          state: string
          tax_rate: number | null
          updated_at: string | null
          zip_code: string
        }
        Insert: {
          city: string
          created_at?: string | null
          is_active?: boolean | null
          state: string
          tax_rate?: number | null
          updated_at?: string | null
          zip_code: string
        }
        Update: {
          city?: string
          created_at?: string | null
          is_active?: boolean | null
          state?: string
          tax_rate?: number | null
          updated_at?: string | null
          zip_code?: string
        }
        Relationships: []
      }
      service_embeddings: {
        Row: {
          category: string | null
          created_at: string | null
          debris_types: string[] | null
          description: string | null
          embedding: string | null
          id: string
          project_types: string[] | null
          service_id: string
          service_name: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          debris_types?: string[] | null
          description?: string | null
          embedding?: string | null
          id?: string
          project_types?: string[] | null
          service_id: string
          service_name: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          debris_types?: string[] | null
          description?: string | null
          embedding?: string | null
          id?: string
          project_types?: string[] | null
          service_id?: string
          service_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      service_zip_codes: {
        Row: {
          city: string
          county: string
          state: string
          zip: string
        }
        Insert: {
          city: string
          county: string
          state?: string
          zip: string
        }
        Update: {
          city?: string
          county?: string
          state?: string
          zip?: string
        }
        Relationships: []
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      trucks: {
        Row: {
          active: boolean | null
          make: string | null
          max_weight_tons: number | null
          model: string | null
          name: string | null
          truck_id: string
          type: string | null
          year: number | null
        }
        Insert: {
          active?: boolean | null
          make?: string | null
          max_weight_tons?: number | null
          model?: string | null
          name?: string | null
          truck_id: string
          type?: string | null
          year?: number | null
        }
        Update: {
          active?: boolean | null
          make?: string | null
          max_weight_tons?: number | null
          model?: string | null
          name?: string | null
          truck_id?: string
          type?: string | null
          year?: number | null
        }
        Relationships: []
      }
      weight_tickets: {
        Row: {
          created_at: string | null
          disposal_cost: number | null
          gross_weight_lbs: number | null
          id: number
          invoice_number: string | null
          landfill_id: string | null
          landfill_name: string | null
          net_weight_lbs: number | null
          net_weight_tons: number | null
          notes: string | null
          rate_per_ton: number | null
          surcharges: number | null
          tare_weight_lbs: number | null
          ticket_date: string | null
          ticket_id: string | null
          total_billed: number | null
          vehicle_id: string | null
          waste_type: string | null
        }
        Insert: {
          created_at?: string | null
          disposal_cost?: number | null
          gross_weight_lbs?: number | null
          id?: number
          invoice_number?: string | null
          landfill_id?: string | null
          landfill_name?: string | null
          net_weight_lbs?: number | null
          net_weight_tons?: number | null
          notes?: string | null
          rate_per_ton?: number | null
          surcharges?: number | null
          tare_weight_lbs?: number | null
          ticket_date?: string | null
          ticket_id?: string | null
          total_billed?: number | null
          vehicle_id?: string | null
          waste_type?: string | null
        }
        Update: {
          created_at?: string | null
          disposal_cost?: number | null
          gross_weight_lbs?: number | null
          id?: number
          invoice_number?: string | null
          landfill_id?: string | null
          landfill_name?: string | null
          net_weight_lbs?: number | null
          net_weight_tons?: number | null
          notes?: string | null
          rate_per_ton?: number | null
          surcharges?: number | null
          tare_weight_lbs?: number | null
          ticket_date?: string | null
          ticket_id?: string | null
          total_billed?: number | null
          vehicle_id?: string | null
          waste_type?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      daily_job_summary: {
        Row: {
          deliveries: number | null
          geocoded_count: number | null
          job_date: string | null
          needs_geocoding: number | null
          pickups: number | null
          pull_and_returns: number | null
          swaps: number | null
          total_jobs: number | null
        }
        Relationships: []
      }
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      jobs_ready_to_route: {
        Row: {
          address_clean: string | null
          cal_id: string | null
          city: string | null
          customer_name: string | null
          driver_id: string | null
          dumpster_qty: number | null
          dumpster_size: string | null
          end_time: string | null
          estimated_weight_tons: number | null
          id: number | null
          job_date: string | null
          landfill_id: string | null
          lat: number | null
          lng: number | null
          route_sequence: number | null
          route_type: string | null
          start_time: string | null
          vehicle_id: string | null
          zip: string | null
        }
        Insert: {
          address_clean?: string | null
          cal_id?: string | null
          city?: string | null
          customer_name?: string | null
          driver_id?: string | null
          dumpster_qty?: number | null
          dumpster_size?: string | null
          end_time?: string | null
          estimated_weight_tons?: number | null
          id?: number | null
          job_date?: string | null
          landfill_id?: string | null
          lat?: number | null
          lng?: number | null
          route_sequence?: number | null
          route_type?: string | null
          start_time?: string | null
          vehicle_id?: string | null
          zip?: string | null
        }
        Update: {
          address_clean?: string | null
          cal_id?: string | null
          city?: string | null
          customer_name?: string | null
          driver_id?: string | null
          dumpster_qty?: number | null
          dumpster_size?: string | null
          end_time?: string | null
          estimated_weight_tons?: number | null
          id?: number | null
          job_date?: string | null
          landfill_id?: string | null
          lat?: number | null
          lng?: number | null
          route_sequence?: number | null
          route_type?: string | null
          start_time?: string | null
          vehicle_id?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      margin_health: {
        Row: {
          city: string | null
          margin: number | null
          margin_pct: number | null
          margin_tier: string | null
          our_cost: number | null
          project_type: string | null
          sell_price: number | null
          size_yards: number | null
          state: string | null
          zip_code: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blizzard_pricing_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      market_price_summary: {
        Row: {
          avg_competitor_price: number | null
          city: string | null
          debris_type: string | null
          hauler_count: number | null
          last_scraped: string | null
          max_competitor_price: number | null
          min_competitor_price: number | null
          must_call_count: number | null
          project_type: string | null
          size_yards: number | null
          state: string | null
          zip_code: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_price_snapshots_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      pricing_public: {
        Row: {
          debris_type: string | null
          display_name: string | null
          id: string | null
          is_featured: boolean | null
          project_type: string | null
          rental_period_days: number | null
          rental_period_overage: number | null
          sell_price: number | null
          size_yards: number | null
          tonnage_included: number | null
          tonnage_overage_rate: number | null
          zip_code: string | null
        }
        Insert: {
          debris_type?: string | null
          display_name?: string | null
          id?: string | null
          is_featured?: boolean | null
          project_type?: string | null
          rental_period_days?: number | null
          rental_period_overage?: number | null
          sell_price?: number | null
          size_yards?: number | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          zip_code?: string | null
        }
        Update: {
          debris_type?: string | null
          display_name?: string | null
          id?: string | null
          is_featured?: boolean | null
          project_type?: string | null
          rental_period_days?: number | null
          rental_period_overage?: number | null
          sell_price?: number | null
          size_yards?: number | null
          tonnage_included?: number | null
          tonnage_overage_rate?: number | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blizzard_pricing_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      quote_engine_results: {
        Row: {
          avg_competitor_price: number | null
          city: string | null
          debris_type: string | null
          display_name: string | null
          id: string | null
          is_featured: boolean | null
          margin: number | null
          margin_pct: number | null
          min_competitor_price: number | null
          our_cost: number | null
          price_vs_market_avg: number | null
          price_vs_market_min: number | null
          project_type: string | null
          rental_period_days: number | null
          rental_period_overage: number | null
          sell_price: number | null
          size_yards: number | null
          state: string | null
          tax_rate: number | null
          tonnage_included: number | null
          tonnage_overage_rate: number | null
          zip_code: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blizzard_pricing_zip_code_fkey"
            columns: ["zip_code"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["zip_code"]
          },
        ]
      }
      weight_averages_by_size: {
        Row: {
          avg_disposal_cost: number | null
          avg_tons: number | null
          dumpster_size: string | null
          max_tons: number | null
          min_tons: number | null
          route_type: string | null
          ticket_count: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: { Args: never; Returns: string }
      _postgis_scripts_pgsql_version: { Args: never; Returns: string }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      disablelongtransactions: { Args: never; Returns: string }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: { Args: never; Returns: string }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      gettransactionid: { Args: never; Returns: unknown }
      longtransactionsenabled: { Args: never; Returns: boolean }
      match_services: {
        Args: {
          match_count?: number
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          category: string
          debris_types: string[]
          description: string
          project_types: string[]
          service_id: string
          service_name: string
          similarity: number
        }[]
      }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: { Args: never; Returns: string }
      postgis_full_version: { Args: never; Returns: string }
      postgis_geos_version: { Args: never; Returns: string }
      postgis_lib_build_date: { Args: never; Returns: string }
      postgis_lib_revision: { Args: never; Returns: string }
      postgis_lib_version: { Args: never; Returns: string }
      postgis_libjson_version: { Args: never; Returns: string }
      postgis_liblwgeom_version: { Args: never; Returns: string }
      postgis_libprotobuf_version: { Args: never; Returns: string }
      postgis_libxml_version: { Args: never; Returns: string }
      postgis_proj_version: { Args: never; Returns: string }
      postgis_scripts_build_date: { Args: never; Returns: string }
      postgis_scripts_installed: { Args: never; Returns: string }
      postgis_scripts_released: { Args: never; Returns: string }
      postgis_svn_version: { Args: never; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: never; Returns: string }
      postgis_wagyu_version: { Args: never; Returns: string }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      "Integer + currency": "numeric(10,2) + strip $"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      "Integer + currency": ["numeric(10,2) + strip $"],
    },
  },
} as const
