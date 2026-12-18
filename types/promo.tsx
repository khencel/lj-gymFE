export interface Promo {
    id: number;
    name: string;
    description: string | null;
    membership_discounts: Record<string, number>;
    start_date: string;
    end_date: string;
    is_active: boolean;
    created_by?: number | null;
    created_at?: string;
    updated_at?: string;
}

export interface CreatePromo {
    name: string;
    description: string;
    membership_discounts: Record<string, number>;
    start_date: string;
    end_date: string;
    is_active: boolean;
}