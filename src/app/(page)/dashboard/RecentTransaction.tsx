import { useEffect, useState } from "react";
import { Transaction } from "../../../../types/Dashboard";

interface RecentTransactionProps {
    data: Transaction[];
    pageSize?: number;
}

const peso = (value: number | string) =>
    `₱${Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

const statusBadge = (status: string) =>
    status === "COMPLETED"
        ? "bg-success"
        : status === "VOIDED"
        ? "bg-danger"
        : "bg-warning text-dark";

export default function RecentTransactionPage({
    data,
    pageSize = 5,
}: RecentTransactionProps) {
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Transaction | null>(null);

    const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    // Close modal gamit ang Escape key
    useEffect(() => {
        if (!selected) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelected(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [selected]);

    const startIndex = (page - 1) * pageSize;
    const pagedData = data.slice(startIndex, startIndex + pageSize);
    const from = data.length === 0 ? 0 : startIndex + 1;
    const to = Math.min(startIndex + pageSize, data.length);

    // ===== Computed values para sa modal =====
    const info = selected?.member?.personal_info;
    const selectedName = `${info?.first_name ?? ""} ${info?.last_name ?? ""}`.trim();
    const amountPaid =
        selected?.payments.reduce((sum, p) => sum + Number(p.amount), 0) ?? 0;
    const change = selected ? Math.max(0, amountPaid - Number(selected.total)) : 0;

    return (
        <>
            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0 p-4 d-flex justify-content-between align-items-center">
                    <div>
                        <h5 className="fw-bold mb-1">Recent Transactions</h5>
                        <p className="text-muted small mb-0">
                            Latest membership payments
                        </p>
                    </div>

                    {/* <button className="btn btn-sm btn-outline-primary">
                        View All
                    </button> */}
                </div>

                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th className="ps-4">Reference</th>
                                <th>Member</th>
                                <th>Payment Method</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th className="text-end pe-4">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {pagedData.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-4 text-muted">
                                        No transactions found.
                                    </td>
                                </tr>
                            ) : (
                                pagedData.map((transaction) => {
                                    const firstName =
                                        transaction.member?.personal_info?.first_name ?? "";
                                    const lastName =
                                        transaction.member?.personal_info?.last_name ?? "";
                                    const fullName = `${firstName} ${lastName}`.trim();
                                    const initial = firstName.charAt(0).toUpperCase();

                                    const paymentMethods = transaction.payments
                                        .map((payment) => payment.method)
                                        .join(", ");

                                    return (
                                        <tr key={transaction.id}>
                                            <td
                                                className="ps-4 fw-semibold"
                                                style={{ fontSize: "14px" }}
                                            >
                                                {transaction.transaction_no}
                                            </td>

                                            <td>
                                                <div className="d-flex align-items-center gap-2">
                                                    <div className="member-avatar">
                                                        {initial || "?"}
                                                    </div>
                                                    {fullName || "Unknown"}
                                                </div>
                                            </td>

                                            <td>{paymentMethods || "N/A"}</td>

                                            <td className="fw-semibold">
                                                {peso(transaction.total)}
                                            </td>

                                            <td>
                                                <span className={`badge ${statusBadge(transaction.status)}`}>
                                                    {transaction.status}
                                                </span>
                                            </td>

                                            <td className="text-end pe-4">
                                                <button
                                                    className="btn btn-sm btn-outline-primary"
                                                    title="View Transaction"
                                                    onClick={() => setSelected(transaction)}
                                                >
                                                    <i className="bi bi-eye me-1"></i>
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* ===== PAGINATION ===== */}
                {data.length > 0 && (
                    <div className="card-footer bg-white border-0 p-3 px-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
                        <small className="text-muted">
                            Showing {from}–{to} of {data.length} transactions
                        </small>

                        <div className="btn-group btn-group-sm">
                            <button
                                className="btn btn-outline-secondary"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                Previous
                            </button>
                            <button className="btn btn-outline-secondary" disabled>
                                {page} / {totalPages}
                            </button>
                            <button
                                className="btn btn-outline-secondary"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ===== TRANSACTION DETAILS MODAL ===== */}
            {selected && (
                <>
                    <div className="modal-backdrop fade show"></div>

                    <div
                        className="modal fade show d-block"
                        tabIndex={-1}
                        role="dialog"
                        onClick={() => setSelected(null)}
                    >
                        <div
                            className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="modal-content border-0 shadow">

                                <div className="modal-header">
                                    <div>
                                        <h5 className="modal-title fw-bold mb-1">
                                            Transaction Details
                                        </h5>
                                        <small className="text-muted">
                                            {selected.transaction_no}
                                        </small>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() => setSelected(null)}
                                    />
                                </div>

                                <div className="modal-body">

                                    {/* Summary */}
                                    <div className="row g-3 mb-4">
                                        <div className="col-6 col-md-4">
                                            <small className="text-muted d-block">Date</small>
                                            <span className="fw-semibold">
                                                {new Date(selected.created_at).toLocaleString("en-PH", {
                                                    dateStyle: "medium",
                                                    timeStyle: "short",
                                                })}
                                            </span>
                                        </div>
                                        <div className="col-6 col-md-4">
                                            <small className="text-muted d-block">Status</small>
                                            <span className={`badge ${statusBadge(selected.status)}`}>
                                                {selected.status}
                                            </span>
                                        </div>
                                        <div className="col-6 col-md-4">
                                            <small className="text-muted d-block">Payment Method</small>
                                            <span className="fw-semibold">
                                                {selected.payments.map((p) => p.method).join(", ") || "N/A"}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Member */}
                                    <h6 className="fw-bold">Member</h6>
                                    <div className="d-flex align-items-center gap-3 mb-4 p-3 bg-light rounded">
                                        <div className="member-avatar">
                                            {info?.first_name?.charAt(0).toUpperCase() || "?"}
                                        </div>
                                        <div>
                                            <div className="fw-semibold text-capitalize">
                                                {selectedName || "Unknown"}
                                            </div>
                                            <small className="text-muted d-block">
                                                {info?.email || "—"}
                                            </small>
                                            <small className="text-muted">
                                                {info?.contact_number || "—"}
                                            </small>
                                        </div>
                                    </div>

                                    {/* Items */}
                                    <h6 className="fw-bold">Items</h6>
                                    <div className="table-responsive mb-3">
                                        <table className="table table-sm align-middle">
                                            <thead className="table-light">
                                                <tr>
                                                    <th>Item</th>
                                                    <th>Type</th>
                                                    <th className="text-center">Qty</th>
                                                    <th className="text-end">Unit Price</th>
                                                    <th className="text-end">Subtotal</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selected.items.map((item) => (
                                                    <tr key={item.id}>
                                                        <td className="fw-semibold">{item.item_name}</td>
                                                        <td>
                                                            <span
                                                                className={`badge ${
                                                                    item.item_type === "MEMBERSHIP"
                                                                        ? "bg-primary-subtle text-primary"
                                                                        : "bg-secondary-subtle text-secondary"
                                                                }`}
                                                            >
                                                                {item.item_type}
                                                            </span>
                                                        </td>
                                                        <td className="text-center">{item.quantity}</td>
                                                        <td className="text-end">{peso(item.unit_price)}</td>
                                                        <td className="text-end">{peso(item.subtotal)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Totals */}
                                    <div className="ms-auto" style={{ maxWidth: 320 }}>
                                        <div className="d-flex justify-content-between mb-1">
                                            <span className="text-muted">Subtotal</span>
                                            <span>{peso(selected.subtotal)}</span>
                                        </div>
                                        <div className="d-flex justify-content-between mb-1">
                                            <span className="text-muted">Discount</span>
                                            <span>- {peso(selected.discount)}</span>
                                        </div>
                                        <div className="d-flex justify-content-between fw-bold fs-5 border-top pt-2 mt-2">
                                            <span>Total</span>
                                            <span>{peso(selected.total)}</span>
                                        </div>

                                        <hr />

                                        {selected.payments.map((p, i) => (
                                            <div key={i} className="d-flex justify-content-between mb-1">
                                                <span className="text-muted">Paid ({p.method})</span>
                                                <span>{peso(p.amount)}</span>
                                            </div>
                                        ))}
                                        <div className="d-flex justify-content-between fw-semibold">
                                            <span className="text-muted">Change</span>
                                            <span>{peso(change)}</span>
                                        </div>
                                    </div>

                                </div>

                                <div className="modal-footer">
                                    <button
                                        className="btn btn-light border"
                                        onClick={() => setSelected(null)}
                                    >
                                        Close
                                    </button>
                                </div>

                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}