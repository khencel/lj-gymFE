import type { Member } from "./members";
import type {Voucher} from "./voucher";

export interface Transaction{
    id: number;
    transaction_no: string;
    transaction_date: string;
    total_amount: number;
    amount_tendered: number;
    change_amount: number;
    payment_method: {
        id: number;
        name: string;
    } | null;
    success: boolean;
    message: string;
    change: number;
}


export interface CreateTransactionPayload {
    member_id: number | null;
    membership_id: number | null;
    addons: {
        addon_id: number;
        quantity: number;
    }[];
    voucher_id: number | null;
    promotion_id: number | null;
    payment_method: string;
    amount_tendered: number;
}


export interface TransactionHistoryItem {
  id: number;
  transaction_no: string;
  created_at: string;
  subtotal: string;
  discount: string;
  total: string;
  payment_method: string;
  status: "COMPLETED" | "VOIDED" | "CANCELLED";
  member: Member | null;
  voucher: Voucher | null;
  items: {
    id: number;
    item_type: "MEMBERSHIP" | "ADDON";
    membership_id: number | null;
    addon_id: number | null;
    item_name: string;
    quantity: number;
    unit_price: string;
    subtotal: string;
  }[];
  payments: { method: string; amount: string }[];
}

export interface VoidPayload {
  email: string;
  password: string;
  reason: string;
}