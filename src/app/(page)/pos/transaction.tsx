
"use client";

import {
    FaUser,
    FaCartShopping,
    FaTrash,
    FaCheck,
    FaDumbbell,
    FaTicket,
    FaPlus,
    FaPumpSoap,
    FaPills,
    FaBlender,
    FaUtensils,
    FaLayerGroup,
    FaShirt,
} from "react-icons/fa6";

import { FaTimes, FaBan } from "react-icons/fa";

import styles from "./POSPage.module.css";

import { Member } from "../../../../types/members";
import { Membership } from "../../../../types/membership";
import { AddOns } from "../../../../types/addons";
import { Voucher } from "../../../../types/voucher";
import { Category } from "@/constants/data";
import Receipt from "./Receipt";
import { useEffect, useRef, useState } from "react";

// ===========================
// PAYMENT TYPES
// ===========================

export type PaymentMethodType =
    | "CASH"
    | "GCASH"
    | "MAYA"
    | "BANK";

export interface PaymentLine {
    method: PaymentMethodType;
    amount: string;
    proof: File | null;
}

const METHOD_LABELS: Record<string, string> = {
    CASH: "Cash",
    GCASH: "GCash",
    MAYA: "Maya",
    BANK: "Bank Transfer",
    SPLIT: "Split",
};

const peso = (n: number) =>
    n.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

interface TransactionPanelProps {
    selectedMember: Member | null;
    selectedPlan: Membership | null;
    selectedAddOns: (AddOns & { quantity: number })[];
    appliedVoucher: Voucher | null;
    voucherDiscount: number;
    subtotal: number;
    discount: number;
    total: number;

    onOpenVoucher: () => void;
    onRemoveVoucher: () => void;
    onRemovePlan: () => void;
    onRemoveAddon: (addonId: number) => void;

    appliedPromotion: {
        id: number;
        name: string;
        membership_discounts: Record<string, number>;
    } | null;

    promotionDiscount: number;

    // PAYMENT
    paymentMethod: string;
    paymentLines: PaymentLine[];
    totalPaid: number;
    remaining: number;
    change: number;
    canComplete: boolean;
    paymentError: string;
    saleLoading: boolean;
    saleError: string;

    onPaymentMethodChange: (method: string) => void;
    onUpdateLine: (
        index: number,
        patch: Partial<PaymentLine>
    ) => void;
    onAddLine: () => void;
    onRemoveLine: (index: number) => void;
    onCompleteSale: () => void;

    receiptData: any;
    onOpenVoid: () => void;
}

