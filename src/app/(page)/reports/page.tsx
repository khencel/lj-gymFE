"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Ban,
    Banknote,
    CalendarDays,
    Clock,
    Download,
    Eye,
    Inbox,
    Receipt,
    UserCheck,
    Users,
    X,
} from "lucide-react";

import { getData, getDataWithParams } from "@/lib/api/apiEndpoint";
// I-adjust ang path ng mga ito ayon sa folder structure mo

import Pagination from "../../../../components/Pagination";

import Loading from "../../../../components/Loading";

import styles from "./Reports.module.css";

import { isLateTimeIn } from "@/services/auth";

/* ------------------------------------------------------------------ */
/* TYPES                                                               */
/* ------------------------------------------------------------------ */

type ApiStaffAttendance = {
    id: number;
    name: string;
    email?: string;
    date: string;
    time_in: string | null;
    time_out: string | null;
    total_hours: number | string | null;
    status?: string;
};

type StaffAttendance = {
    id: number;
    name: string;
    date: string;
    timeIn: string | null;
    timeOut: string | null;
    totalHours: number;
    status: "Completed" | "Currently Working" | "Late";
};

type StaffAttendanceListResponse = {
    count: number;
    next: string | null;
    previous: string | null;
    results: ApiStaffAttendance[];
};

type ApiTransactionItem = {
    id: number;
    item_type: "MEMBERSHIP" | "ADDON";
    item_name: string;
    quantity: number;
    unit_price: string;
    subtotal: string;
};

// Shape galing sa TransactionHistorySerializer (Django)
type ApiTransaction = {
    id: number;
    transaction_no: string;
    created_at: string;
    subtotal: string;
    discount: string;
    total: string; // DRF Decimal = string
    payment_method: string;
    status: "COMPLETED" | "VOIDED" | "CANCELLED";
    member: any | null;
    voucher: any | null;
    items: ApiTransactionItem[];
    payments: { method: string; amount: string; proof?: string | null }[];
    payment_proof?: string | null; // lumang proof field (fallback)
    amount_tendered?: string;
    change?: string;
    promotion_name?: string | null;
    void_reason?: string | null;
    voided_at?: string | null;
};

type TransactionSummary = {
    total_sales: string | number;
    voided_count: number;
};

type TransactionListResponse = {
    count: number;
    next: string | null;
    previous: string | null;
    results: ApiTransaction[];
};

type Transaction = {
    id: number;
    transactionNo: string;
    member: string;
    paymentMethod: string;
    amount: number;
    date: string;
    status: "Completed" | "Voided" | "Cancelled";
    raw: ApiTransaction; // buong data para sa View Details
};

/* ------------------------------------------------------------------ */
/* CONFIG / HELPERS                                                    */
/* ------------------------------------------------------------------ */

// Path ng TransactionHistoryListView sa urls.py (walang "api/" sa unahan,
// dahil nilalagay na iyon ng getData). Palitan kung iba ang route mo.
const TRANSACTIONS_ENDPOINT = "transactions/list";

// Hiwalay na endpoint para sa Total Sales at Voided count
// (walang "api/" sa unahan at walang trailing slash)
const SUMMARY_ENDPOINT = "transactions/summary";

const METHOD_LABELS: Record<string, string> = {
    CASH: "Cash",
    GCASH: "GCash",
    MAYA: "Maya",
    CARD: "Card",
    BANK: "Bank Transfer",
    SPLIT: "Split",
};

const STATUS_LABELS = {
    COMPLETED: "Completed",
    VOIDED: "Voided",
    CANCELLED: "Cancelled",
} as const;

const ITEM_TYPE_LABELS: Record<string, string> = {
    MEMBERSHIP: "Membership",
    ADDON: "Add-on",
};

const txnStatusClass = (status: Transaction["status"]) =>
    status === "Completed" ? styles.present : styles.absent;

const formatCurrency = (amount: number) =>
    amount.toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP",
    });

const formatDateTime = (value: string) =>
    new Date(value).toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
    });

const formatAttendanceTime = (value: string | null) => {
    if (!value) return null;

    return new Date(value).toLocaleTimeString("en-PH", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

const formatAttendanceDate = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);

    if (!year || !month || !day) return value;

    return new Date(year, month - 1, day).toLocaleDateString("en-PH", {
        timeZone: "Asia/Manila",
        month: "short",
        day: "2-digit",
        year: "numeric",
    });
};

