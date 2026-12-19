"use client";

import { useRef } from "react";
import { Member } from "../../../../types/members";
import { Membership } from "../../../../types/membership";
import { AddOns } from "../../../../types/addons";
import { Voucher } from "../../../../types/voucher";
import styles from "./Receipt.module.css";
import {
    FaPrint,
} from "react-icons/fa6";

export interface ReceiptPayment {
    method: string; // CASH | GCASH | MAYA
    amount: number;
}

interface ReceiptProps {
    transactionNo: string;
    selectedMember: Member | null;
    selectedPlan: Membership | null;
    selectedAddOns: (AddOns & { quantity: number })[];
    appliedVoucher: Voucher | null;
    appliedPromotion: {
        id: number;
        name: string;
        membership_discounts: Record<string, number>;
    } | null;
    subtotal: number;
    discount: number;
    total: number;
    paymentMethod: string; // CASH | GCASH | MAYA | SPLIT
    amountTendered: number; // total paid (lahat ng payment lines)
    transactionDate: Date;
    payments?: ReceiptPayment[]; // breakdown kung split
    change?: number; // galing sa backend / parent
}

const METHOD_LABELS: Record<string, string> = {
    CASH: "Cash",
    GCASH: "GCash",
    MAYA: "Maya",
    SPLIT: "Split Payment",
};

