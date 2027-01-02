export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RegionMode = "us_uk" | "india_corporate" | "india_campus" | "eu";
export type SourceKind =
  | "github"
  | "linkedin_pdf"
  | "credential"
  | "achievement"
  | "manual";
export type VerificationStatus = "unverified" | "self_attested" | "verified";
export type GenerationStatus =
  | "queued"
  | "running"
  | "needs_retry"
  | "complete"
  | "failed";
export type ApiKeyProvider = "gemini" | "openai" | "anthropic";
export type ApiKeyStatus = "active" | "invalid" | "revoked";
export type ApplicationStatus =
  | "saved"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "ghosted";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          headline: string | null;
          region_mode: RegionMode | null;
          locale: string;
          onboarded_at: string | null;
          last_visited_at: string;
          email_unsubscribed: boolean;
          unsubscribe_token: string | null;
          referral_code: string | null;
          trial_started_at: string | null;
          trial_ends_at: string | null;
          cache_opted_in: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          headline?: string | null;
          region_mode?: RegionMode | null;
          locale?: string;
          onboarded_at?: string | null;
          last_visited_at?: string;
          email_unsubscribed?: boolean;
          unsubscribe_token?: string | null;
          referral_code?: string | null;
          trial_started_at?: string | null;
          trial_ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          headline?: string | null;
          region_mode?: RegionMode | null;
          locale?: string;
          onboarded_at?: string | null;
          last_visited_at?: string;
          email_unsubscribed?: boolean;
          unsubscribe_token?: string | null;
          referral_code?: string | null;
          trial_started_at?: string | null;
          trial_ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      master_profiles: {
        Row: {
          user_id: string;
          data: Json;
          version: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          data?: Json;
          version?: number;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          data?: Json;
          version?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "master_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sources: {
        Row: {
          id: string;
          user_id: string;
          kind: SourceKind;
          label: string | null;
          payload: Json | null;
          verified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: SourceKind;
          label?: string | null;
          payload?: Json | null;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: SourceKind;
          label?: string | null;
          payload?: Json | null;
          verified_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sources_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      credentials: {
        Row: {
          id: string;
          user_id: string;
          source_id: string | null;
          name: string;
          issuer: string | null;
          issued_on: string | null;
          expires_on: string | null;
          credential_url: string | null;
          verification_status: VerificationStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_id?: string | null;
          name: string;
          issuer?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          credential_url?: string | null;
          verification_status?: VerificationStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          source_id?: string | null;
          name?: string;
          issuer?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          credential_url?: string | null;
          verification_status?: VerificationStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credentials_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credentials_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      achievements: {
        Row: {
          id: string;
          user_id: string;
          occurred_on: string | null;
          raw_text: string;
          tags: string[] | null;
          evidence_source_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          occurred_on?: string | null;
          raw_text: string;
          tags?: string[] | null;
          evidence_source_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          occurred_on?: string | null;
          raw_text?: string;
          tags?: string[] | null;
          evidence_source_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "achievements_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "achievements_evidence_source_id_fkey";
            columns: ["evidence_source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          company: string | null;
          jd_text: string;
          locale: string | null;
          parsed: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string | null;
          company?: string | null;
          jd_text: string;
          locale?: string | null;
          parsed?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string | null;
          company?: string | null;
          jd_text?: string;
          locale?: string | null;
          parsed?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      generations: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          template_id: string | null;
          status: GenerationStatus;
          score: number | null;
          draft: Json | null;
          provenance: Json | null;
          model: string | null;
          token_usage: Json | null;
          export_permission: boolean;
          cost_usd_estimate: number;
          starred: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          template_id?: string | null;
          status: GenerationStatus;
          score?: number | null;
          draft?: Json | null;
          provenance?: Json | null;
          model?: string | null;
          token_usage?: Json | null;
          export_permission?: boolean;
          cost_usd_estimate?: number;
          starred?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          template_id?: string | null;
          status?: GenerationStatus;
          score?: number | null;
          draft?: Json | null;
          provenance?: Json | null;
          model?: string | null;
          token_usage?: Json | null;
          export_permission?: boolean;
          cost_usd_estimate?: number;
          starred?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "generations_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      api_keys: {
        Row: {
          id: string;
          user_id: string;
          provider: ApiKeyProvider;
          encrypted_key: string;
          key_last4: string | null;
          status: ApiKeyStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: ApiKeyProvider;
          encrypted_key: string;
          key_last4?: string | null;
          status?: ApiKeyStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: ApiKeyProvider;
          encrypted_key?: string;
          key_last4?: string | null;
          status?: ApiKeyStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "api_keys_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      analytics_events: {
        Row: {
          id: number;
          template_id: string | null;
          role_family: string | null;
          region_mode: string | null;
          score_bucket: string | null;
          retry_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          template_id?: string | null;
          role_family?: string | null;
          region_mode?: string | null;
          score_bucket?: string | null;
          retry_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          template_id?: string | null;
          role_family?: string | null;
          region_mode?: string | null;
          score_bucket?: string | null;
          retry_reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      github_tokens: {
        Row: {
          user_id: string;
          encrypted_token: string;
          scopes: string | null;
          github_login: string | null;
          github_node_id: string | null;
          fetched_at: string | null;
          cache_expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          encrypted_token: string;
          scopes?: string | null;
          github_login?: string | null;
          github_node_id?: string | null;
          fetched_at?: string | null;
          cache_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          encrypted_token?: string;
          scopes?: string | null;
          github_login?: string | null;
          github_node_id?: string | null;
          fetched_at?: string | null;
          cache_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      linkedin_uploads: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          parse_state: string;
          parsed_json: Json | null;
          confidence: number | null;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          storage_path: string;
          parse_state: string;
          parsed_json?: Json | null;
          confidence?: number | null;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          storage_path?: string;
          parse_state?: string;
          parsed_json?: Json | null;
          confidence?: number | null;
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "linkedin_uploads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      resume_picks: {
        Row: {
          id: string;
          user_id: string;
          credential_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          credential_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          credential_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resume_picks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resume_picks_credential_id_fkey";
            columns: ["credential_id"];
            isOneToOne: false;
            referencedRelation: "credentials";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: {
          id: string;
          user_id: string;
          job_id: string | null;
          generation_id: string | null;
          company: string;
          role: string;
          status: ApplicationStatus;
          applied_on: string | null;
          next_action_on: string | null;
          notes: string | null;
          debrief_notes: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id?: string | null;
          generation_id?: string | null;
          company: string;
          role: string;
          status?: ApplicationStatus;
          applied_on?: string | null;
          next_action_on?: string | null;
          notes?: string | null;
          debrief_notes?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string | null;
          generation_id?: string | null;
          company?: string;
          role?: string;
          status?: ApplicationStatus;
          applied_on?: string | null;
          next_action_on?: string | null;
          notes?: string | null;
          debrief_notes?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cover_letters: {
        Row: {
          id: string;
          user_id: string;
          generation_id: string;
          company: string;
          role: string;
          draft: Json;
          unresolved_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          generation_id: string;
          company: string;
          role: string;
          draft: Json;
          unresolved_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          generation_id?: string;
          company?: string;
          role?: string;
          draft?: Json;
          unresolved_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      skill_evidence: {
        Row: {
          id: string;
          user_id: string;
          skill_key: string;
          skill_label: string;
          evidence_source_id: string | null;
          evidence_kind: "repo" | "credential" | "achievement" | "manual";
          strength: number;
          verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          skill_key: string;
          skill_label: string;
          evidence_source_id?: string | null;
          evidence_kind: "repo" | "credential" | "achievement" | "manual";
          strength: number;
          verified?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          skill_key?: string;
          skill_label?: string;
          evidence_source_id?: string | null;
          evidence_kind?: "repo" | "credential" | "achievement" | "manual";
          strength?: number;
          verified?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      evidence_signals: {
        Row: {
          id: string;
          user_id: string;
          role_family: string;
          bullet_id: string;
          bullet_text: string;
          weight: number;
          resonated_count: number;
          fell_flat_count: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role_family: string;
          bullet_id: string;
          bullet_text: string;
          weight?: number;
          resonated_count?: number;
          fell_flat_count?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role_family?: string;
          bullet_id?: string;
          bullet_text?: string;
          weight?: number;
          resonated_count?: number;
          fell_flat_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      interview_practice_notes: {
        Row: {
          id: string;
          user_id: string;
          generation_id: string;
          question_id: string;
          notes: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          generation_id: string;
          question_id: string;
          notes?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          generation_id?: string;
          question_id?: string;
          notes?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          plan: "free" | "campus" | "pro";
          seat_limit: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          plan?: "free" | "campus" | "pro";
          seat_limit?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          plan?: "free" | "campus" | "pro";
          seat_limit?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      org_members: {
        Row: {
          id: string;
          org_id: string;
          user_id: string | null;
          email: string;
          display_name: string;
          role: "owner" | "coach" | "member";
          target_role_family: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id?: string | null;
          email: string;
          display_name: string;
          role?: "owner" | "coach" | "member";
          target_role_family?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string | null;
          email?: string;
          display_name?: string;
          role?: "owner" | "coach" | "member";
          target_role_family?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      review_comments: {
        Row: {
          id: string;
          org_id: string;
          generation_id: string;
          author_user_id: string;
          member_user_id: string;
          comment: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          generation_id: string;
          author_user_id: string;
          member_user_id: string;
          comment: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          generation_id?: string;
          author_user_id?: string;
          member_user_id?: string;
          comment?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      watchlist: {
        Row: {
          id: string;
          user_id: string;
          company_name: string;
          careers_url: string;
          notes: string | null;
          last_checked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company_name: string;
          careers_url: string;
          notes?: string | null;
          last_checked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          company_name?: string;
          careers_url?: string;
          notes?: string | null;
          last_checked_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      watchlist_events: {
        Row: {
          id: string;
          watchlist_id: string;
          kind: "funding" | "hiring_post" | "leadership_change" | "layoffs" | "other";
          source_url: string;
          summary: string;
          occurred_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          watchlist_id: string;
          kind: "funding" | "hiring_post" | "leadership_change" | "layoffs" | "other";
          source_url: string;
          summary: string;
          occurred_on?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          watchlist_id?: string;
          kind?: "funding" | "hiring_post" | "leadership_change" | "layoffs" | "other";
          source_url?: string;
          summary?: string;
          occurred_on?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      custom_domains: {
        Row: {
          id: string;
          user_id: string;
          domain: string;
          slug: string;
          verified: boolean;
          verification_token: string;
          verified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          domain: string;
          slug: string;
          verified?: boolean;
          verification_token: string;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          domain?: string;
          slug?: string;
          verified?: boolean;
          verification_token?: string;
          verified_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      api_tokens: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          token_hash: string;
          token_prefix: string;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          token_hash: string;
          token_prefix: string;
          revoked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          token_hash?: string;
          token_prefix?: string;
          revoked_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      webhook_endpoints: {
        Row: {
          id: string;
          user_id: string;
          url: string;
          secret_hash: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          url: string;
          secret_hash: string;
          active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          url?: string;
          secret_hash?: string;
          active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          plan: "free" | "pro" | "team";
          status: "active" | "past_due" | "canceled" | "trialing";
          seats: number;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan?: "free" | "pro" | "team";
          status?: "active" | "past_due" | "canceled" | "trialing";
          seats?: number;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan?: "free" | "pro" | "team";
          status?: "active" | "past_due" | "canceled" | "trialing";
          seats?: number;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsar_requests: {
        Row: {
          id: string;
          user_id: string;
          kind: "export" | "delete";
          status: "pending" | "confirmed" | "completed";
          confirm_token: string | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: "export" | "delete";
          status?: "pending" | "confirmed" | "completed";
          confirm_token?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: "export" | "delete";
          status?: "pending" | "confirmed" | "completed";
          confirm_token?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      funnel_events: {
        Row: {
          id: number;
          user_id: string;
          step: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          step: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          step?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      feedback: {
        Row: {
          id: string;
          user_id: string | null;
          route: string;
          last_action: string | null;
          message: string;
          category: string | null;
          count_toward_m11: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          route: string;
          last_action?: string | null;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          route?: string;
          last_action?: string | null;
          message?: string;
          category?: string | null;
          count_toward_m11?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: {
          key: string;
          enabled: boolean;
          rollout_pct: number;
          user_allowlist: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          enabled?: boolean;
          rollout_pct?: number;
          user_allowlist?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          key?: string;
          enabled?: boolean;
          rollout_pct?: number;
          user_allowlist?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      experiment_assignments: {
        Row: {
          id: string;
          user_id: string;
          experiment_key: string;
          variant: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          experiment_key: string;
          variant: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          experiment_key?: string;
          variant?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      reengagement_log: {
        Row: {
          id: string;
          user_id: string;
          stage: "day3" | "day7" | "day14" | "day30";
          sent_at: string;
          stopped_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          stage: "day3" | "day7" | "day14" | "day30";
          sent_at?: string;
          stopped_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          stage?: "day3" | "day7" | "day14" | "day30";
          sent_at?: string;
          stopped_at?: string | null;
        };
        Relationships: [];
      };
      referrals: {
        Row: {
          id: string;
          referrer_user_id: string;
          referred_user_id: string;
          activated_at: string | null;
          reward_granted: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          referrer_user_id: string;
          referred_user_id: string;
          activated_at?: string | null;
          reward_granted?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          referrer_user_id?: string;
          referred_user_id?: string;
          activated_at?: string | null;
          reward_granted?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      paywall_objections: {
        Row: {
          id: string;
          user_id: string;
          moment: string;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          moment: string;
          reason: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          moment?: string;
          reason?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      session_notes: {
        Row: {
          id: string;
          user_id: string | null;
          observer_email: string;
          route: string;
          friction_point: string;
          verbatim_quote: string;
          severity: "blocker" | "friction" | "nit";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          observer_email: string;
          route: string;
          friction_point: string;
          verbatim_quote: string;
          severity: "blocker" | "friction" | "nit";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          observer_email?: string;
          route?: string;
          friction_point?: string;
          verbatim_quote?: string;
          severity?: "blocker" | "friction" | "nit";
          created_at?: string;
        };
        Relationships: [];
      };
      support_threads: {
        Row: {
          id: string;
          user_id: string | null;
          subject: string;
          category: "onboarding" | "output_quality" | "bug" | "feature_request" | "billing" | "other";
          status: "open" | "answered" | "closed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          subject: string;
          category?: "onboarding" | "output_quality" | "bug" | "feature_request" | "billing" | "other";
          status?: "open" | "answered" | "closed";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          subject?: string;
          category?: "onboarding" | "output_quality" | "bug" | "feature_request" | "billing" | "other";
          status?: "open" | "answered" | "closed";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      support_messages: {
        Row: {
          id: number;
          thread_id: string;
          direction: "inbound" | "outbound";
          body: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          thread_id: string;
          direction: "inbound" | "outbound";
          body: string;
          created_at?: string;
        };
        Update: {
          id?: number;
          thread_id?: string;
          direction?: "inbound" | "outbound";
          body?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      llm_cache: {
        Row: {
          key: string;
          provider: string;
          model: string;
          prompt_hash: string;
          response: Json;
          tokens_in: number;
          tokens_out: number;
          hit_count: number;
          created_at: string;
        };
        Insert: {
          key: string;
          provider: string;
          model: string;
          prompt_hash: string;
          response: Json;
          tokens_in?: number;
          tokens_out?: number;
          hit_count?: number;
          created_at?: string;
        };
        Update: {
          key?: string;
          provider?: string;
          model?: string;
          prompt_hash?: string;
          response?: Json;
          tokens_in?: number;
          tokens_out?: number;
          hit_count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
