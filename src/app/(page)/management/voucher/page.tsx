
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaTicketAlt,
    FaSearch,
    FaCheckCircle,
    FaTimesCircle,
    FaCalendarAlt,
    FaUser,
    FaSyncAlt,
} from "react-icons/fa";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";
import Loading from "../../../../../components/Loading";

import {
    createRecord,
    getData,
    updateRecord,
    deleteRecord,
} from "@/lib/api/apiEndpoint";

import { showConfirmSwal } from "../../../../../components/CustomSwal";

import { Voucher } from "../../../../../types/voucher";
import { Member } from "../../../../../types/members";
import { Membership } from "../../../../../types/membership";

import PlanList from "./planList";
import styles from "./voucher.module.css";

const initialForm = {
    member_id: "",
    code: "",
    expire_date: "",
    discount: [] as {
        membership_id: number;
        less: number;
    }[],
};

export default function VoucherPage() {
    const titleName = "Voucher";
    const endpoint = "voucher";

    const [showModal, setShowModal] = useState(false);
    const [data, setData] = useState<Voucher[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Toast
    const [showToast, setShowToast] = useState(false);
    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    // Editing
    const [editingRecord, setEditingRecord] = useState<Voucher | null>(null);

    // Search
    const [tableSearch, setTableSearch] = useState("");
    const [memberSearch, setMemberSearch] = useState("");

    // Member
    const [selectedMember, setSelectedMember] = useState<Member | null>(null);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState("");
    const [members, setMembers] = useState<Member[]>([]);

    // Membership
    const [membership, setMembership] = useState<Membership[]>([]);

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    // Form
    const [form, setForm] = useState(initialForm);

    const totalPages = Math.ceil(totalUsers / pageSize);

    // =========================================
    // TOAST
    // =========================================

    const showMessage = (
        message: string,
        status: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(message);
        setToastStatus(status);
        setShowToast(true);
    };

    // =========================================
    // FETCH VOUCHERS
    // =========================================

    const fetchRecord = async (pageNumber: number) => {
        try {
            setLoading(true);

            const response = await getData<Voucher>(
                endpoint,
                pageNumber,
                pageSize,
                tableSearch
            );

            setData(response.results ?? []);
            setTotalUsers(response.count ?? 0);
        } catch (error) {
            console.error("Error fetching vouchers:", error);
            showMessage("Failed to load vouchers.", "error");
        } finally {
            setLoading(false);
        }
    };

    // =========================================
    // FETCH MEMBERSHIPS
    // =========================================

    const fetchMembership = async () => {
        try {
            const response = await getData<Membership>("memberships");

            setMembership(response.results ?? []);
        } catch (error) {
            console.error("Error fetching memberships:", error);
            showMessage("Failed to load membership plans.", "error");
        }
    };

    // =========================================
    // CREATE MODAL
    // =========================================

    const showAddModal = () => {
        setEditingRecord(null);
        setSelectedMember(null);
        setMemberSearch("");
        setMembers([]);
        setSearchError("");
        setSearchLoading(false);
        setForm({
            ...initialForm,
            discount: [],
        });

        setShowModal(true);
    };

    // =========================================
    // VALIDATION
    // =========================================

    const validateForm = () => {
        if (!form.code.trim()) {
            showMessage("Voucher code is required.", "error");
            return false;
        }

        if (form.code.trim().length !== 10) {
            showMessage("Voucher code must contain exactly 10 characters.", "error");
            return false;
        }

        return true;
    };

    // =========================================
    // INPUT CHANGE
    // =========================================

    const handleInputChange = (
        e: ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
    ) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =========================================
    // GENERATE VOUCHER CODE
    // =========================================

    const generateVoucherCode = () => {
        const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let code = "";

        for (let i = 0; i < 10; i++) {
            code += characters.charAt(
                Math.floor(Math.random() * characters.length)
            );
        }

        setForm((prev) => ({
            ...prev,
            code,
        }));
    };

    // =========================================
    // SAVE CONFIRMATION
    // =========================================

    const handleSaveConfirm = async () => {
        if (!validateForm() || saving) return;

        const isEditing = editingRecord !== null;

        await showConfirmSwal({
            title: isEditing
                ? `Update ${titleName}?`
                : `Save ${titleName}?`,
            text: isEditing
                ? `Are you sure you want to update this ${titleName}?`
                : `Are you sure you want to create this ${titleName}?`,
            confirmButtonText: isEditing ? "Yes, Update" : "Yes, Save",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                await handleSave();
            },
        });
    };

    // =========================================
    // SAVE / UPDATE
    // =========================================

    const handleSave = async () => {
        const payload = {
            member_id: selectedMember?.id ?? null,
            code: form.code.trim().toUpperCase(),
            expire_date: form.expire_date || null,
            discount: form.discount,
        };

        try {
            setSaving(true);

            if (editingRecord) {
                await updateRecord(endpoint, editingRecord.id, payload);

                showMessage("Voucher updated successfully.", "success");
            } else {
                await createRecord(endpoint, payload);

                showMessage("Voucher created successfully.", "success");
            }

            setShowModal(false);
            setEditingRecord(null);
            setSelectedMember(null);
            setMemberSearch("");
            setMembers([]);
            setSearchError("");
            setForm({
                ...initialForm,
                discount: [],
            });

            await fetchRecord(page);
        } catch (error) {
            console.error("Error saving voucher:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save voucher.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // EDIT VOUCHER
    // =========================================

    const handleEditRecord = (item: Voucher) => {
        setEditingRecord(item);

        const member = item.member as unknown as Member | null;

        setSelectedMember(member);

        setMemberSearch(
            `${item.member?.personal_info?.first_name ?? ""} ${
                item.member?.personal_info?.last_name ?? ""
            }`.trim()
        );

        setForm({
            member_id: String(item.member?.id ?? ""),
            code: item.code ?? "",
            expire_date: item.expire_date ?? "",
            discount: Array.isArray(item.discount)
                ? item.discount.map((discount: any) => ({
                    membership_id: Number(discount.membership_id),
                    less: Number(discount.less),
                }))
                : [],
        });

        setMembers([]);
        setSearchError("");
        setShowModal(true);
    };

    // =========================================
    // DELETE VOUCHER
    // =========================================

    const handleDelete = async (item: Voucher) => {
        await showConfirmSwal({
            title: `Delete ${titleName}?`,
            text: `Are you sure you want to delete ${item.code}?`,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                try {
                    await deleteRecord(endpoint, item.id);

                    showMessage("Voucher deleted successfully.", "success");

                    const nextPage =
                        data.length === 1 && page > 1 ? page - 1 : page;

                    if (nextPage !== page) {
                        setPage(nextPage);
                    } else {
                        await fetchRecord(page);
                    }
                } catch (error) {
                    console.error("Delete error:", error);

                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete voucher.",
                        "error"
                    );
                }
            },
        });
    };

    // =========================================
    // SEARCH MEMBERS
    // =========================================

    const searchMembers = async (query: string) => {
        setMemberSearch(query);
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
            console.error("Error searching members:", error);

            setMembers([]);
            setSearchError("Failed to search members.");
        } finally {
            setSearchLoading(false);
        }
    };

    // =========================================
    // SELECT MEMBER
    // =========================================

    const handleSelectMember = (member: Member) => {
        setSelectedMember(member);

        const firstName = member.personal_info?.first_name ?? "";
        const lastName = member.personal_info?.last_name ?? "";

        setMemberSearch(`${firstName} ${lastName}`.trim());
        setMembers([]);
        setSearchError("");
    };

    // =========================================
    // PLAN DISCOUNT CHANGE
    // =========================================

    const handlePlanDiscountChange = (id: number, value: string) => {
        const selectedPlan = membership.find((item) => item.id === id);
        const price = Number(selectedPlan?.price ?? 0);

        const discountValue = Math.min(
            Math.max(Number(value) || 0, 0),
            price
        );

        setForm((prev) => {
            const existing = prev.discount.find(
                (item) => item.membership_id === id
            );

            const updatedDiscount = existing
                ? prev.discount.map((item) =>
                    item.membership_id === id
                        ? {
                            ...item,
                            less: discountValue,
                        }
                        : item
                )
                : [
                    ...prev.discount,
                    {
                        membership_id: id,
                        less: discountValue,
                    },
                ];

            return {
                ...prev,
                discount: updatedDiscount.filter(
                    (item) => item.less > 0
                ),
            };
        });
    };

    // =========================================
    // PAGINATION
    // =========================================

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    // =========================================
    // EFFECTS
    // =========================================

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchRecord(page);
        }, 400);

        return () => clearTimeout(timeout);
    }, [page, pageSize, tableSearch]);

    useEffect(() => {
        fetchMembership();
    }, []);

    // =========================================
    // HELPERS
    // =========================================

    const isExpired = (date: string | null | undefined) => {
        if (!date) return false;

        const today = new Date();
        const todayString = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0"),
        ].join("-");

        return date < todayString;
    };

    const formatDate = (date: string) => {
        return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });
    };

    const activeCount = data.filter(
        (item) => item.is_used
    ).length;

    const expiredCount = data.filter(
        (item) => !item.is_used && isExpired(item.expire_date)
    ).length;

    const availableCount = data.filter(
        (item) => !item.is_used && !isExpired(item.expire_date)
    ).length;

    // =========================================
    // RENDER
    // =========================================

    return (
        <div className={styles.page}>
            {/* HEADER */}
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.headerIcon}>
                        <FaTicketAlt />
                    </div>

                    <div>
                        <h1 className={styles.pageTitle}>
                            Voucher Management
                        </h1>

                        <p className={styles.pageSubtitle}>
                            Create and manage promotional vouchers, discount codes, and validity.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className={styles.createButton}
                    onClick={showAddModal}
                >
                    <FaPlus />
                    Create Voucher
                </button>
            </div>

            {/* SUMMARY */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Total Vouchers
                        </span>
                        <h3 className={styles.summaryValue}>
                            {totalUsers}
                        </h3>
                        <span className={styles.summaryDescription}>
                            All voucher records
                        </span>
                    </div>

                    <div className={`${styles.summaryIcon} ${styles.iconGold}`}>
                        <FaTicketAlt />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Activated
                        </span>
                        <h3 className={styles.summaryValue}>
                            {activeCount}
                        </h3>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>

                    <div className={`${styles.summaryIcon} ${styles.iconSuccess}`}>
                        <FaCheckCircle />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Not Activated
                        </span>
                        <h3 className={styles.summaryValue}>
                            {availableCount}
                        </h3>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>

                    <div className={`${styles.summaryIcon} ${styles.iconInfo}`}>
                        <FaTicketAlt />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Expired
                        </span>
                        <h3 className={styles.summaryValue}>
                            {expiredCount}
                        </h3>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>

                    <div className={`${styles.summaryIcon} ${styles.iconDanger}`}>
                        <FaTimesCircle />
                    </div>
                </div>
            </div>

            {/* TABLE CARD */}
            <div className={styles.inventoryCard}>
                <div className={styles.inventoryHeader}>
                    <div>
                        <h2 className={styles.inventoryTitle}>
                            Voucher List
                        </h2>
                        <p className={styles.inventorySubtitle}>
                            View and manage all generated vouchers.
                        </p>
                    </div>

                    <div className={styles.searchWrapper}>
                        <FaSearch className={styles.searchIcon} />

                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Search voucher or member..."
                            value={tableSearch}
                            onChange={(e) => {
                                setTableSearch(e.target.value);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>

                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.numberColumn}>#</th>
                                <th>Member</th>
                                <th>Voucher Code</th>
                                <th>Expiration Date</th>
                                <th>Status</th>
                                <th className={styles.actionsColumn}>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.loadingState}>
                                            <span className={styles.spinner} />
                                            Loading vouchers...
                                        </div>
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.emptyState}>
                                            <div className={styles.emptyIcon}>
                                                <FaTicketAlt />
                                            </div>
                                            <strong>No vouchers found</strong>
                                            <span>
                                                Try another search or create a new voucher.
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.map((item, index) => {
                                    const expired = isExpired(item.expire_date);

                                    return (
                                        <tr key={item.id}>
                                            <td className={styles.numberCell}>
                                                {(page - 1) * pageSize + index + 1}
                                            </td>

                                            <td>
                                                <div className={styles.memberCell}>
                                                    <div className={styles.memberAvatar}>
                                                        <FaUser />
                                                    </div>

                                                    <span>
                                                        {item.member?.personal_info?.first_name ?? ""}
                                                        {" "}
                                                        {item.member?.personal_info?.last_name ?? ""}
                                                        {!item.member && "No member assigned"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className={styles.codeBadge}>
                                                    {item.code}
                                                </span>
                                            </td>

                                            <td>
                                                <div className={styles.dateCell}>
                                                    <FaCalendarAlt />
                                                    {item.expire_date
                                                        ? formatDate(item.expire_date)
                                                        : "No expiration"}
                                                </div>
                                            </td>

                                            <td>
                                                {item.is_used ? (
                                                    <span className={styles.activeBadge}>
                                                        Activated
                                                    </span>
                                                ) : expired ? (
                                                    <span className={styles.inactiveBadge}>
                                                        Expired
                                                    </span>
                                                ) : (
                                                    <span className={styles.pendingBadge}>
                                                        Not Activated
                                                    </span>
                                                )}
                                            </td>

                                            <td>
                                                <div className={styles.actionButtons}>
                                                    <button
                                                        type="button"
                                                        className={`${styles.actionButton} ${styles.editButton}`}
                                                        onClick={() => handleEditRecord(item)}
                                                        title="Edit Voucher"
                                                    >
                                                        <FaPencilAlt />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={`${styles.actionButton} ${styles.deleteButton}`}
                                                        onClick={() => handleDelete(item)}
                                                        title="Delete Voucher"
                                                    >
                                                        <FaRegTrashAlt />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINATION */}
                <div className={styles.paginationWrapper}>
                    <div className={styles.paginationInfo}>
                        <span>Show</span>

                        <select
                            className={styles.pageSize}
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

                        <span className={styles.totalCount}>
                            Total: {totalUsers}
                        </span>
                    </div>

                    <div className={styles.paginationControl}>
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            variant="gold"
                        />
                    </div>
                </div>
            </div>

            {/* VOUCHER MODAL */}
            <CustomModal
                show={showModal}
                title={
                    editingRecord
                        ? `Edit ${titleName}`
                        : `Create ${titleName}`
                }
                handleClose={() => {
                    if (!saving) setShowModal(false);
                }}
                size="xl"
                
                content={
                    <div className={styles.modalContent}>
                        {/* MODAL INTRO */}
                        <div className={styles.modalIntro}>
                            <div className={styles.modalIntroIcon}>
                                <FaTicketAlt />
                            </div>

                            <div>
                                <strong>Voucher Information</strong>
                                <p>
                                    Assign a member, create a voucher code, and configure plan discounts.
                                </p>
                            </div>
                        </div>

                        {/* VOUCHER DETAILS */}
                        <div className={styles.formSection}>
                            <h3 className={styles.sectionTitle}>
                                Voucher Details
                            </h3>

                            <div className={styles.formGrid}>
                                {/* MEMBER */}
                                <div className={styles.formGroup}>
                                    <label>
                                        Member
                                    </label>

                                    <div className={styles.memberSearchContainer}>
                                        <input
                                            type="text"
                                            className={styles.modalInput}
                                            value={memberSearch}
                                            placeholder="Search member by name or contact..."
                                            onChange={(e) => {
                                                setSelectedMember(null);
                                                setForm((prev) => ({
                                                    ...prev,
                                                    member_id: "",
                                                }));
                                                searchMembers(e.target.value);
                                            }}
                                        />

                                        {memberSearch.trim() !== "" && !selectedMember && (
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

                                                {!searchLoading &&
                                                    !searchError &&
                                                    members.length === 0 && (
                                                        <div className={styles.searchState}>
                                                            No members found.
                                                        </div>
                                                    )}

                                                {!searchLoading &&
                                                    members.map((member) => {
                                                        const firstName =
                                                            member.personal_info?.first_name ?? "";
                                                        const lastName =
                                                            member.personal_info?.last_name ?? "";
                                                        const contact =
                                                            member.personal_info?.contact_number ?? "";

                                                        return (
                                                            <button
                                                                key={member.id}
                                                                type="button"
                                                                className={styles.memberResult}
                                                                onClick={() =>
                                                                    handleSelectMember(member)
                                                                }
                                                            >
                                                                <div className={styles.resultAvatar}>
                                                                    {firstName[0] ?? ""}
                                                                    {lastName[0] ?? ""}
                                                                </div>

                                                                <div className={styles.resultInfo}>
                                                                    <strong>
                                                                        {firstName} {lastName}
                                                                    </strong>
                                                                    <span>{contact}</span>
                                                                </div>

                                                                <span
                                                                    className={
                                                                        member.is_active
                                                                            ? styles.badgeActive
                                                                            : styles.badgeInactive
                                                                    }
                                                                >
                                                                    {member.is_active
                                                                        ? "Active"
                                                                        : "Inactive"}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                            </div>
                                        )}
                                    </div>

                                    {selectedMember && (
                                        <span className={styles.selectedMember}>
                                            <FaCheckCircle />
                                            {memberSearch}
                                        </span>
                                    )}
                                </div>

                                {/* CODE */}
                                <div className={styles.formGroup}>
                                    <label>
                                        Voucher Code <span>*</span>
                                    </label>

                                    <div className={styles.codeInputGroup}>
                                        <input
                                            type="text"
                                            name="code"
                                            className={styles.modalInput}
                                            placeholder="XXXXXXXXXX"
                                            value={form.code}
                                            onChange={handleInputChange}
                                            maxLength={10}
                                        />

                                        <button
                                            type="button"
                                            className={styles.generateButton}
                                            onClick={generateVoucherCode}
                                        >
                                            <FaSyncAlt />
                                            Generate
                                        </button>
                                    </div>
                                    <small>Exactly 10 characters.</small>
                                </div>

                                {/* EXPIRATION */}
                                <div className={styles.formGroup}>
                                    <label>Expiration Date</label>

                                    <input
                                        type="date"
                                        className={styles.modalInput}
                                        name="expire_date"
                                        value={form.expire_date}
                                        onChange={handleInputChange}
                                    />
                                    <small>Leave blank if the voucher has no expiration.</small>
                                </div>
                            </div>
                        </div>

                        {/* PLAN DISCOUNTS */}
                        <div className={styles.formSection}>
                            <div className={styles.planHeader}>
                                <div>
                                    <h3 className={styles.sectionTitle}>
                                        Membership Plan Discounts
                                    </h3>
                                    <p>
                                        Set a discount amount for each membership plan.
                                    </p>
                                </div>
                            </div>

                            <PlanList
                                data={membership}
                                discounts={form.discount}
                                onDiscountChange={handlePlanDiscountChange}
                            />
                        </div>
                    </div>
                }
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingRecord
                            ? `Update ${titleName}`
                            : `Add ${titleName}`
                }
            />

            {/* TOAST */}
            <CustomToast
                show={showToast}
                message={toastText}
                type={toastStatus}
                onClose={() => setShowToast(false)}
            />

            <Loading loading={loading} />
        </div>
    );
}
