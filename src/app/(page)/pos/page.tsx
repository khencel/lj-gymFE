"use client";

import {
  FaPlus,
  FaPhone,
  FaCreditCard,
  FaCheck,
  FaDumbbell,
  FaTicket,
} from "react-icons/fa6";

import styles from "./POSPage.module.css";

import { getData } from "@/lib/api/apiEndpoint";
import { Membership } from "../../../../types/membership";
import { useEffect, useState } from "react";
import { Member } from "../../../../types/members";
import { FaSearch } from "react-icons/fa";
import { AddOns } from "../../../../types/addons";
import { Category } from "@/constants/data";
import { createRecord } from "@/lib/api/apiEndpoint";
import { Transaction } from "../../../../types/transaction";
import Swal from "sweetalert2";


import VoidModal from "./VoidModal";
import { TransactionHistoryItem, VoidPayload } from "../../../../types/transaction";

import {
  FaPumpSoap,
  FaPills,
  FaBlender,
  FaUtensils,
  FaLayerGroup,
  FaShirt,
} from "react-icons/fa6";

// Voucher interface
import { Voucher } from "../../../../types/voucher";

import TransactionPanel, { type PaymentLine } from "./transaction";
import LiveDateTime from "./dateTime";

import type { Promo } from "../../../../types/promo";
import { showConfirmSwal } from "../../../../components/CustomSwal";

// Convert peso -> centavos (iwas floating point issues)
const toCents = (value: string | number) =>
  Math.round((Number(value) || 0) * 100);

const ALL_METHODS: PaymentLine["method"][] = [
    "CASH",
    "GCASH",
    "MAYA",
    "BANK",
];

const emptyLine = (method: PaymentLine["method"]): PaymentLine => ({
  method,
  amount: "",
  proof: null,
});

