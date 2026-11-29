// GENERATED FILE — do not edit by hand.
// Source: supabase/migrations (introspected). Regenerate: npm run db:reset && npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13";
  };
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          id: string;
          actor_id: string | null;
          action: Database["public"]["Enums"]["admin_action"];
          target_user_id: string | null;
          target_material_id: string | null;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: Database["public"]["Enums"]["admin_action"];
          target_user_id?: string | null;
          target_material_id?: string | null;
          details?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          action?: Database["public"]["Enums"]["admin_action"];
          target_user_id?: string | null;
          target_material_id?: string | null;
          details?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admin_audit_log_target_material_id_fkey";
            columns: ["target_material_id"];
            isOneToOne: false;
            referencedRelation: "learning_materials";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_messages: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["message_role"];
          content: string;
          provider_item_id: string;
          sequence: number;
          offset_ms: number | null;
          duration_ms: number | null;
          transcription_confidence: number | null;
          low_confidence_spans: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["message_role"];
          content: string;
          provider_item_id: string;
          sequence: number;
          offset_ms?: number | null;
          duration_ms?: number | null;
          transcription_confidence?: number | null;
          low_confidence_spans?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: Database["public"]["Enums"]["message_role"];
          content?: string;
          provider_item_id?: string;
          sequence?: number;
          offset_ms?: number | null;
          duration_ms?: number | null;
          transcription_confidence?: number | null;
          low_confidence_spans?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_messages_conversation_owner_fkey";
            columns: ["conversation_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "conversation_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          stage_key: string | null;
          provider_session_id: string | null;
          started_at: string;
          ended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          stage_key?: string | null;
          provider_session_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          stage_key?: string | null;
          provider_session_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_session_owner_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "conversations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_attempts: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          exam_code: string;
          level: Database["public"]["Enums"]["cefr_level"];
          definition_version: string;
          scenario_key: string;
          status: Database["public"]["Enums"]["exam_attempt_status"];
          current_stage_key: string | null;
          stage_timings: Json;
          started_at: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          exam_code: string;
          level: Database["public"]["Enums"]["cefr_level"];
          definition_version: string;
          scenario_key: string;
          status?: Database["public"]["Enums"]["exam_attempt_status"];
          current_stage_key?: string | null;
          stage_timings?: Json;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string;
          exam_code?: string;
          level?: Database["public"]["Enums"]["cefr_level"];
          definition_version?: string;
          scenario_key?: string;
          status?: Database["public"]["Enums"]["exam_attempt_status"];
          current_stage_key?: string | null;
          stage_timings?: Json;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_attempts_session_owner_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "exam_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_evaluations: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          rubric_version: string;
          total_score: number | null;
          max_score: number;
          criteria: Json;
          strengths: string[];
          weaknesses: string[];
          recommendations: string[];
          analysis_model: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          rubric_version: string;
          total_score?: number | null;
          max_score: number;
          criteria: Json;
          strengths?: string[];
          weaknesses?: string[];
          recommendations?: string[];
          analysis_model: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          rubric_version?: string;
          total_score?: number | null;
          max_score?: number;
          criteria?: Json;
          strengths?: string[];
          weaknesses?: string[];
          recommendations?: string[];
          analysis_model?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exam_evaluations_attempt_owner_fkey";
            columns: ["attempt_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "exam_attempts";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "exam_evaluations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grammar_errors: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          message_id: string | null;
          category: Database["public"]["Enums"]["language_issue_category"];
          rule_key: string;
          original_text: string;
          corrected_text: string;
          explanation: string;
          severity: number;
          confidence: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          message_id?: string | null;
          category: Database["public"]["Enums"]["language_issue_category"];
          rule_key: string;
          original_text: string;
          corrected_text: string;
          explanation?: string;
          severity?: number;
          confidence: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string;
          message_id?: string | null;
          category?: Database["public"]["Enums"]["language_issue_category"];
          rule_key?: string;
          original_text?: string;
          corrected_text?: string;
          explanation?: string;
          severity?: number;
          confidence?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grammar_errors_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "conversation_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grammar_errors_session_owner_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "grammar_errors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_goals: {
        Row: {
          id: string;
          user_id: string;
          objective: Database["public"]["Enums"]["learning_objective"];
          intensity: Database["public"]["Enums"]["learning_intensity"];
          main_difficulty: Database["public"]["Enums"]["main_difficulty"];
          target_level: Database["public"]["Enums"]["cefr_level"];
          target_exam_date: string | null;
          weekly_minutes_goal: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          objective: Database["public"]["Enums"]["learning_objective"];
          intensity: Database["public"]["Enums"]["learning_intensity"];
          main_difficulty: Database["public"]["Enums"]["main_difficulty"];
          target_level: Database["public"]["Enums"]["cefr_level"];
          target_exam_date?: string | null;
          weekly_minutes_goal: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          objective?: Database["public"]["Enums"]["learning_objective"];
          intensity?: Database["public"]["Enums"]["learning_intensity"];
          main_difficulty?: Database["public"]["Enums"]["main_difficulty"];
          target_level?: Database["public"]["Enums"]["cefr_level"];
          target_exam_date?: string | null;
          weekly_minutes_goal?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_goals_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_materials: {
        Row: {
          id: string;
          slug: string;
          kind: Database["public"]["Enums"]["material_kind"];
          level: Database["public"]["Enums"]["cefr_level"];
          title: string;
          summary: string;
          content: Json;
          tags: string[];
          estimated_minutes: number | null;
          is_published: boolean;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          kind: Database["public"]["Enums"]["material_kind"];
          level: Database["public"]["Enums"]["cefr_level"];
          title: string;
          summary?: string;
          content?: Json;
          tags?: string[];
          estimated_minutes?: number | null;
          is_published?: boolean;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          kind?: Database["public"]["Enums"]["material_kind"];
          level?: Database["public"]["Enums"]["cefr_level"];
          title?: string;
          summary?: string;
          content?: Json;
          tags?: string[];
          estimated_minutes?: number | null;
          is_published?: boolean;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      learning_sessions: {
        Row: {
          id: string;
          user_id: string;
          kind: Database["public"]["Enums"]["session_kind"];
          mode: Database["public"]["Enums"]["teacher_mode"];
          level: Database["public"]["Enums"]["cefr_level"];
          material_id: string | null;
          topic: string | null;
          status: Database["public"]["Enums"]["session_status"];
          started_at: string | null;
          ended_at: string | null;
          duration_seconds: number | null;
          realtime_model: string | null;
          avatar_provider: string | null;
          created_at: string;
          updated_at: string;
          focus_rule_key: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: Database["public"]["Enums"]["session_kind"];
          mode: Database["public"]["Enums"]["teacher_mode"];
          level: Database["public"]["Enums"]["cefr_level"];
          material_id?: string | null;
          topic?: string | null;
          status?: Database["public"]["Enums"]["session_status"];
          started_at?: string | null;
          ended_at?: string | null;
          duration_seconds?: number | null;
          realtime_model?: string | null;
          avatar_provider?: string | null;
          created_at?: string;
          updated_at?: string;
          focus_rule_key?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: Database["public"]["Enums"]["session_kind"];
          mode?: Database["public"]["Enums"]["teacher_mode"];
          level?: Database["public"]["Enums"]["cefr_level"];
          material_id?: string | null;
          topic?: string | null;
          status?: Database["public"]["Enums"]["session_status"];
          started_at?: string | null;
          ended_at?: string | null;
          duration_seconds?: number | null;
          realtime_model?: string | null;
          avatar_provider?: string | null;
          created_at?: string;
          updated_at?: string;
          focus_rule_key?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "learning_sessions_material_id_fkey";
            columns: ["material_id"];
            isOneToOne: false;
            referencedRelation: "learning_materials";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "learning_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          current_level: Database["public"]["Enums"]["cefr_level"] | null;
          target_level: Database["public"]["Enums"]["cefr_level"] | null;
          timezone: string;
          onboarding_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          current_level?: Database["public"]["Enums"]["cefr_level"] | null;
          target_level?: Database["public"]["Enums"]["cefr_level"] | null;
          timezone?: string;
          onboarding_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          current_level?: Database["public"]["Enums"]["cefr_level"] | null;
          target_level?: Database["public"]["Enums"]["cefr_level"] | null;
          timezone?: string;
          onboarding_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          bucket: string;
          subject: string;
          window_start: string;
          count: number;
        };
        Insert: {
          bucket: string;
          subject: string;
          window_start: string;
          count?: number;
        };
        Update: {
          bucket?: string;
          subject?: string;
          window_start?: string;
          count?: number;
        };
        Relationships: [];
      };
      session_reports: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          summary: string;
          metrics: Json;
          strengths: string[];
          improvements: string[];
          recommended_next: Json | null;
          analysis_model: string;
          engine_version: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          summary: string;
          metrics: Json;
          strengths?: string[];
          improvements?: string[];
          recommended_next?: Json | null;
          analysis_model: string;
          engine_version: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          summary?: string;
          metrics?: Json;
          strengths?: string[];
          improvements?: string[];
          recommended_next?: Json | null;
          analysis_model?: string;
          engine_version?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_reports_session_owner_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "session_reports_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      speech_analytics: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          student_speaking_ms: number;
          teacher_speaking_ms: number;
          student_turns: number;
          words_spoken: number;
          words_per_minute: number | null;
          long_pause_count: number;
          longest_pause_ms: number | null;
          avg_response_latency_ms: number | null;
          nudges_given: number;
          vision_observations: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          student_speaking_ms?: number;
          teacher_speaking_ms?: number;
          student_turns?: number;
          words_spoken?: number;
          words_per_minute?: number | null;
          long_pause_count?: number;
          longest_pause_ms?: number | null;
          avg_response_latency_ms?: number | null;
          nudges_given?: number;
          vision_observations?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          student_speaking_ms?: number;
          teacher_speaking_ms?: number;
          student_turns?: number;
          words_spoken?: number;
          words_per_minute?: number | null;
          long_pause_count?: number;
          longest_pause_ms?: number | null;
          avg_response_latency_ms?: number | null;
          nudges_given?: number;
          vision_observations?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "speech_analytics_session_owner_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "speech_analytics_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          user_id: string;
          teacher_mode: Database["public"]["Enums"]["teacher_mode"];
          conversation_style: Database["public"]["Enums"]["conversation_style"];
          support_language: string;
          speech_speed: number;
          subtitles_enabled: boolean;
          store_transcripts: boolean;
          camera_analysis_enabled: boolean;
          pause_nudge_seconds: number;
          pause_help_seconds: number;
          data_retention_days: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          teacher_mode?: Database["public"]["Enums"]["teacher_mode"];
          conversation_style?: Database["public"]["Enums"]["conversation_style"];
          support_language?: string;
          speech_speed?: number;
          subtitles_enabled?: boolean;
          store_transcripts?: boolean;
          camera_analysis_enabled?: boolean;
          pause_nudge_seconds?: number;
          pause_help_seconds?: number;
          data_retention_days?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          teacher_mode?: Database["public"]["Enums"]["teacher_mode"];
          conversation_style?: Database["public"]["Enums"]["conversation_style"];
          support_language?: string;
          speech_speed?: number;
          subtitles_enabled?: boolean;
          store_transcripts?: boolean;
          camera_analysis_enabled?: boolean;
          pause_nudge_seconds?: number;
          pause_help_seconds?: number;
          data_retention_days?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      vocabulary_items: {
        Row: {
          id: string;
          lemma: string;
          part_of_speech: string;
          level: Database["public"]["Enums"]["cefr_level"] | null;
          gender: string | null;
          translation_en: string;
          example_fr: string | null;
          example_en: string | null;
          tags: string[];
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lemma: string;
          part_of_speech: string;
          level?: Database["public"]["Enums"]["cefr_level"] | null;
          gender?: string | null;
          translation_en: string;
          example_fr?: string | null;
          example_en?: string | null;
          tags?: string[];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lemma?: string;
          part_of_speech?: string;
          level?: Database["public"]["Enums"]["cefr_level"] | null;
          gender?: string | null;
          translation_en?: string;
          example_fr?: string | null;
          example_en?: string | null;
          tags?: string[];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vocabulary_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      vocabulary_progress: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          status: Database["public"]["Enums"]["vocabulary_status"];
          ease_factor: number;
          interval_days: number;
          repetitions: number;
          due_at: string;
          last_reviewed_at: string | null;
          times_correct: number;
          times_incorrect: number;
          source_session_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_id: string;
          status?: Database["public"]["Enums"]["vocabulary_status"];
          ease_factor?: number;
          interval_days?: number;
          repetitions?: number;
          due_at?: string;
          last_reviewed_at?: string | null;
          times_correct?: number;
          times_incorrect?: number;
          source_session_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          item_id?: string;
          status?: Database["public"]["Enums"]["vocabulary_status"];
          ease_factor?: number;
          interval_days?: number;
          repetitions?: number;
          due_at?: string;
          last_reviewed_at?: string | null;
          times_correct?: number;
          times_incorrect?: number;
          source_session_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vocabulary_progress_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "vocabulary_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vocabulary_progress_source_session_id_fkey";
            columns: ["source_session_id"];
            isOneToOne: false;
            referencedRelation: "learning_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vocabulary_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_get_user: {
        Args: { p_user_id: string };
        Returns: Json;
      };
      admin_list_audit: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          created_at: string;
          action: Database["public"]["Enums"]["admin_action"];
          actor_email: string;
          target_user_id: string;
          target_email: string;
          target_material_title: string;
          details: Json;
        }[];
      };
      admin_list_materials: {
        Args: never;
        Returns: {
          id: string;
          slug: string;
          kind: Database["public"]["Enums"]["material_kind"];
          level: Database["public"]["Enums"]["cefr_level"];
          title: string;
          is_published: boolean;
          version: number;
          updated_at: string;
        }[];
      };
      admin_list_users: {
        Args: { p_search?: string; p_filter?: string; p_limit?: number; p_offset?: number };
        Returns: {
          id: string;
          email: string;
          display_name: string;
          created_at: string;
          last_sign_in_at: string;
          email_confirmed_at: string;
          banned_until: string;
          is_admin: boolean;
          current_level: Database["public"]["Enums"]["cefr_level"];
          target_level: Database["public"]["Enums"]["cefr_level"];
          onboarding_completed_at: string;
          session_count: number;
          last_session_at: string;
          total_count: number;
        }[];
      };
      admin_overview: {
        Args: never;
        Returns: Json;
      };
      admin_record_action: {
        Args: {
          p_action: Database["public"]["Enums"]["admin_action"];
          p_target_user_id?: string;
          p_target_material_id?: string;
          p_details?: Json;
        };
        Returns: undefined;
      };
      admin_set_material_published: {
        Args: { p_material_id: string; p_published: boolean };
        Returns: undefined;
      };
      complete_onboarding: {
        Args: {
          p_current_level: Database["public"]["Enums"]["cefr_level"];
          p_target_level: Database["public"]["Enums"]["cefr_level"];
          p_objective: Database["public"]["Enums"]["learning_objective"];
          p_intensity: Database["public"]["Enums"]["learning_intensity"];
          p_main_difficulty: Database["public"]["Enums"]["main_difficulty"];
          p_conversation_style: Database["public"]["Enums"]["conversation_style"];
          p_weekly_minutes_goal: number;
          p_target_exam_date?: string;
        };
        Returns: undefined;
      };
      consume_rate_limit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number };
        Returns: { allowed: boolean; remaining: number; reset_at: string }[];
      };
      delete_my_learning_data: {
        Args: never;
        Returns: number;
      };
      ensure_conversation: {
        Args: { p_session_id: string; p_stage_key?: string };
        Returns: string;
      };
      get_dashboard_stats: {
        Args: never;
        Returns: {
          current_streak_days: number;
          completed_sessions: number;
          completed_lessons: number;
          completed_exams: number;
          total_session_seconds: number;
          total_speaking_seconds: number;
          last_session_at: string;
          week_session_seconds: number;
        }[];
      };
      is_admin: {
        Args: never;
        Returns: boolean;
      };
      is_valid_timezone: {
        Args: { tz: string };
        Returns: boolean;
      };
      purge_expired_user_data: {
        Args: never;
        Returns: number;
      };
      schedule_retention_purge: {
        Args: never;
        Returns: string;
      };
    };
    Enums: {
      admin_action:
        | "user_viewed"
        | "user_blocked"
        | "user_unblocked"
        | "user_deleted"
        | "material_published"
        | "material_unpublished";
      cefr_level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
      conversation_style: "casual" | "balanced" | "academic";
      exam_attempt_status: "in_progress" | "completed" | "abandoned";
      language_issue_category:
        | "grammar"
        | "conjugation"
        | "agreement"
        | "syntax"
        | "vocabulary"
        | "register"
        | "pronunciation";
      learning_intensity: "light" | "regular" | "intensive";
      learning_objective:
        "delf_exam" | "dalf_exam" | "travel" | "work" | "study_abroad" | "relocation" | "personal";
      main_difficulty:
        | "speaking_fluency"
        | "grammar"
        | "vocabulary"
        | "pronunciation"
        | "listening"
        | "confidence";
      material_kind:
        | "speaking_topic"
        | "grammar_lesson"
        | "vocabulary_set"
        | "listening"
        | "reading"
        | "writing"
        | "exam_scenario"
        | "pronunciation";
      message_role: "student" | "teacher" | "system";
      session_kind: "lesson" | "practice" | "exam" | "placement";
      session_status: "created" | "active" | "completed" | "abandoned" | "failed";
      teacher_mode: "friendly" | "strict" | "examiner";
      vocabulary_status: "new" | "learning" | "review" | "mastered";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export const Constants = {
  public: {
    Enums: {
      admin_action: [
        "user_viewed",
        "user_blocked",
        "user_unblocked",
        "user_deleted",
        "material_published",
        "material_unpublished",
      ],
      cefr_level: ["A1", "A2", "B1", "B2", "C1", "C2"],
      conversation_style: ["casual", "balanced", "academic"],
      exam_attempt_status: ["in_progress", "completed", "abandoned"],
      language_issue_category: [
        "grammar",
        "conjugation",
        "agreement",
        "syntax",
        "vocabulary",
        "register",
        "pronunciation",
      ],
      learning_intensity: ["light", "regular", "intensive"],
      learning_objective: [
        "delf_exam",
        "dalf_exam",
        "travel",
        "work",
        "study_abroad",
        "relocation",
        "personal",
      ],
      main_difficulty: [
        "speaking_fluency",
        "grammar",
        "vocabulary",
        "pronunciation",
        "listening",
        "confidence",
      ],
      material_kind: [
        "speaking_topic",
        "grammar_lesson",
        "vocabulary_set",
        "listening",
        "reading",
        "writing",
        "exam_scenario",
        "pronunciation",
      ],
      message_role: ["student", "teacher", "system"],
      session_kind: ["lesson", "practice", "exam", "placement"],
      session_status: ["created", "active", "completed", "abandoned", "failed"],
      teacher_mode: ["friendly", "strict", "examiner"],
      vocabulary_status: ["new", "learning", "review", "mastered"],
    },
  },
} as const;