export default function TransactionPanel({
    selectedMember,
    selectedPlan,
    selectedAddOns,
    appliedVoucher,
    voucherDiscount,
    subtotal,
    discount,
    total,
    onOpenVoucher,
    onRemoveVoucher,
    onRemovePlan,
    onRemoveAddon,
    appliedPromotion,
    promotionDiscount,
    paymentMethod,
    paymentLines,
    totalPaid,
    remaining,
    change,
    canComplete,
    paymentError,
    saleLoading,
    saleError,
    onPaymentMethodChange,
    onUpdateLine,
    onAddLine,
    onRemoveLine,
    onCompleteSale,
    receiptData,
    onOpenVoid,
}: TransactionPanelProps) {

    const categories = Category();

    // ===========================
    // PAYMENT PROOF MODAL STATE
    // ===========================

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [proofLineIndex, setProofLineIndex] = useState<number | null>(null);
    const [paymentPreview, setPaymentPreview] = useState<string | null>(null);
    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState("");

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const previewRef = useRef<string | null>(null);

    const isSplit = paymentMethod === "SPLIT";

    const proofLine =
        proofLineIndex !== null
            ? paymentLines[proofLineIndex]
            : undefined;

    // ===========================
    // CAMERA HELPERS
    // ===========================

    const stopCamera = () => {
        streamRef.current?.getTracks().forEach((track) => track.stop());

        streamRef.current = null;
        setCameraReady(false);
    };

    const setPreview = (url: string | null) => {
        if (previewRef.current) {
            URL.revokeObjectURL(previewRef.current);
        }

        previewRef.current = url;
        setPaymentPreview(url);
    };

    const openPaymentCamera = async () => {
        try {
            setCameraError("");

            if (!navigator.mediaDevices?.getUserMedia) {
                setCameraError(
                    "Camera is not supported. Please use HTTPS or a supported browser."
                );
                return;
            }

            stopCamera();

            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "environment",
                },
                audio: false,
            });

            streamRef.current = stream;
            setCameraReady(true);

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }
        } catch (error) {
            setCameraError(
                "Unable to access camera. Please allow camera permission."
            );
        }
    };

    const capturePaymentPhoto = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas || proofLineIndex === null) return;

        if (!video.videoWidth || !video.videoHeight) {
            setCameraError("Camera is not ready. Please try again.");
            return;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        if (!context) return;

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const lineIndex = proofLineIndex;

        canvas.toBlob(
            (blob) => {
                if (!blob) return;

                const file = new File(
                    [blob],
                    `payment-proof-${Date.now()}.jpg`,
                    {
                        type: "image/jpeg",
                    }
                );

                onUpdateLine(lineIndex, {
                    proof: file,
                });

                setPreview(URL.createObjectURL(file));

                stopCamera();
            },
            "image/jpeg",
            0.85
        );
    };

    // ===========================
    // OPEN PAYMENT PROOF
    // ===========================

    const openProofModal = (index: number) => {
        const line = paymentLines[index];

        setProofLineIndex(index);
        setCameraError("");

        stopCamera();

        if (line?.proof) {
            setPreview(URL.createObjectURL(line.proof));
        } else {
            setPreview(null);
        }

        setShowPaymentModal(true);
    };

    const closePaymentModal = () => {
        stopCamera();
        setPreview(null);
        setShowPaymentModal(false);
        setProofLineIndex(null);
    };

    // ===========================
    // PAYMENT METHOD SELECT
    // ===========================

    const handlePaymentMethodSelect = (method: string) => {
        onPaymentMethodChange(method);

        if (
            method === "GCASH" ||
            method === "MAYA" ||
            method === "BANK"
        ) {
            // Automatically set payment amount to transaction total
            onUpdateLine(0, {
                amount: total.toFixed(2),
            });

            setProofLineIndex(0);
            setPreview(null);
            setCameraError("");

            stopCamera();
            setShowPaymentModal(true);
        } else {
            closePaymentModal();
        }
    };

    // ===========================
    // CLEANUP
    // ===========================

    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());

            if (previewRef.current) {
                URL.revokeObjectURL(previewRef.current);
            }
        };
    }, []);

    // ===========================
    // ADDON ICONS
    // ===========================

    const iconMap = {
        FaPumpSoap,
        FaPills,
        FaShirt,
        FaBlender,
        FaUtensils,
        FaLayerGroup,
    };

    const getAddonIcon = (addon: AddOns) => {
        const category = categories.find(
            (cat) => cat.id === Number(addon.category)
        );

        const Icon = iconMap[category?.icon as keyof typeof iconMap];

        return Icon ? <Icon /> : <FaPlus />;
    };

    return (
        <aside className={styles.transaction}>

            {/* ===========================
                HEADER
            =========================== */}

            <div className={styles.transactionHeader}>
                <div>
                    <FaCartShopping />
                    <h2>Transaction</h2>
                </div>

                <span>POS-20250516-001</span>
            </div>

            {/* ===========================
                CUSTOMER
            =========================== */}

            <div className={styles.transactionSection}>
                <div className={styles.transactionTitle}>
                    <FaUser />
                    <h3>Customer</h3>
                    <button type="button">Change</button>
                </div>

                <div className={styles.customer}>
                    <div className={styles.customerAvatar}>
                        <FaUser />
                    </div>

                    {selectedMember ? (
                        <div>
                            <strong>
                                {selectedMember.personal_info.first_name}{" "}
                                {selectedMember.personal_info.last_name}
                            </strong>

                            <span>
                                Member ID: GYM-
                                {String(selectedMember.id).padStart(5, "0")}
                            </span>
                        </div>
                    ) : (
                        <div>
                            <strong>Walk-in Customer</strong>
                            <span>No member selected</span>
                        </div>
                    )}
                </div>
            </div>

            {/* ===========================
                ITEMS
            =========================== */}

            <div className={styles.transactionSection}>
                <div className={styles.itemsTitle}>
                    <strong>
                        {(selectedPlan ? 1 : 0) + selectedAddOns.length} Items
                    </strong>
                </div>

                {!selectedPlan && selectedAddOns.length === 0 ? (
                    <p>No items added yet.</p>
                ) : (
                    <>
                        {selectedPlan && (
                            <div className={styles.item}>
                                <div className={styles.itemIcon}>
                                    <FaDumbbell />
                                </div>

                                <div className={styles.itemDetails}>
                                    <strong>{selectedPlan.name}</strong>

                                    <span>
                                        {selectedPlan.duration}{" "}
                                        {selectedPlan.duration === 1
                                            ? "Day"
                                            : "Days"}{" "}
                                        • Gym Access
                                    </span>
                                </div>

                                <strong>
                                    ₱
                                    {Number(selectedPlan.price).toLocaleString()}
                                </strong>

                                <button
                                    type="button"
                                    className={styles.deleteBtn}
                                    onClick={onRemovePlan}
                                >
                                    <FaTrash />
                                </button>
                            </div>
                        )}

                        {selectedAddOns.map((addon) => (
                            <div className={styles.item} key={addon.id}>
                                <div className={styles.itemIcon}>
                                    {getAddonIcon(addon)}
                                </div>

                                <div className={styles.itemDetails}>
                                    <strong>{addon.name}</strong>

                                    <span>
                                        Qty: {addon.quantity} × ₱
                                        {Number(addon.price).toLocaleString()}
                                    </span>
                                </div>

                                <strong>
                                    ₱
                                    {(
                                        Number(addon.price) * addon.quantity
                                    ).toLocaleString()}
                                </strong>

                                <button
                                    type="button"
                                    className={styles.deleteBtn}
                                    onClick={() => onRemoveAddon(addon.id)}
                                >
                                    <FaTrash />
                                </button>
                            </div>
                        ))}
                    </>
                )}
            </div>

            {/* ===========================
                PROMOTION
            =========================== */}

            {appliedPromotion && promotionDiscount > 0 && (
                <div
                    style={{
                        padding: "12px",
                        border: "1px solid #b7e4c7",
                        borderRadius: "8px",
                        background: "#f0fff5",
                        marginBottom: "12px",
                    }}
                >
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <div style={{ color: "#198754", fontWeight: 700 }}>
                                <FaTicket className="me-2" />
                                {appliedPromotion.name}
                            </div>

                            <small className="text-muted">
                                Membership promotion applied
                            </small>
                        </div>

                        <strong className="text-success">
                            -₱{promotionDiscount.toLocaleString("en-PH")}
                        </strong>
                    </div>
                </div>
            )}

            {/* ===========================
                VOUCHER
            =========================== */}

            <div className={styles.transactionSection}>
                {!appliedVoucher ? (
                    <button
                        type="button"
                        onClick={onOpenVoucher}
                        disabled={!selectedMember || !selectedPlan}
                        style={{
                            width: "100%",
                            padding: "12px",
                            border: "1px dashed #198754",
                            borderRadius: "8px",
                            background: "#f0fff5",
                            color: "#198754",
                            fontWeight: 600,
                            cursor:
                                selectedMember && selectedPlan
                                    ? "pointer"
                                    : "not-allowed",
                            opacity:
                                selectedMember && selectedPlan ? 1 : 0.5,
                        }}
                    >
                        <FaTicket className="me-2" />
                        Activate Voucher
                    </button>
                ) : (
                    <div
                        style={{
                            padding: "12px",
                            border: "1px solid #b7e4c7",
                            borderRadius: "8px",
                            background: "#f0fff5",
                        }}
                    >
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <div
                                    style={{
                                        color: "#198754",
                                        fontWeight: 700,
                                    }}
                                >
                                    <FaTicket className="me-2" />
                                    {appliedVoucher.code}
                                </div>

                                <small className="text-muted">
                                    Voucher successfully applied
                                </small>
                            </div>

                            <button
                                type="button"
                                onClick={onRemoveVoucher}
                                className="btn btn-sm btn-outline-danger"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className="d-flex justify-content-between mt-2">
                            <span>Voucher Discount</span>

                            <strong className="text-success">
                                -₱{voucherDiscount.toLocaleString()}
                            </strong>
                        </div>
                    </div>
                )}
            </div>

            {/* ===========================
                TOTALS
            =========================== */}

            <div className={styles.totals}>
                <div>
                    <span>Subtotal</span>
                    <strong>₱{subtotal.toLocaleString()}</strong>
                </div>

                <div>
                    <span>Discount</span>
                    <strong className={discount > 0 ? "text-success" : ""}>
                        ₱{discount.toLocaleString()}
                    </strong>
                </div>

                <div className={styles.total}>
                    <span>Total</span>
                    <strong>₱{total.toLocaleString()}</strong>
                </div>
            </div>

            {/* ===========================
                PAYMENT METHOD
            =========================== */}

            <div className={styles.payment}>
                <div className={styles.paymentHeading}>
                    <h3>Payment Method</h3>
                </div>

                <div className={styles.paymentMethods}>
                    {[
                        {
                            value: "CASH",
                            label: "Cash",
                            logo: "CASH",
                            className: styles.cashLogo,
                        },
                        {
                            value: "GCASH",
                            label: "GCash",
                            logo: "G",
                            className: styles.gcashLogo,
                        },
                        {
                            value: "MAYA",
                            label: "Maya",
                            logo: "M",
                            className: styles.mayaLogo,
                        },
                        {
                            value: "BANK",
                            label: "Bank Transfer",
                            logo: "BANK",
                            className: styles.bankLogo,
                        },
                        {
                            value: "SPLIT",
                            label: "Split",
                            logo: "SPLIT",
                            className: styles.splitLogo,
                        },
                    ].map((method) => (
                        <button
                            key={method.value}
                            type="button"
                            className={`${styles.paymentMethod} ${
                                paymentMethod === method.value
                                    ? styles.paymentActive
                                    : ""
                            }`}
                            onClick={() =>
                                handlePaymentMethodSelect(method.value)
                            }
                        >
                            <span
                                className={`${styles.paymentLogo} ${method.className}`}
                            >
                                {method.logo}
                            </span>

                            <span className={styles.paymentLabel}>
                                {method.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ===========================
                AMOUNT - SINGLE MODE
            =========================== */}

            {!isSplit && paymentLines[0] && (
                <div className={styles.amountRow}>
                    <div>
                        <label>Amount Tendered</label>

                        <div className={styles.amountInput}>
                            <span>₱</span>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={paymentLines[0].amount}
                                readOnly={
                                    paymentLines[0].method !== "CASH"
                                }
                                onChange={(e) =>
                                    onUpdateLine(0, {
                                        amount: e.target.value,
                                    })
                                }
                            />
                        </div>

                        {paymentLines[0].method !== "CASH" && (
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-success mt-2"
                                onClick={() => openProofModal(0)}
                            >
                                {paymentLines[0].proof
                                    ? "Proof ✓ (view / retake)"
                                    : "Capture Proof"}
                            </button>
                        )}
                    </div>

                    <div>
                        <label>Change</label>

                        <div
                            className={`${styles.amountInput} ${styles.disabled}`}
                        >
                            <span>₱</span>
                            <input value={peso(change)} readOnly />
                        </div>
                    </div>
                </div>
            )}

            {/* ===========================
                AMOUNT - SPLIT MODE
            =========================== */}

            {isSplit && (
                <div className={styles.transactionSection}>
                    {paymentLines.map((line, i) => {
                        const usedByOthers = paymentLines
                            .filter((_, idx) => idx !== i)
                            .map((l) => l.method);

                        return (
                            <div
                                key={i}
                                className="d-flex gap-2 align-items-center mb-2"
                            >
                                <select
                                    className="form-select form-select-sm"
                                    style={{ width: "125px" }}
                                    value={line.method}
                                    onChange={(e) =>
                                        onUpdateLine(i, {
                                            method: e.target.value as PaymentMethodType,
                                            proof: null,
                                        })
                                    }
                                >
                                    {(
                                        [
                                            "CASH",
                                            "GCASH",
                                            "MAYA",
                                            "BANK",
                                        ] as const
                                    ).map((m) => (
                                        <option
                                            key={m}
                                            value={m}
                                            disabled={usedByOthers.includes(m)}
                                        >
                                            {METHOD_LABELS[m]}
                                        </option>
                                    ))}
                                </select>

                                <div className="input-group input-group-sm">
                                    <span className="input-group-text">
                                        ₱
                                    </span>

                                    <input
                                        type="number"
                                        className="form-control"
                                        min="0"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={line.amount}
                                        onChange={(e) =>
                                            onUpdateLine(i, {
                                                amount: e.target.value,
                                            })
                                        }
                                    />
                                </div>

                                {line.method !== "CASH" && (
                                    <button
                                        type="button"
                                        className={`btn btn-sm ${
                                            line.proof
                                                ? "btn-success"
                                                : "btn-outline-success"
                                        }`}
                                        style={{ whiteSpace: "nowrap" }}
                                        onClick={() => openProofModal(i)}
                                    >
                                        {line.proof ? "Proof ✓" : "Proof"}
                                    </button>
                                )}

                                {paymentLines.length > 1 && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => onRemoveLine(i)}
                                    >
                                        <FaTrash />
                                    </button>
                                )}
                            </div>
                        );
                    })}

                    {paymentLines.length < 3 && (
                        <button
                            type="button"
                            className="btn btn-sm btn-light w-100 mb-3"
                            onClick={onAddLine}
                        >
                            <FaPlus className="me-1" />
                            Add payment
                        </button>
                    )}

                    <div
                        style={{
                            padding: "10px 12px",
                            background: "#f8f9fa",
                            borderRadius: "8px",
                            fontSize: "14px",
                        }}
                    >
                        <div className="d-flex justify-content-between">
                            <span>Total Paid</span>
                            <strong>₱{peso(totalPaid)}</strong>
                        </div>

                        <div className="d-flex justify-content-between">
                            <span>Remaining</span>
                            <strong
                                className={
                                    remaining > 0 ? "text-danger" : ""
                                }
                            >
                                ₱{peso(remaining)}
                            </strong>
                        </div>

                        <div className="d-flex justify-content-between">
                            <span>Change</span>
                            <strong
                                className={
                                    change > 0 ? "text-success" : ""
                                }
                            >
                                ₱{peso(change)}
                            </strong>
                        </div>
                    </div>
                </div>
            )}

            {/* ===========================
                ERRORS
            =========================== */}

            {paymentError && (
                <div className="text-danger small mt-2">
                    {paymentError}
                </div>
            )}

            {saleError && (
                <div className="alert alert-danger mt-2">
                    {saleError}
                </div>
            )}

            {/* ===========================
                COMPLETE SALE
            =========================== */}

            <button
                type="button"
                className={styles.completeBtn}
                onClick={onCompleteSale}
                disabled={saleLoading || !canComplete}
            >
                {saleLoading ? (
                    <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Processing Sale...
                    </>
                ) : (
                    <>
                        <FaCheck />
                        Complete Sale
                    </>
                )}
            </button>

            {/* ===========================
                VOID TRANSACTION
            =========================== */}

            <button
                type="button"
                className="btn btn-outline-danger w-100 mt-2"
                onClick={onOpenVoid}
                disabled={saleLoading}
            >
                <FaBan className="me-2" />
                Void Transaction
            </button>

            {/* ===========================
                RECEIPT
            =========================== */}

            {receiptData && (
                <Receipt
                    transactionNo={receiptData.transactionNo}
                    selectedMember={receiptData.selectedMember}
                    selectedPlan={receiptData.selectedPlan}
                    selectedAddOns={receiptData.selectedAddOns}
                    appliedVoucher={receiptData.appliedVoucher}
                    appliedPromotion={receiptData.appliedPromotion}
                    subtotal={receiptData.subtotal}
                    discount={receiptData.discount}
                    total={receiptData.total}
                    paymentMethod={receiptData.paymentMethod}
                    amountTendered={receiptData.amountTendered}
                    transactionDate={receiptData.transactionDate}
                    payments={receiptData.payments}
                    change={receiptData.change}
                />
            )}

            {/* ===========================
                PAYMENT PROOF MODAL
            =========================== */}

            {showPaymentModal && proofLine && (
                <div className={styles.paymentModalOverlay}>
                    <div className={styles.paymentModal}>
                        <div className={styles.paymentModalHeader}>
                            <div>
                                <h3>
                                    {METHOD_LABELS[proofLine.method]} Payment Proof
                                </h3>

                                <p>
                                    Capture the payment confirmation or receipt.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closePaymentModal}
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className={styles.cameraContainer}>
                            {paymentPreview ? (
                                <img
                                    src={paymentPreview}
                                    alt="Payment proof preview"
                                />
                            ) : (
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                />
                            )}
                        </div>

                        <canvas
                            ref={canvasRef}
                            style={{ display: "none" }}
                        />

                        {cameraError && (
                            <div className="alert alert-danger mt-2">
                                {cameraError}
                            </div>
                        )}

                        <div className={styles.paymentModalActions}>
                            {!paymentPreview ? (
                                <>
                                    <button
                                        type="button"
                                        className={styles.cameraBtn}
                                        onClick={openPaymentCamera}
                                    >
                                        Open Camera
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.captureBtn}
                                        onClick={capturePaymentPhoto}
                                        disabled={!cameraReady}
                                    >
                                        Capture Photo
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        className={styles.retakeBtn}
                                        onClick={() => {
                                            if (proofLineIndex !== null) {
                                                onUpdateLine(
                                                    proofLineIndex,
                                                    {
                                                        proof: null,
                                                    }
                                                );
                                            }

                                            setPreview(null);
                                            openPaymentCamera();
                                        }}
                                    >
                                        Retake
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.confirmPhotoBtn}
                                        onClick={closePaymentModal}
                                    >
                                        <FaCheck />
                                        Use This Photo
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </aside>
    );
}
