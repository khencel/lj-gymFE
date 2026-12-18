"use client";

import { useEffect, useState } from "react";
import { FaTimes, FaBan } from "react-icons/fa";
import { getData } from "@/lib/api/apiEndpoint";
import {
  TransactionHistoryItem,
  VoidPayload,
} from "../../../../types/transaction";

interface VoidModalProps {
  onClose: () => void;
  onVoid: (t: TransactionHistoryItem, payload: VoidPayload) => Promise<void>;
}

export default function VoidModal({ onClose, onVoid }: VoidModalProps) {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<TransactionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // step 2
  const [selected, setSelected] = useState<TransactionHistoryItem | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selected) return;

    const timeout = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getData<TransactionHistoryItem>(
          "transactions/list/?status=completed",
          1,
          50,
          search.trim()
        );
        setItems(res.results ?? []);
      } catch {
        setError("Failed to load transactions.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [search, selected]);

  const submit = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError("");
    try {
      await onVoid(selected, {
        email: email.trim(),
        password,
        reason: reason.trim(),
      });
    } catch (e: any) {
      setError(e?.message || "Failed to void transaction.");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  const summary = (t: TransactionHistoryItem) =>
    t.items
      .map((i) =>
        i.item_type === "ADDON" ? `${i.item_name} ×${i.quantity}` : i.item_name
      )
      .join(", ");

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)",
        zIndex: 9999, display: "flex", justifyContent: "center",
        alignItems: "center", padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", width: "100%", maxWidth: 640, maxHeight: "80vh",
          display: "flex", flexDirection: "column", borderRadius: 14,
          padding: 25, boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
        }}
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 style={{ fontWeight: 700, margin: 0 }}>
            <FaBan className="me-2 text-danger" />
            {selected ? "Authorize Void" : "Void Transaction"}
          </h4>
          <button className="btn btn-sm btn-light" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {error && <div className="alert alert-danger py-2">{error}</div>}

        {/* STEP 1: HISTORY */}
        {!selected && (
          <>
            <input
              className="form-control mb-3"
              placeholder="Search by transaction no. or member..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />

            <div style={{ overflowY: "auto", flex: 1 }}>
              {loading && <div className="text-muted p-3">Loading...</div>}
              {!loading && items.length === 0 && (
                <div className="text-muted p-3">No transactions found.</div>
              )}

              {items.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setSelected(t); setError(""); }}
                  className="w-100 text-start mb-2"
                  style={{
                    padding: 12, border: "1px solid #dee2e6",
                    borderRadius: 8, background: "#fff",
                  }}
                >
                  <div className="d-flex justify-content-between">
                    <strong>{t.transaction_no}</strong>
                    <strong>₱{Number(t.total).toLocaleString("en-PH")}</strong>
                  </div>
                  <div className="small text-muted">
                    {new Date(t.created_at).toLocaleString("en-PH")} •{" "}
                    {t.member
                      ? `${t.member.personal_info.first_name} ${t.member.personal_info.last_name}`
                      : "Walk-in"}{" "}
                    • {t.payment_method}
                  </div>
                  <div className="small">{summary(t)}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* STEP 2: ADMIN AUTH */}
        {selected && (
          <div>
            <div
              style={{
                padding: 12, background: "#f8f9fa",
                borderRadius: 8, marginBottom: 16,
              }}
            >
              <strong>{selected.transaction_no}</strong>
              <div className="small text-muted">
                ₱{Number(selected.total).toLocaleString("en-PH")} • {summary(selected)}
              </div>
            </div>

            <input
              type="email"
              className="form-control mb-2"
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <input
              type="password"
              className="form-control mb-2"
              placeholder="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <textarea
              className="form-control mb-3"
              placeholder="Reason for void (required)"
              rows={3}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <div className="d-flex gap-2">
              <button
                className="btn btn-light w-50"
                onClick={() => { setSelected(null); setError(""); }}
                disabled={submitting}
              >
                Back
              </button>
              <button
                className="btn btn-danger w-50"
                onClick={submit}
                disabled={submitting || !email.trim() || !password || !reason.trim()}
              >
                {submitting ? "Voiding..." : "Confirm Void"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}