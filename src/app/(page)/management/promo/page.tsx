"use client";

import { useEffect, useState } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaTag,
    FaSearch,
    FaCalendarAlt
} from "react-icons/fa";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";
import Loading from "../../../../../components/Loading";
import { showConfirmSwal } from "../../../../../components/CustomSwal";
import { Membership } from "../../../../../types/membership";

import {
    createRecord,
    getData,
    updateRecord,
    deleteRecord
} from "@/lib/api/apiEndpoint";

import styles from "./promo.module.css";

interface MembershipPlan {
    id: number;
    name: string;
}

interface Promo {
    id: number;
    name: string;
    description: string | null;
    membership_discounts: Record<string, number>;
    start_date: string;
    end_date: string;
    is_active: boolean;
}

interface PromoForm {
    name: string;
    description: string;
    membership_discounts: Record<string, number>;
    start_date: string;
    end_date: string;
    is_active: boolean;
}

export default function Promo() {
    const titleName = "Promo";
    const endpoint = "promo";

    const [showModal, setShowModal] = useState(false);
    const [data, setData] = useState<Promo[]>([]);
    const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [editingRecord, setEditingRecord] = useState<Promo | null>(null);
    const [search, setSearch] = useState("");

    const [showToast, setShowToast] = useState(false);
    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    const initialForm: PromoForm = {
        name: "",
        description: "",
        membership_discounts: {},
        start_date: "",
        end_date: "",
        is_active: true
    };

    const [form, setForm] = useState<PromoForm>(initialForm);

    const notify = (
        message: string,
        status: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(message);
        setToastStatus(status);
        setShowToast(true);
    };

    // ==============================
    // FETCH MEMBERSHIP PLANS
    // ==============================

    const fetchMembershipPlans = async () => {
        try {
            const result = await getData<Membership>(
                "memberships",
                1,
                100,
                ""
            );

            setMembershipPlans(result.results ?? []);
        } catch (error) {
            console.error("Error fetching membership plans:", error);
        }
    };

    // ==============================
    // FETCH PROMOTIONS
    // ==============================

    const fetchRecord = async (pageNumber: number) => {
        try {
            setLoading(true);

            const result = await getData<Promo>(
                endpoint,
                pageNumber,
                pageSize,
                search
            );

            setData(result.results ?? []);
            setTotalUsers(result.count ?? 0);
        } catch (error) {
            console.error("Error fetching promotions:", error);
            notify("Failed to load promotions.", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMembershipPlans();
    }, []);

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchRecord(page);
        }, 400);

        return () => clearTimeout(timeout);
    }, [page, pageSize, search]);

    // ==============================
    // DATE HELPERS
    // ==============================

    const formatDateInput = (date: string) => {
        if (!date) return "";

        const value = new Date(date);
        const offset = value.getTimezoneOffset();
        const localDate = new Date(value.getTime() - offset * 60000);

        return localDate.toISOString().slice(0, 16);
    };

    const formatDateDisplay = (date: string) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    };

    const getPromoStatus = (item: Promo) => {
        if (!item.is_active) return "Inactive";

        const now = new Date();
        const start = new Date(item.start_date);
        const end = new Date(item.end_date);

        if (now < start) return "Upcoming";
        if (now > end) return "Expired";

        return "Active";
    };

    // ==============================
    // ADD PROMOTION
    // ==============================

    const showAddModal = () => {
        setEditingRecord(null);
        setForm(initialForm);
        setShowModal(true);
    };

    // ==============================
    // INPUT CHANGE
    // ==============================

    const handleInputChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: name === "is_active"
                ? value === "true"
                : value
        }));
    };

    // ==============================
    // MEMBERSHIP DISCOUNT CHANGE
    // ==============================

    const handleDiscountChange = (
        membershipId: number,
        discount: string
    ) => {
        setForm(prev => ({
            ...prev,
            membership_discounts: {
                ...prev.membership_discounts,
                [membershipId]: discount === "" ? 0 : Math.max(0, Number(discount))
            }
        }));
    };

    // ==============================
    // VALIDATION
    // ==============================

    const validateForm = () => {
        if (!form.name.trim()) {
            notify("Promotion name is required.", "error");
            return false;
        }

        if (!form.start_date || !form.end_date) {
            notify("Start date and end date are required.", "error");
            return false;
        }

        if (new Date(form.end_date) <= new Date(form.start_date)) {
            notify("End date must be later than start date.", "error");
            return false;
        }

        const hasDiscount = Object.values(
            form.membership_discounts
        ).some(discount => discount > 0);

        if (!hasDiscount) {
            notify(
                "Please provide a discount for at least one membership plan.",
                "error"
            );
            return false;
        }

        return true;
    };

    // ==============================
    // SAVE CONFIRMATION
    // ==============================

    const handleSaveConfirm = async () => {
        if (!validateForm()) return;

        const isEditing = editingRecord !== null;

        await showConfirmSwal({
            title: isEditing
                ? `Update ${titleName}?`
                : `Save ${titleName}?`,

            text: isEditing
                ? "Are you sure you want to update this promotion?"
                : "Are you sure you want to create this promotion?",

            confirmButtonText: isEditing ? "Yes, Update" : "Yes, Save",
            cancelButtonText: "Cancel",

            onConfirm: async () => {
                await handleSave();
            }
        });
    };

    // ==============================
    // SAVE PROMOTION
    // ==============================

    const handleSave = async () => {
        try {
            setSaving(true);

            const payload = {
                name: form.name.trim(),
                description: form.description.trim(),
                membership_discounts: form.membership_discounts,
                start_date: new Date(form.start_date).toISOString(),
                end_date: new Date(form.end_date).toISOString(),
                is_active: form.is_active
            };

            if (editingRecord) {
                await updateRecord(endpoint, editingRecord.id, payload);
                notify("Promotion updated successfully.", "success");
            } else {
                await createRecord<Promo, typeof payload>(
                    endpoint,
                    payload
                );
                notify("Promotion created successfully.", "success");
            }

            setShowModal(false);
            setEditingRecord(null);
            setForm(initialForm);

            await fetchRecord(page);
        } catch (error) {
            console.error("Error saving promotion:", error);

            notify(
                error instanceof Error
                    ? error.message
                    : "Failed to save promotion.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // ==============================
    // EDIT PROMOTION
    // ==============================

    const handleEditRecord = (item: Promo) => {
        setEditingRecord(item);

        setForm({
            name: item.name,
            description: item.description || "",
            membership_discounts: {
                ...item.membership_discounts
            },
            start_date: formatDateInput(item.start_date),
            end_date: formatDateInput(item.end_date),
            is_active: item.is_active
        });

        setShowModal(true);
    };

    // ==============================
    // DELETE PROMOTION
    // ==============================

    const handleDelete = async (item: Promo) => {
        await showConfirmSwal({
            title: "Delete Promotion?",
            text: `Are you sure you want to delete ${item.name}?`,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",

            onConfirm: async () => {
                try {
                    await deleteRecord(endpoint, item.id);

                    notify("Promotion deleted successfully.", "success");

                    const nextPage =
                        data.length === 1 && page > 1
                            ? page - 1
                            : page;

                    if (nextPage !== page) {
                        setPage(nextPage);
                    } else {
                        await fetchRecord(page);
                    }
                } catch (error) {
                    notify(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete promotion.",
                        "error"
                    );
                }
            }
        });
    };

    // ==============================
    // PAGINATION
    // ==============================

    const totalPages = Math.ceil(totalUsers / pageSize);

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    const activeCount = data.filter(
        item => getPromoStatus(item) === "Active"
    ).length;

    const upcomingCount = data.filter(
        item => getPromoStatus(item) === "Upcoming"
    ).length;

    return (
        <>
            {/* HEADER */}

            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.headerIcon}>
                        <FaTag />
                    </div>

                    <div>
                        <h1 className={styles.pageTitle}>
                            Promotion Management
                        </h1>
                        <p className={styles.pageSubtitle}>
                            Manage seasonal promotions and membership discounts.
                        </p>
                    </div>
                </div>

                <button
                    className={styles.createButton}
                    onClick={showAddModal}
                >
                    <FaPlus />
                    Create Promotion
                </button>
            </div>

            {/* SUMMARY */}

            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div>
                        <p>Total Promotions</p>
                        <h3>{totalUsers}</h3>
                    </div>
                    <div className={styles.summaryIcon}>
                        <FaTag />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <p>Active on This Page</p>
                        <h3>{activeCount}</h3>
                    </div>
                    <div className={styles.summaryIcon}>
                        <FaCalendarAlt />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <p>Upcoming on This Page</p>
                        <h3>{upcomingCount}</h3>
                    </div>
                    <div className={styles.summaryIcon}>
                        <FaCalendarAlt />
                    </div>
                </div>
            </div>

            {/* TABLE */}

            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <div>
                        <h5>Promotion List</h5>
                        <p>View and manage all promotions.</p>
                    </div>

                    <div className={styles.searchBox}>
                        <FaSearch />
                        <input
                            type="text"
                            placeholder="Search promotions..."
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>

                <div className="table-responsive">
                    <table className={`table mb-0 ${styles.promoTable}`}>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Promotion</th>
                                <th>Membership Discounts</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Status</th>
                                <th className="text-center">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className={styles.emptyState}>
                                        Loading promotions...
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={styles.emptyState}>
                                        <FaTag />
                                        <strong>No promotions found</strong>
                                        <span>Create a promotion to get started.</span>
                                    </td>
                                </tr>
                            ) : (
                                data.map((item, index) => (
                                    <tr key={item.id}>
                                        <td className={styles.rowNumber}>
                                            {(page - 1) * pageSize + index + 1}
                                        </td>

                                        <td>
                                            <strong>{item.name}</strong>
                                            <div className={styles.description}>
                                                {item.description || "No description"}
                                            </div>
                                        </td>

                                        <td>
                                            <div className={styles.discountList}>
                                                {Object.entries(
                                                    item.membership_discounts || {}
                                                ).filter(([, discount]) => Number(discount) > 0).length === 0 ? (
                                                    <span className={styles.mutedText}>
                                                        No discounts
                                                    </span>
                                                ) : (
                                                    Object.entries(
                                                        item.membership_discounts || {}
                                                    ).map(([id, discount]) => {
                                                        if (Number(discount) <= 0) return null;

                                                        const plan = membershipPlans.find(
                                                            p => p.id === Number(id)
                                                        );

                                                        return (
                                                            <div key={id}>
                                                                <span>
                                                                    {plan?.name || `Plan ${id}`}
                                                                </span>
                                                                <strong>
                                                                    ₱{Number(discount).toLocaleString()}
                                                                </strong>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </td>

                                        <td>
                                            <span className={styles.dateText}>
                                                {formatDateDisplay(item.start_date)}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={styles.dateText}>
                                                {formatDateDisplay(item.end_date)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`${styles.statusBadge} ${
                                                    styles[getPromoStatus(item).toLowerCase()]
                                                }`}
                                            >
                                                {getPromoStatus(item)}
                                            </span>
                                        </td>

                                        <td>
                                            <div className={styles.actionButtons}>
                                                <button
                                                    className={styles.editButton}
                                                    onClick={() => handleEditRecord(item)}
                                                    title="Edit Promotion"
                                                >
                                                    <FaPencilAlt />
                                                </button>

                                                <button
                                                    className={styles.deleteButton}
                                                    onClick={() => handleDelete(item)}
                                                    title="Delete Promotion"
                                                >
                                                    <FaRegTrashAlt />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINATION */}

                <div className={styles.paginationContainer}>
                    <div className={styles.pageSize}>
                        <span>Show</span>

                        <select
                            value={pageSize}
                            onChange={e =>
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
                        variant="gold"
                    />
                </div>
            </div>

            {/* PROMOTION MODAL */}

            <CustomModal
                show={showModal}
                title={editingRecord ? "Edit Promotion" : "Create Promotion"}
                handleClose={() => setShowModal(false)}
                size="lg"
                content={
                    <div className={styles.modalContent}>
                        <div className={styles.modalIntro}>
                            <div className={styles.modalIntroIcon}>
                                <FaTag />
                            </div>
                            <div>
                                <h6>Promotion Details</h6>
                                <p>
                                    Configure the promotion and eligible membership discounts.
                                </p>
                            </div>
                        </div>

                        {/* DETAILS */}

                        <div className="mb-3">
                            <label className={styles.formLabel}>
                                Promotion Name <span>*</span>
                            </label>

                            <input
                                type="text"
                                name="name"
                                className="form-control"
                                placeholder="Ex. Christmas Promo"
                                value={form.name}
                                onChange={handleInputChange}
                            />
                        </div>

                        <div className="mb-4">
                            <label className={styles.formLabel}>
                                Description
                            </label>

                            <textarea
                                name="description"
                                className="form-control"
                                rows={3}
                                placeholder="Enter promotion description..."
                                value={form.description}
                                onChange={handleInputChange}
                            />
                        </div>

                        {/* DISCOUNTS */}

                        <div className={styles.sectionHeading}>
                            <div>
                                <h6>Membership Discounts <span>*</span></h6>
                                <p>
                                    Set a fixed discount amount for each eligible membership plan.
                                </p>
                            </div>
                        </div>

                        <div className={styles.discountContainer}>
                            {membershipPlans.length === 0 ? (
                                <div className={styles.noPlans}>
                                    No membership plans available.
                                </div>
                            ) : (
                                membershipPlans.map(plan => (
                                    <div
                                        key={plan.id}
                                        className={styles.discountRow}
                                    >
                                        <label>{plan.name}</label>

                                        <div className={styles.currencyInput}>
                                            <span>₱</span>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                placeholder="0"
                                                value={
                                                    form.membership_discounts[plan.id] ?? ""
                                                }
                                                onChange={e =>
                                                    handleDiscountChange(
                                                        plan.id,
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <small className={styles.helperText}>
                            Leave the discount as 0 or blank if the plan is not included.
                        </small>

                        {/* DATES */}

                        <div className={styles.sectionHeading}>
                            <div>
                                <h6>Promotion Period</h6>
                                <p>Set when the promotion starts and ends.</p>
                            </div>
                        </div>

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className={styles.formLabel}>
                                    Start Date <span>*</span>
                                </label>

                                <input
                                    type="datetime-local"
                                    name="start_date"
                                    className="form-control"
                                    value={form.start_date}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="col-md-6 mb-3">
                                <label className={styles.formLabel}>
                                    End Date <span>*</span>
                                </label>

                                <input
                                    type="datetime-local"
                                    name="end_date"
                                    className="form-control"
                                    value={form.end_date}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        {/* STATUS */}

                        <div className="mb-2">
                            <label className={styles.formLabel}>
                                Status
                            </label>

                            <select
                                name="is_active"
                                className="form-select"
                                value={String(form.is_active)}
                                onChange={handleInputChange}
                            >
                                <option value="true">Active</option>
                                <option value="false">Inactive</option>
                            </select>
                        </div>
                    </div>
                }
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingRecord
                            ? "Update Promotion"
                            : "Create Promotion"
                }
            />

            <CustomToast
                show={showToast}
                message={toastText}
                type={toastStatus}
                onClose={() => setShowToast(false)}
            />

            <Loading loading={loading} />
        </>
    );
}