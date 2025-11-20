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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      approvals: {
        Row: {
          candidate_people_ids: string[] | null
          created_at: string
          id: string
          linked_person_id: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          candidate_people_ids?: string[] | null
          created_at?: string
          id?: string
          linked_person_id?: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          candidate_people_ids?: string[] | null
          created_at?: string
          id?: string
          linked_person_id?: string | null
          match_type?: Database["public"]["Enums"]["match_type"]
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_linked_person_id_fkey"
            columns: ["linked_person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string | null
          actor_name: string | null
          created_at: string
          diff: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          performed_at: string
          search_vector: unknown | null
          session_id: string | null
          summary: string | null
          user_agent: string | null
        }
        Insert: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          diff?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          performed_at?: string
          search_vector?: unknown | null
          session_id?: string | null
          summary?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: Database["public"]["Enums"]["audit_action"]
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          diff?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          performed_at?: string
          search_vector?: unknown | null
          session_id?: string | null
          summary?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      audit_logs_archive: {
        Row: Database["public"]["Tables"]["audit_logs"]["Row"]
        Insert: Database["public"]["Tables"]["audit_logs"]["Insert"]
        Update: Database["public"]["Tables"]["audit_logs"]["Update"]
        Relationships: []
      }
      audit_log_policies: {
        Row: {
          archive_enabled: boolean
          archive_table: string
          id: number
          last_run_at: string | null
          retention_days: number
          updated_at: string
        }
        Insert: {
          archive_enabled?: boolean
          archive_table?: string
          id?: number
          last_run_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Update: {
          archive_enabled?: boolean
          archive_table?: string
          id?: number
          last_run_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          business_registration_number: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          business_registration_number?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          business_registration_number?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      company_contacts: {
        Row: {
          company_id: string
          created_at: string
          email: string | null
          id: string
          is_primary: boolean
          name: string
          notes: string | null
          phone: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          email?: string | null
          id?: string
          is_primary?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string | null
          id?: string
          is_primary?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          actual_end_date: string | null
          amount: number
          category: string | null
          company_id: string
          contract_type: Database["public"]["Enums"]["contract_kind"]
          created_at: string
          deposit_date: string | null
          dev_modes: string[]
          expected_end_date: string | null
          id: string
          notes: string | null
          pm_owner_id: string | null
          project_id: string | null
          project_name: string
          project_types: string[]
          sales_owner_id: string
          start_date: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          actual_end_date?: string | null
          amount: number
          category?: string | null
          company_id: string
          contract_type: Database["public"]["Enums"]["contract_kind"]
          created_at?: string
          deposit_date?: string | null
          dev_modes?: string[]
          expected_end_date?: string | null
          id?: string
          notes?: string | null
          pm_owner_id?: string | null
          project_id?: string | null
          project_name: string
          project_types?: string[]
          sales_owner_id: string
          start_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          actual_end_date?: string | null
          amount?: number
          category?: string | null
          company_id?: string
          contract_type?: Database["public"]["Enums"]["contract_kind"]
          created_at?: string
          deposit_date?: string | null
          dev_modes?: string[]
          expected_end_date?: string | null
          id?: string
          notes?: string | null
          pm_owner_id?: string | null
          project_id?: string | null
          project_name?: string
          project_types?: string[]
          sales_owner_id?: string
          start_date?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_pm_owner_id_fkey"
            columns: ["pm_owner_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_sales_owner_id_fkey"
            columns: ["sales_owner_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          amount: number
          contract_id: string
          created_at: string
          due_date: string
          id: string
          kind: Database["public"]["Enums"]["milestone_kind"]
          memo: string | null
          paid: boolean
          paid_date: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          contract_id: string
          created_at?: string
          due_date: string
          id?: string
          kind: Database["public"]["Enums"]["milestone_kind"]
          memo?: string | null
          paid?: boolean
          paid_date?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          contract_id?: string
          created_at?: string
          due_date?: string
          id?: string
          kind?: Database["public"]["Enums"]["milestone_kind"]
          memo?: string | null
          paid?: boolean
          paid_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          active: boolean
          annual_salary: number | null
          contract_type: Database["public"]["Enums"]["contract_type"]
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          role: Database["public"]["Enums"]["person_role"]
          secondary_email: string | null
          skill_stacks: string[]
          updated_at: string
        }
        Insert: {
          active?: boolean
          annual_salary?: number | null
          contract_type: Database["public"]["Enums"]["contract_type"]
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          role: Database["public"]["Enums"]["person_role"]
          secondary_email?: string | null
          skill_stacks?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          annual_salary?: number | null
          contract_type?: Database["public"]["Enums"]["contract_type"]
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["person_role"]
          secondary_email?: string | null
          skill_stacks?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      person_permissions: {
        Row: {
          client_menu_access: boolean
          created_at: string
          manager_dashboard_access: boolean
          person_id: string
          personal_work_access: boolean
          project_cost_access: boolean
          project_menu_access: boolean
          settings_menu_access: boolean
          updated_at: string
          workforce_menu_access: boolean
        }
        Insert: {
          client_menu_access?: boolean
          created_at?: string
          manager_dashboard_access?: boolean
          person_id: string
          personal_work_access?: boolean
          project_cost_access?: boolean
          project_menu_access?: boolean
          settings_menu_access?: boolean
          updated_at?: string
          workforce_menu_access?: boolean
        }
        Update: {
          client_menu_access?: boolean
          created_at?: string
          manager_dashboard_access?: boolean
          person_id?: string
          personal_work_access?: boolean
          project_cost_access?: boolean
          project_menu_access?: boolean
          settings_menu_access?: boolean
          updated_at?: string
          workforce_menu_access?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "person_permissions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          contract_ids: string[] | null
          created_at: string
          id: string
          name: string
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
        }
        Insert: {
          contract_ids?: string[] | null
          created_at?: string
          id?: string
          name: string
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Update: {
          contract_ids?: string[] | null
          created_at?: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          created_at: string
          dev_modes: string[]
          id: string
          project_types: string[]
          resource_filter_preferences: Json | null
          tags: string[] | null
          updated_at: string
          work_days_by_month: Json
          work_hours_per_day: number
        }
        Insert: {
          created_at?: string
          dev_modes?: string[]
          id?: string
          project_types?: string[]
          resource_filter_preferences?: Json | null
          tags?: string[] | null
          updated_at?: string
          work_days_by_month?: Json
          work_hours_per_day?: number
        }
        Update: {
          created_at?: string
          dev_modes?: string[]
          id?: string
          project_types?: string[]
          resource_filter_preferences?: Json | null
          tags?: string[] | null
          updated_at?: string
          work_days_by_month?: Json
          work_hours_per_day?: number
        }
        Relationships: []
      }
      work_items: {
        Row: {
          assignee_id: string
          created_at: string
          end_date: string | null
          actual_cost: number
          actual_hours: number
          estimated_cost: number
          estimated_work_amount: number
          estimated_work_hours: number
          id: string
          memo: string | null
          project_id: string
          role: Database["public"]["Enums"]["work_role"]
          start_date: string | null
          status: Database["public"]["Enums"]["work_item_status"]
          title: string
          updated_at: string
          workload_pct: number
        }
        Insert: {
          assignee_id: string
          created_at?: string
          end_date?: string | null
          actual_cost?: number
          actual_hours?: number
          estimated_cost?: number
          estimated_work_amount?: number
          estimated_work_hours?: number
          id?: string
          memo?: string | null
          project_id: string
          role: Database["public"]["Enums"]["work_role"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["work_item_status"]
          title: string
          updated_at?: string
          workload_pct?: number
        }
        Update: {
          assignee_id?: string
          created_at?: string
          end_date?: string | null
          actual_cost?: number
          actual_hours?: number
          estimated_cost?: number
          estimated_work_amount?: number
          estimated_work_hours?: number
          id?: string
          memo?: string | null
          project_id?: string
          role?: Database["public"]["Enums"]["work_role"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["work_item_status"]
          title?: string
          updated_at?: string
          workload_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "work_items_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      work_item_templates: {
        Row: {
          created_at: string
          id: string
          items: Json
          name: string
          project_types: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          items?: Json
          name: string
          project_types?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: Json
          name?: string
          project_types?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          actual_hours: number
          assignee_id: string
          created_at: string
          date: string
          expected_hours: number
          id: string
          is_modified: boolean
          notes: string | null
          project_id: string
          status: string | null
          updated_at: string
          work_item_id: string | null
        }
        Insert: {
          actual_hours?: number
          assignee_id: string
          created_at?: string
          date: string
          expected_hours?: number
          id?: string
          is_modified?: boolean
          notes?: string | null
          project_id: string
          status?: string | null
          updated_at?: string
          work_item_id?: string | null
        }
        Update: {
          actual_hours?: number
          assignee_id?: string
          created_at?: string
          date?: string
          expected_hours?: number
          id?: string
          is_modified?: boolean
          notes?: string | null
          project_id?: string
          status?: string | null
          updated_at?: string
          work_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_work_item_id_fkey"
            columns: ["work_item_id"]
            isOneToOne: false
            referencedRelation: "work_items"
            referencedColumns: ["id"]
          },
        ]
      }
      wrappers_fdw_stats: {
        Row: {
          bytes_in: number | null
          bytes_out: number | null
          create_times: number | null
          created_at: string
          fdw_name: string
          metadata: Json | null
          rows_in: number | null
          rows_out: number | null
          updated_at: string
        }
        Insert: {
          bytes_in?: number | null
          bytes_out?: number | null
          create_times?: number | null
          created_at?: string
          fdw_name: string
          metadata?: Json | null
          rows_in?: number | null
          rows_out?: number | null
          updated_at?: string
        }
        Update: {
          bytes_in?: number | null
          bytes_out?: number | null
          create_times?: number | null
          created_at?: string
          fdw_name?: string
          metadata?: Json | null
          rows_in?: number | null
          rows_out?: number | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      airtable_fdw_handler: { Args: never; Returns: unknown }
      airtable_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      airtable_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      auth0_fdw_handler: { Args: never; Returns: unknown }
      auth0_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      auth0_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      big_query_fdw_handler: { Args: never; Returns: unknown }
      big_query_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      big_query_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      click_house_fdw_handler: { Args: never; Returns: unknown }
      click_house_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      click_house_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      cognito_fdw_handler: { Args: never; Returns: unknown }
      cognito_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      cognito_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      delete_all_contracts: { Args: never; Returns: undefined }
      firebase_fdw_handler: { Args: never; Returns: unknown }
      firebase_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      firebase_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      hello_world_fdw_handler: { Args: never; Returns: unknown }
      hello_world_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      hello_world_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      logflare_fdw_handler: { Args: never; Returns: unknown }
      logflare_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      logflare_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      mssql_fdw_handler: { Args: never; Returns: unknown }
      mssql_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      mssql_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      redis_fdw_handler: { Args: never; Returns: unknown }
      redis_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      redis_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      s3_fdw_handler: { Args: never; Returns: unknown }
      s3_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      s3_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      stripe_fdw_handler: { Args: never; Returns: unknown }
      stripe_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      stripe_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      wasm_fdw_handler: { Args: never; Returns: unknown }
      wasm_fdw_meta: {
        Args: never
        Returns: {
          author: string
          name: string
          version: string
          website: string
        }[]
      }
      wasm_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
    }
    Enums: {
      approval_status: "pending" | "approved" | "rejected"
      audit_action: "CREATE" | "UPDATE" | "DELETE"
      audit_entity:
        | "Company"
        | "Person"
        | "Contract"
        | "Project"
        | "WorkItem"
        | "Milestone"
        | "Setting"
      contract_kind: "구독제" | "턴키" | "유지보수" | "POC"
      contract_type: "정규직" | "계약직" | "프리랜서"
      match_type: "exact_primary" | "exact_secondary" | "partial" | "no_match"
      milestone_kind: "선금" | "중도금" | "잔금"
      person_role: "PM" | "Designer" | "Dev" | "No-code" | "QA" | "Sales"
      project_status: "계획" | "진행" | "완료" | "보류"
      work_item_status: "예정됨" | "진행중" | "완료됨" | "지연됨"
      work_role: "PM" | "Designer" | "Dev" | "No-code" | "QA"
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
      approval_status: ["pending", "approved", "rejected"],
      audit_action: ["CREATE", "UPDATE", "DELETE"],
      audit_entity: [
        "Company",
        "Person",
        "Contract",
        "Project",
        "WorkItem",
        "Milestone",
        "Setting",
      ],
      contract_kind: ["구독제", "턴키", "유지보수", "POC"],
      contract_type: ["정규직", "계약직", "프리랜서"],
      match_type: ["exact_primary", "exact_secondary", "partial", "no_match"],
      milestone_kind: ["선금", "중도금", "잔금"],
      person_role: ["PM", "Designer", "Dev", "No-code", "QA", "Sales"],
      project_status: ["계획", "진행", "완료", "보류"],
      work_role: ["PM", "Designer", "Dev", "No-code", "QA"],
    },
  },
} as const
