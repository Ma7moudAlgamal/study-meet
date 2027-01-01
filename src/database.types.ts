
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "app_settings": {
                  Row: {
                    "appeal_cooldown_days_default": number,"chat_grace_period_days": number,"id": number,"n_host_cap": number,"n_session_booking_window_months": number,"n_session_length_cap": number,"n_session_total_stops_cap": number,"n_total_cap": number,"suspension_duration_days_default": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appeal_cooldown_days_default"?: number,"chat_grace_period_days"?: number,"id"?: number,"n_host_cap"?: number,"n_session_booking_window_months"?: number,"n_session_length_cap"?: number,"n_session_total_stops_cap"?: number,"n_total_cap"?: number,"suspension_duration_days_default"?: number,"updated_at"?: string
                  }
                  Update: {
                    "appeal_cooldown_days_default"?: number,"chat_grace_period_days"?: number,"id"?: number,"n_host_cap"?: number,"n_session_booking_window_months"?: number,"n_session_length_cap"?: number,"n_session_total_stops_cap"?: number,"n_total_cap"?: number,"suspension_duration_days_default"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"audit_log": {
                  Row: {
                    "action_type": string,"actor_id": string | null,"created_at": string,"details": Json | null,"id": string,"session_id": string | null,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action_type": string,"actor_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: string,"session_id"?: string | null,"target_user_id"?: string | null
                  }
                  Update: {
                    "action_type"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: string,"session_id"?: string | null,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_log_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_log_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "course_code": string,"course_title": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_code": string,"course_title": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "course_code"?: string,"course_title"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"feedback": {
                  Row: {
                    "created_at": string,"id": string,"message": string,"type": Database["public"]['Enums']["feedback_type"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message": string,"type": Database["public"]['Enums']["feedback_type"],"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message"?: string,"type"?: Database["public"]['Enums']["feedback_type"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"sender_id": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"sender_id": string,"session_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"sender_id"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"outbound_notifications": {
                  Row: {
                    "attempt_count": number,"created_at": string,"event_type": string,"id": string,"idempotency_key": string,"recipient_user_id": string,"session_id": string | null,"status": Database["public"]['Enums']["notification_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_count"?: number,"created_at"?: string,"event_type": string,"id"?: string,"idempotency_key": string,"recipient_user_id": string,"session_id"?: string | null,"status"?: Database["public"]['Enums']["notification_status"]
                  }
                  Update: {
                    "attempt_count"?: number,"created_at"?: string,"event_type"?: string,"id"?: string,"idempotency_key"?: string,"recipient_user_id"?: string,"session_id"?: string | null,"status"?: Database["public"]['Enums']["notification_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "outbound_notifications_recipient_user_id_fkey"
      columns: ["recipient_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outbound_notifications_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "admin_reviewer_id": string | null,"category": Database["public"]['Enums']["report_category"],"created_at": string,"description": string | null,"id": string,"internal_note": string | null,"reported_user_id": string,"reporter_id": string,"reviewed_at": string | null,"session_id": string | null,"status": Database["public"]['Enums']["report_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_reviewer_id"?: string | null,"category": Database["public"]['Enums']["report_category"],"created_at"?: string,"description"?: string | null,"id"?: string,"internal_note"?: string | null,"reported_user_id": string,"reporter_id": string,"reviewed_at"?: string | null,"session_id"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Update: {
                    "admin_reviewer_id"?: string | null,"category"?: Database["public"]['Enums']["report_category"],"created_at"?: string,"description"?: string | null,"id"?: string,"internal_note"?: string | null,"reported_user_id"?: string,"reporter_id"?: string,"reviewed_at"?: string | null,"session_id"?: string | null,"status"?: Database["public"]['Enums']["report_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_admin_reviewer_id_fkey"
      columns: ["admin_reviewer_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reported_user_id_fkey"
      columns: ["reported_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_members": {
                  Row: {
                    "joined_at": string,"session_id": string,"status": Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"session_id": string,"status"?: Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"session_id"?: string,"status"?: Database["public"]['Enums']["member_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_members_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"study_sessions": {
                  Row: {
                    "booking_building": Database["public"]['Enums']["utm_booking_building"] | null,"booking_name": string | null,"booking_room": string | null,"course_id": string,"created_at": string,"ends_at": string,"gender_preference": Database["public"]['Enums']["session_gender_pref"],"host_id": string,"id": string,"location": string,"note": string | null,"spots_remaining": number,"spots_total": number,"starts_at": string,"status": Database["public"]['Enums']["session_status"],"title": string,"utm_booking_included": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_building"?: Database["public"]['Enums']["utm_booking_building"] | null,"booking_name"?: string | null,"booking_room"?: string | null,"course_id": string,"created_at"?: string,"ends_at": string,"gender_preference"?: Database["public"]['Enums']["session_gender_pref"],"host_id": string,"id"?: string,"location": string,"note"?: string | null,"spots_remaining"?: number,"spots_total": number,"starts_at": string,"status"?: Database["public"]['Enums']["session_status"],"title": string,"utm_booking_included"?: boolean
                  }
                  Update: {
                    "booking_building"?: Database["public"]['Enums']["utm_booking_building"] | null,"booking_name"?: string | null,"booking_room"?: string | null,"course_id"?: string,"created_at"?: string,"ends_at"?: string,"gender_preference"?: Database["public"]['Enums']["session_gender_pref"],"host_id"?: string,"id"?: string,"location"?: string,"note"?: string | null,"spots_remaining"?: number,"spots_total"?: number,"starts_at"?: string,"status"?: Database["public"]['Enums']["session_status"],"title"?: string,"utm_booking_included"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_sessions_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"suspension_appeals": {
                  Row: {
                    "appeal_text": string,"created_at": string,"id": string,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["appeal_status"],"suspension_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appeal_text": string,"created_at"?: string,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["appeal_status"],"suspension_id": string,"user_id": string
                  }
                  Update: {
                    "appeal_text"?: string,"created_at"?: string,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["appeal_status"],"suspension_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suspension_appeals_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "suspension_appeals_suspension_id_fkey"
      columns: ["suspension_id"]
isOneToOne: false
      referencedRelation: "suspensions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "suspension_appeals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"suspensions": {
                  Row: {
                    "admin_id": string | null,"created_at": string,"ends_at": string | null,"id": string,"reason": string,"severity": Database["public"]['Enums']["suspension_severity"],"starts_at": string,"status": Database["public"]['Enums']["suspension_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"reason": string,"severity"?: Database["public"]['Enums']["suspension_severity"],"starts_at"?: string,"status"?: Database["public"]['Enums']["suspension_status"],"user_id": string
                  }
                  Update: {
                    "admin_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"reason"?: string,"severity"?: Database["public"]['Enums']["suspension_severity"],"starts_at"?: string,"status"?: Database["public"]['Enums']["suspension_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suspensions_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "suspensions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"user_courses": {
                  Row: {
                    "course_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_courses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "created_at": string,"email": string,"first_name": string,"gender": Database["public"]['Enums']["user_gender"],"id": string,"is_admin": boolean,"is_suspended": boolean,"last_name": string,"suspended_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"first_name": string,"gender": Database["public"]['Enums']["user_gender"],"id": string,"is_admin"?: boolean,"is_suspended"?: boolean,"last_name": string,"suspended_until"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"first_name"?: string,"gender"?: Database["public"]['Enums']["user_gender"],"id"?: string,"is_admin"?: boolean,"is_suspended"?: boolean,"last_name"?: string,"suspended_until"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"warnings": {
                  Row: {
                    "admin_id": string | null,"created_at": string,"id": string,"reason": string,"report_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"created_at"?: string,"id"?: string,"reason": string,"report_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "admin_id"?: string | null,"created_at"?: string,"id"?: string,"reason"?: string,"report_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "warnings_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "warnings_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "warnings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "complete_onboarding":
{ Args: { "p_course_ids": (string)[],"p_first_name": string,"p_gender": Database["public"]['Enums']["user_gender"],"p_last_name": string }; Returns: undefined
                           },
"expire_sessions":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"expire_suspensions":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"get_session_booking":
{ Args: { "p_session_id": string }; Returns: {
              "booking_name": string,"booking_room": string
            }[]
                           },
"get_session_host_name":
{ Args: { "p_session_id": string }; Returns: string
                           },
"is_admin":
{ Args: { "check_user_id": string }; Returns: boolean
                           },
"is_session_member":
{ Args: { "p_session_id": string,"p_user_id": string }; Returns: boolean
                           },
"join_session":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"session_exists":
{ Args: { "p_session_id": string }; Returns: boolean
                           }
          }
          Enums: {
            "appeal_status": "pending"|"granted"|"denied","feedback_type": "bug"|"behaviour"|"other","member_status": "Accepted","notification_status": "pending"|"sent"|"failed","report_category": "no_show"|"inappropriate_behavior"|"host_abuse","report_status": "pending"|"verified"|"dismissed","session_gender_pref": "open_to_all"|"women_only"|"men_only","session_status": "upcoming"|"full"|"ongoing"|"completed"|"cancelled","suspension_severity": "standard"|"severe","suspension_status": "active"|"expired"|"overturned","user_gender": "Male"|"Female"|"Prefer not to say","utm_booking_building": "Library"|"Instructional Building"|"Deerfield Hall"|"Maanjiwe nendamowinan"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "appeal_status": ["pending", "granted", "denied"],"feedback_type": ["bug", "behaviour", "other"],"member_status": ["Accepted"],"notification_status": ["pending", "sent", "failed"],"report_category": ["no_show", "inappropriate_behavior", "host_abuse"],"report_status": ["pending", "verified", "dismissed"],"session_gender_pref": ["open_to_all", "women_only", "men_only"],"session_status": ["upcoming", "full", "ongoing", "completed", "cancelled"],"suspension_severity": ["standard", "severe"],"suspension_status": ["active", "expired", "overturned"],"user_gender": ["Male", "Female", "Prefer not to say"],"utm_booking_building": ["Library", "Instructional Building", "Deerfield Hall", "Maanjiwe nendamowinan"]
          }
        }
} as const