const peso = (n: number) =>
    `₱${n.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function Receipt({
    transactionNo,
    selectedMember,
    selectedPlan,
    selectedAddOns,
    appliedVoucher,
    appliedPromotion,
    subtotal,
    discount,
    total,
    paymentMethod,
    amountTendered,
    transactionDate,
    payments,
    change: changeProp,
}: ReceiptProps) {

    const receiptRef = useRef<HTMLDivElement>(null);

    const customerName = selectedMember
        ? `${selectedMember.personal_info.first_name} ${selectedMember.personal_info.last_name}`
        : "Walk-in Customer";

    // Gamitin ang change galing parent; fallback sa computation
    const change =
        typeof changeProp === "number" && Number.isFinite(changeProp)
            ? changeProp
            : Math.max(0, amountTendered - total);

    const isSplit = paymentMethod === "SPLIT" && (payments?.length ?? 0) > 0;

    const handlePrint = () => {
        const receiptContent = receiptRef.current;

        if (!receiptContent) return;

        const printWindow = window.open(
            "",
            "_blank",
            "width=900,height=900,left=100,top=50,resizable=yes,scrollbars=yes"
        );

        if (!printWindow) {
            alert("Please allow pop-ups to print the receipt.");
            return;
        }

        const stylesheets = Array.from(
            document.querySelectorAll('link[rel="stylesheet"]')
        )
            .map((link) => `<link rel="stylesheet" href="${(link as HTMLLinkElement).href}">`)
            .join("");

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Receipt - ${transactionNo}</title>
                    ${stylesheets}
                    <style>
                        @page {
                            size: 80mm auto;
                            margin: 0;
                        }

                        * {
                            box-sizing: border-box;
                        }

                        html, body {
                            width: 80mm !important;
                            min-width: 80mm !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background: white !important;
                            font-family: Arial, sans-serif;
                        }

                        .receipt {
                            display: block !important;
                            width: 72mm !important;
                            max-width: 72mm !important;
                            margin: 0 auto !important;
                            padding: 4mm !important;
                            color: black !important;
                            background: white !important;
                            font-size: 11px !important;
                        }

                        @media screen {
                            html, body {
                                width: 80mm !important;
                                min-height: 100vh;
                                margin: 0 auto !important;
                            }
                        }

                        @media print {
                            html, body {
                                width: 80mm !important;
                                margin: 0 !important;
                                padding: 0 !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    ${receiptContent.outerHTML}
                </body>
            </html>
        `);

        printWindow.document.close();

        printWindow.onload = () => {
            printWindow.focus();

            setTimeout(() => {
                printWindow.print();
            }, 500);
        };
    };

    return (
        <>
            <button
                type="button"
                className={`${styles.printButton} mt-2`}
                onClick={handlePrint}
            >
                <FaPrint />
                Print Receipt
            </button>

            <div className={styles.receiptPrintArea}>
                <div ref={receiptRef} className={styles.receipt}>

                    {/* HEADER */}
                    <div className={styles.header}>
                        <h2>LJ Fitness Gym</h2>
                        {/* <p>Gym Fitness Center</p> */}
                        <p>Contact: 09XX XXX XXXX</p>
                        <p>Siran Rossete Subdivision, Purok 2, Guagua, Pampanga, Philippines</p>
                    </div>

                    <div className={styles.divider} />

                    {/* TRANSACTION DETAILS */}
                    <div className={styles.details}>
                        <div>
                            <span>Transaction No.</span>
                            <strong>{transactionNo}</strong>
                        </div>

                        <div>
                            <span>Date</span>
                            <strong>
                                {transactionDate.toLocaleDateString("en-PH", {
                                    month: "long",
                                    day: "numeric",
                                    year: "numeric",
                                })}
                            </strong>
                        </div>

                        <div>
                            <span>Time</span>
                            <strong>
                                {transactionDate.toLocaleTimeString("en-PH", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: true,
                                })}
                            </strong>
                        </div>

                        <div>
                            <span>Customer</span>
                            <strong>{customerName}</strong>
                        </div>

                        {selectedMember && (
                            <div>
                                <span>Member ID</span>
                                <strong>
                                    GYM-{String(selectedMember.id).padStart(5, "0")}
                                </strong>
                            </div>
                        )}
                    </div>

                    <div className={styles.divider} />

                    {/* ITEMS */}
                    <h4 className={styles.sectionTitle}>ORDER DETAILS</h4>

                    <div className={styles.items}>

                        {selectedPlan && (
                            <div className={styles.item}>
                                <div>
                                    <strong>{selectedPlan.name}</strong>
                                    <small>
                                        {selectedPlan.duration} Days - Membership
                                    </small>
                                </div>

                                <strong>
                                    ₱{Number(selectedPlan.price).toLocaleString("en-PH")}
                                </strong>
                            </div>
                        )}

                        {selectedAddOns.map((addon) => (
                            <div className={styles.item} key={addon.id}>
                                <div>
                                    <strong>{addon.name}</strong>
                                    <small>
                                        {addon.quantity} × ₱
                                        {Number(addon.price).toLocaleString("en-PH")}
                                    </small>
                                </div>

                                <strong>
                                    ₱
                                    {(
                                        Number(addon.price) * addon.quantity
                                    ).toLocaleString("en-PH")}
                                </strong>
                            </div>
                        ))}

                    </div>

                    <div className={styles.divider} />

                    {/* DISCOUNT */}
                    {discount > 0 && (
                        <div className={styles.discountInfo}>
                            <strong>
                                {appliedVoucher
                                    ? `Voucher (${appliedVoucher.code})`
                                    : appliedPromotion?.name ?? "Discount"}
                            </strong>

                            <strong>
                                -₱{discount.toLocaleString("en-PH")}
                            </strong>
                        </div>
                    )}

                    {/* TOTALS */}
                    <div className={styles.totals}>
                        <div>
                            <span>Subtotal</span>
                            <strong>
                                ₱{subtotal.toLocaleString("en-PH")}
                            </strong>
                        </div>

                        <div>
                            <span>Discount</span>
                            <strong>
                                -₱{discount.toLocaleString("en-PH")}
                            </strong>
                        </div>

                        <div className={styles.grandTotal}>
                            <span>TOTAL</span>
                            <strong>
                                ₱{total.toLocaleString("en-PH")}
                            </strong>
                        </div>
                    </div>

                    <div className={styles.divider} />

                    {/* PAYMENT */}
                    <div className={styles.payment}>
                        <div>
                            <span>Payment Method</span>
                            <strong>
                                {METHOD_LABELS[paymentMethod] ?? paymentMethod}
                            </strong>
                        </div>

                        {/* SPLIT BREAKDOWN */}
                        {isSplit &&
                            payments!.map((payment, index) => (
                                <div key={`${payment.method}-${index}`}>
                                    <span>
                                        {" "}
                                        {METHOD_LABELS[payment.method] ?? payment.method}
                                    </span>
                                    <strong>{peso(payment.amount)}</strong>
                                </div>
                            ))}

                        <div>
                            <span>
                                {isSplit ? "Total Paid" : "Amount Tendered"}
                            </span>
                            <strong>{peso(amountTendered)}</strong>
                        </div>

                        <div>
                            <span>Change</span>
                            <strong>{peso(change)}</strong>
                        </div>
                    </div>

                    <div className={styles.footer}>
                        <strong>THANK YOU!</strong>
                        <p>Thank you for choosing our gym.</p>
                        <p>Keep pushing. Keep improving.</p>
                    </div>

                </div>
            </div>
        </>
    );
}