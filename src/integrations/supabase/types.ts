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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      assinaturas: {
        Row: {
          created_at: string
          garantia_seguidos: number
          gratis_ate: string | null
          id: string
          pagamento_confirmado: boolean
          profissional_id: string
          situacao: string
          updated_at: string
          valido_ate: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          garantia_seguidos?: number
          gratis_ate?: string | null
          id?: string
          pagamento_confirmado?: boolean
          profissional_id: string
          situacao?: string
          updated_at?: string
          valido_ate?: string | null
        }
        Update: {
          created_at?: string
          garantia_seguidos?: number
          gratis_ate?: string | null
          id?: string
          pagamento_confirmado?: boolean
          profissional_id?: string
          situacao?: string
          updated_at?: string
          valido_ate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: true
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          autor_id: string | null
          comentario: string
          created_at: string
          id: string
          nota: number
          profissional_id: string
          publicada: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          comentario?: string
          created_at?: string
          id?: string
          nota: number
          profissional_id: string
          publicada?: boolean
          updated_at?: string
        }
        Update: {
          autor_id?: string | null
          comentario?: string
          created_at?: string
          id?: string
          nota?: number
          profissional_id?: string
          publicada?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_visitantes: {
        Row: {
          avaliacao_id: string
          created_at: string
          nome: string
          profissional_id: string
          rede_hash: string
          updated_at: string
          visitante_id: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          created_at?: string
          nome: string
          profissional_id: string
          rede_hash: string
          updated_at?: string
          visitante_id: string
        }
        Update: {
          avaliacao_id?: string
          created_at?: string
          nome?: string
          profissional_id?: string
          rede_hash?: string
          updated_at?: string
          visitante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_visitantes_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: true
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_visitantes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      buscas: {
        Row: {
          created_at: string
          id: number
          termo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          termo: string
        }
        Update: {
          created_at?: string
          id?: never
          termo?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          created_at: string
          id: string
          nome: string
          oculto: boolean
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          oculto?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          oculto?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      cidades: {
        Row: {
          created_at: string
          estado: string
          id: string
          nome: string
          oculto: boolean
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado: string
          id?: string
          nome: string
          oculto?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: string
          nome?: string
          oculto?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      cliques: {
        Row: {
          created_at: string
          id: string
          profissional_id: string
          tipo: string
          updated_at: string
          visitante: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profissional_id: string
          tipo?: string
          updated_at?: string
          visitante?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          profissional_id?: string
          tipo?: string
          updated_at?: string
          visitante?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cliques_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      denuncias: {
        Row: {
          autor_id: string
          avaliacao_id: string | null
          created_at: string
          id: string
          motivo: string
          profissional_id: string
          situacao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          avaliacao_id?: string | null
          created_at?: string
          id?: string
          motivo: string
          profissional_id: string
          situacao?: string
          updated_at?: string
        }
        Update: {
          autor_id?: string
          avaliacao_id?: string | null
          created_at?: string
          id?: string
          motivo?: string
          profissional_id?: string
          situacao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "denuncias_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "denuncias_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "denuncias_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      garantia_config: {
        Row: {
          ativa: boolean
          id: boolean
          max_seguidos: number
          meta_destaque: number
          meta_normal: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          id?: boolean
          max_seguidos?: number
          meta_destaque?: number
          meta_normal?: number
        }
        Update: {
          ativa?: boolean
          id?: boolean
          max_seguidos?: number
          meta_destaque?: number
          meta_normal?: number
        }
        Relationships: []
      }
      mercados: {
        Row: {
          cidade_id: string
          created_at: string
          id: string
          latitude: number
          longitude: number
          nome: string
          tipo: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          cidade_id: string
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          nome: string
          tipo?: string
          whatsapp?: string
        }
        Update: {
          cidade_id?: string
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          nome?: string
          tipo?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "mercados_cidade_id_fkey"
            columns: ["cidade_id"]
            isOneToOne: false
            referencedRelation: "cidades"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          created_at: string
          mp_payment_id: string
          plano: string
          profissional_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          mp_payment_id: string
          plano: string
          profissional_id: string
          valor: number
        }
        Update: {
          created_at?: string
          mp_payment_id?: string
          plano?: string
          profissional_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nome?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      profissionais: {
        Row: {
          aceite_em: string | null
          aprovado: boolean
          atendimento: string
          autorizou_divulgacao: boolean
          bairro: string
          cardapio: Json | null
          categoria_id: string
          cidade_id: string
          created_at: string
          descricao: string
          destaque: boolean
          fotos: string[]
          horario: string
          id: string
          instagram: string
          latitude: number | null
          longitude: number | null
          nome: string
          politica_versao: string | null
          profissao: string
          promocao: Json | null
          situacao: string
          updated_at: string
          user_id: string
          vagas: NonNullable<Json>
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          aceite_em?: string | null
          aprovado?: boolean
          atendimento?: string
          autorizou_divulgacao?: boolean
          bairro?: string
          cardapio?: Json | null
          categoria_id: string
          cidade_id: string
          created_at?: string
          descricao?: string
          destaque?: boolean
          fotos?: string[]
          horario?: string
          id?: string
          instagram?: string
          latitude?: number | null
          longitude?: number | null
          nome: string
          politica_versao?: string | null
          profissao: string
          promocao?: Json | null
          situacao?: string
          updated_at?: string
          user_id: string
          vagas?: NonNullable<Json>
          whatsapp: string
        }
        Update: {
          aceite_em?: string | null
          aprovado?: boolean
          atendimento?: string
          autorizou_divulgacao?: boolean
          bairro?: string
          cardapio?: Json | null
          categoria_id?: string
          cidade_id?: string
          created_at?: string
          descricao?: string
          destaque?: boolean
          fotos?: string[]
          horario?: string
          id?: string
          instagram?: string
          latitude?: number | null
          longitude?: number | null
          nome?: string
          politica_versao?: string | null
          profissao?: string
          promocao?: Json | null
          situacao?: string
          updated_at?: string
          user_id?: string
          vagas?: NonNullable<Json>
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "profissionais_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profissionais_cidade_id_fkey"
            columns: ["cidade_id"]
            isOneToOne: false
            referencedRelation: "cidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profissionais_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      respostas_avaliacoes: {
        Row: {
          autor_id: string
          avaliacao_id: string
          created_at: string
          id: string
          profissional_id: string
          resposta: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          avaliacao_id: string
          created_at?: string
          id?: string
          profissional_id: string
          resposta: string
          updated_at?: string
        }
        Update: {
          autor_id?: string
          avaliacao_id?: string
          created_at?: string
          id?: string
          profissional_id?: string
          resposta?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "respostas_avaliacoes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respostas_avaliacoes_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: true
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respostas_avaliacoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profissionais"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirmar_pagamento: {
        Args: { _mp_id: string; _plano: string; _prof: string; _valor: number }
        Returns: boolean
      }
      enviar_avaliacao_visitante: {
        Args: {
          _comentario: string
          _nome: string
          _nota: number
          _profissional: string
          _rede: string
          _visitante: string
        }
        Returns: string
      }
      mais_procuradas: {
        Args: Record<PropertyKey, never>
        Returns: {
          termo: string
          total: number
        }[]
      }
      situacao_garantia: {
        Args: { _prof: string }
        Returns: {
          ativa: boolean
          contatos: number
          fim: string
          max_seguidos: number
          meta: number
          perfil_completo: boolean
          seguidos: number
        }[]
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
