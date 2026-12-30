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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accounting_google_runs: {
        Row: {
          apify_run_id: string
          created_at: string
          finished_at: string | null
          found: number | null
          id: string
          searched: number
          status: string
          terms: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          apify_run_id: string
          created_at?: string
          finished_at?: string | null
          found?: number | null
          id?: string
          searched?: number
          status?: string
          terms?: NonNullable<Json>
        }
        Update: {
          apify_run_id?: string
          created_at?: string
          finished_at?: string | null
          found?: number | null
          id?: string
          searched?: number
          status?: string
          terms?: NonNullable<Json>
        }
        Relationships: []
      }
      accounting_leads: {
        Row: {
          cfar_nr: number | null
          city: string | null
          company_name: string | null
          contacted_at: string | null
          created_at: string
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          email_source: string | null
          employees_class: number | null
          enriched_at: string | null
          followup_sent_at: string | null
          google_checked_at: string | null
          id: string
          kommun: string | null
          lan: string | null
          name: string
          notes: string | null
          org_nr: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          sni: string | null
          status: string
          street: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          email_source?: string | null
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          google_checked_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
          website?: string | null
        }
        Update: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          email_source?: string | null
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          google_checked_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name?: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
          website?: string | null
        }
        Relationships: []
      }
      admin_review_visitors: {
        Row: {
          created_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      ai_visibility_checks: {
        Row: {
          checked_at: string
          checked_by: string
          engine: string
          id: string
          mentioned: boolean
          note: string | null
          question_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          checked_by?: string
          engine: string
          id?: string
          mentioned: boolean
          note?: string | null
          question_id: string
        }
        Update: {
          checked_at?: string
          checked_by?: string
          engine?: string
          id?: string
          mentioned?: boolean
          note?: string | null
          question_id?: string
        }
        Relationships: []
      }
      app_login_handoffs: {
        Row: {
          challenge: string
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge: string
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          challenge?: string
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      app_project_access: {
        Row: {
          accepted_at: string | null
          company_id: string | null
          created_at: string
          id: string
          invited_by: string
          invited_email: string
          project_id: string
          revoked_at: string | null
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          invited_by: string
          invited_email: string
          project_id: string
          revoked_at?: string | null
          role: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          invited_by?: string
          invited_email?: string
          project_id?: string
          revoked_at?: string | null
          role?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_project_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_project_access_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      app_worksite_switches: {
        Row: {
          id: string
          source_employee: string
          source_in: string
          source_out: string
          source_project: string
          switched_at: string
          target_employee: string
          target_in: string
          target_project: string
        }
        ComputedFields: never
        Insert: {
          id: string
          source_employee: string
          source_in: string
          source_out: string
          source_project: string
          switched_at: string
          target_employee: string
          target_in: string
          target_project: string
        }
        Update: {
          id?: string
          source_employee?: string
          source_in?: string
          source_out?: string
          source_project?: string
          switched_at?: string
          target_employee?: string
          target_in?: string
          target_project?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_worksite_switches_source_employee_fkey"
            columns: ["source_employee"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_source_in_fkey"
            columns: ["source_in"]
            isOneToOne: false
            referencedRelation: "check_ins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_source_out_fkey"
            columns: ["source_out"]
            isOneToOne: false
            referencedRelation: "check_ins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_source_project_fkey"
            columns: ["source_project"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_target_employee_fkey"
            columns: ["target_employee"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_target_in_fkey"
            columns: ["target_in"]
            isOneToOne: false
            referencedRelation: "check_ins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_worksite_switches_target_project_fkey"
            columns: ["target_project"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_reviews: {
        Row: {
          created_at: string
          fingerprint: string
          id: string
          project_id: string
          reason: string
          reviewed_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fingerprint: string
          id?: string
          project_id: string
          reason: string
          reviewed_by: string
        }
        Update: {
          created_at?: string
          fingerprint?: string
          id?: string
          project_id?: string
          reason?: string
          reviewed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_blog_keywords: {
        Row: {
          created_at: string
          id: string
          industry: string | null
          keyword: string
          site: string
          source: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          industry?: string | null
          keyword: string
          site?: string
          source?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          industry?: string | null
          keyword?: string
          site?: string
          source?: string
          used_at?: string | null
        }
        Relationships: []
      }
      auto_blog_posts: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          excerpt: string
          faq: NonNullable<Json>
          id: string
          industry: string | null
          keyword: string
          keywords: string[]
          ping_status: string | null
          published_at: string
          site: string
          slug: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          excerpt: string
          faq?: NonNullable<Json>
          id?: string
          industry?: string | null
          keyword: string
          keywords?: string[]
          ping_status?: string | null
          published_at?: string
          site?: string
          slug: string
          status?: string
          title: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          excerpt?: string
          faq?: NonNullable<Json>
          id?: string
          industry?: string | null
          keyword?: string
          keywords?: string[]
          ping_status?: string | null
          published_at?: string
          site?: string
          slug?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      bokio_connections: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          refresh_token: string
          scopes: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          refresh_token: string
          scopes?: string
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          refresh_token?: string
          scopes?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bokio_exports: {
        Row: {
          created_at: string
          id: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result: Json | null
          rows_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result?: Json | null
          rows_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          period_end?: string
          period_start?: string
          project_id?: string
          result?: Json | null
          rows_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bokio_exports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bokio_oauth_states: {
        Row: {
          created_at: string
          project_id: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id?: string | null
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          project_id?: string | null
          state?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bokio_oauth_states_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bookkeeping_accounts: {
        Row: {
          account_number: string
          account_type: string
          created_at: string
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          account_type: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          account_number?: string
          account_type?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      bookkeeping_annual_reports: {
        Row: {
          data: NonNullable<Json>
          fiscal_year: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          fiscal_year: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          data?: NonNullable<Json>
          fiscal_year?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      bookkeeping_bank_rows: {
        Row: {
          account_number: string
          amount: number
          balance: number | null
          booking_date: string
          created_at: string
          created_by: string | null
          description: string
          fingerprint: string
          id: string
          voucher_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_number?: string
          amount: number
          balance?: number | null
          booking_date: string
          created_at?: string
          created_by?: string | null
          description: string
          fingerprint: string
          id?: string
          voucher_id?: string | null
        }
        Update: {
          account_number?: string
          amount?: number
          balance?: number | null
          booking_date?: string
          created_at?: string
          created_by?: string | null
          description?: string
          fingerprint?: string
          id?: string
          voucher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookkeeping_bank_rows_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "bookkeeping_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bookkeeping_template_lines: {
        Row: {
          account_number: string
          created_at: string
          id: string
          is_debit: boolean
          sort_order: number
          template_id: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          created_at?: string
          id?: string
          is_debit: boolean
          sort_order?: number
          template_id: string
        }
        Update: {
          account_number?: string
          created_at?: string
          id?: string
          is_debit?: boolean
          sort_order?: number
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookkeeping_template_lines_account_number_fkey"
            columns: ["account_number"]
            isOneToOne: false
            referencedRelation: "bookkeeping_accounts"
            referencedColumns: ["account_number"]
          },
          {
            foreignKeyName: "bookkeeping_template_lines_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "bookkeeping_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      bookkeeping_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      bookkeeping_voucher_lines: {
        Row: {
          account_number: string
          created_at: string
          credit: number
          debit: number
          id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          created_at?: string
          credit?: number
          debit?: number
          id?: string
          voucher_id: string
        }
        Update: {
          account_number?: string
          created_at?: string
          credit?: number
          debit?: number
          id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookkeeping_voucher_lines_account_number_fkey"
            columns: ["account_number"]
            isOneToOne: false
            referencedRelation: "bookkeeping_accounts"
            referencedColumns: ["account_number"]
          },
          {
            foreignKeyName: "bookkeeping_voucher_lines_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "bookkeeping_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bookkeeping_vouchers: {
        Row: {
          attachment_path: string | null
          created_at: string
          created_by: string
          description: string
          fiscal_year: number
          id: string
          voucher_date: string
          voucher_number: number
          voucher_type: string
        }
        ComputedFields: never
        Insert: {
          attachment_path?: string | null
          created_at?: string
          created_by: string
          description: string
          fiscal_year?: number
          id?: string
          voucher_date: string
          voucher_number?: number
          voucher_type?: string
        }
        Update: {
          attachment_path?: string | null
          created_at?: string
          created_by?: string
          description?: string
          fiscal_year?: number
          id?: string
          voucher_date?: string
          voucher_number?: number
          voucher_type?: string
        }
        Relationships: []
      }
      bookkeeping_year_archives: {
        Row: {
          archive_id: string
          archived_at: string | null
          created_at: string
          created_by: string
          fiscal_year: number
          manifest: NonNullable<Json>
          status: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          archive_id?: string
          archived_at?: string | null
          created_at?: string
          created_by: string
          fiscal_year: number
          manifest?: NonNullable<Json>
          status?: string
          storage_path: string
        }
        Update: {
          archive_id?: string
          archived_at?: string | null
          created_at?: string
          created_by?: string
          fiscal_year?: number
          manifest?: NonNullable<Json>
          status?: string
          storage_path?: string
        }
        Relationships: []
      }
      building_permit_runs: {
        Row: {
          apify_run_id: string | null
          apify_terms: Json | null
          budget_usd: number
          created_at: string
          created_by: string | null
          days: number
          error: string | null
          finished_at: string | null
          found_count: number
          id: string
          kommuner: string[]
          lan: string
          note: string | null
          qualified_count: number
          spent_usd: number
          status: string
          uncovered: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apify_run_id?: string | null
          apify_terms?: Json | null
          budget_usd: number
          created_at?: string
          created_by?: string | null
          days?: number
          error?: string | null
          finished_at?: string | null
          found_count?: number
          id?: string
          kommuner: string[]
          lan: string
          note?: string | null
          qualified_count?: number
          spent_usd?: number
          status?: string
          uncovered?: string[]
          updated_at?: string
        }
        Update: {
          apify_run_id?: string | null
          apify_terms?: Json | null
          budget_usd?: number
          created_at?: string
          created_by?: string | null
          days?: number
          error?: string | null
          finished_at?: string | null
          found_count?: number
          id?: string
          kommuner?: string[]
          lan?: string
          note?: string | null
          qualified_count?: number
          spent_usd?: number
          status?: string
          uncovered?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      building_permits: {
        Row: {
          case_nr: string | null
          category: string
          contact_source: string | null
          contacted_at: string | null
          created_at: string
          decision_date: string | null
          dismissed_at: string | null
          email: string | null
          employees_class: number | null
          fastighet: string
          follow_up_at: string | null
          followed_up_at: string | null
          id: string
          invite_opened_at: string | null
          invite_token: string
          kommun: string
          kommun_code: string
          lan: string
          org_nr: string | null
          owner_evidence: string | null
          owner_name: string | null
          phone: string | null
          published_date: string | null
          registered_at: string | null
          reject_reason: string | null
          run_id: string | null
          source: string
          source_key: string
          source_url: string | null
          stage: string
          status: string
          title: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          case_nr?: string | null
          category: string
          contact_source?: string | null
          contacted_at?: string | null
          created_at?: string
          decision_date?: string | null
          dismissed_at?: string | null
          email?: string | null
          employees_class?: number | null
          fastighet: string
          follow_up_at?: string | null
          followed_up_at?: string | null
          id?: string
          invite_opened_at?: string | null
          invite_token?: string
          kommun: string
          kommun_code: string
          lan: string
          org_nr?: string | null
          owner_evidence?: string | null
          owner_name?: string | null
          phone?: string | null
          published_date?: string | null
          registered_at?: string | null
          reject_reason?: string | null
          run_id?: string | null
          source: string
          source_key: string
          source_url?: string | null
          stage?: string
          status?: string
          title: string
          website?: string | null
        }
        Update: {
          case_nr?: string | null
          category?: string
          contact_source?: string | null
          contacted_at?: string | null
          created_at?: string
          decision_date?: string | null
          dismissed_at?: string | null
          email?: string | null
          employees_class?: number | null
          fastighet?: string
          follow_up_at?: string | null
          followed_up_at?: string | null
          id?: string
          invite_opened_at?: string | null
          invite_token?: string
          kommun?: string
          kommun_code?: string
          lan?: string
          org_nr?: string | null
          owner_evidence?: string | null
          owner_name?: string | null
          phone?: string | null
          published_date?: string | null
          registered_at?: string | null
          reject_reason?: string | null
          run_id?: string | null
          source?: string
          source_key?: string
          source_url?: string | null
          stage?: string
          status?: string
          title?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "building_permits_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "building_permit_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      check_in_audits: {
        Row: {
          action: string
          check_in_id: string
          created_at: string
          edited_by: string
          id: string
          new_ts: string
          new_type: string
          old_ts: string | null
          old_type: string | null
          project_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          check_in_id: string
          created_at?: string
          edited_by: string
          id?: string
          new_ts: string
          new_type: string
          old_ts?: string | null
          old_type?: string | null
          project_id: string
          reason?: string
        }
        Update: {
          action?: string
          check_in_id?: string
          created_at?: string
          edited_by?: string
          id?: string
          new_ts?: string
          new_type?: string
          old_ts?: string | null
          old_type?: string | null
          project_id?: string
          reason?: string
        }
        Relationships: []
      }
      check_ins: {
        Row: {
          employee_id: string
          id: string
          lat: number | null
          lng: number | null
          location_accuracy: number | null
          project_id: string
          ts: string
          type: string
        }
        ComputedFields: never
        Insert: {
          employee_id: string
          id?: string
          lat?: number | null
          lng?: number | null
          location_accuracy?: number | null
          project_id: string
          ts?: string
          type: string
        }
        Update: {
          employee_id?: string
          id?: string
          lat?: number | null
          lng?: number | null
          location_accuracy?: number | null
          project_id?: string
          ts?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_ins_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_reminder_runs: {
        Row: {
          created_at: string
          project_id: string
          pushes_sent: number
          run_date: string
          still_in: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id: string
          pushes_sent?: number
          run_date: string
          still_in?: number
        }
        Update: {
          created_at?: string
          project_id?: string
          pushes_sent?: number
          run_date?: string
          still_in?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkout_reminder_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          contact_person: string
          created_at: string
          id: string
          name: string
          org_nr: string
          phone: string
          project_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          contact_person?: string
          created_at?: string
          id?: string
          name: string
          org_nr?: string
          phone?: string
          project_id: string
          type?: string
        }
        Update: {
          contact_person?: string
          created_at?: string
          id?: string
          name?: string
          org_nr?: string
          phone?: string
          project_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      company_leads: {
        Row: {
          city: string | null
          company_name: string
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          industry: string | null
          last_emailed_at: string | null
          notes: string | null
          phone: string | null
          region: string | null
          size_hint: string | null
          source_url: string | null
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          company_name: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          last_emailed_at?: string | null
          notes?: string | null
          phone?: string | null
          region?: string | null
          size_hint?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          city?: string | null
          company_name?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          last_emailed_at?: string | null
          notes?: string | null
          phone?: string | null
          region?: string | null
          size_hint?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      company_registry_checks: {
        Row: {
          bolagsverket_status: string | null
          checked_at: string
          company_id: string
          company_status: string | null
          employer_status: string | null
          f_skatt: string | null
          notes: string[]
          org_hash: string
          project_id: string
          registered_name: string | null
          status: string
          vat_status: string | null
          warnings: string[]
        }
        ComputedFields: never
        Insert: {
          bolagsverket_status?: string | null
          checked_at?: string
          company_id: string
          company_status?: string | null
          employer_status?: string | null
          f_skatt?: string | null
          notes?: string[]
          org_hash: string
          project_id: string
          registered_name?: string | null
          status: string
          vat_status?: string | null
          warnings?: string[]
        }
        Update: {
          bolagsverket_status?: string | null
          checked_at?: string
          company_id?: string
          company_status?: string | null
          employer_status?: string | null
          f_skatt?: string | null
          notes?: string[]
          org_hash?: string
          project_id?: string
          registered_name?: string | null
          status?: string
          vat_status?: string | null
          warnings?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "company_registry_checks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_registry_checks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      control_access_pins: {
        Row: {
          attempts: number
          consumed_at: string | null
          expires_at: string
          issued_by: string
          pin_hash: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          consumed_at?: string | null
          expires_at: string
          issued_by: string
          pin_hash: string
          request_id: string
        }
        Update: {
          attempts?: number
          consumed_at?: string | null
          expires_at?: string
          issued_by?: string
          pin_hash?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_access_pins_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "control_access_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      control_access_requests: {
        Row: {
          approve_code_hash: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_via: string | null
          expires_at: string | null
          first_viewed_at: string | null
          id: string
          last_viewed_at: string | null
          project_id: string
          requester_note: string
          status: string
          view_count: number
          viewer_key_hash: string
        }
        ComputedFields: never
        Insert: {
          approve_code_hash: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_via?: string | null
          expires_at?: string | null
          first_viewed_at?: string | null
          id?: string
          last_viewed_at?: string | null
          project_id: string
          requester_note?: string
          status?: string
          view_count?: number
          viewer_key_hash: string
        }
        Update: {
          approve_code_hash?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_via?: string | null
          expires_at?: string | null
          first_viewed_at?: string | null
          id?: string
          last_viewed_at?: string | null
          project_id?: string
          requester_note?: string
          status?: string
          view_count?: number
          viewer_key_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_access_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      craft_leads: {
        Row: {
          cfar_nr: number | null
          city: string | null
          company_name: string | null
          contacted_at: string | null
          created_at: string
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          employees_class: number | null
          enriched_at: string | null
          followup_sent_at: string | null
          id: string
          kommun: string | null
          lan: string | null
          name: string
          notes: string | null
          org_nr: string | null
          outreach_variant: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          sni: string | null
          status: string
          street: string | null
        }
        ComputedFields: never
        Insert: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name: string
          notes?: string | null
          org_nr?: string | null
          outreach_variant?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
        }
        Update: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name?: string
          notes?: string | null
          org_nr?: string | null
          outreach_variant?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
        }
        Relationships: []
      }
      document_share_items: {
        Row: {
          created_at: string
          document_id: string | null
          document_type: string
          file_size: number | null
          id: string
          mime_type: string | null
          original_filename: string | null
          share_id: string
          storage_path: string
          subcontractor_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id?: string | null
          document_type: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          original_filename?: string | null
          share_id: string
          storage_path: string
          subcontractor_name?: string | null
        }
        Update: {
          created_at?: string
          document_id?: string | null
          document_type?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          original_filename?: string | null
          share_id?: string
          storage_path?: string
          subcontractor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_share_items_share_id_fkey"
            columns: ["share_id"]
            isOneToOne: false
            referencedRelation: "document_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      document_shares: {
        Row: {
          authority: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          project_id: string
          recipient_email: string | null
          share_method: string
          token: string
        }
        ComputedFields: never
        Insert: {
          authority: string
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          project_id: string
          recipient_email?: string | null
          share_method: string
          token: string
        }
        Update: {
          authority?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          project_id?: string
          recipient_email?: string | null
          share_method?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_shares_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ek_accounts: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          default_hourly_rate: number | null
          default_payment_days: number | null
          firm_address: string
          firm_contact: string
          firm_email: string
          firm_logo_data: string
          firm_name: string
          firm_org_nr: string
          firm_phone: string
          firm_vat_nr: string
          saved_extra_terms: string
          saved_insurance: string
          saved_warranty: string
          stripe_customer_id: string | null
          stripe_env: string | null
          stripe_subscription_id: string | null
          subscription_status: string
          trial_ends_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          default_hourly_rate?: number | null
          default_payment_days?: number | null
          firm_address?: string
          firm_contact?: string
          firm_email?: string
          firm_logo_data?: string
          firm_name?: string
          firm_org_nr?: string
          firm_phone?: string
          firm_vat_nr?: string
          saved_extra_terms?: string
          saved_insurance?: string
          saved_warranty?: string
          stripe_customer_id?: string | null
          stripe_env?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string
          trial_ends_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          default_hourly_rate?: number | null
          default_payment_days?: number | null
          firm_address?: string
          firm_contact?: string
          firm_email?: string
          firm_logo_data?: string
          firm_name?: string
          firm_org_nr?: string
          firm_phone?: string
          firm_vat_nr?: string
          saved_extra_terms?: string
          saved_insurance?: string
          saved_warranty?: string
          stripe_customer_id?: string | null
          stripe_env?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string
          trial_ends_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ek_approval_notices: {
        Row: {
          created_at: string
          item_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item_id: string
        }
        Update: {
          created_at?: string
          item_id?: string
        }
        Relationships: []
      }
      ek_changes: {
        Row: {
          approved_at: string | null
          approved_snapshot: Json | null
          created_at: string
          description: string
          fixed_price: number | null
          hourly_rate: number | null
          id: string
          job_id: string
          material_markup_pct: number | null
          material_price: number | null
          other_label: string | null
          other_price: number | null
          owner_id: string
          photo_paths: string[]
          price_model: string
          sent_at: string | null
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_snapshot?: Json | null
          created_at?: string
          description: string
          fixed_price?: number | null
          hourly_rate?: number | null
          id?: string
          job_id: string
          material_markup_pct?: number | null
          material_price?: number | null
          other_label?: string | null
          other_price?: number | null
          owner_id?: string
          photo_paths?: string[]
          price_model?: string
          sent_at?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_snapshot?: Json | null
          created_at?: string
          description?: string
          fixed_price?: number | null
          hourly_rate?: number | null
          id?: string
          job_id?: string
          material_markup_pct?: number | null
          material_price?: number | null
          other_label?: string | null
          other_price?: number | null
          owner_id?: string
          photo_paths?: string[]
          price_model?: string
          sent_at?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ek_changes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ek_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ek_jobs: {
        Row: {
          address: string
          apartment_no: string
          approved_at: string | null
          approved_snapshot: Json | null
          brf_name: string
          brf_org_nr: string
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          description: string
          early_start_requested_at: string | null
          end_date: string | null
          extra_terms: string
          firm_address: string
          firm_contact: string
          firm_email: string
          firm_logo_data: string
          firm_name: string
          firm_org_nr: string
          firm_phone: string
          fixed_price: number | null
          hourly_rate: number | null
          housing_type: string
          id: string
          insurance: string
          invoiced_at: string | null
          material_markup_pct: number | null
          material_price: number | null
          material_total: number | null
          oral_change_limit: number | null
          other_label: string | null
          other_price: number | null
          owner_id: string
          paid_at: string | null
          payment_days: number | null
          photo_paths: string[]
          price_model: string
          property_designation: string
          quote_no: number | null
          receipt_paths: string[]
          rot_eligible: boolean | null
          rot_subcontractor_used: boolean | null
          sent_at: string | null
          start_date: string | null
          status: string
          terms_rev: number
          terms_version: string
          token: string
          total_hours: number | null
          updated_at: string
          warranty: string
          withdrawal: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          apartment_no?: string
          approved_at?: string | null
          approved_snapshot?: Json | null
          brf_name?: string
          brf_org_nr?: string
          created_at?: string
          customer_email?: string
          customer_name: string
          customer_phone?: string
          description: string
          early_start_requested_at?: string | null
          end_date?: string | null
          extra_terms?: string
          firm_address?: string
          firm_contact?: string
          firm_email?: string
          firm_logo_data?: string
          firm_name?: string
          firm_org_nr?: string
          firm_phone?: string
          fixed_price?: number | null
          hourly_rate?: number | null
          housing_type?: string
          id?: string
          insurance?: string
          invoiced_at?: string | null
          material_markup_pct?: number | null
          material_price?: number | null
          material_total?: number | null
          oral_change_limit?: number | null
          other_label?: string | null
          other_price?: number | null
          owner_id?: string
          paid_at?: string | null
          payment_days?: number | null
          photo_paths?: string[]
          price_model?: string
          property_designation?: string
          quote_no?: number | null
          receipt_paths?: string[]
          rot_eligible?: boolean | null
          rot_subcontractor_used?: boolean | null
          sent_at?: string | null
          start_date?: string | null
          status?: string
          terms_rev?: number
          terms_version?: string
          token?: string
          total_hours?: number | null
          updated_at?: string
          warranty?: string
          withdrawal?: string | null
        }
        Update: {
          address?: string
          apartment_no?: string
          approved_at?: string | null
          approved_snapshot?: Json | null
          brf_name?: string
          brf_org_nr?: string
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          description?: string
          early_start_requested_at?: string | null
          end_date?: string | null
          extra_terms?: string
          firm_address?: string
          firm_contact?: string
          firm_email?: string
          firm_logo_data?: string
          firm_name?: string
          firm_org_nr?: string
          firm_phone?: string
          fixed_price?: number | null
          hourly_rate?: number | null
          housing_type?: string
          id?: string
          insurance?: string
          invoiced_at?: string | null
          material_markup_pct?: number | null
          material_price?: number | null
          material_total?: number | null
          oral_change_limit?: number | null
          other_label?: string | null
          other_price?: number | null
          owner_id?: string
          paid_at?: string | null
          payment_days?: number | null
          photo_paths?: string[]
          price_model?: string
          property_designation?: string
          quote_no?: number | null
          receipt_paths?: string[]
          rot_eligible?: boolean | null
          rot_subcontractor_used?: boolean | null
          sent_at?: string | null
          start_date?: string | null
          status?: string
          terms_rev?: number
          terms_version?: string
          token?: string
          total_hours?: number | null
          updated_at?: string
          warranty?: string
          withdrawal?: string | null
        }
        Relationships: []
      }
      ek_referral_codes: {
        Row: {
          created_at: string
          reward_lock: string | null
          reward_locked_at: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reward_lock?: string | null
          reward_locked_at?: string | null
          token?: string
          user_id: string
        }
        Update: {
          created_at?: string
          reward_lock?: string | null
          reward_locked_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ek_referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "ek_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ek_referrals: {
        Row: {
          created_at: string
          id: string
          paid_at: string | null
          paid_invoice_id: string | null
          referred_user_id: string
          reward_applied_at: string | null
          reward_until: string | null
          sender_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_invoice_id?: string | null
          referred_user_id: string
          reward_applied_at?: string | null
          reward_until?: string | null
          sender_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_invoice_id?: string | null
          referred_user_id?: string
          reward_applied_at?: string | null
          reward_until?: string | null
          sender_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ek_referrals_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: true
            referencedRelation: "ek_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ek_referrals_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "ek_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ek_rot: {
        Row: {
          apartment_no: string
          brf_org_nr: string
          housing_type: string
          job_id: string
          person1_pnr: string
          person2_pnr: string | null
          property_designation: string
          share1: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apartment_no?: string
          brf_org_nr?: string
          housing_type: string
          job_id: string
          person1_pnr: string
          person2_pnr?: string | null
          property_designation?: string
          share1?: number
          updated_at?: string
        }
        Update: {
          apartment_no?: string
          brf_org_nr?: string
          housing_type?: string
          job_id?: string
          person1_pnr?: string
          person2_pnr?: string | null
          property_designation?: string
          share1?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ek_rot_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "ek_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ek_voice_uses: {
        Row: {
          created_at: string
          id: string
          ref: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ref: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          ref?: string
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      employees: {
        Row: {
          company_id: string
          created_at: string
          email: string
          id: string
          id_card_number: string
          name: string
          personal_number: string
          phone: string
          role: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          email?: string
          id?: string
          id_card_number?: string
          name: string
          personal_number?: string
          phone?: string
          role?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string
          id?: string
          id_card_number?: string
          name?: string
          personal_number?: string
          phone?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "employees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      error_alerts: {
        Row: {
          created_at: string
          day: string
          error_log_id: string | null
          fingerprint: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          error_log_id?: string | null
          fingerprint: string
          title: string
        }
        Update: {
          created_at?: string
          day?: string
          error_log_id?: string | null
          fingerprint?: string
          title?: string
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          id: string
          message: string
          path: string | null
          reason: string | null
          resolved_at: string | null
          resolved_by: string | null
          source: string | null
          stack: string | null
          ts: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          message: string
          path?: string | null
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string | null
          stack?: string | null
          ts?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          message?: string
          path?: string | null
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string | null
          stack?: string | null
          ts?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      fortnox_connections: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          refresh_token: string
          scopes: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          refresh_token: string
          scopes?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          refresh_token?: string
          scopes?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fortnox_exports: {
        Row: {
          created_at: string
          id: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result: Json | null
          rows_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result?: Json | null
          rows_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          period_end?: string
          period_start?: string
          project_id?: string
          result?: Json | null
          rows_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fortnox_exports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fortnox_oauth_states: {
        Row: {
          created_at: string
          project_id: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id?: string | null
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          project_id?: string | null
          state?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fortnox_oauth_states_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_search_runs: {
        Row: {
          apify_run_id: string
          cost_usd: number | null
          dataset_id: string | null
          error: string | null
          finished_at: string | null
          found_count: number | null
          id: string
          imported_count: number | null
          location: string
          max_per_search: number
          max_reviews: number
          new_count: number | null
          search_terms: string[]
          started_at: string
          started_by: string
          status: string
          with_email: boolean
        }
        ComputedFields: never
        Insert: {
          apify_run_id: string
          cost_usd?: number | null
          dataset_id?: string | null
          error?: string | null
          finished_at?: string | null
          found_count?: number | null
          id?: string
          imported_count?: number | null
          location: string
          max_per_search: number
          max_reviews: number
          new_count?: number | null
          search_terms?: string[]
          started_at?: string
          started_by: string
          status?: string
          with_email?: boolean
        }
        Update: {
          apify_run_id?: string
          cost_usd?: number | null
          dataset_id?: string | null
          error?: string | null
          finished_at?: string | null
          found_count?: number | null
          id?: string
          imported_count?: number | null
          location?: string
          max_per_search?: number
          max_reviews?: number
          new_count?: number | null
          search_terms?: string[]
          started_at?: string
          started_by?: string
          status?: string
          with_email?: boolean
        }
        Relationships: []
      }
      notice_events: {
        Row: {
          event: string
          id: string
          meta: Json | null
          notice_id: string
          project_id: string | null
          ts: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          event: string
          id?: string
          meta?: Json | null
          notice_id: string
          project_id?: string | null
          ts?: string
          user_id?: string
        }
        Update: {
          event?: string
          id?: string
          meta?: Json | null
          notice_id?: string
          project_id?: string | null
          ts?: string
          user_id?: string
        }
        Relationships: []
      }
      outreach_inbox_state: {
        Row: {
          bounce_scan_done: boolean
          checked_at: string
          last_error: string | null
          last_uid: number
          sender: string
          uid_validity: number
        }
        ComputedFields: never
        Insert: {
          bounce_scan_done?: boolean
          checked_at?: string
          last_error?: string | null
          last_uid?: number
          sender: string
          uid_validity: number
        }
        Update: {
          bounce_scan_done?: boolean
          checked_at?: string
          last_error?: string | null
          last_uid?: number
          sender?: string
          uid_validity?: number
        }
        Relationships: []
      }
      outreach_optouts: {
        Row: {
          created_at: string
          email: string
          leads_updated: number
          matched: string
          reason: string
          received_at: string | null
          sender: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          leads_updated?: number
          matched?: string
          reason?: string
          received_at?: string | null
          sender: string
          subject?: string
        }
        Update: {
          created_at?: string
          email?: string
          leads_updated?: number
          matched?: string
          reason?: string
          received_at?: string | null
          sender?: string
          subject?: string
        }
        Relationships: []
      }
      outreach_queue: {
        Row: {
          attempts: number
          claimed_at: string | null
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          lead_id: string
          lead_name: string
          mail_type: string
          mail_variant: string | null
          scheduled_at: string
          send_date: string
          sent_at: string | null
          source: string
          status: string
          subject: string | null
          to_email: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          lead_id: string
          lead_name?: string
          mail_type?: string
          mail_variant?: string | null
          scheduled_at: string
          send_date: string
          sent_at?: string | null
          source: string
          status?: string
          subject?: string | null
          to_email: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          lead_id?: string
          lead_name?: string
          mail_type?: string
          mail_variant?: string | null
          scheduled_at?: string
          send_date?: string
          sent_at?: string | null
          source?: string
          status?: string
          subject?: string | null
          to_email?: string
        }
        Relationships: []
      }
      page_events: {
        Row: {
          event_name: string
          id: string
          meta: Json | null
          path: string
          platform: string | null
          session_id: string
          site: string
          target: string | null
          ts: string
          user_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          event_name: string
          id?: string
          meta?: Json | null
          path: string
          platform?: string | null
          session_id: string
          site?: string
          target?: string | null
          ts?: string
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          event_name?: string
          id?: string
          meta?: Json | null
          path?: string
          platform?: string | null
          session_id?: string
          site?: string
          target?: string | null
          ts?: string
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      page_speed_checks: {
        Row: {
          bytes: number | null
          created_at: string
          id: string
          page: string
          source: string
          status: number | null
          total_ms: number | null
          ttfb_ms: number | null
          url: string
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          created_at?: string
          id?: string
          page: string
          source?: string
          status?: number | null
          total_ms?: number | null
          ttfb_ms?: number | null
          url: string
        }
        Update: {
          bytes?: number | null
          created_at?: string
          id?: string
          page?: string
          source?: string
          status?: number | null
          total_ms?: number | null
          ttfb_ms?: number | null
          url?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          as_org: string | null
          asn: number | null
          city: string | null
          country: string | null
          id: string
          path: string
          platform: string | null
          referrer: string | null
          region: string | null
          session_id: string
          site: string
          ts: string
          user_agent: string | null
          user_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          as_org?: string | null
          asn?: number | null
          city?: string | null
          country?: string | null
          id?: string
          path: string
          platform?: string | null
          referrer?: string | null
          region?: string | null
          session_id: string
          site?: string
          ts?: string
          user_agent?: string | null
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          as_org?: string | null
          asn?: number | null
          city?: string | null
          country?: string | null
          id?: string
          path?: string
          platform?: string | null
          referrer?: string | null
          region?: string | null
          session_id?: string
          site?: string
          ts?: string
          user_agent?: string | null
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      pm_leads: {
        Row: {
          cfar_nr: number | null
          city: string | null
          company_name: string | null
          contacted_at: string | null
          created_at: string
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          employees_class: number | null
          enriched_at: string | null
          followup_sent_at: string | null
          id: string
          kommun: string | null
          lan: string | null
          name: string
          notes: string | null
          org_nr: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          role: string
          sni: string | null
          source: string
          status: string
          street: string | null
        }
        ComputedFields: never
        Insert: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          role?: string
          sni?: string | null
          source?: string
          status?: string
          street?: string | null
        }
        Update: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name?: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          role?: string
          sni?: string | null
          source?: string
          status?: string
          street?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          contact_email: string
          contact_phone: string
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_review: boolean
        }
        ComputedFields: never
        Insert: {
          contact_email?: string
          contact_phone?: string
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          is_review?: boolean
        }
        Update: {
          contact_email?: string
          contact_phone?: string
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_review?: boolean
        }
        Relationships: []
      }
      project_auto_checkout: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          project_id: string
          time_local: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          project_id: string
          time_local?: string
          updated_at?: string
          weekday: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          project_id?: string
          time_local?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_auto_checkout_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_diary_entries: {
        Row: {
          attendance: NonNullable<Json>
          attendance_people: NonNullable<Json>
          created_at: string
          created_by: string
          deliveries: string
          entry_date: string
          id: string
          incidents: string
          instructions: string
          obstacles: string
          photos: NonNullable<Json>
          project_id: string
          updated_at: string
          updated_by: string
          weather: string
          work: string
        }
        ComputedFields: never
        Insert: {
          attendance?: NonNullable<Json>
          attendance_people?: NonNullable<Json>
          created_at?: string
          created_by: string
          deliveries?: string
          entry_date: string
          id?: string
          incidents?: string
          instructions?: string
          obstacles?: string
          photos?: NonNullable<Json>
          project_id: string
          updated_at?: string
          updated_by: string
          weather?: string
          work?: string
        }
        Update: {
          attendance?: NonNullable<Json>
          attendance_people?: NonNullable<Json>
          created_at?: string
          created_by?: string
          deliveries?: string
          entry_date?: string
          id?: string
          incidents?: string
          instructions?: string
          obstacles?: string
          photos?: NonNullable<Json>
          project_id?: string
          updated_at?: string
          updated_by?: string
          weather?: string
          work?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_diary_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_diary_shares: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          include_incidents: boolean
          project_id: string
          recipient: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          include_incidents?: boolean
          project_id: string
          recipient?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          include_incidents?: boolean
          project_id?: string
          recipient?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_diary_shares_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_diary_weather: {
        Row: {
          entry_date: string
          fetched_at: string
          project_id: string
          weather: string
        }
        ComputedFields: never
        Insert: {
          entry_date: string
          fetched_at?: string
          project_id: string
          weather: string
        }
        Update: {
          entry_date?: string
          fetched_at?: string
          project_id?: string
          weather?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_diary_weather_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_documents: {
        Row: {
          created_at: string
          document_type: string
          file_size: number | null
          id: string
          mime_type: string | null
          original_filename: string | null
          project_id: string
          storage_path: string | null
          subcontractor_id: string | null
          updated_at: string
          uploaded_at: string | null
          uploaded_by: string | null
          visible_to_workers: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_type: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          original_filename?: string | null
          project_id: string
          storage_path?: string | null
          subcontractor_id?: string | null
          updated_at?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
          visible_to_workers?: boolean
        }
        Update: {
          created_at?: string
          document_type?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          original_filename?: string | null
          project_id?: string
          storage_path?: string | null
          subcontractor_id?: string | null
          updated_at?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
          visible_to_workers?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      project_logins: {
        Row: {
          id: string
          project_id: string
          ts: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          project_id: string
          ts?: string
          user_id: string
        }
        Update: {
          id?: string
          project_id?: string
          ts?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_logins_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          accepted_at: string | null
          created_at: string
          id: string
          invited_by: string
          invited_email: string
          project_id: string
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          invited_by: string
          invited_email: string
          project_id: string
          role?: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          invited_by?: string
          invited_email?: string
          project_id?: string
          role?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_start_reminder_events: {
        Row: {
          expires_at: string
          kind: string
          project_id: string
          queued_at: string | null
          start_date: string
          ticket: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          kind?: string
          project_id: string
          queued_at?: string | null
          start_date: string
          ticket?: string
        }
        Update: {
          expires_at?: string
          kind?: string
          project_id?: string
          queued_at?: string | null
          start_date?: string
          ticket?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_start_reminder_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          active: boolean
          address: string
          address_lat: number | null
          address_lng: number | null
          byggherre: string
          byggherre_org_nr: string
          cancel_at_period_end: boolean
          cancel_reason: string | null
          cancel_reason_at: string | null
          cancel_reason_note: string | null
          capture_location: boolean
          card_number_required: boolean
          checkin_method: string
          checkout_reminder_enabled: boolean
          checkout_reminder_time: string | null
          city: string
          control_contact_phone: string | null
          created_at: string
          current_period_end: string | null
          documents_addon_active: boolean
          documents_addon_cancel_at_period_end: boolean
          documents_addon_customer_id: string | null
          documents_addon_gross_ore: number | null
          documents_addon_period_end: string | null
          documents_addon_status: string | null
          documents_addon_subscription_id: string | null
          documents_retention_until: string | null
          end_date: string | null
          enforce_location: boolean
          huvudentreprenor: string
          id: string
          industry: string
          is_review: boolean
          kiosk_key: string
          location_radius_meters: number
          monthly_receipt_email: boolean
          name: string
          ob_settings: NonNullable<Json>
          org_nr: string
          owner_id: string | null
          parent_project_id: string | null
          payment_failed_at: string | null
          payment_failed_count: number
          payment_failed_invoice_url: string | null
          payment_grace_until: string | null
          payroll_enabled: boolean
          phonebook_enabled: boolean
          qr_token: string
          receipt_email: string | null
          restaurant_trial_end: string | null
          safety_plan_required: boolean
          scheduling_enabled: boolean
          selfcheck_enabled: boolean
          site_brand: string
          skv_id: string
          start_date: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          terms_accepted_at: string | null
          terms_version: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string
          address_lat?: number | null
          address_lng?: number | null
          byggherre?: string
          byggherre_org_nr?: string
          cancel_at_period_end?: boolean
          cancel_reason?: string | null
          cancel_reason_at?: string | null
          cancel_reason_note?: string | null
          capture_location?: boolean
          card_number_required?: boolean
          checkin_method?: string
          checkout_reminder_enabled?: boolean
          checkout_reminder_time?: string | null
          city?: string
          control_contact_phone?: string | null
          created_at?: string
          current_period_end?: string | null
          documents_addon_active?: boolean
          documents_addon_cancel_at_period_end?: boolean
          documents_addon_customer_id?: string | null
          documents_addon_gross_ore?: number | null
          documents_addon_period_end?: string | null
          documents_addon_status?: string | null
          documents_addon_subscription_id?: string | null
          documents_retention_until?: string | null
          end_date?: string | null
          enforce_location?: boolean
          huvudentreprenor?: string
          id?: string
          industry?: string
          is_review?: boolean
          kiosk_key?: string
          location_radius_meters?: number
          monthly_receipt_email?: boolean
          name: string
          ob_settings?: NonNullable<Json>
          org_nr?: string
          owner_id?: string | null
          parent_project_id?: string | null
          payment_failed_at?: string | null
          payment_failed_count?: number
          payment_failed_invoice_url?: string | null
          payment_grace_until?: string | null
          payroll_enabled?: boolean
          phonebook_enabled?: boolean
          qr_token?: string
          receipt_email?: string | null
          restaurant_trial_end?: string | null
          safety_plan_required?: boolean
          scheduling_enabled?: boolean
          selfcheck_enabled?: boolean
          site_brand?: string
          skv_id?: string
          start_date?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
        }
        Update: {
          active?: boolean
          address?: string
          address_lat?: number | null
          address_lng?: number | null
          byggherre?: string
          byggherre_org_nr?: string
          cancel_at_period_end?: boolean
          cancel_reason?: string | null
          cancel_reason_at?: string | null
          cancel_reason_note?: string | null
          capture_location?: boolean
          card_number_required?: boolean
          checkin_method?: string
          checkout_reminder_enabled?: boolean
          checkout_reminder_time?: string | null
          city?: string
          control_contact_phone?: string | null
          created_at?: string
          current_period_end?: string | null
          documents_addon_active?: boolean
          documents_addon_cancel_at_period_end?: boolean
          documents_addon_customer_id?: string | null
          documents_addon_gross_ore?: number | null
          documents_addon_period_end?: string | null
          documents_addon_status?: string | null
          documents_addon_subscription_id?: string | null
          documents_retention_until?: string | null
          end_date?: string | null
          enforce_location?: boolean
          huvudentreprenor?: string
          id?: string
          industry?: string
          is_review?: boolean
          kiosk_key?: string
          location_radius_meters?: number
          monthly_receipt_email?: boolean
          name?: string
          ob_settings?: NonNullable<Json>
          org_nr?: string
          owner_id?: string | null
          parent_project_id?: string | null
          payment_failed_at?: string | null
          payment_failed_count?: number
          payment_failed_invoice_url?: string | null
          payment_grace_until?: string | null
          payroll_enabled?: boolean
          phonebook_enabled?: boolean
          qr_token?: string
          receipt_email?: string | null
          restaurant_trial_end?: string | null
          safety_plan_required?: boolean
          scheduling_enabled?: boolean
          selfcheck_enabled?: boolean
          site_brand?: string
          skv_id?: string
          start_date?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_parent_project_id_fkey"
            columns: ["parent_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          employee_id: string
          endpoint: string
          id: string
          lang: string
          p256dh: string
          project_id: string
          reminded_check_in_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          employee_id: string
          endpoint: string
          id?: string
          lang?: string
          p256dh: string
          project_id: string
          reminded_check_in_id?: string | null
          updated_at?: string
        }
        Update: {
          auth?: string
          created_at?: string
          employee_id?: string
          endpoint?: string
          id?: string
          lang?: string
          p256dh?: string
          project_id?: string
          reminded_check_in_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      receipts: {
        Row: {
          addon_amount: number | null
          amount: number
          created_at: string
          currency: string
          fiscal_year: number
          id: string
          period_end: string | null
          period_start: string | null
          project_id: string
          project_name: string
          receipt_number: string | null
          stripe_hosted_invoice_url: string | null
          stripe_invoice_id: string | null
          stripe_pdf_url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          addon_amount?: number | null
          amount?: number
          created_at?: string
          currency?: string
          fiscal_year?: number
          id?: string
          period_end?: string | null
          period_start?: string | null
          project_id: string
          project_name?: string
          receipt_number?: string | null
          stripe_hosted_invoice_url?: string | null
          stripe_invoice_id?: string | null
          stripe_pdf_url?: string | null
          user_id: string
        }
        Update: {
          addon_amount?: number | null
          amount?: number
          created_at?: string
          currency?: string
          fiscal_year?: number
          id?: string
          period_end?: string | null
          period_start?: string | null
          project_id?: string
          project_name?: string
          receipt_number?: string | null
          stripe_hosted_invoice_url?: string | null
          stripe_invoice_id?: string | null
          stripe_pdf_url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recommendations: {
        Row: {
          created_at: string
          first_visit_at: string | null
          id: string
          last_visit_at: string | null
          recipient_email: string
          sender_email: string | null
          sender_name: string
          sender_user_id: string | null
          token: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_visit_at?: string | null
          id?: string
          last_visit_at?: string | null
          recipient_email: string
          sender_email?: string | null
          sender_name?: string
          sender_user_id?: string | null
          token?: string
          visit_count?: number
        }
        Update: {
          created_at?: string
          first_visit_at?: string | null
          id?: string
          last_visit_at?: string | null
          recipient_email?: string
          sender_email?: string | null
          sender_name?: string
          sender_user_id?: string | null
          token?: string
          visit_count?: number
        }
        Relationships: []
      }
      restaurant_leads: {
        Row: {
          address: string | null
          category: string | null
          city: string | null
          contacted_at: string | null
          dismissed_at: string | null
          email: string | null
          emails: string[]
          first_seen_at: string
          followup_sent_at: string | null
          id: string
          last_run_id: string | null
          maps_url: string | null
          name: string
          phone: string | null
          place_id: string
          rating: number | null
          reviews_count: number | null
          search_term: string | null
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          city?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          emails?: string[]
          first_seen_at?: string
          followup_sent_at?: string | null
          id?: string
          last_run_id?: string | null
          maps_url?: string | null
          name: string
          phone?: string | null
          place_id: string
          rating?: number | null
          reviews_count?: number | null
          search_term?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          city?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          emails?: string[]
          first_seen_at?: string
          followup_sent_at?: string | null
          id?: string
          last_run_id?: string | null
          maps_url?: string | null
          name?: string
          phone?: string | null
          place_id?: string
          rating?: number | null
          reviews_count?: number | null
          search_term?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_leads_last_run_id_fkey"
            columns: ["last_run_id"]
            isOneToOne: false
            referencedRelation: "lead_search_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_journal_invoices: {
        Row: {
          created_at: string
          gross_amount: number
          id: string
          journal_id: string
          net_amount: number
          paid_at: string | null
          receipt_id: string
          receipt_number: string | null
          stripe_invoice_id: string | null
          stripe_reference: string | null
          vat_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gross_amount?: number
          id?: string
          journal_id: string
          net_amount?: number
          paid_at?: string | null
          receipt_id: string
          receipt_number?: string | null
          stripe_invoice_id?: string | null
          stripe_reference?: string | null
          vat_amount?: number
        }
        Update: {
          created_at?: string
          gross_amount?: number
          id?: string
          journal_id?: string
          net_amount?: number
          paid_at?: string | null
          receipt_id?: string
          receipt_number?: string | null
          stripe_invoice_id?: string | null
          stripe_reference?: string | null
          vat_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "revenue_journal_invoices_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "revenue_journals"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_journals: {
        Row: {
          accounts: Json | null
          created_at: string
          currency: string
          gross_amount: number
          id: string
          invoice_count: number
          net_amount: number
          period_month: string
          posted_at: string | null
          posted_by: string | null
          status: string
          stripe_evidence: Json | null
          stripe_fees: number
          stripe_net: number
          updated_at: string
          vat_amount: number
          voucher_id: string | null
          voucher_number: number | null
        }
        ComputedFields: never
        Insert: {
          accounts?: Json | null
          created_at?: string
          currency?: string
          gross_amount?: number
          id?: string
          invoice_count?: number
          net_amount?: number
          period_month: string
          posted_at?: string | null
          posted_by?: string | null
          status?: string
          stripe_evidence?: Json | null
          stripe_fees?: number
          stripe_net?: number
          updated_at?: string
          vat_amount?: number
          voucher_id?: string | null
          voucher_number?: number | null
        }
        Update: {
          accounts?: Json | null
          created_at?: string
          currency?: string
          gross_amount?: number
          id?: string
          invoice_count?: number
          net_amount?: number
          period_month?: string
          posted_at?: string | null
          posted_by?: string | null
          status?: string
          stripe_evidence?: Json | null
          stripe_fees?: number
          stripe_net?: number
          updated_at?: string
          vat_amount?: number
          voucher_id?: string | null
          voucher_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "revenue_journals_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "bookkeeping_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_plan_acceptances: {
        Row: {
          accepted_at: string
          company_name: string
          document_filename: string
          document_id: string
          document_version: string
          employee_id: string
          employee_name: string
          id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          company_name: string
          document_filename: string
          document_id: string
          document_version: string
          employee_id: string
          employee_name: string
          id?: string
          project_id: string
        }
        Update: {
          accepted_at?: string
          company_name?: string
          document_filename?: string
          document_id?: string
          document_version?: string
          employee_id?: string
          employee_name?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_plan_acceptances_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_round_deviations: {
        Row: {
          action: string
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          id: string
          item_id: string
          item_label: string
          photo: string | null
          project_id: string
          resolved_at: string | null
          resolved_by: string | null
          resolved_name: string | null
          responsible: string
          round_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          created_at?: string
          created_by: string
          description: string
          due_date?: string | null
          id?: string
          item_id: string
          item_label: string
          photo?: string | null
          project_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_name?: string | null
          responsible?: string
          round_id: string
          updated_at?: string
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          id?: string
          item_id?: string
          item_label?: string
          photo?: string | null
          project_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_name?: string | null
          responsible?: string
          round_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_round_deviations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_round_deviations_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "safety_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_round_reminder_runs: {
        Row: {
          created_at: string
          emails: number
          notices: number
          project_id: string
          run_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emails?: number
          notices?: number
          project_id: string
          run_date: string
        }
        Update: {
          created_at?: string
          emails?: number
          notices?: number
          project_id?: string
          run_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_round_reminder_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_round_settings: {
        Row: {
          custom_items: NonNullable<Json>
          extra_emails: string[]
          hidden_items: string[]
          interval_days: number
          notify_app: boolean
          notify_email: boolean
          project_id: string
          reminder_enabled: boolean
          time_local: string
          to_admins: boolean
          to_bas_u: boolean
          to_rep: boolean
          updated_at: string
          updated_by: string | null
          weekday: number
        }
        ComputedFields: never
        Insert: {
          custom_items?: NonNullable<Json>
          extra_emails?: string[]
          hidden_items?: string[]
          interval_days?: number
          notify_app?: boolean
          notify_email?: boolean
          project_id: string
          reminder_enabled?: boolean
          time_local?: string
          to_admins?: boolean
          to_bas_u?: boolean
          to_rep?: boolean
          updated_at?: string
          updated_by?: string | null
          weekday?: number
        }
        Update: {
          custom_items?: NonNullable<Json>
          extra_emails?: string[]
          hidden_items?: string[]
          interval_days?: number
          notify_app?: boolean
          notify_email?: boolean
          project_id?: string
          reminder_enabled?: boolean
          time_local?: string
          to_admins?: boolean
          to_bas_u?: boolean
          to_rep?: boolean
          updated_at?: string
          updated_by?: string | null
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "safety_round_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_rounds: {
        Row: {
          created_at: string
          created_by: string
          id: string
          items: NonNullable<Json>
          note: string
          participants: NonNullable<Json>
          project_id: string
          rep_confirmed: boolean
          rep_name: string
          responsible_name: string
          round_date: string
          round_no: number
          signed_at: string | null
          signed_by: string | null
          signed_by_employee: string | null
          signed_email: string | null
          signed_name: string | null
          status: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          items?: NonNullable<Json>
          note?: string
          participants?: NonNullable<Json>
          project_id: string
          rep_confirmed?: boolean
          rep_name?: string
          responsible_name?: string
          round_date: string
          round_no?: number
          signed_at?: string | null
          signed_by?: string | null
          signed_by_employee?: string | null
          signed_email?: string | null
          signed_name?: string | null
          status?: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          items?: NonNullable<Json>
          note?: string
          participants?: NonNullable<Json>
          project_id?: string
          rep_confirmed?: boolean
          rep_name?: string
          responsible_name?: string
          round_date?: string
          round_no?: number
          signed_at?: string | null
          signed_by?: string | null
          signed_by_employee?: string | null
          signed_email?: string | null
          signed_name?: string | null
          status?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_rounds_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      scb_establishments: {
        Row: {
          ad_blocked: boolean
          cfar_nr: number
          city: string | null
          company_name: string | null
          contacted_at: string | null
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          email_source: string | null
          employees_class: string | null
          enriched_at: string | null
          first_run_id: string | null
          first_seen_at: string
          followup_sent_at: string | null
          google_checked_at: string | null
          help_sent_at: string | null
          invite_opened_at: string | null
          invite_token: string
          is_baseline: boolean
          kommun: string | null
          lan: string | null
          last_seen_at: string
          name: string | null
          pe_org_nr: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          registered_at: string | null
          signed_in_at: string | null
          signup_started_at: string | null
          sni: string | null
          start_date: string | null
          status: string
          street: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          ad_blocked?: boolean
          cfar_nr: number
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          email_source?: string | null
          employees_class?: string | null
          enriched_at?: string | null
          first_run_id?: string | null
          first_seen_at?: string
          followup_sent_at?: string | null
          google_checked_at?: string | null
          help_sent_at?: string | null
          invite_opened_at?: string | null
          invite_token?: string
          is_baseline?: boolean
          kommun?: string | null
          lan?: string | null
          last_seen_at?: string
          name?: string | null
          pe_org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          registered_at?: string | null
          signed_in_at?: string | null
          signup_started_at?: string | null
          sni?: string | null
          start_date?: string | null
          status?: string
          street?: string | null
          website?: string | null
        }
        Update: {
          ad_blocked?: boolean
          cfar_nr?: number
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          email_source?: string | null
          employees_class?: string | null
          enriched_at?: string | null
          first_run_id?: string | null
          first_seen_at?: string
          followup_sent_at?: string | null
          google_checked_at?: string | null
          help_sent_at?: string | null
          invite_opened_at?: string | null
          invite_token?: string
          is_baseline?: boolean
          kommun?: string | null
          lan?: string | null
          last_seen_at?: string
          name?: string | null
          pe_org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          registered_at?: string | null
          signed_in_at?: string | null
          signup_started_at?: string | null
          sni?: string | null
          start_date?: string | null
          status?: string
          street?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scb_establishments_first_run_id_fkey"
            columns: ["first_run_id"]
            isOneToOne: false
            referencedRelation: "scb_sync_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      scb_sync_runs: {
        Row: {
          apify_found: number | null
          apify_run_id: string | null
          apify_status: string | null
          apify_terms: Json | null
          baseline: boolean
          error: string | null
          finished_at: string | null
          id: string
          new_count: number | null
          started_at: string
          status: string
          total_count: number | null
          trigger: string
        }
        ComputedFields: never
        Insert: {
          apify_found?: number | null
          apify_run_id?: string | null
          apify_status?: string | null
          apify_terms?: Json | null
          baseline?: boolean
          error?: string | null
          finished_at?: string | null
          id?: string
          new_count?: number | null
          started_at?: string
          status?: string
          total_count?: number | null
          trigger?: string
        }
        Update: {
          apify_found?: number | null
          apify_run_id?: string | null
          apify_status?: string | null
          apify_terms?: Json | null
          baseline?: boolean
          error?: string | null
          finished_at?: string | null
          id?: string
          new_count?: number | null
          started_at?: string
          status?: string
          total_count?: number | null
          trigger?: string
        }
        Relationships: []
      }
      scb_workshops: {
        Row: {
          ad_blocked: boolean
          cfar_nr: number
          city: string | null
          company_name: string | null
          contacted_at: string | null
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          employees_class: string | null
          first_seen_at: string
          followup_sent_at: string | null
          invite_opened_at: string | null
          invite_token: string
          kommun: string | null
          lan: string | null
          name: string | null
          pe_org_nr: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          registered_at: string | null
          sni: string | null
          start_date: string | null
          status: string
          street: string | null
        }
        ComputedFields: never
        Insert: {
          ad_blocked?: boolean
          cfar_nr: number
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: string | null
          first_seen_at?: string
          followup_sent_at?: string | null
          invite_opened_at?: string | null
          invite_token?: string
          kommun?: string | null
          lan?: string | null
          name?: string | null
          pe_org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          registered_at?: string | null
          sni?: string | null
          start_date?: string | null
          status?: string
          street?: string | null
        }
        Update: {
          ad_blocked?: boolean
          cfar_nr?: number
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: string | null
          first_seen_at?: string
          followup_sent_at?: string | null
          invite_opened_at?: string | null
          invite_token?: string
          kommun?: string | null
          lan?: string | null
          name?: string | null
          pe_org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          registered_at?: string | null
          sni?: string | null
          start_date?: string | null
          status?: string
          street?: string | null
        }
        Relationships: []
      }
      scheduled_hook_tickets: {
        Row: {
          consumed_at: string | null
          expires_at: string
          path: string
          ticket: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          expires_at?: string
          path: string
          ticket?: string
        }
        Update: {
          consumed_at?: string | null
          expires_at?: string
          path?: string
          ticket?: string
        }
        Relationships: []
      }
      selfcheck_logs: {
        Row: {
          action: string | null
          id: string
          limit_max: number | null
          limit_min: number | null
          log_date: string
          note: string | null
          ok: boolean
          point_id: string
          project_id: string
          signed_at: string
          signed_by_employee: string | null
          signed_by_name: string
          signed_by_user: string | null
          value: number | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          id?: string
          limit_max?: number | null
          limit_min?: number | null
          log_date: string
          note?: string | null
          ok?: boolean
          point_id: string
          project_id: string
          signed_at?: string
          signed_by_employee?: string | null
          signed_by_name: string
          signed_by_user?: string | null
          value?: number | null
        }
        Update: {
          action?: string | null
          id?: string
          limit_max?: number | null
          limit_min?: number | null
          log_date?: string
          note?: string | null
          ok?: boolean
          point_id?: string
          project_id?: string
          signed_at?: string
          signed_by_employee?: string | null
          signed_by_name?: string
          signed_by_user?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "selfcheck_logs_point_id_project_id_fkey"
            columns: ["point_id", "project_id"]
            isOneToOne: false
            referencedRelation: "selfcheck_points"
            referencedColumns: ["id", "project_id"]
          },
          {
            foreignKeyName: "selfcheck_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      selfcheck_points: {
        Row: {
          archived_at: string | null
          created_at: string
          frequency: string
          help_key: string | null
          id: string
          kind: string
          max_temp: number | null
          min_temp: number | null
          name: string
          project_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          frequency?: string
          help_key?: string | null
          id?: string
          kind: string
          max_temp?: number | null
          min_temp?: number | null
          name: string
          project_id: string
          sort?: number
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          frequency?: string
          help_key?: string | null
          id?: string
          kind?: string
          max_temp?: number | null
          min_temp?: number | null
          name?: string
          project_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "selfcheck_points_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_swaps: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          from_employee_id: string
          id: string
          note: string | null
          open_by_manager: boolean
          project_id: string
          shift_id: string
          status: string
          target_employee_id: string | null
          to_employee_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          from_employee_id: string
          id?: string
          note?: string | null
          open_by_manager?: boolean
          project_id: string
          shift_id: string
          status?: string
          target_employee_id?: string | null
          to_employee_id?: string | null
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          from_employee_id?: string
          id?: string
          note?: string | null
          open_by_manager?: boolean
          project_id?: string
          shift_id?: string
          status?: string
          target_employee_id?: string | null
          to_employee_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shift_swaps_from_employee_id_fkey"
            columns: ["from_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_target_employee_id_fkey"
            columns: ["target_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_to_employee_id_fkey"
            columns: ["to_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          created_at: string
          department: string
          employee_id: string
          end_time: string
          id: string
          note: string | null
          project_id: string
          published: boolean
          selfcheck: boolean
          shift_date: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department?: string
          employee_id: string
          end_time: string
          id?: string
          note?: string | null
          project_id: string
          published?: boolean
          selfcheck?: boolean
          shift_date: string
          start_time: string
        }
        Update: {
          created_at?: string
          department?: string
          employee_id?: string
          end_time?: string
          id?: string
          note?: string | null
          project_id?: string
          published?: boolean
          selfcheck?: boolean
          shift_date?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      skv_shares: {
        Row: {
          created_at: string
          expires_at: string
          file_path: string
          id: string
          owner_id: string
          password_hash: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          file_path: string
          id?: string
          owner_id: string
          password_hash: string
          project_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          file_path?: string
          id?: string
          owner_id?: string
          password_hash?: string
          project_id?: string
        }
        Relationships: []
      }
      spiris_connections: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          refresh_token: string
          scopes: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          refresh_token: string
          scopes?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          refresh_token?: string
          scopes?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spiris_exports: {
        Row: {
          created_at: string
          id: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result: Json | null
          rows_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode: string
          period_end: string
          period_start: string
          project_id: string
          result?: Json | null
          rows_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          period_end?: string
          period_start?: string
          project_id?: string
          result?: Json | null
          rows_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spiris_exports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      spiris_oauth_states: {
        Row: {
          created_at: string
          project_id: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id?: string | null
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          project_id?: string | null
          state?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spiris_oauth_states_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tender_awards: {
        Row: {
          award_key: string
          buyer: string | null
          city: string | null
          contacted_at: string | null
          created_at: string
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          followup_sent_at: string | null
          id: string
          invite_opened_at: string | null
          invite_token: string
          name: string
          notice_url: string | null
          org_nr: string | null
          publication_number: string
          published_on: string | null
          registered_at: string | null
          status: string
          title: string
          value_sek: number | null
        }
        ComputedFields: never
        Insert: {
          award_key: string
          buyer?: string | null
          city?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          followup_sent_at?: string | null
          id?: string
          invite_opened_at?: string | null
          invite_token?: string
          name: string
          notice_url?: string | null
          org_nr?: string | null
          publication_number: string
          published_on?: string | null
          registered_at?: string | null
          status?: string
          title: string
          value_sek?: number | null
        }
        Update: {
          award_key?: string
          buyer?: string | null
          city?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          followup_sent_at?: string | null
          id?: string
          invite_opened_at?: string | null
          invite_token?: string
          name?: string
          notice_url?: string | null
          org_nr?: string | null
          publication_number?: string
          published_on?: string | null
          registered_at?: string | null
          status?: string
          title?: string
          value_sek?: number | null
        }
        Relationships: []
      }
      timesheet_approvals: {
        Row: {
          approved_at: string
          approved_by: string | null
          approved_hours: number
          employee_id: string
          id: string
          project_id: string
          scheduled_hours: number
          week_start: string
          worked_hours: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          approved_by?: string | null
          approved_hours?: number
          employee_id: string
          id?: string
          project_id: string
          scheduled_hours?: number
          week_start: string
          worked_hours?: number
        }
        Update: {
          approved_at?: string
          approved_by?: string | null
          approved_hours?: number
          employee_id?: string
          id?: string
          project_id?: string
          scheduled_hours?: number
          week_start?: string
          worked_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "timesheet_approvals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_leads: {
        Row: {
          cfar_nr: number | null
          city: string | null
          company_name: string | null
          contacted_at: string | null
          created_at: string
          dismissed_at: string | null
          email: string | null
          email_blocked: boolean
          employees_class: number | null
          enriched_at: string | null
          followup_sent_at: string | null
          id: string
          kommun: string | null
          lan: string | null
          name: string
          notes: string | null
          org_nr: string | null
          phone: string | null
          phone_blocked: boolean
          post_nr: string | null
          sni: string | null
          status: string
          street: string | null
        }
        ComputedFields: never
        Insert: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
        }
        Update: {
          cfar_nr?: number | null
          city?: string | null
          company_name?: string | null
          contacted_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          email?: string | null
          email_blocked?: boolean
          employees_class?: number | null
          enriched_at?: string | null
          followup_sent_at?: string | null
          id?: string
          kommun?: string | null
          lan?: string | null
          name?: string
          notes?: string | null
          org_nr?: string | null
          phone?: string | null
          phone_blocked?: boolean
          post_nr?: string | null
          sni?: string | null
          status?: string
          street?: string | null
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          project_id: string | null
          read_at: string | null
          site_brand: string | null
          title: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          project_id?: string | null
          read_at?: string | null
          site_brand?: string | null
          title: string
          url?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          project_id?: string | null
          read_at?: string | null
          site_brand?: string | null
          title?: string
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      worker_completion_reminders: {
        Row: {
          employee_id: string
          last_reminded_at: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          employee_id: string
          last_reminded_at?: string
          project_id: string
        }
        Update: {
          employee_id?: string
          last_reminded_at?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_completion_reminders_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_completion_reminders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_completion_requests: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          project_id: string
          proposed_identity: string
          proposed_name: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          project_id: string
          proposed_identity?: string
          proposed_name: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          project_id?: string
          proposed_identity?: string
          proposed_name?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_completion_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_completion_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      bookkeeping_archive_receipts: {
        Row: {
          addon_amount: number | null
          amount: number | null
          archive_year: number | null
          created_at: string | null
          currency: string | null
          fiscal_year: number | null
          id: string | null
          period_end: string | null
          period_start: string | null
          project_id: string | null
          project_name: string | null
          receipt_number: string | null
          stripe_hosted_invoice_url: string | null
          stripe_invoice_id: string | null
          stripe_pdf_url: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      craft_outreach_ab_results: {
        Row: {
          declined: number | null
          registered: number | null
          sent: number | null
          variant: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      accept_shift_swap: { Args: { _swap_id: string }; Returns: undefined }
      add_check_in: {
        Args: {
          _employee_id: string
          _project_id: string
          _reason: string
          _ts: string
          _type: string
        }
        Returns: {
          employee_id: string
          id: string
          lat: number | null
          lng: number | null
          location_accuracy: number | null
          project_id: string
          ts: string
          type: string
        }
        SetofOptions: {
          from: "*"
          to: "check_ins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_swedish_workdays: {
        Args: { _d: string; _n: number }
        Returns: string
      }
      app_switch_worksite: {
        Args: {
          _accuracy?: number
          _id: string
          _lat?: number
          _lng?: number
          _source_employee: string
          _source_in: string
          _source_project: string
          _target_employee: string
          _target_project: string
        }
        Returns: Json
      }
      bookkeeping_assert_open_year: { Args: { y: number }; Returns: undefined }
      bookkeeping_begin_archive: {
        Args: { report_data: Json; y: number }
        Returns: {
          archive_id: string
          archived_at: string | null
          created_at: string
          created_by: string
          fiscal_year: number
          manifest: NonNullable<Json>
          status: string
          storage_path: string
        }
        SetofOptions: {
          from: "*"
          to: "bookkeeping_year_archives"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      bookkeeping_cancel_archive: {
        Args: { aid: string; y: number }
        Returns: undefined
      }
      bookkeeping_finish_archive: {
        Args: { aid: string; file_manifest: Json; y: number }
        Returns: undefined
      }
      cancel_shift_swap: { Args: { _swap_id: string }; Returns: undefined }
      claim_outreach_batch: {
        Args: {
          _group?: string
          _limit: number
          _mail_type: string
          _now: string
        }
        Returns: {
          attempts: number
          claimed_at: string | null
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          lead_id: string
          lead_name: string
          mail_type: string
          mail_variant: string | null
          scheduled_at: string
          send_date: string
          sent_at: string | null
          source: string
          status: string
          subject: string | null
          to_email: string
        }[]
        SetofOptions: {
          from: "*"
          to: "outreach_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_project_invites: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      close_open_shift: { Args: { _swap_id: string }; Returns: undefined }
      confirm_attendance_review: {
        Args: {
          _expected_events: Json
          _fingerprint: string
          _project_id: string
          _reason: string
        }
        Returns: undefined
      }
      construction_addon_state: { Args: { _project: string }; Returns: string }
      consume_scheduled_hook_ticket: {
        Args: { _path: string; _ticket: string }
        Returns: boolean
      }
      craft_org_digits: { Args: { _org: string }; Returns: string }
      decide_shift_swap: {
        Args: { _approve: boolean; _swap_id: string }
        Returns: undefined
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      dispatch_project_start_day_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      dispatch_project_start_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      dispatch_scheduled_hook: { Args: { _path: string }; Returns: number }
      edit_check_in: {
        Args: {
          _check_in_id: string
          _new_ts: string
          _new_type: string
          _reason: string
        }
        Returns: {
          employee_id: string
          id: string
          lat: number | null
          lng: number | null
          location_accuracy: number | null
          project_id: string
          ts: string
          type: string
        }
        SetofOptions: {
          from: "*"
          to: "check_ins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      edit_check_in_checked: {
        Args: {
          _check_in_id: string
          _expected_audit_id: string
          _expected_ts: string
          _expected_type: string
          _new_ts: string
          _new_type: string
          _reason: string
        }
        Returns: {
          employee_id: string
          id: string
          lat: number | null
          lng: number | null
          location_accuracy: number | null
          project_id: string
          ts: string
          type: string
        }
        SetofOptions: {
          from: "*"
          to: "check_ins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ek_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          approved_changes: number
          approved_jobs: number
          cancel_at_period_end: boolean
          changes: number
          created_at: string
          current_period_end: string
          email: string
          firm_name: string
          jobs: number
          last_activity: string
          sent_jobs: number
          stripe_env: string
          subscription_status: string
          trial_ends_at: string
          user_id: string
        }[]
      }
      ek_claim_referral: { Args: { code: string }; Returns: boolean }
      ek_ensure_account: {
        Args: Record<PropertyKey, never>
        Returns: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          default_hourly_rate: number | null
          default_payment_days: number | null
          firm_address: string
          firm_contact: string
          firm_email: string
          firm_logo_data: string
          firm_name: string
          firm_org_nr: string
          firm_phone: string
          firm_vat_nr: string
          saved_extra_terms: string
          saved_insurance: string
          saved_warranty: string
          stripe_customer_id: string | null
          stripe_env: string | null
          stripe_subscription_id: string | null
          subscription_status: string
          trial_ends_at: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "ek_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ek_extend_referral_trial: {
        Args: { lease: string; ref_id: string; uid: string }
        Returns: boolean
      }
      ek_has_access: { Args: { _uid: string }; Returns: boolean }
      ek_lock_referral_rewards: {
        Args: { lease: string; uid: string }
        Returns: boolean
      }
      ek_public_approve: {
        Args: { _early_start?: boolean; _token: string }
        Returns: Json
      }
      ek_public_rot: {
        Args: {
          _apartment: string
          _brf_org_nr: string
          _housing: string
          _pnr1: string
          _pnr2: string
          _property: string
          _share1: number
          _token: string
        }
        Returns: boolean
      }
      ek_public_view: { Args: { _token: string }; Returns: Json }
      ek_referral_code: { Args: Record<PropertyKey, never>; Returns: string }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      employee_user_id: { Args: { _employee: string }; Returns: string }
      enqueue_email: {
        Args: { delay_seconds?: number; payload: Json; queue_name: string }
        Returns: number
      }
      enqueue_project_start_reminder: {
        Args: { p_payload: Json; p_ticket: string }
        Returns: boolean
      }
      get_my_colleagues: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          project_id: string
        }[]
      }
      get_my_shifts: {
        Args: { _from: string; _to: string }
        Returns: {
          department: string
          employee_id: string
          employee_name: string
          end_time: string
          id: string
          is_mine: boolean
          note: string
          project_id: string
          project_name: string
          shift_date: string
          start_time: string
          swap_from: string
          swap_id: string
          swap_note: string
          swap_open: boolean
          swap_status: string
          swap_target: string
          swap_to: string
        }[]
      }
      get_project_by_token: {
        Args: { _token: string }
        Returns: {
          active: boolean
          address: string
          id: string
          name: string
          qr_token: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_project_attendance_admin: {
        Args: { _project: string; _user: string }
        Returns: boolean
      }
      is_project_member: {
        Args: { _project: string; _user: string }
        Returns: boolean
      }
      is_project_owner: {
        Args: { _project: string; _user: string }
        Returns: boolean
      }
      is_project_viewer: {
        Args: { _project: string; _user: string }
        Returns: boolean
      }
      is_reserved_test_email: { Args: { _email: string }; Returns: boolean }
      issue_control_access_pin: {
        Args: { _actor: string; _hash: string; _request: string }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_employee_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      notify_project_admins: {
        Args: {
          _body: string
          _except?: string
          _kind: string
          _project: string
          _title: string
          _url: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _body: string
          _kind: string
          _merged_body?: string
          _merged_title?: string
          _project: string
          _title: string
          _url: string
          _user: string
        }
        Returns: undefined
      }
      offer_shift_swap: {
        Args: { _note: string; _shift_id: string; _target: string }
        Returns: string
      }
      open_shift_for_cover: {
        Args: { _note: string; _shift_id: string }
        Returns: string
      }
      outreach_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      permit_invite_open: {
        Args: { _token: string }
        Returns: {
          email: string
          fastighet: string
          kommun: string
          org_nr: string
          owner_name: string
        }[]
      }
      permit_invite_registered: { Args: { _token: string }; Returns: boolean }
      plan_outreach_followup: {
        Args: {
          _created_by?: string
          _eligible_at: string
          _lead_id: string
          _lead_name: string
          _source: string
          _to_email: string
        }
        Returns: string
      }
      plan_outreach_rows: { Args: { _rows: Json }; Returns: number }
      project_start_reminder_ticket: {
        Args: { p_ticket: string }
        Returns: string
      }
      project_start_reminder_ticket_kind: {
        Args: { p_ticket: string }
        Returns: string
      }
      public_org_nr: { Args: { _nr: string }; Returns: string }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      redeem_control_access_pin: {
        Args: { _pin_hash: string; _request: string; _viewer_hash: string }
        Returns: boolean
      }
      review_worker_completion: {
        Args: { _approve: boolean; _request: string }
        Returns: undefined
      }
      scb_contacts_running: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      scb_contacts_set: { Args: { _on: boolean }; Returns: boolean }
      scb_contacts_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      scb_invite_open: {
        Args: { _token: string }
        Returns: {
          city: string
          company_name: string
          email: string
          name: string
          pe_org_nr: string
          post_nr: string
          street: string
        }[]
      }
      scb_invite_registered: { Args: { _token: string }; Returns: boolean }
      scb_invite_step: {
        Args: { _step: string; _token: string }
        Returns: undefined
      }
      scheduled_email_queue_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          queued: number
          send_day: string
        }[]
      }
      swedish_red_day: { Args: { _d: string }; Returns: boolean }
      tender_invite_open: {
        Args: { _token: string }
        Returns: {
          buyer: string
          city: string
          email: string
          name: string
          org_nr: string
          title: string
        }[]
      }
      tender_invite_registered: { Args: { _token: string }; Returns: boolean }
      user_has_project_membership: {
        Args: { _project: string; _user: string }
        Returns: boolean
      }
      workshop_invite_open: {
        Args: { _token: string }
        Returns: {
          city: string
          company_name: string
          email: string
          name: string
          pe_org_nr: string
          post_nr: string
          street: string
        }[]
      }
      workshop_invite_registered: { Args: { _token: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