const mapStaffAttendance = (
    item: ApiStaffAttendance
): StaffAttendance => {
    const late = isLateTimeIn(item.time_in);

    return {
        id: item.id,
        name: item.name,
        date: item.date,
        timeIn: formatAttendanceTime(item.time_in),
        timeOut: formatAttendanceTime(item.time_out),
        totalHours: Number(item.total_hours ?? 0),

        status: late
            ? "Late"
            : item.time_out
                ? "Completed"
                : "Currently Working",
    };
};

// Kung relative ang URL ng image (hal. "/media/..."), idikit sa API host
const resolveMediaUrl = (url: string) => {
    if (/^https?:\/\//i.test(url)) return url;
    return `${process.env.NEXT_PUBLIC_API_URL ?? ""}${url}`;
};

// ADJUST mo ito ayon sa shape ng MemberSerializer mo
const getMemberName = (m: any): string => {
    if (!m) return "Walk-in";
    const p = m.personal_info ?? m;
    const full = [p.first_name, p.last_name].filter(Boolean).join(" ");
    return full || p.name || p.full_name || `Member #${m.id}`;
};

// ADJUST mo ito ayon sa shape ng VoucherSerializer mo
const getVoucherLabel = (v: any): string => {
    if (!v) return "-";
    return v.code ?? v.voucher_code ?? v.name ?? v.title ?? `Voucher #${v.id}`;
};

const getInitials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase())
        .join("") || "?";

const mapTransaction = (t: ApiTransaction): Transaction => {
    let paymentMethod = METHOD_LABELS[t.payment_method] ?? t.payment_method;

    if (t.payment_method === "SPLIT" && t.payments?.length) {
        paymentMethod = `Split (${t.payments
            .map((p) => METHOD_LABELS[p.method] ?? p.method)
            .join(" + ")})`;
    }

    return {
        id: t.id,
        transactionNo: t.transaction_no,
        member: getMemberName(t.member),
        paymentMethod,
        amount: Number(t.total),
        date: new Date(t.created_at).toLocaleDateString("en-CA"), // YYYY-MM-DD
        status: STATUS_LABELS[t.status] ?? "Completed",
        raw: t,
    };
};

// Ang date filters ay dinadagdag sa endpoint query string.
// Ang getData na ang magdadagdag ng page, page_size, at search.
const buildEndpoint = (dateFrom: string, dateTo: string) => {
    const params = new URLSearchParams();
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);

    const query = params.toString();
    return query ? `${TRANSACTIONS_ENDPOINT}?${query}` : TRANSACTIONS_ENDPOINT;
};

/* ---------------- Quick date presets ---------------- */

// YYYY-MM-DD gamit ang LOCAL time (hindi UTC)
const toDateInput = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

type PresetKey = "today" | "last7" | "month";

const PRESETS: { key: PresetKey; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "last7", label: "Last 7 days" },
    { key: "month", label: "This month" },
];

const getPresetRange = (key: PresetKey): [string, string] => {
    const today = new Date();
    const to = toDateInput(today);

    if (key === "today") return [to, to];

    if (key === "last7") {
        const from = new Date(today);
        from.setDate(today.getDate() - 6);
        return [toDateInput(from), to];
    }

    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    return [toDateInput(first), to];
};

/* ------------------------------------------------------------------ */
/* SMALL UI PIECES                                                     */
/* ------------------------------------------------------------------ */

function DateField({
    label,
    value,
    onChange,
    min,
    max,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    min?: string;
    max?: string;
}) {
    return (
        <div>
            <label className={styles.filterLabel}>{label}</label>
            <div className={styles.fieldWrap}>
                <span className={styles.fieldIcon}>
                    <CalendarDays size={16} />
                </span>
                <input
                    type="date"
                    className={`${styles.fieldInput} ${styles.dateInput} ${
                        value ? "" : styles.dateEmpty
                    }`}
                    value={value}
                    min={min}
                    max={max}
                    onChange={(e) => onChange(e.target.value)}
                />
            </div>
        </div>
    );
}

