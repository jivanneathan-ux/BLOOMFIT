export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      achievements: {
        Row: {
          badge_key: string;
          created_at: string;
          earned_at: string;
          id: string;
          period: string;
          period_start: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          badge_key: string;
          created_at?: string;
          earned_at?: string;
          id?: string;
          period: string;
          period_start: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          badge_key?: string;
          created_at?: string;
          earned_at?: string;
          id?: string;
          period?: string;
          period_start?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "achievements_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      body_measurements: {
        Row: {
          context: string[];
          created_at: string;
          hips_cm: number | null;
          id: string;
          measured_on: string;
          note: string | null;
          thigh_cm: number | null;
          updated_at: string;
          user_id: string;
          waist_cm: number | null;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          context?: string[];
          created_at?: string;
          hips_cm?: number | null;
          id?: string;
          measured_on: string;
          note?: string | null;
          thigh_cm?: number | null;
          updated_at?: string;
          user_id: string;
          waist_cm?: number | null;
          weight_kg?: number | null;
        };
        Update: {
          context?: string[];
          created_at?: string;
          hips_cm?: number | null;
          id?: string;
          measured_on?: string;
          note?: string | null;
          thigh_cm?: number | null;
          updated_at?: string;
          user_id?: string;
          waist_cm?: number | null;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "body_measurements_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      food_entries: {
        Row: {
          calories: number;
          carbs_g: number;
          created_at: string;
          fat_g: number;
          id: string;
          is_approximate: boolean;
          logged_on: string;
          meal_plan_id: string | null;
          meal_type: Database["public"]["Enums"]["meal_slot"];
          name: string;
          note: string | null;
          price_rm: number | null;
          protein_g: number;
          saved_food_id: string | null;
          serving_label: string;
          servings: number;
          total_calories: number | null;
          total_carbs_g: number | null;
          total_fat_g: number | null;
          total_protein_g: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calories?: number;
          carbs_g?: number;
          created_at?: string;
          fat_g?: number;
          id?: string;
          is_approximate?: boolean;
          logged_on: string;
          meal_plan_id?: string | null;
          meal_type: Database["public"]["Enums"]["meal_slot"];
          name: string;
          note?: string | null;
          price_rm?: number | null;
          protein_g?: number;
          saved_food_id?: string | null;
          serving_label?: string;
          servings?: number;
          total_calories?: never;
          total_carbs_g?: never;
          total_fat_g?: never;
          total_protein_g?: never;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carbs_g?: number;
          created_at?: string;
          fat_g?: number;
          id?: string;
          is_approximate?: boolean;
          logged_on?: string;
          meal_plan_id?: string | null;
          meal_type?: Database["public"]["Enums"]["meal_slot"];
          name?: string;
          note?: string | null;
          price_rm?: number | null;
          protein_g?: number;
          saved_food_id?: string | null;
          serving_label?: string;
          servings?: number;
          total_calories?: never;
          total_carbs_g?: never;
          total_fat_g?: never;
          total_protein_g?: never;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "food_entries_meal_plan_fk";
            columns: ["meal_plan_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "food_entries_saved_food_fk";
            columns: ["saved_food_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "saved_foods";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "food_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      habit_definitions: {
        Row: {
          category: Database["public"]["Enums"]["habit_category"];
          created_at: string;
          icon: string;
          id: string;
          is_active: boolean;
          is_starter: boolean;
          linked_to: string | null;
          name: string;
          position: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category?: Database["public"]["Enums"]["habit_category"];
          created_at?: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          is_starter?: boolean;
          linked_to?: string | null;
          name: string;
          position?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["habit_category"];
          created_at?: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          is_starter?: boolean;
          linked_to?: string | null;
          name?: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_definitions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      habit_logs: {
        Row: {
          created_at: string;
          habit_id: string;
          id: string;
          logged_on: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          habit_id: string;
          id?: string;
          logged_on: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          habit_id?: string;
          id?: string;
          logged_on?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_fk";
            columns: ["habit_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "habit_definitions";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "habit_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plans: {
        Row: {
          calories: number;
          carbs_g: number;
          category: string;
          created_at: string;
          fat_g: number;
          id: string;
          image_key: string | null;
          is_approximate: boolean;
          is_favourite: boolean;
          meal_type: Database["public"]["Enums"]["meal_slot"];
          name: string;
          note: string | null;
          planned_on: string;
          position: number;
          price_rm: number;
          protein_g: number;
          saved_food_id: string | null;
          serving_label: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calories?: number;
          carbs_g?: number;
          category?: string;
          created_at?: string;
          fat_g?: number;
          id?: string;
          image_key?: string | null;
          is_approximate?: boolean;
          is_favourite?: boolean;
          meal_type: Database["public"]["Enums"]["meal_slot"];
          name: string;
          note?: string | null;
          planned_on: string;
          position?: number;
          price_rm?: number;
          protein_g?: number;
          saved_food_id?: string | null;
          serving_label?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carbs_g?: number;
          category?: string;
          created_at?: string;
          fat_g?: number;
          id?: string;
          image_key?: string | null;
          is_approximate?: boolean;
          is_favourite?: boolean;
          meal_type?: Database["public"]["Enums"]["meal_slot"];
          name?: string;
          note?: string | null;
          planned_on?: string;
          position?: number;
          price_rm?: number;
          protein_g?: number;
          saved_food_id?: string | null;
          serving_label?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plans_saved_food_fk";
            columns: ["saved_food_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "saved_foods";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "meal_plans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_states: {
        Row: {
          created_at: string;
          id: string;
          is_favourite: boolean;
          message_id: string;
          read_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_favourite?: boolean;
          message_id: string;
          read_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_favourite?: boolean;
          message_id?: string;
          read_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_states_recipient_fk";
            columns: ["message_id", "user_id"];
            isOneToOne: true;
            referencedRelation: "personal_messages";
            referencedColumns: ["id", "recipient_id"];
          },
          {
            foreignKeyName: "message_states_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_preferences: {
        Row: {
          created_at: string;
          days: number[];
          id: string;
          is_enabled: boolean;
          kind: Database["public"]["Enums"]["reminder_kind"];
          last_sent_at: string | null;
          times: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          days?: number[];
          id?: string;
          is_enabled?: boolean;
          kind: Database["public"]["Enums"]["reminder_kind"];
          last_sent_at?: string | null;
          times?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          days?: number[];
          id?: string;
          is_enabled?: boolean;
          kind?: Database["public"]["Enums"]["reminder_kind"];
          last_sent_at?: string | null;
          times?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_messages: {
        Row: {
          body: string;
          created_at: string;
          deliver_at: string;
          id: string;
          kind: Database["public"]["Enums"]["message_kind"];
          notified_at: string | null;
          recipient_id: string | null;
          sender_id: string;
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          deliver_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["message_kind"];
          notified_at?: string | null;
          recipient_id?: string | null;
          sender_id: string;
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          deliver_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["message_kind"];
          notified_at?: string | null;
          recipient_id?: string | null;
          sender_id?: string;
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          age: number | null;
          avatar_path: string | null;
          breakfast_budget: number;
          calorie_target: number;
          carbs_target_g: number;
          created_at: string;
          daily_budget: number;
          dinner_budget: number;
          display_name: string;
          fat_target_g: number;
          goal_weight_kg: number | null;
          gym: string | null;
          height_cm: number | null;
          id: string;
          lifestyle_note: string | null;
          lunch_budget: number;
          panda_glasses: string;
          panda_hat: string;
          panda_outfit: string;
          panda_prop: string;
          objectives: string[];
          primary_goal: string | null;
          protein_target_g: number;
          role: Database["public"]["Enums"]["app_role"];
          start_weight_kg: number | null;
          theme: string;
          timezone: string;
          training_days_target: number;
          updated_at: string;
          water_target_ml: number;
          weekly_budget: number;
          welcomed_at: string | null;
          workplace: string | null;
        };
        ComputedFields: never;
        Insert: {
          age?: number | null;
          avatar_path?: string | null;
          breakfast_budget?: number;
          calorie_target?: number;
          carbs_target_g?: number;
          created_at?: string;
          daily_budget?: number;
          dinner_budget?: number;
          display_name?: string;
          fat_target_g?: number;
          goal_weight_kg?: number | null;
          gym?: string | null;
          height_cm?: number | null;
          id: string;
          lifestyle_note?: string | null;
          lunch_budget?: number;
          panda_glasses?: string;
          panda_hat?: string;
          panda_outfit?: string;
          panda_prop?: string;
          objectives?: string[];
          primary_goal?: string | null;
          protein_target_g?: number;
          role?: Database["public"]["Enums"]["app_role"];
          start_weight_kg?: number | null;
          theme?: string;
          timezone?: string;
          training_days_target?: number;
          updated_at?: string;
          water_target_ml?: number;
          weekly_budget?: number;
          welcomed_at?: string | null;
          workplace?: string | null;
        };
        Update: {
          age?: number | null;
          avatar_path?: string | null;
          breakfast_budget?: number;
          calorie_target?: number;
          carbs_target_g?: number;
          created_at?: string;
          daily_budget?: number;
          dinner_budget?: number;
          display_name?: string;
          fat_target_g?: number;
          goal_weight_kg?: number | null;
          gym?: string | null;
          height_cm?: number | null;
          id?: string;
          lifestyle_note?: string | null;
          lunch_budget?: number;
          panda_glasses?: string;
          panda_hat?: string;
          panda_outfit?: string;
          panda_prop?: string;
          objectives?: string[];
          primary_goal?: string | null;
          protein_target_g?: number;
          role?: Database["public"]["Enums"]["app_role"];
          start_weight_kg?: number | null;
          theme?: string;
          timezone?: string;
          training_days_target?: number;
          updated_at?: string;
          water_target_ml?: number;
          weekly_budget?: number;
          welcomed_at?: string | null;
          workplace?: string | null;
        };
        Relationships: [];
      };
      progress_photos: {
        Row: {
          created_at: string;
          height: number | null;
          id: string;
          mime_type: string;
          note: string | null;
          pose: Database["public"]["Enums"]["photo_pose"];
          size_bytes: number;
          storage_path: string;
          taken_on: string;
          updated_at: string;
          user_id: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          height?: number | null;
          id?: string;
          mime_type: string;
          note?: string | null;
          pose?: Database["public"]["Enums"]["photo_pose"];
          size_bytes: number;
          storage_path: string;
          taken_on: string;
          updated_at?: string;
          user_id: string;
          width?: number | null;
        };
        Update: {
          created_at?: string;
          height?: number | null;
          id?: string;
          mime_type?: string;
          note?: string | null;
          pose?: Database["public"]["Enums"]["photo_pose"];
          size_bytes?: number;
          storage_path?: string;
          taken_on?: string;
          updated_at?: string;
          user_id?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "progress_photos_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          auth_key: string;
          created_at: string;
          endpoint: string;
          id: string;
          p256dh: string;
          updated_at: string;
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth_key: string;
          created_at?: string;
          endpoint: string;
          id?: string;
          p256dh: string;
          updated_at?: string;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          auth_key?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          updated_at?: string;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_foods: {
        Row: {
          calories: number;
          carbs_g: number;
          category: string;
          created_at: string;
          fat_g: number;
          id: string;
          image_key: string | null;
          is_approximate: boolean;
          is_favourite: boolean;
          is_starter: boolean;
          meal_type: Database["public"]["Enums"]["meal_slot"] | null;
          name: string;
          price_rm: number | null;
          protein_g: number;
          serving_label: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calories?: number;
          carbs_g?: number;
          category?: string;
          created_at?: string;
          fat_g?: number;
          id?: string;
          image_key?: string | null;
          is_approximate?: boolean;
          is_favourite?: boolean;
          is_starter?: boolean;
          meal_type?: Database["public"]["Enums"]["meal_slot"] | null;
          name: string;
          price_rm?: number | null;
          protein_g?: number;
          serving_label?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          calories?: number;
          carbs_g?: number;
          category?: string;
          created_at?: string;
          fat_g?: number;
          id?: string;
          image_key?: string | null;
          is_approximate?: boolean;
          is_favourite?: boolean;
          is_starter?: boolean;
          meal_type?: Database["public"]["Enums"]["meal_slot"] | null;
          name?: string;
          price_rm?: number | null;
          protein_g?: number;
          serving_label?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_foods_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_permissions: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          owner_id: string;
          share_achievements: boolean;
          share_habits: boolean;
          share_live_workout: boolean;
          share_nutrition: boolean;
          share_read_receipts: boolean;
          share_water: boolean;
          share_weight: boolean;
          share_workouts: boolean;
          supporter_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          owner_id: string;
          share_achievements?: boolean;
          share_habits?: boolean;
          share_live_workout?: boolean;
          share_nutrition?: boolean;
          share_read_receipts?: boolean;
          share_water?: boolean;
          share_weight?: boolean;
          share_workouts?: boolean;
          supporter_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          owner_id?: string;
          share_achievements?: boolean;
          share_habits?: boolean;
          share_live_workout?: boolean;
          share_nutrition?: boolean;
          share_read_receipts?: boolean;
          share_water?: boolean;
          share_weight?: boolean;
          share_workouts?: boolean;
          supporter_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_permissions_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_permissions_supporter_id_fkey";
            columns: ["supporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      water_logs: {
        Row: {
          amount_ml: number;
          created_at: string;
          id: string;
          logged_on: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_ml: number;
          created_at?: string;
          id?: string;
          logged_on: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_ml?: number;
          created_at?: string;
          id?: string;
          logged_on?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "water_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_care_reminders: {
        Row: {
          created_at: string;
          done_at: string | null;
          due_at: string;
          id: string;
          sent_at: string | null;
          step: string;
          updated_at: string;
          user_id: string;
          workout_log_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          done_at?: string | null;
          due_at: string;
          id?: string;
          sent_at?: string | null;
          step: string;
          updated_at?: string;
          user_id: string;
          workout_log_id: string;
        };
        Update: {
          created_at?: string;
          done_at?: string | null;
          due_at?: string;
          id?: string;
          sent_at?: string | null;
          step?: string;
          updated_at?: string;
          user_id?: string;
          workout_log_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_care_reminders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_care_reminders_workout_log_id_fkey";
            columns: ["workout_log_id"];
            isOneToOne: false;
            referencedRelation: "workout_logs";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_exercises: {
        Row: {
          created_at: string;
          duration_seconds: number | null;
          exercise_key: string;
          id: string;
          instructions: string[];
          kind: Database["public"]["Enums"]["exercise_kind"];
          muscles: string[];
          name: string;
          note: string | null;
          per_side: boolean;
          position: number;
          reps_max: number | null;
          reps_min: number | null;
          rest_seconds: number;
          sets: number;
          target_weight_kg: number | null;
          updated_at: string;
          user_id: string;
          workout_plan_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_seconds?: number | null;
          exercise_key: string;
          id?: string;
          instructions?: string[];
          kind?: Database["public"]["Enums"]["exercise_kind"];
          muscles?: string[];
          name: string;
          note?: string | null;
          per_side?: boolean;
          position?: number;
          reps_max?: number | null;
          reps_min?: number | null;
          rest_seconds?: number;
          sets?: number;
          target_weight_kg?: number | null;
          updated_at?: string;
          user_id: string;
          workout_plan_id: string;
        };
        Update: {
          created_at?: string;
          duration_seconds?: number | null;
          exercise_key?: string;
          id?: string;
          instructions?: string[];
          kind?: Database["public"]["Enums"]["exercise_kind"];
          muscles?: string[];
          name?: string;
          note?: string | null;
          per_side?: boolean;
          position?: number;
          reps_max?: number | null;
          reps_min?: number | null;
          rest_seconds?: number;
          sets?: number;
          target_weight_kg?: number | null;
          updated_at?: string;
          user_id?: string;
          workout_plan_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_exercises_plan_fk";
            columns: ["workout_plan_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_plans";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "workout_exercises_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_logs: {
        Row: {
          completed_at: string | null;
          created_at: string;
          duration_seconds: number | null;
          energy: number | null;
          exercise_notes: Json;
          exercises: NonNullable<Json>;
          id: string;
          note: string | null;
          performed_on: string;
          readiness: Database["public"]["Enums"]["readiness"];
          started_at: string;
          status: Database["public"]["Enums"]["workout_status"];
          title: string;
          updated_at: string;
          user_id: string;
          workout_plan_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          duration_seconds?: number | null;
          energy?: number | null;
          exercise_notes?: Json;
          exercises?: NonNullable<Json>;
          id?: string;
          note?: string | null;
          performed_on: string;
          readiness?: Database["public"]["Enums"]["readiness"];
          started_at?: string;
          status?: Database["public"]["Enums"]["workout_status"];
          title: string;
          updated_at?: string;
          user_id: string;
          workout_plan_id?: string | null;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          duration_seconds?: number | null;
          energy?: number | null;
          exercise_notes?: Json;
          exercises?: NonNullable<Json>;
          id?: string;
          note?: string | null;
          performed_on?: string;
          readiness?: Database["public"]["Enums"]["readiness"];
          started_at?: string;
          status?: Database["public"]["Enums"]["workout_status"];
          title?: string;
          updated_at?: string;
          user_id?: string;
          workout_plan_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workout_logs_plan_fk";
            columns: ["workout_plan_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_plans";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "workout_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_plans: {
        Row: {
          created_at: string;
          id: string;
          intensity: Database["public"]["Enums"]["day_intensity"];
          note: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          intensity?: Database["public"]["Enums"]["day_intensity"];
          note?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
          weekday: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          intensity?: Database["public"]["Enums"]["day_intensity"];
          note?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "workout_plans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_set_logs: {
        Row: {
          created_at: string;
          duration_seconds: number | null;
          exercise_key: string;
          exercise_name: string;
          exercise_position: number;
          id: string;
          kind: Database["public"]["Enums"]["exercise_kind"];
          performed_on: string;
          reps: number | null;
          reps_in_reserve: number | null;
          set_number: number;
          updated_at: string;
          user_id: string;
          weight_kg: number | null;
          workout_log_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_seconds?: number | null;
          exercise_key: string;
          exercise_name: string;
          exercise_position?: number;
          id?: string;
          kind?: Database["public"]["Enums"]["exercise_kind"];
          performed_on: string;
          reps?: number | null;
          reps_in_reserve?: number | null;
          set_number: number;
          updated_at?: string;
          user_id: string;
          weight_kg?: number | null;
          workout_log_id: string;
        };
        Update: {
          created_at?: string;
          duration_seconds?: number | null;
          exercise_key?: string;
          exercise_name?: string;
          exercise_position?: number;
          id?: string;
          kind?: Database["public"]["Enums"]["exercise_kind"];
          performed_on?: string;
          reps?: number | null;
          reps_in_reserve?: number | null;
          set_number?: number;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
          workout_log_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_set_logs_log_fk";
            columns: ["workout_log_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "workout_logs";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "workout_set_logs_user_id_fkey";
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
      accept_supporter_invite: { Args: { p_code: string }; Returns: boolean };
      check_invite: { Args: { p_code: string }; Returns: Json };
      claim_due_reminders: {
        Args: Record<PropertyKey, never>;
        Returns: {
          auth_key: string;
          endpoint: string;
          kind: Database["public"]["Enums"]["reminder_kind"];
          p256dh: string;
          user_id: string;
        }[];
      };
      copy_meal_week: { Args: { p_from: string; p_to: string }; Returns: number };
      create_supporter_invite: { Args: Record<PropertyKey, never>; Returns: string };
      daily_summary: {
        Args: { p_from: string; p_to: string };
        Returns: {
          calories: number;
          carbs_g: number;
          day: string;
          fat_g: number;
          food_entries: number;
          habits_done: number;
          meals_logged: number;
          protein_g: number;
          recovery_done: number;
          spent_rm: number;
          water_ml: number;
          workout_seconds: number;
          workouts_completed: number;
        }[];
      };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      disconnect_partner: { Args: Record<PropertyKey, never>; Returns: undefined };
      fill_meal_week: { Args: { p_week_start: string }; Returns: number };
      garden: {
        Args: { p_months?: number };
        Returns: {
          active_days: number;
          month: string;
          points: number;
          stage: Database["public"]["Enums"]["growth_stage"];
          workouts: number;
        }[];
      };
      get_connection: { Args: Record<PropertyKey, never>; Returns: Json };
      get_shared_summary: { Args: Record<PropertyKey, never>; Returns: Json };
      today_activity: { Args: Record<PropertyKey, never>; Returns: Json };
      habit_history: {
        Args: { p_from: string; p_to: string };
        Returns: {
          days: string[];
          habit_id: string;
        }[];
      };
      live_workout: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      last_performance: {
        Args: { p_keys: string[] };
        Returns: {
          duration_seconds: number;
          exercise_key: string;
          performed_on: string;
          reps: number;
          reps_in_reserve: number;
          set_number: number;
          weight_kg: number;
        }[];
      };
      personal_records: {
        Args: Record<PropertyKey, never>;
        Returns: {
          achieved_on: string;
          best_duration_seconds: number;
          best_reps: number;
          best_weight_kg: number;
          best_weight_reps: number;
          exercise_key: string;
          exercise_name: string;
          kind: Database["public"]["Enums"]["exercise_kind"];
          last_performed_on: string;
          sessions: number;
        }[];
      };
      refresh_rewards: { Args: Record<PropertyKey, never>; Returns: Json };
      register_push_device: {
        Args: { p_auth_key: string; p_endpoint: string; p_p256dh: string; p_user_agent: string };
        Returns: undefined;
      };
      workout_rhythm: {
        Args: Record<PropertyKey, never>;
        Returns: {
          best_weeks: number;
          current_weeks: number;
          weekly_minimum: number;
        }[];
      };
    };
    Enums: {
      app_role: "primary" | "supporter";
      day_intensity: "focus" | "light" | "rest";
      exercise_kind: "strength" | "bodyweight" | "assisted" | "timed" | "cardio";
      growth_stage: "seed" | "sprout" | "plant" | "bud" | "bloom";
      habit_category: "nourish" | "move" | "recover" | "care";
      meal_slot: "breakfast" | "lunch" | "dinner" | "snack";
      message_kind: "encouragement" | "weekly_note" | "workout_motivation" | "personal";
      photo_pose: "front" | "side" | "back" | "other";
      readiness: "good" | "tired" | "sore";
      reminder_kind:
        | "breakfast"
        | "lunch"
        | "dinner"
        | "water"
        | "gym"
        | "weekly_measurement"
        | "weekly_summary"
        | "recovery"
        | "post_workout"
        | "new_note";
      workout_status: "in_progress" | "completed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["primary", "supporter"],
      day_intensity: ["focus", "light", "rest"],
      exercise_kind: ["strength", "bodyweight", "assisted", "timed", "cardio"],
      growth_stage: ["seed", "sprout", "plant", "bud", "bloom"],
      habit_category: ["nourish", "move", "recover", "care"],
      meal_slot: ["breakfast", "lunch", "dinner", "snack"],
      message_kind: ["encouragement", "weekly_note", "workout_motivation", "personal"],
      photo_pose: ["front", "side", "back", "other"],
      readiness: ["good", "tired", "sore"],
      reminder_kind: [
        "breakfast",
        "lunch",
        "dinner",
        "water",
        "gym",
        "weekly_measurement",
        "weekly_summary",
        "recovery",
        "post_workout",
        "new_note",
      ],
      workout_status: ["in_progress", "completed"],
    },
  },
} as const;
