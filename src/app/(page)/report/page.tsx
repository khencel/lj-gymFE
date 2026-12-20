
"use client";

import { useMemo, useState } from "react";
import {
    Clock,
    Users,
    Receipt,
    Search,
    Download,
    CalendarDays,
} from "lucide-react";

import styles from "./Reports.module.css";

type StaffAttendance = {
    id: number;
    name: string;
    position: string;
    date: string;
    timeIn: string | null;
    timeOut: string | null;
    status: "Present" | "Late" | "Absent";
};

type Transaction = {
    id: number;
    transactionNo: string;
    member: string;
    paymentMethod: string;
    amount: number;
    date: string;
    status: "Completed" | "Voided";
};

// Sample data - replace with Django API data
const staffData: StaffAttendance[] = [
    {
        id: 1,
        name: "John Doe",
        position: "Gym Staff",
        date: "2026-12-19",
        timeIn: "08:00 AM",
        timeOut: "05:00 PM",
        status: "Present",
    },
    {
        id: 2,
        name: "Jane Smith",
        position: "Cashier",
        date: "2026-12-19",
        timeIn: "08:15 AM",
        timeOut: "05:00 PM",
        status: "Late",
    },
    {
        id: 3,
        name: "Mark Wilson",
        position: "Trainer",
        date: "2026-12-19",
        timeIn: "09:00 AM",
        timeOut: null,
        status: "Present",
    },
    {
        id: 4,
        name: "Peter Cruz",
        position: "Gym Staff",
        date: "2026-12-19",
        timeIn: null,
        timeOut: null,
        status: "Absent",
    },
];

const transactionData: Transaction[] = [
    {
        id: 1,
        transactionNo: "TRX-20261219-001",
        member: "Juan Dela Cruz",
        paymentMethod: "Cash",
        amount: 1500,
        date: "2026-12-19",
        status: "Completed",
    },
    {
        id: 2,
        transactionNo: "TRX-20261219-002",
        member: "Pedro Santos",
        paymentMethod: "GCash",
        amount: 2500,
        date: "2026-12-19",
        status: "Completed",
    },
    {
        id: 3,
        transactionNo: "TRX-20261219-003",
        member: "Maria Reyes",
        paymentMethod: "Maya",
        amount: 800,
        date: "2026-12-19",
        status: "Voided",
    },
];