export default function POSPage() {

    const [data, setData] = useState<Membership[]>([]);

    const [addOns, setAddOns] = useState<AddOns[]>([]);

    const [selectedAddOns, setSelectedAddOns] = useState<
      (AddOns & { quantity: number })[]
    >([]);

    const [selectedPlan, setSelectedPlan] = useState<Membership | null>(null);

    const [search, setSearch] = useState("");

    const [members, setMembers] = useState<Member[]>([]);

    const [selectedMember, setSelectedMember] = useState<Member | null>(null);

    const [searchLoading, setSearchLoading] = useState(false);

    const [searchError, setSearchError] = useState("");

    // VOUCHER STATES
    const [showVoucherModal, setShowVoucherModal] = useState(false);

    const [voucherCode, setVoucherCode] = useState("");

    const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);

    const [voucherDiscount, setVoucherDiscount] = useState(0);

    const [voucherLoading, setVoucherLoading] = useState(false);

    const [voucherError, setVoucherError] = useState("");

    const categories = Category();

    const [promotions, setPromotions] = useState<Promo[]>([]);
    const [receiptData, setReceiptData] = useState<any>(null);

    // ===========================
    // PAYMENT STATES
    // ===========================
    // paymentMethod: CASH | GCASH | MAYA | SPLIT
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([
      emptyLine("CASH"),
    ]);
    const [saleLoading, setSaleLoading] = useState(false);
    const [saleError, setSaleError] = useState("");
    const [completedSale, setCompletedSale] = useState<any>(null);

    // ===========================

    const [showVoidModal, setShowVoidModal] = useState(false);

    const iconMap = {
      FaPumpSoap,
      FaPills,
      FaShirt,
      FaBlender,
      FaUtensils,
      FaLayerGroup,
    };

    // FETCH RECORDS
    const fetchRecord = async () => {
        try {
            const [membershipResult, addonResult, promoResult] =
                await Promise.allSettled([
                    getData<Membership>("memberships/?active=true", 1, 150),
                    getData<AddOns>("addons/?active=true", 1, 150),
                    getData<Promo>("promo", 1, 150, ""),
                ]);

            if (membershipResult.status === "fulfilled") {
                setData(membershipResult.value.results ?? []);
            }

            if (addonResult.status === "fulfilled") {
                setAddOns(addonResult.value.results ?? []);
            }

            if (promoResult.status === "fulfilled") {
                setPromotions(promoResult.value.results ?? []);
            }

        } catch (error) {
            // console.error("Error fetching POS records:", error);
        }
    };


    // FIND ACTIVE PROMOTION FOR SELECTED MEMBERSHIP
    const now = new Date();

    const applicablePromotions = promotions.filter((promo) => {
        const startDate = new Date(promo.start_date);
        const endDate = new Date(promo.end_date);

        const planDiscount =
            Number(promo.membership_discounts?.[String(selectedPlan?.id)] ?? 0);

        return (
            selectedPlan !== null &&
            promo.is_active &&
            now >= startDate &&
            now <= endDate &&
            planDiscount > 0
        );
    });

    // USE THE HIGHEST AVAILABLE DISCOUNT
    const appliedPromotion = applicablePromotions.reduce<Promo | null>(
        (best, promo) => {
            if (!best) return promo;

            const currentDiscount = Number(
                promo.membership_discounts[String(selectedPlan!.id)] ?? 0
            );

            const bestDiscount = Number(
                best.membership_discounts[String(selectedPlan!.id)] ?? 0
            );

            return currentDiscount > bestDiscount ? promo : best;
        },
        null
    );

    // PROMOTION DISCOUNT - MEMBERSHIP ONLY
    const promotionDiscount = Math.min(
        Number(
            appliedPromotion?.membership_discounts[
                String(selectedPlan?.id)
            ] ?? 0
        ),
        Number(selectedPlan?.price ?? 0)
    );

    // ===========================
    // TOTALS
    // ===========================

    // SUBTOTAL
    const subtotal =
      Number(selectedPlan?.price ?? 0) +
      selectedAddOns.reduce(
        (sum, addon) =>
          sum + Number(addon.price ?? 0) * addon.quantity,
        0
      );

    // DISCOUNT
    const discount = appliedVoucher
        ? Math.min(voucherDiscount, Number(selectedPlan?.price ?? 0))
        : promotionDiscount;

    // TOTAL
    const total = Math.max(0, subtotal - discount);

    // ===========================
    // PAYMENT COMPUTATIONS (centavos)
    // ===========================
    const totalCents = toCents(total);

    const paidCents = paymentLines.reduce(
      (sum, line) => sum + toCents(line.amount),
      0
    );

    const cashCents = paymentLines
      .filter((line) => line.method === "CASH")
      .reduce((sum, line) => sum + toCents(line.amount), 0);

    const nonCashCents = paidCents - cashCents;

    const remainingCents = Math.max(0, totalCents - paidCents);

    // Change = sobra lang, at dapat galing sa cash
    const changeCents = Math.max(0, paidCents - totalCents);

    const totalPaid = paidCents / 100;
    const remaining = remainingCents / 100;
    const change = changeCents / 100;

    const getPaymentError = (): string => {
      if (paymentLines.length === 0) return "Add at least one payment.";

      if (paymentLines.some((line) => toCents(line.amount) <= 0)) {
        return "";  // hindi pa tapos mag-type, walang error message
      }

      if (nonCashCents > totalCents) {
        return "GCash/Maya amount cannot exceed the total. Only cash can have change.";
      }

      if (
        paymentLines.some(
          (line) => line.method !== "CASH" && !line.proof
        )
      ) {
        return "Capture payment proof for GCash/Maya.";
      }

      return "";
    };

    // Kailangan ng kahit isang item: membership plan O add-on
    const hasItems = Boolean(selectedPlan) || selectedAddOns.length > 0;

    // Membership plan = kailangan ng member (para magkaroon ng membership record).
    // Add-ons lang = pwede ang walk-in.
    const planNeedsMember = Boolean(selectedPlan) && !selectedMember;

    const paymentError = !hasItems
      ? ""
      : planNeedsMember
      ? "Select a member to purchase a membership plan."
      : getPaymentError();

    const canComplete =
      hasItems &&
      !planNeedsMember &&
      paymentLines.length > 0 &&
      paymentLines.every((line) => toCents(line.amount) > 0) &&
      paidCents >= totalCents &&
      nonCashCents <= totalCents &&
      paymentLines.every((line) => line.method === "CASH" || line.proof !== null);

    // ===========================
    // PAYMENT HANDLERS
    // ===========================
    const handlePaymentMethodChange = (method: string) => {
      setPaymentMethod(method);
      setSaleError("");

      if (method === "SPLIT") {
        setPaymentLines([emptyLine("GCASH"), emptyLine("CASH")]);
      } else {
        setPaymentLines([emptyLine(method as PaymentLine["method"])]);
      }
    };

    // Single GCash/Maya = exact total, auto-fill
    useEffect(() => {
      if (paymentMethod === "GCASH" || paymentMethod === "MAYA") {
        setPaymentLines((prev) =>
          prev.length === 1
            ? [{ ...prev[0], amount: total > 0 ? total.toFixed(2) : "" }]
            : prev
        );
      }
    }, [paymentMethod, total]);

    const handleUpdateLine = (index: number, patch: Partial<PaymentLine>) => {
      setSaleError("");

      setPaymentLines((prev) =>
        prev.map((line, i) => {
          if (i !== index) return line;

          const next = { ...line, ...patch };

          // Pag nagpalit ng method, burahin ang proof
          if (patch.method && patch.method !== line.method) {
            next.proof = patch.proof ?? null;
          }

          if (next.method === "CASH") {
            next.proof = null;
          }

          return next;
        })
      );
    };

    const handleAddLine = () => {
      setPaymentLines((prev) => {
        if (prev.length >= ALL_METHODS.length) return prev;

        const used = prev.map((line) => line.method);
        const nextMethod = ALL_METHODS.find((m) => !used.includes(m));

        if (!nextMethod) return prev;

        // auto-fill ng natitirang babayaran
        const leftover = Math.max(
          0,
          totalCents -
            prev.reduce((sum, line) => sum + toCents(line.amount), 0)
        );

        return [
          ...prev,
          {
            ...emptyLine(nextMethod),
            amount: leftover > 0 ? (leftover / 100).toFixed(2) : "",
          },
        ];
      });
    };

    const handleRemoveLine = (index: number) => {
      setPaymentLines((prev) =>
        prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
      );
    };

    const resetPayment = () => {
      setPaymentMethod("CASH");
      setPaymentLines([emptyLine("CASH")]);
    };

    // UPDATE ADDON QUANTITY
    const updateAddonQuantity = (
      addonId: number,
      change: number
    ) => {

      setSelectedAddOns((prev) =>
        prev
          .map((item) =>
            item.id === addonId
              ? {
                  ...item,
                  quantity: Math.max(1, item.quantity + change),
                }
              : item
          )
      );

    };

    // SEARCH MEMBERS
    const searchMembers = async (query: string) => {

      setSearch(query);
      setSearchError("");

      if (!query.trim()) {

        setMembers([]);
        setSearchLoading(false);
        return;

      }

      setSearchLoading(true);

      try {

        const response = await getData<Member>(
          "members/",
          1,
          10,
          query.trim()
        );

        setMembers(response.results ?? []);

      } catch (error) {

        // console.error("Error searching members:", error);

        setMembers([]);

        setSearchError("Failed to search members.");

      } finally {

        setSearchLoading(false);

      }

    };

    // OPEN VOUCHER MODAL
    const handleOpenVoucher = () => {

      if (!selectedMember) {
        alert("Please select a member first.");
        return;
      }

      if (!selectedPlan) {
        alert("Please select a membership plan first.");
        return;
      }

      setVoucherCode("");
      setVoucherError("");
      setShowVoucherModal(true);

    };

    // CLOSE VOUCHER MODAL
    const handleCloseVoucher = () => {

      setShowVoucherModal(false);

      setVoucherCode("");

      setVoucherError("");

    };

    // APPLY VOUCHER
    const handleApplyVoucher = async () => {

      if (!voucherCode.trim()) {
        setVoucherError("Please enter a voucher code.");
        return;
      }

      if (!selectedMember) {
        setVoucherError("Please select a member first.");
        return;
      }

      if (!selectedPlan) {
        setVoucherError("Please select a membership plan first.");
        return;
      }
      setVoucherLoading(true);
      setVoucherError("");

      try {

        // SEARCH VOUCHER
        const response = await getData<Voucher>(
          "voucher",
          1,
          150,
          voucherCode.trim()
        );

        const voucherList: Voucher[] = response.results ?? [];

        // EXACT CODE MATCH
        const voucher = voucherList.find(
          (item) =>
            item.code?.toUpperCase() === voucherCode.trim().toUpperCase()
        );

        if (!voucher) {

          setVoucherError("Invalid voucher code.");

          return;

        }

        // CHECK IF ALREADY USED
        if (voucher.is_used) {

          setVoucherError("This voucher has already been used.");

          return;

        }

        // CHECK EXPIRATION
        if (voucher.expire_date) {

          const today = new Date();

          const todayString =
            `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

          if (voucher.expire_date < todayString) {

            setVoucherError("This voucher has already expired.");

            return;

          }

        }

        // CHECK MEMBER
        const voucherMemberId =
            voucher.member?.id ?? voucher.member_id;

        // Validate only if voucher has an assigned member
        if (
            voucherMemberId !== null &&
            voucherMemberId !== undefined &&
            Number(voucherMemberId) !== Number(selectedMember.id)
        ) {

            setVoucherError(
                "This voucher does not belong to the selected member."
            );

            return;

        }

        // CHECK MEMBERSHIP DISCOUNT
        const discountItem = voucher.discount?.find(
          (item) =>
            Number(item.membership_id) === Number(selectedPlan.id)
        );

        if (!discountItem) {

          setVoucherError(
            "This voucher is not applicable to the selected membership plan."
          );

          return;

        }

        const discountAmount = Number(discountItem.less);

        if (!Number.isFinite(discountAmount) || discountAmount <= 0) {

          setVoucherError("Invalid voucher discount amount.");

          return;

        }

        // APPLY VOUCHER
        setAppliedVoucher(voucher);

        setVoucherDiscount(discountAmount);

        setShowVoucherModal(false);

        setVoucherCode("");

        setVoucherError("");

      } catch (error) {

        // console.error("Error validating voucher:", error);

        setVoucherError("Failed to validate voucher. Please try again.");

      } finally {

        setVoucherLoading(false);

      }

    };

    // REMOVE VOUCHER
    const handleRemoveVoucher = () => {

      setAppliedVoucher(null);

      setVoucherDiscount(0);

      setVoucherCode("");

      setVoucherError("");

    };

    // INITIAL FETCH
    useEffect(() => {

      const timeout = setTimeout(() => {

          fetchRecord();

      }, 400);

      return () => clearTimeout(timeout);

    }, []);

    const handleCompleteSale = async () => {
        await showConfirmSwal({
            title: "Complete Sale?",

            text: "Are you sure you want to complete this sale?",

            confirmButtonText:"Yes, Complete",

            cancelButtonText: "Cancel",

            onConfirm: async () => {
                await CompleteSale();
            },
        });
    }
    


    // ===========================
    // COMPLETE SALE
    // ===========================
    const CompleteSale = async () => {
        // Walk-in customer: walang member na kailangan (add-ons lang)

        if (!hasItems) {
            setSaleError("Please add at least one item.");
            return;
        }

        if (planNeedsMember) {
            setSaleError("Please select a member to purchase a membership plan.");
            return;
        }

        if (paidCents < totalCents) {
            setSaleError("Insufficient payment.");
            return;
        }

        if (!canComplete) {
            setSaleError(paymentError || "Payment details are incomplete.");
            return;
        }

        setSaleLoading(true);
        setSaleError("");

        try {
            const payments = paymentLines.map((line) => ({
                method: line.method,
                amount: Number(toCents(line.amount) / 100),
            }));

            // FormData kasi may proof images
            const formData = new FormData();

            // member_id ay para lang sa may napiling member (walk-in = wala)
            if (selectedMember) {
                formData.append("member_id", String(selectedMember.id));
            }
            // membership_id ay para lang kung may napiling plan (add-ons only = wala)
            if (selectedPlan) {
                formData.append("membership_id", String(selectedPlan.id));
            }
            formData.append(
                "addons",
                JSON.stringify(
                    selectedAddOns.map((addon) => ({
                        addon_id: addon.id,
                        quantity: addon.quantity,
                    }))
                )
            );

            if (appliedVoucher?.id) {
                formData.append("voucher_id", String(appliedVoucher.id));
            }

            const promotionId = appliedVoucher ? null : appliedPromotion?.id ?? null;
            if (promotionId) {
                formData.append("promotion_id", String(promotionId));
            }

            // SPLIT o single method (para sa display / reports)
            formData.append("payment_method", paymentMethod);
            formData.append("payments", JSON.stringify(payments));
            formData.append("amount_tendered", String(totalPaid));

            // proof per method: proof_GCASH, proof_MAYA
            paymentLines.forEach((line) => {
                if (line.proof) {
                    formData.append(`proof_${line.method}`, line.proof);
                }
            });

            const response = await createRecord<Transaction, FormData>(
                "transactions/complete-sale",
                formData
            );

            if (!response?.success) {
                throw new Error(response?.message || "Failed to complete sale.");
            }

            // SAVE RECEIPT DATA BEFORE CLEARING POS
            setReceiptData({
                transactionNo: response.transaction_no,
                transactionDate: new Date(),
                selectedMember,
                selectedPlan,
                selectedAddOns: [...selectedAddOns],
                appliedVoucher,
                appliedPromotion: appliedVoucher ? null : appliedPromotion,
                subtotal,
                discount,
                total,
                paymentMethod,
                amountTendered: totalPaid,
                payments, // breakdown (GCash / Cash / Maya)
                change: Number(response.change ?? change),
            });

            // SAVE COMPLETED SALE
            setCompletedSale(response);

            // SUCCESS POPUP
            await Swal.fire({
                icon: "success",
                title: "Transaction Successful!",
                html: `
                    <div style="text-align:center;">
                        <p style="margin-bottom:8px;color:#666;">
                            Transaction has been completed successfully.
                        </p>

                        <div style="
                            background:#f0fff5;
                            padding:15px;
                            border-radius:10px;
                            margin-top:15px;
                        ">
                            <small style="color:#666;">Transaction Number</small>
                            <h3 style="
                                color:#198754;
                                font-weight:700;
                                margin:5px 0 12px;
                            ">
                                ${response.transaction_no}
                            </h3>

                            <small style="color:#666;">Total Amount</small>
                            <h2 style="font-weight:700;margin:5px 0;">
                                ₱${total.toLocaleString("en-PH", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </h2>
                        </div>
                    </div>
                `,
                confirmButtonText: "Done",
                confirmButtonColor: "#198754",
                allowOutsideClick: false,
            });

            // CLEAR POS AFTER SUCCESSFUL SALE
            setSelectedMember(null);
            setSelectedPlan(null);
            setSelectedAddOns([]);
            setSearch("");
            setMembers([]);

            handleRemoveVoucher();
            resetPayment();

        } catch (error: any) {
            // console.error("Complete sale error:", error);

            setSaleError(
                error?.message || "Something went wrong while completing the sale."
            );

        } finally {
            setSaleLoading(false);
        }
    };


    const handleVoidTransaction = async (
        t: TransactionHistoryItem,
        payload: VoidPayload
        ) => {
        // 1. Void sa backend. Kapag nag-fail, magte-throw at hindi gagalaw ang cart
        const response = await createRecord<any, VoidPayload>(
            `transactions/${t.id}/void`,
            payload
        );

        if (!response?.success) {
            throw new Error(response?.message || "Failed to void transaction.");
        }

        // 2. Ibalik ang cart
        const planItem = t.items.find((i) => i.item_type === "MEMBERSHIP");
        const plan = planItem
            ? data.find((p) => p.id === planItem.membership_id) ?? null
            : null;

        const restoredAddons = t.items
            .filter((i) => i.item_type === "ADDON")
            .map((i) => {
            const addon = addOns.find((a) => a.id === i.addon_id);
            return addon ? { ...addon, quantity: i.quantity } : null;
            })
            .filter((a): a is AddOns & { quantity: number } => a !== null);

        const missing =
            (planItem && !plan ? 1 : 0) +
            (t.items.filter((i) => i.item_type === "ADDON").length - restoredAddons.length);

        setSelectedMember(t.member ?? null);
        setSearch(
            t.member
            ? `${t.member.personal_info.first_name} ${t.member.personal_info.last_name}`
            : ""
        );
        setMembers([]);
        setSelectedPlan(plan);
        setSelectedAddOns(restoredAddons);

        // 3. Voucher: na-reset na ng backend ang is_used
        if (t.voucher) {
            setAppliedVoucher({ ...t.voucher, is_used: false });
            setVoucherDiscount(Number(t.discount));
        } else {
            handleRemoveVoucher();
        }

        // 4. Reset payment / receipt
        resetPayment();
        setSaleError("");
        setReceiptData(null);
        setCompletedSale(null);
        setShowVoidModal(false);

        if (missing > 0) {
            alert(
            `Transaction voided. ${missing} item(s) could not be restored because they are no longer active.`
            );
        }
        };

    return (
    <div className={styles.page}>
        <div className={styles.content}>
            {/* LEFT CONTENT */}
            <main className={styles.main}>
                <div className="row">
                    <div className="col">
                        <div className={styles.pageTitle}>
                            <h1>Point of Sale</h1>
                        </div>
                    </div>
                    <div className="col-4 text-end">
                        <LiveDateTime />
                    </div>
                </div>

                {/* MEMBER */}
                <section className={styles.card}>
                    <div className={styles.memberSearchRow}>
                        <div className={styles.inputBox}>
                            <FaSearch />
                            <input
                                type="text"
                                value={search}
                                placeholder="Search member by name or email..."
                                onChange={(e) => {
                                    setSelectedMember(null);
                                    handleRemoveVoucher();
                                    searchMembers(e.target.value);
                                }}
                            />
                        </div>
                        <button className={styles.newMemberBtn}>
                            <FaPlus />
                            New Member
                        </button>
                    </div>

                    <div className={styles.searchWrapper}>
                        {search.trim() !== "" && !selectedMember && (
                            <div className={styles.memberSearchResults}>
                                {searchLoading && (
                                    <div className={styles.searchState}>
                                        <span className={styles.spinner} />
                                        Searching members...
                                    </div>
                                )}
                                {!searchLoading && searchError && (
                                    <div className={`${styles.searchState} ${styles.searchStateError}`}>
                                        {searchError}
                                    </div>
                                )}
                                {!searchLoading && !searchError && members.length === 0 && (
                                    <div className={styles.searchState}>No members found.</div>
                                )}
                                {!searchLoading && members.map((member) => {
                                    const { first_name, last_name, contact_number } = member.personal_info;
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            className={styles.memberResult}
                                            onClick={() => {
                                                setSelectedMember(member);
                                                setSearch(`${first_name} ${last_name}`);
                                                setMembers([]);
                                                handleRemoveVoucher();
                                            }}
                                        >
                                            <div className={styles.resultAvatar}>
                                                {first_name[0]}
                                                {last_name[0]}
                                            </div>
                                            <div className={styles.resultInfo}>
                                                <strong>{first_name} {last_name}</strong>
                                                <span>{contact_number}</span>
                                            </div>
                                            <span className={`${styles.resultBadge} ${member.is_active ? styles.badgeActive : styles.badgeInactive}`}>
                                                {member.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {selectedMember ? (
                        <div className={styles.memberInfo}>
                            <div className={styles.avatar}>
                                {selectedMember.personal_info.first_name?.[0]}
                                {selectedMember.personal_info.last_name?.[0]}
                            </div>
                            <div className={styles.memberDetails}>
                                <h3>
                                    {selectedMember.personal_info.first_name}{" "}
                                    {selectedMember.personal_info.last_name}
                                </h3>
                                <span>Member ID: GYM-{String(selectedMember.id).padStart(5, "0")}</span>
                                <div className={styles.phone}>
                                    <FaPhone />
                                    {selectedMember.personal_info.contact_number || "No contact number"}
                                </div>
                            </div>
                            <div className={styles.memberStatus}>
                                <span className={selectedMember.is_active ? styles.active : styles.inactive}>
                                    {selectedMember.is_active ? "✓ ACTIVE" : "✕ INACTIVE"}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.noMember}>
                            No member selected. Search and select a member above.
                        </div>
                    )}
                </section>

                {/* MEMBERSHIP PLANS */}
                <section className={styles.card}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.sectionIcon}>
                            <FaCreditCard />
                        </div>
                        <div>
                            <h2>Membership Plans</h2>
                            <p>Select a plan to add to transaction</p>
                        </div>
                    </div>

                    <div className={styles.plansGrid}>
                        {data.map((plan) => {
                            const isSelected = selectedPlan?.id === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    className={`${styles.planCard} ${isSelected ? styles.selected : ""}`}
                                >
                                    {isSelected && <div className={styles.check}>✓</div>}
                                    <div className={styles.planIcon}>
                                        <FaDumbbell />
                                    </div>
                                    <h3>{plan.name}</h3>
                                    <span>{plan.duration} {plan.duration === 1 ? "Day" : "Days"}</span>
                                    <strong>₱{Number(plan.price).toLocaleString()}</strong>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newPlan = selectedPlan?.id === plan.id ? null : plan;
                                            setSelectedPlan(newPlan);
                                            handleRemoveVoucher();
                                        }}
                                    >
                                        {isSelected ? "Selected ✓" : "Select"}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* ADD-ONS */}
                <section className={styles.card}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.sectionIcon}>
                            <FaPlus />
                        </div>
                        <div>
                            <h2>Add-ons</h2>
                            <p>Optional items and services</p>
                        </div>
                    </div>

                    <div className={styles.addonsGrid}>
                        {addOns.map((addon) => {
                            const selectedAddon = selectedAddOns.find((item) => item.id === addon.id);
                            const isSelected = Boolean(selectedAddon);

                            return (
                                <div key={addon.id} className={styles.addonCard}>
                                    <div className={styles.addonIcon}>
                                        {(() => {
                                            const category = categories.find((cat) => cat.id === Number(addon.category));
                                            const Icon = iconMap[category?.icon as keyof typeof iconMap];
                                            return Icon ? <Icon /> : null;
                                        })()}
                                    </div>
                                    <div style={{ height: "60px" }}>
                                        <h3>{addon.name}</h3>
                                    </div>
                                    <strong>₱{Number(addon.price).toLocaleString()}</strong>

                                    {isSelected ? (
                                        <div className={styles.quantityControl}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (selectedAddon?.quantity === 1) {
                                                        setSelectedAddOns((prev) => prev.filter((item) => item.id !== addon.id));
                                                    } else {
                                                        updateAddonQuantity(addon.id, -1);
                                                    }
                                                }}
                                            >
                                                −
                                            </button>
                                            <span>{selectedAddon?.quantity}</span>
                                            <button type="button" onClick={() => updateAddonQuantity(addon.id, 1)}>
                                                +
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedAddOns((prev) => [...prev, { ...addon, quantity: 1 }])}
                                        >
                                            Add
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            {/* RIGHT TRANSACTION */}
            <TransactionPanel
                selectedMember={selectedMember}
                selectedPlan={selectedPlan}
                selectedAddOns={selectedAddOns}
                appliedVoucher={appliedVoucher}
                voucherDiscount={voucherDiscount}
                subtotal={subtotal}
                discount={discount}
                total={total}
                onOpenVoucher={handleOpenVoucher}
                onRemoveVoucher={handleRemoveVoucher}
                onRemovePlan={() => {
                    setSelectedPlan(null);
                    handleRemoveVoucher();
                }}
                onRemoveAddon={(addonId) => {
                    setSelectedAddOns((prev) => prev.filter((item) => item.id !== addonId));
                }}
                appliedPromotion={appliedVoucher ? null : appliedPromotion}
                promotionDiscount={appliedVoucher ? 0 : promotionDiscount}
                paymentMethod={paymentMethod}
                paymentLines={paymentLines}
                totalPaid={totalPaid}
                remaining={remaining}
                change={change}
                canComplete={canComplete}
                paymentError={paymentError}
                saleLoading={saleLoading}
                saleError={saleError}
                onPaymentMethodChange={handlePaymentMethodChange}
                onUpdateLine={handleUpdateLine}
                onAddLine={handleAddLine}
                onRemoveLine={handleRemoveLine}
                onCompleteSale={handleCompleteSale}
                receiptData={receiptData}
                onOpenVoid={() => setShowVoidModal(true)}
            />
        </div>

        {/* ACTIVATE VOUCHER MODAL */}
        {showVoucherModal && (
            <div
                onClick={handleCloseVoucher}
                style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.55)",
                    zIndex: 9999,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "20px",
                }}
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        background: "#fff",
                        width: "100%",
                        maxWidth: "430px",
                        borderRadius: "14px",
                        padding: "25px",
                        boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
                    }}
                >
                    {/* MODAL HEADER */}
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <div>
                            <h4 style={{ fontWeight: 700, marginBottom: "5px", color: "#222" }}>
                                <FaTicket className="me-2 text-success" />
                                Activate Voucher
                            </h4>
                            <small className="text-muted">
                                Enter your voucher code to get a discount.
                            </small>
                        </div>
                    </div>

                    {/* CUSTOMER INFO */}
                    <div
                        style={{
                            padding: "12px",
                            background: "#f8f9fa",
                            borderRadius: "8px",
                            marginBottom: "20px",
                        }}
                    >
                        <small className="text-muted">Selected Member</small>
                        <div style={{ fontWeight: 600, color: "#222" }}>
                            {selectedMember?.personal_info.first_name}{" "}
                            {selectedMember?.personal_info.last_name}
                        </div>
                        <small className="text-muted">{selectedPlan?.name}</small>
                    </div>

                    {/* VOUCHER INPUT */}
                    <div className="mb-3">
                        <label className="form-label" style={{ fontWeight: 600, color: "#333" }}>
                            Voucher Code
                        </label>
                        <input
                            type="text"
                            className="form-control text-uppercase"
                            placeholder="Enter voucher code"
                            value={voucherCode}
                            autoFocus
                            onChange={(e) => {
                                setVoucherCode(e.target.value.toUpperCase());
                                setVoucherError("");
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleApplyVoucher();
                            }}
                            style={{
                                padding: "12px",
                                fontSize: "16px",
                                letterSpacing: "2px",
                            }}
                        />
                        {voucherError && (
                            <div className="text-danger mt-2 small">{voucherError}</div>
                        )}
                    </div>

                    {/* MODAL FOOTER */}
                    <div className="d-flex gap-2 mt-4">
                        <button
                            type="button"
                            className="btn btn-light w-50"
                            onClick={handleCloseVoucher}
                            disabled={voucherLoading}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="btn btn-success w-50"
                            onClick={handleApplyVoucher}
                            disabled={voucherLoading || !voucherCode.trim()}
                        >
                            {voucherLoading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" />
                                    Validating...
                                </>
                            ) : (
                                <>
                                    <FaCheck className="me-2" />
                                    Apply Voucher
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {showVoidModal && (
        <VoidModal
            onClose={() => setShowVoidModal(false)}
            onVoid={handleVoidTransaction}
        />
        )}
    </div>

    
);

}