function SummaryCard({
    icon,
    tone,
    label,
    value,
}: {
    icon: React.ReactNode;
    tone: "blue" | "green" | "amber" | "red";
    label: string;
    value: React.ReactNode;
}) {
    const toneClass = {
        blue: styles.iconBlue,
        green: styles.iconGreen,
        amber: styles.iconAmber,
        red: styles.iconRed,
    }[tone];

    return (
        <div className={styles.summaryCard}>
            <div className={`${styles.summaryIcon} ${toneClass}`}>{icon}</div>
            <div>
                <p className={styles.summaryLabel}>{label}</p>
                <p className={styles.summaryValue}>{value}</p>
            </div>
        </div>
    );
}

function TableState({
    colSpan,
    children,
}: {
    colSpan: number;
    children: React.ReactNode;
}) {
    return (
        <tr>
            <td colSpan={colSpan} className={styles.stateCell}>
                <div className={styles.stateBox}>{children}</div>
            </td>
        </tr>
    );
}

/* ------------------------------------------------------------------ */
/* TRANSACTION DETAILS MODAL                                           */
/* ------------------------------------------------------------------ */

function TransactionDetailsModal({
    transaction,
    onClose,
}: {
    transaction: Transaction;
    onClose: () => void;
}) {
    const t = transaction.raw;

    // Isara gamit ang Esc key
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);

    const total = Number(t.total);
    const subtotal = Number(t.subtotal);
    const discount = Number(t.discount ?? 0);

    const paidFromLines = (t.payments ?? []).reduce(
        (sum, p) => sum + Number(p.amount),
        0
    );
    const amountPaid =
        t.amount_tendered !== undefined ? Number(t.amount_tendered) : paidFromLines;
    const change =
        t.change !== undefined
            ? Number(t.change)
            : Math.max(0, amountPaid - total);

    // Payment proofs (online payments lang: GCash / Maya / Bank Transfer)
    const proofs = (t.payments ?? [])
        .filter((p) => p.proof)
        .map((p) => ({
            label: METHOD_LABELS[p.method] ?? p.method,
            url: resolveMediaUrl(p.proof as string),
        }));

    // Fallback para sa mga lumang transaction na nasa payment_proof field lang ang proof
    if (proofs.length === 0 && t.payment_proof) {
        proofs.push({
            label: METHOD_LABELS[t.payment_method] ?? t.payment_method,
            url: resolveMediaUrl(t.payment_proof),
        });
    }

    return (
        <div className={styles.modalBackdrop} onClick={onClose}>
            <div
                className={styles.modalCard}
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className={styles.modalHeader}>
                    <div>
                        <h5 className={styles.modalTitle}>Transaction Details</h5>
                        <span className={styles.modalSub}>{t.transaction_no}</span>
                    </div>

                    <button
                        type="button"
                        className={styles.iconBtn}
                        aria-label="Close"
                        onClick={onClose}
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Body */}
                <div className={styles.modalBody}>
                    {/* General info */}
                    <div className={styles.infoGrid}>
                        <div>
                            <span className={styles.infoLabel}>Date &amp; Time</span>
                            <span className={styles.infoValue}>
                                {formatDateTime(t.created_at)}
                            </span>
                        </div>

                        <div>
                            <span className={styles.infoLabel}>Status</span>
                            <span
                                className={`${styles.status} ${txnStatusClass(
                                    transaction.status
                                )}`}
                            >
                                {transaction.status}
                            </span>
                        </div>

                        <div>
                            <span className={styles.infoLabel}>Member</span>
                            <span className={styles.infoValue}>{transaction.member}</span>
                        </div>

                        <div>
                            <span className={styles.infoLabel}>Payment Method</span>
                            <span className={styles.infoValue}>
                                {transaction.paymentMethod}
                            </span>
                        </div>

                        {t.voucher && (
                            <div>
                                <span className={styles.infoLabel}>Voucher</span>
                                <span className={styles.infoValue}>
                                    {getVoucherLabel(t.voucher)}
                                </span>
                            </div>
                        )}

                        {t.promotion_name && (
                            <div>
                                <span className={styles.infoLabel}>Promotion</span>
                                <span className={styles.infoValue}>
                                    {t.promotion_name}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Void info */}
                    {transaction.status === "Voided" && (
                        <div className={styles.voidBox}>
                            <strong>This transaction was voided.</strong>
                            {t.void_reason && <div>Reason: {t.void_reason}</div>}
                            {t.voided_at && (
                                <div>Voided at: {formatDateTime(t.voided_at)}</div>
                            )}
                        </div>
                    )}

                    {/* Items */}
                    <div className={styles.section}>
                        <h6 className={styles.sectionTitle}>Items</h6>
                        <div className={styles.miniTableWrap}>
                            <table className={styles.miniTable}>
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Type</th>
                                        <th className={styles.right}>Qty</th>
                                        <th className={styles.right}>Unit Price</th>
                                        <th className={styles.right}>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(t.items ?? []).map((item) => (
                                        <tr key={item.id}>
                                            <td className={styles.cellStrong}>
                                                {item.item_name}
                                            </td>
                                            <td>
                                                {ITEM_TYPE_LABELS[item.item_type] ??
                                                    item.item_type}
                                            </td>
                                            <td className={styles.right}>
                                                {item.quantity}
                                            </td>
                                            <td className={styles.right}>
                                                {formatCurrency(Number(item.unit_price))}
                                            </td>
                                            <td className={styles.right}>
                                                {formatCurrency(Number(item.subtotal))}
                                            </td>
                                        </tr>
                                    ))}

                                    {(t.items ?? []).length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className={`${styles.muted} ${styles.right}`}
                                                style={{ textAlign: "center" }}
                                            >
                                                No items.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Payments */}
                    <div className={styles.section}>
                        <h6 className={styles.sectionTitle}>Payments</h6>
                        <div className={styles.miniTableWrap}>
                            <table className={styles.miniTable}>
                                <thead>
                                    <tr>
                                        <th>Method</th>
                                        <th className={styles.right}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(t.payments ?? []).map((p, index) => (
                                        <tr key={`${p.method}-${index}`}>
                                            <td>
                                                <span className={styles.methodBadge}>
                                                    {METHOD_LABELS[p.method] ?? p.method}
                                                </span>
                                            </td>
                                            <td className={`${styles.right} ${styles.amount}`}>
                                                {formatCurrency(Number(p.amount))}
                                            </td>
                                        </tr>
                                    ))}

                                    {(t.payments ?? []).length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={2}
                                                className={styles.muted}
                                                style={{ textAlign: "center" }}
                                            >
                                                No payment records.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Payment Proof (online payments lang) */}
                    {proofs.length > 0 && (
                        <div className={styles.section}>
                            <h6 className={styles.sectionTitle}>Payment Proof</h6>

                            <div className={styles.proofGrid}>
                                {proofs.map((proof, index) => (
                                    <div
                                        className={styles.proofCard}
                                        key={`${proof.label}-${index}`}
                                    >
                                        <span className={styles.proofLabel}>
                                            {proof.label}
                                        </span>

                                        <a
                                            href={proof.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Click to open full size"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={proof.url}
                                                alt={`${proof.label} payment proof`}
                                                className={styles.proofImg}
                                            />
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Totals */}
                    <div className={styles.totalsBox}>
                        <div className={styles.totalsRow}>
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>

                        <div className={styles.totalsRow}>
                            <span>Discount</span>
                            <span>
                                {discount > 0 ? "- " : ""}
                                {formatCurrency(discount)}
                            </span>
                        </div>

                        <div className={styles.grandTotal}>
                            <span>Total</span>
                            <span>{formatCurrency(total)}</span>
                        </div>

                        <div className={styles.totalsRow}>
                            <span>Amount Paid</span>
                            <span>{formatCurrency(amountPaid)}</span>
                        </div>

                        <div className={styles.totalsRow}>
                            <span>Change</span>
                            <span>{formatCurrency(change)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className={styles.modalFooter}>
                    <button type="button" className={styles.btnGhost} onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function ReportPage() {
    const [activeTab, setActiveTab] = useState<"staff" | "transactions">("staff");
    const [search, setSearch] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    // Transactions (server-side pagination)
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [summary, setSummary] = useState({ totalSales: 0, voidedCount: 0 });
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState("");

    // Staff attendance (API)
    const [staffData, setStaffData] = useState<StaffAttendance[]>([]);
    const [staffLoading, setStaffLoading] = useState(false);
    const [staffError, setStaffError] = useState("");
    const [staffPage, setStaffPage] = useState(1);
    const [staffPageSize, setStaffPageSize] = useState(10);
    const [staffTotalCount, setStaffTotalCount] = useState(0);
    const staffTotalPages = Math.ceil(staffTotalCount / staffPageSize);

    // Piniling transaction para sa View Details
    const [selectedTransaction, setSelectedTransaction] =
        useState<Transaction | null>(null);

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);

    const totalPages = Math.ceil(totalCount / pageSize);

    /* ---------------- FETCH TRANSACTIONS ---------------- */

    useEffect(() => {
        if (activeTab !== "transactions") return;

        let cancelled = false;

        const timeout = setTimeout(async () => {
            try {
                setLoading(true);
                setError("");

                const summaryParams: Record<string, string> = {};
                if (dateFrom) summaryParams.date_from = dateFrom;
                if (dateTo) summaryParams.date_to = dateTo;
                if (search.trim()) summaryParams.search = search.trim();

                const [res, sum] = await Promise.all([
                    getData<ApiTransaction>(
                        buildEndpoint(dateFrom, dateTo),
                        page,
                        pageSize,
                        search
                    ) as unknown as Promise<TransactionListResponse>,
                    getDataWithParams<TransactionSummary>(
                        SUMMARY_ENDPOINT,
                        summaryParams
                    ),
                ]);

                if (cancelled) return;

                setTransactions(res.results.map(mapTransaction));
                setTotalCount(res.count);
                setSummary({
                    totalSales: Number(sum.total_sales ?? 0),
                    voidedCount: Number(sum.voided_count ?? 0),
                });
            } catch (err) {
                if (cancelled) return;
                console.error("Error fetching transactions:", err);
                setError(
                    err instanceof Error ? err.message : "Failed to load transactions."
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 400);

        return () => {
            cancelled = true;
            clearTimeout(timeout);
        };
    }, [activeTab, page, pageSize, search, dateFrom, dateTo]);

    /* ---------------- FETCH STAFF ATTENDANCE ---------------- */

    useEffect(() => {
        if (activeTab !== "staff") return;

        let cancelled = false;

        const timeout = setTimeout(async () => {
            try {
                setStaffLoading(true);
                setStaffError("");

                const params: Record<string, string> = {
                    page: String(staffPage),
                    page_size: String(staffPageSize),
                };
                if (search.trim()) params.search = search.trim();
                if (dateFrom) params.date_from = dateFrom;
                if (dateTo) params.date_to = dateTo;

                const response = await getDataWithParams<StaffAttendanceListResponse>(
                    "staff-attendance",
                    params
                );

                if (cancelled) return;

                setStaffData((response.results ?? []).map(mapStaffAttendance));
                setStaffTotalCount(response.count ?? 0);
            } catch (err) {
                if (cancelled) return;
                console.error("Error fetching staff attendance:", err);
                setStaffError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load staff attendance."
                );
            } finally {
                if (!cancelled) setStaffLoading(false);
            }
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timeout);
        };
    }, [activeTab, search, dateFrom, dateTo, staffPage, staffPageSize]);

    const staffSummary = useMemo(() => ({
        total: staffTotalCount,

        completed: staffData.filter(
            (item) => item.status === "Completed"
        ).length,

        working: staffData.filter(
            (item) => item.status === "Currently Working"
        ).length,

        late: staffData.filter(
            (item) => item.status === "Late"
        ).length,

        totalHours: staffData.reduce(
            (total, item) => total + item.totalHours,
            0
        ),
    }), [staffData, staffTotalCount]);

    /* ---------------- HANDLERS ---------------- */

    const handleTabChange = (tab: "staff" | "transactions") => {
        setActiveTab(tab);
        setSearch("");
        setPage(1);
        setStaffPage(1);
        setSelectedTransaction(null);
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);
        setPage(1);
        setStaffPage(1);
    };

    const handleDateFromChange = (value: string) => {
        setDateFrom(value);
        setPage(1);
        setStaffPage(1);
    };

    const handleDateToChange = (value: string) => {
        setDateTo(value);
        setPage(1);
        setStaffPage(1);
    };

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    const applyPreset = (key: PresetKey) => {
        const [from, to] = getPresetRange(key);
        setDateFrom(from);
        setDateTo(to);
        setPage(1);
        setStaffPage(1);
    };

    const clearDates = () => {
        setDateFrom("");
        setDateTo("");
        setPage(1);
        setStaffPage(1);
    };

    const isPresetActive = (key: PresetKey) => {
        const [from, to] = getPresetRange(key);
        return dateFrom === from && dateTo === to;
    };

    /* ---------------- EXPORT ---------------- */

    const downloadCSV = (
        headers: string[],
        rows: string[][],
        filename: string
    ) => {
        const csv = [headers, ...rows]
            .map((row) =>
                row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
            )
            .join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    };

    // Kinukuha lahat ng pages (hindi lang ang kasalukuyang page) para sa export
    const fetchAllTransactions = async (): Promise<Transaction[]> => {
        const endpoint = buildEndpoint(dateFrom, dateTo);
        const all: ApiTransaction[] = [];
        let currentPage = 1;

        while (true) {
            const res = (await getData<ApiTransaction>(
                endpoint,
                currentPage,
                100,
                search
            )) as unknown as TransactionListResponse;

            all.push(...res.results);

            if (res.results.length === 0 || all.length >= res.count) break;
            currentPage += 1;
        }

        return all.map(mapTransaction);
    };

    const exportCSV = async () => {
        if (activeTab === "staff") {
            try {
                setExporting(true);
                const all: ApiStaffAttendance[] = [];
                let currentPage = 1;
                let count = 0;

                do {
                    const params: Record<string, string> = {
                        page: String(currentPage),
                        page_size: "100",
                    };
                    if (search.trim()) params.search = search.trim();
                    if (dateFrom) params.date_from = dateFrom;
                    if (dateTo) params.date_to = dateTo;

                    const response = await getDataWithParams<StaffAttendanceListResponse>(
                        "staff-attendance",
                        params
                    );
                    all.push(...(response.results ?? []));
                    count = response.count ?? all.length;
                    currentPage += 1;
                } while (all.length < count);

                downloadCSV(
                    ["Staff", "Date", "Time In", "Time Out", "Total Hours", "Status"],
                    all.map((apiItem) => {
                        const item = mapStaffAttendance(apiItem);
                        return [item.name, item.date, item.timeIn ?? "-", item.timeOut ?? "-", item.totalHours.toFixed(2), item.status];
                    }),
                    "staff-attendance-report.csv"
                );
            } catch (err) {
                console.error("Staff attendance export error:", err);
                setStaffError(err instanceof Error ? err.message : "Failed to export attendance report.");
            } finally {
                setExporting(false);
            }
            return;
        }

        try {
            setExporting(true);

            const all = await fetchAllTransactions();

            downloadCSV(
                [
                    "Transaction No",
                    "Member",
                    "Payment Method",
                    "Amount",
                    "Date",
                    "Status",
                ],
                all.map((item) => [
                    item.transactionNo,
                    item.member,
                    item.paymentMethod,
                    item.amount.toString(),
                    item.date,
                    item.status,
                ]),
                "transaction-history-report.csv"
            );
        } catch (err) {
            console.error("Export error:", err);
            setError(err instanceof Error ? err.message : "Failed to export report.");
        } finally {
            setExporting(false);
        }
    };

    /* ---------------- RENDER ---------------- */

    return (
        <div className={styles.reportPage}>
            {/* Header */}
            <div className={styles.pageHeader}>
                <div>
                    <h1 className={styles.pageTitle}>Reports</h1>
                    <p className={styles.pageSubtitle}>
                        Staff attendance and transaction history.
                    </p>
                </div>
            </div>

            {/* Report Tabs */}
            <div className={styles.tabs}>
                <button
                    className={activeTab === "staff" ? styles.activeTab : ""}
                    onClick={() => handleTabChange("staff")}
                >
                    <Users size={17} />
                    Staff Attendance
                </button>

                <button
                    className={activeTab === "transactions" ? styles.activeTab : ""}
                    onClick={() => handleTabChange("transactions")}
                >
                    <Receipt size={17} />
                    Transaction History
                </button>
            </div>

            {/* Filters */}
            <div className={styles.filterCard}>
                <div className={styles.filterGrid}>
                    <div className={styles.filterSearch}>
                        <label className={styles.filterLabel}>Search</label>
                        <div className={styles.fieldWrap}>
                            {/* <span className={styles.fieldIcon}>
                                <Search size={16} />
                            </span> */}
                            <input
                                type="text"
                                className={styles.fieldInput}
                                placeholder={
                                    activeTab === "staff"
                                        ? "Search staff name..."
                                        : "Search transaction"
                                }
                                value={search}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                        </div>
                    </div>

                    <DateField
                        label="Date From"
                        value={dateFrom}
                        max={dateTo || undefined}
                        onChange={handleDateFromChange}
                    />

                    <DateField
                        label="Date To"
                        value={dateTo}
                        min={dateFrom || undefined}
                        onChange={handleDateToChange}
                    />

                    <button
                        className={styles.exportBtn}
                        onClick={exportCSV}
                        disabled={exporting || (activeTab === "staff" && staffLoading) || (activeTab === "transactions" && loading)}
                    >
                        <Download size={16} />
                        {exporting ? "Exporting..." : "Export"}
                    </button>
                </div>

                {/* Quick date ranges */}
                <div className={styles.quickRow}>
                    <span className={styles.quickLabel}>Quick range:</span>

                    {PRESETS.map((preset) => (
                        <button
                            key={preset.key}
                            type="button"
                            className={`${styles.chip} ${
                                isPresetActive(preset.key) ? styles.chipActive : ""
                            }`}
                            onClick={() => applyPreset(preset.key)}
                        >
                            {preset.label}
                        </button>
                    ))}

                    {(dateFrom || dateTo) && (
                        <button
                            type="button"
                            className={`${styles.chip} ${styles.chipClear}`}
                            onClick={clearDates}
                        >
                            <X size={13} />
                            Clear dates
                        </button>
                    )}
                </div>
            </div>

            {/* ============================ STAFF ============================ */}
            {activeTab === "staff" && (
                <>
                    <div className={styles.summaryGrid}>
                        <SummaryCard
                            tone="blue"
                            icon={<Users size={22} />}
                            label="Total Records"
                            value={staffSummary.total}
                        />
                        <SummaryCard
                            tone="green"
                            icon={<UserCheck size={22} />}
                            label="Completed (Page)"
                            value={staffSummary.completed}
                        />
                        <SummaryCard
                            tone="amber"
                            icon={<Clock size={22} />}
                            label="Currently Working (Page)"
                            value={staffSummary.working}
                        />
                        <SummaryCard
                            tone="blue"
                            icon={<Clock size={22} />}
                            label="Total Hours (Page)"
                            value={`${staffSummary.totalHours.toFixed(2)} hrs`}
                        />
                        <SummaryCard
                            tone="red"
                            icon={<Clock size={22} />}
                            label="Late Time In (Page)"
                            value={staffSummary.late}
                        />
                    </div>

                    <div className={styles.reportCard}>
                        <div className={styles.cardHeader}>
                            <div>
                                <h5 className={styles.cardTitle}>Staff Attendance</h5>
                                <span className={styles.cardSub}>
                                    Staff time in and time out records.
                                </span>
                            </div>
                            <div className={styles.cardIcon}>
                                <Clock size={20} />
                            </div>
                        </div>

                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Staff Name</th>
                                        <th>Date</th>
                                        <th>Time In</th>
                                        <th>Time Out</th>
                                        <th>Total Hours</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {staffLoading ? (
                                        <TableState colSpan={6}>
                                            <div className={styles.spinner} />
                                            Loading attendance records...
                                        </TableState>
                                    ) : staffError ? (
                                        <TableState colSpan={6}>
                                            <div className={styles.stateIcon}>
                                                <Ban size={22} />
                                            </div>
                                            <span className={styles.errorText}>{staffError}</span>
                                        </TableState>
                                    ) : staffData.length === 0 ? (
                                        <TableState colSpan={6}>
                                            <div className={styles.stateIcon}>
                                                <Inbox size={22} />
                                            </div>
                                            No attendance records found.
                                        </TableState>
                                    ) : (
                                        staffData.map((item) => (
                                            <tr key={item.id}>
                                                <td>
                                                    <div className={styles.person}>
                                                        <span className={styles.avatar}>
                                                            {getInitials(item.name)}
                                                        </span>
                                                        <span className={styles.cellStrong}>
                                                            {item.name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>{formatAttendanceDate(item.date)}</td>
                                                <td>{item.timeIn ?? "-"}</td>
                                                <td>{item.timeOut ?? "-"}</td>
                                                <td>
                                                    {item.timeOut
                                                        ? `${item.totalHours.toFixed(2)} hrs`
                                                        : "-"}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`${styles.status} ${
                                                            item.status === "Completed"
                                                                ? styles.present
                                                                : item.status === "Late"
                                                                    ? styles.absent
                                                                    : styles.late
                                                        }`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Staff Attendance Pagination */}
                        <div className={styles.cardFooter}>
                            <div className={styles.pageSize}>
                                <span>Show</span>
                                <select
                                    className={styles.pageSizeSelect}
                                    value={staffPageSize}
                                    onChange={(e) => {
                                        setStaffPageSize(Number(e.target.value));
                                        setStaffPage(1);
                                    }}
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                                <span className={styles.muted}>
                                    {staffTotalCount > 0
                                        ? `Showing ${(staffPage - 1) * staffPageSize + 1}-${Math.min(staffPage * staffPageSize, staffTotalCount)} of ${staffTotalCount}`
                                        : "0 records"}
                                </span>
                            </div>
                            <Pagination
                                currentPage={staffPage}
                                totalPages={staffTotalPages}
                                onPageChange={setStaffPage}
                            />
                        </div>
                    </div>
                </>
            )}

            {/* ========================= TRANSACTIONS ========================= */}
            {activeTab === "transactions" && (
                <>
                    <div className={styles.summaryGrid}>
                        <SummaryCard
                            tone="blue"
                            icon={<Receipt size={22} />}
                            label="Total Transactions"
                            value={totalCount}
                        />
                        <SummaryCard
                            tone="green"
                            icon={<Banknote size={22} />}
                            label="Total Sales"
                            value={formatCurrency(summary.totalSales)}
                        />
                        <SummaryCard
                            tone="red"
                            icon={<Ban size={22} />}
                            label="Voided Transactions"
                            value={summary.voidedCount}
                        />
                    </div>

                    <div className={styles.reportCard}>
                        <div className={styles.cardHeader}>
                            <div>
                                <h5 className={styles.cardTitle}>Transaction History</h5>
                                <span className={styles.cardSub}>
                                    All sales, including voided transactions.
                                </span>
                            </div>
                            <div className={styles.cardIcon}>
                                <Receipt size={20} />
                            </div>
                        </div>

                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Transaction No.</th>
                                        <th>Member</th>
                                        <th>Payment Method</th>
                                        <th>Amount</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th className={styles.right}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <TableState colSpan={7}>
                                            <div className={styles.spinner} />
                                            Loading transactions...
                                        </TableState>
                                    ) : error ? (
                                        <TableState colSpan={7}>
                                            <div className={styles.stateIcon}>
                                                <Ban size={22} />
                                            </div>
                                            <span className={styles.errorText}>{error}</span>
                                        </TableState>
                                    ) : transactions.length === 0 ? (
                                        <TableState colSpan={7}>
                                            <div className={styles.stateIcon}>
                                                <Inbox size={22} />
                                            </div>
                                            No transactions found.
                                        </TableState>
                                    ) : (
                                        transactions.map((item) => (
                                            <tr key={item.id}>
                                                <td className={styles.txnNo}>
                                                    {item.transactionNo}
                                                </td>
                                                <td>
                                                    <div className={styles.person}>
                                                        <span
                                                            className={`${styles.avatar} ${
                                                                item.member === "Walk-in"
                                                                    ? styles.avatarMuted
                                                                    : ""
                                                            }`}
                                                        >
                                                            {getInitials(item.member)}
                                                        </span>
                                                        <span
                                                            className={
                                                                item.member === "Walk-in"
                                                                    ? styles.muted
                                                                    : styles.cellStrong
                                                            }
                                                        >
                                                            {item.member}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={styles.methodBadge}>
                                                        {item.paymentMethod}
                                                    </span>
                                                </td>
                                                <td className={styles.amount}>
                                                    {formatCurrency(item.amount)}
                                                </td>
                                                <td>{item.date}</td>
                                                <td>
                                                    <span
                                                        className={`${styles.status} ${txnStatusClass(
                                                            item.status
                                                        )}`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td className={styles.right}>
                                                    <button
                                                        className={styles.iconBtn}
                                                        title="View Details"
                                                        aria-label="View Details"
                                                        onClick={() =>
                                                            setSelectedTransaction(item)
                                                        }
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className={styles.cardFooter}>
                            <div className={styles.pageSize}>
                                <span>Show</span>

                                <select
                                    className={styles.pageSizeSelect}
                                    value={pageSize}
                                    onChange={(e) =>
                                        handlePageSizeChange(Number(e.target.value))
                                    }
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>

                                <span>entries</span>
                            </div>

                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                            />
                        </div>
                    </div>
                </>
            )}

            {/* View Details Modal */}
            {selectedTransaction && (
                <TransactionDetailsModal
                    transaction={selectedTransaction}
                    onClose={() => setSelectedTransaction(null)}
                />
            )}

            <Loading loading={loading || staffLoading || exporting} />
        </div>
    );
}