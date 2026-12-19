
export interface RevenueData {
    name: string;
    revenue: number;
    members: number;
}

export interface RevenueSummary {
    week: RevenueData[];
    month: RevenueData[];
    year: RevenueData[];
}

export interface ExpiringMember {
    member_id: number;
    member_membership_id: number;
    first_name: string;
    last_name: string;
    email: string;
    contact_number: string;
    profile_picture: string;
    membership: string;
    start_date: string;
    end_date: string;
    days_left: number;
}

export interface TransactionItem {
    id: number;
    item_type: string;
    membership_id: number | null;
    addon_id: number | null;
    item_name: string;
    quantity: number;
    unit_price: string;
    subtotal: string;
}

export interface TransactionPayment {
    method: string;
    amount: string;
}

export interface TransactionMember {
    id: number;
    personal_info: {
        email: string;
        gender: string;
        address: string;
        last_name: string;
        first_name: string;
        date_of_birth: string;
        contact_number: string;
    };
}

export interface Transaction {
    id: number;
    transaction_no: string;
    created_at: string;
    subtotal: string;
    discount: string;
    total: string;
    payment_method: string;
    status: string;
    member: TransactionMember;
    voucher: number | null;
    items: TransactionItem[];
    payments: TransactionPayment[];
}

export interface DashboardData {
    member: number;
    active_member: number;
    todays_revenue: number;

    expiring_soon: ExpiringMember[];
    expiring_soon_count: number;

    get_revenue_data: RevenueSummary;

    transaction: Transaction[];
    new_members:number
    new_members_last_month:number
}