export default function ReportPage() {
    const [activeTab, setActiveTab] = useState<"staff" | "transactions">("staff");
    const [search, setSearch] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const filteredStaff = useMemo(() => {
        return staffData.filter((item) => {
            const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
            const matchesFrom = !dateFrom || item.date >= dateFrom;
            const matchesTo = !dateTo || item.date <= dateTo;

            return matchesSearch && matchesFrom && matchesTo;
        });
    }, [search, dateFrom, dateTo]);

    const filteredTransactions = useMemo(() => {
        return transactionData.filter((item) => {
            const matchesSearch =
                item.transactionNo.toLowerCase().includes(search.toLowerCase()) ||
                item.member.toLowerCase().includes(search.toLowerCase());

            const matchesFrom = !dateFrom || item.date >= dateFrom;
            const matchesTo = !dateTo || item.date <= dateTo;

            return matchesSearch && matchesFrom && matchesTo;
        });
    }, [search, dateFrom, dateTo]);

    const totalSales = filteredTransactions
        .filter((item) => item.status === "Completed")
        .reduce((total, item) => total + item.amount, 0);

    const exportCSV = () => {
        let headers: string[];
        let rows: string[][];

        if (activeTab === "staff") {
            headers = ["Staff", "Position", "Date", "Time In", "Time Out", "Status"];
            rows = filteredStaff.map((item) => [
                item.name,
                item.position,
                item.date,
                item.timeIn ?? "-",
                item.timeOut ?? "-",
                item.status,
            ]);
        } else {
            headers = [
                "Transaction No",
                "Member",
                "Payment Method",
                "Amount",
                "Date",
                "Status",
            ];

            rows = filteredTransactions.map((item) => [
                item.transactionNo,
                item.member,
                item.paymentMethod,
                item.amount.toString(),
                item.date,
                item.status,
            ]);
        }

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
        link.download =
            activeTab === "staff"
                ? "staff-attendance-report.csv"
                : "transaction-history-report.csv";
        link.click();
        URL.revokeObjectURL(url);
    };

    const formatCurrency = (amount: number) =>
        amount.toLocaleString("en-PH", {
            style: "currency",
            currency: "PHP",
        });

    return (
        <div className={styles.reportPage}>
            <div className="mb-4">
                <h3 className="fw-bold mb-1">Reports</h3>
                <p className="text-muted mb-0">
                    Staff attendance and transaction history.
                </p>
            </div>

            {/* Report Tabs */}
            <div className={styles.tabs}>
                <button
                    className={activeTab === "staff" ? styles.activeTab : ""}
                    onClick={() => {
                        setActiveTab("staff");
                        setSearch("");
                    }}
                >
                    <Users size={17} />
                    Staff Attendance
                </button>

                <button
                    className={activeTab === "transactions" ? styles.activeTab : ""}
                    onClick={() => {
                        setActiveTab("transactions");
                        setSearch("");
                    }}
                >
                    <Receipt size={17} />
                    Transaction History
                </button>
            </div>

            {/* Filters */}
            <div className={styles.filterCard}>
                <div className="row g-3 align-items-end">
                    <div className="col-lg-4">
                        <label className="form-label">Search</label>
                        <div className="input-group">
                            <span className="input-group-text bg-white">
                                <Search size={16} />
                            </span>
                            <input
                                type="text"
                                className="form-control"
                                placeholder={
                                    activeTab === "staff"
                                        ? "Search staff name..."
                                        : "Search transaction or member..."
                                }
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="col-sm-6 col-lg-3">
                        <label className="form-label">Date From</label>
                        <input
                            type="date"
                            className="form-control"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                    </div>

                    <div className="col-sm-6 col-lg-3">
                        <label className="form-label">Date To</label>
                        <input
                            type="date"
                            className="form-control"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </div>

                    <div className="col-lg-2">
                        <button
                            className="btn btn-dark w-100 d-flex align-items-center justify-content-center gap-2"
                            onClick={exportCSV}
                        >
                            <Download size={16} />
                            Export
                        </button>
                    </div>
                </div>
            </div>

            {/* Staff Attendance */}
            {activeTab === "staff" && (
                <>
                    <div className={styles.reportCard}>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <h5 className="fw-bold mb-1">Staff Attendance</h5>
                                <small className="text-muted">
                                    Staff time in and time out records.
                                </small>
                            </div>
                            <Clock size={22} className="text-secondary" />
                        </div>

                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Staff Name</th>
                                        <th>Position</th>
                                        <th>Date</th>
                                        <th>Time In</th>
                                        <th>Time Out</th>
                                        <th>Total Hours</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStaff.map((item) => (
                                        <tr key={item.id}>
                                            <td className="fw-semibold">{item.name}</td>
                                            <td>{item.position}</td>
                                            <td>{item.date}</td>
                                            <td>{item.timeIn ?? "-"}</td>
                                            <td>{item.timeOut ?? "-"}</td>
                                            <td>
                                                {item.timeIn && item.timeOut
                                                    ? "Recorded"
                                                    : "-"}
                                            </td>
                                            <td>
                                                <span
                                                    className={`${styles.status} ${
                                                        item.status === "Present"
                                                            ? styles.present
                                                            : item.status === "Late"
                                                            ? styles.late
                                                            : styles.absent
                                                    }`}
                                                >
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredStaff.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="text-center py-4 text-muted">
                                                No attendance records found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Transaction History */}
            {activeTab === "transactions" && (
                <>
                    <div className="row g-3 mb-3">
                        <div className="col-md-4">
                            <div className={styles.summaryCard}>
                                <small className="text-muted">Total Transactions</small>
                                <h4 className="fw-bold mb-0">
                                    {filteredTransactions.length}
                                </h4>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className={styles.summaryCard}>
                                <small className="text-muted">Total Sales</small>
                                <h4 className="fw-bold mb-0">
                                    {formatCurrency(totalSales)}
                                </h4>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className={styles.summaryCard}>
                                <small className="text-muted">Voided Transactions</small>
                                <h4 className="fw-bold mb-0">
                                    {filteredTransactions.filter(
                                        (item) => item.status === "Voided"
                                    ).length}
                                </h4>
                            </div>
                        </div>
                    </div>

                    <div className={styles.reportCard}>
                        <h5 className="fw-bold mb-3">Transaction History</h5>

                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Transaction No.</th>
                                        <th>Member</th>
                                        <th>Payment Method</th>
                                        <th>Amount</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTransactions.map((item) => (
                                        <tr key={item.id}>
                                            <td className="fw-semibold">
                                                {item.transactionNo}
                                            </td>
                                            <td>{item.member}</td>
                                            <td>{item.paymentMethod}</td>
                                            <td className="fw-semibold">
                                                {formatCurrency(item.amount)}
                                            </td>
                                            <td>{item.date}</td>
                                            <td>
                                                <span
                                                    className={`${styles.status} ${
                                                        item.status === "Completed"
                                                            ? styles.present
                                                            : styles.absent
                                                    }`}
                                                >
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredTransactions.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="text-center py-4 text-muted">
                                                No transactions found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
