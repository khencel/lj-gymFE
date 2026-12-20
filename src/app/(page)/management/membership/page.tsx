
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaIdCard,
    FaCheckCircle,
    FaTimesCircle,
    FaSearch,
    FaCrown,
    FaUsers,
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
import {
    Membership,
    CreateMembershipData,
} from "../../../../../types/membership";

import styles from "./membership.module.css";

const initialForm = {
    name: "",
    price: "",
    duration: "",
    description: "",
    is_active: true,
};

type MembershipForm = typeof initialForm;

export default function MembershipPage() {
    const [showModal, setShowModal] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const [data, setData] = useState<Membership[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const [editingMembership, setEditingMembership] =
        useState<Membership | null>(null);

    const [search, setSearch] = useState("");
    const [form, setForm] = useState<MembershipForm>(initialForm);

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    const totalPages = Math.ceil(totalUsers / pageSize);

    const showMessage = (
        message: string,
        status: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(message);
        setToastStatus(status);
        setShowToast(true);
    };

    // Fetch memberships
    const fetchRecord = async (pageNumber: number) => {
        try {
            setLoading(true);

            const response = await getData<Membership>(
                "memberships",
                pageNumber,
                pageSize,
                search
            );

            setData(response.results ?? []);
            setTotalUsers(response.count ?? 0);
        } catch (error) {
            console.error("Error fetching memberships:", error);
            showMessage("Failed to load membership plans.", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchRecord(page);
        }, 400);

        return () => clearTimeout(timeout);
    }, [page, pageSize, search]);

    // Add membership
    const showAddModal = () => {
        setEditingMembership(null);
        setForm({ ...initialForm });
        setShowModal(true);
    };

    // Form validation
    const validateForm = () => {
        if (!form.name.trim()) {
            showMessage("Membership Name is required.", "error");
            return false;
        }

        if (!form.price || Number(form.price) <= 0) {
            showMessage("Please enter a valid membership price.", "error");
            return false;
        }

        if (!form.duration || Number(form.duration) <= 0) {
            showMessage("Please enter a valid duration.", "error");
            return false;
        }

        return true;
    };

    // Input changes
    const handleInputChange = (
        e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: name === "is_active" ? value === "true" : value,
        }));
    };

    // Save confirmation
    const handleSaveConfirm = async () => {
        if (!validateForm() || saving) return;

        const isEditing = editingMembership !== null;

        await showConfirmSwal({
            title: isEditing ? "Update Membership?" : "Save Membership?",
            text: isEditing
                ? "Are you sure you want to update this membership?"
                : "Are you sure you want to create this membership?",
            confirmButtonText: isEditing ? "Yes, Update" : "Yes, Save",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                await handleSave();
            },
        });
    };

    // Save membership
    const handleSave = async () => {
        try {
            setSaving(true);

            const payload: CreateMembershipData = {
                name: form.name.trim(),
                price: Number(form.price),
                duration: Number(form.duration),
                description: form.description,
                is_active: form.is_active,
            };

            if (editingMembership) {
                await updateRecord(
                    "memberships",
                    editingMembership.id,
                    payload
                );

                showMessage("Membership updated successfully.", "success");
            } else {
                await createRecord<Membership, CreateMembershipData>(
                    "memberships",
                    payload
                );

                showMessage("Membership created successfully.", "success");
            }

            setShowModal(false);
            setEditingMembership(null);
            setForm({ ...initialForm });

            await fetchRecord(page);
        } catch (error) {
            console.error("Error saving membership:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save membership.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // Edit membership
    const handleEditRecord = (member: Membership) => {
        setEditingMembership(member);

        setForm({
            name: member.name ?? "",
            price: member.price?.toString() ?? "",
            duration: member.duration?.toString() ?? "",
            description: member.description ?? "",
            is_active: member.is_active,
        });

        setShowModal(true);
    };

    // Delete membership
    const handleDelete = async (member: Membership) => {
        await showConfirmSwal({
            title: "Delete Membership?",
            text: `Are you sure you want to delete ${member.name}?`,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                try {
                    await deleteRecord("memberships", member.id);

                    showMessage("Membership deleted successfully.", "success");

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
                            : "Failed to delete membership.",
                        "error"
                    );
                }
            },
        });
    };

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    const activeCount = data.filter((item) => item.is_active).length;
    const inactiveCount = data.filter((item) => !item.is_active).length;

    const formatPrice = (price: number | string) => {
        return Number(price).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    return (
        <div className={styles.page}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.headerIcon}>
                        <FaIdCard />
                    </div>

                    <div>
                        <h1 className={styles.pageTitle}>
                            Membership Plan Management
                        </h1>
                        <p className={styles.pageSubtitle}>
                            Manage your gym membership plans, pricing, and duration.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className={styles.createButton}
                    onClick={showAddModal}
                >
                    <FaPlus />
                    <span>Create Membership Plan</span>
                </button>
            </div>

            {/* Summary cards */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Total Membership Plans
                        </span>
                        <h3 className={styles.summaryValue}>{totalUsers}</h3>
                        <span className={styles.summaryDescription}>
                            All membership plans
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconGold}`}>
                        <FaCrown />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>
                            Active Plans
                        </span>
                        <h3 className={styles.summaryValue}>{activeCount}</h3>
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
                            Inactive Plans
                        </span>
                        <h3 className={styles.summaryValue}>{inactiveCount}</h3>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconDanger}`}>
                        <FaTimesCircle />
                    </div>
                </div>
            </div>

            {/* Membership table */}
            <div className={styles.inventoryCard}>
                <div className={styles.inventoryHeader}>
                    <div>
                        <h2 className={styles.inventoryTitle}>
                            Membership Plans
                        </h2>
                        <p className={styles.inventorySubtitle}>
                            View and manage all available membership plans.
                        </p>
                    </div>

                    <div className={styles.searchWrapper}>
                        <FaSearch className={styles.searchIcon} />
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Search membership name..."
                            value={search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                        />
                    </div>
                </div>

                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.numberColumn}>#</th>
                                <th>Membership Name</th>
                                <th>Price</th>
                                <th>Duration (Days)</th>
                                <th>Status</th>
                                <th className={styles.actionsColumn}>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.loadingState}>
                                            <div className={styles.spinner} />
                                            <span>Loading membership plans...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.emptyState}>
                                            <div className={styles.emptyIcon}>
                                                <FaUsers />
                                            </div>
                                            <strong>No membership plans found</strong>
                                            <span>
                                                Try changing your search or create a new membership plan.
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.map((item, index) => (
                                    <tr key={item.id}>
                                        <td className={styles.numberCell}>
                                            {(page - 1) * pageSize + index + 1}
                                        </td>

                                        <td>
                                            <div className={styles.nameCell}>
                                                <div className={styles.membershipIcon}>
                                                    <FaIdCard />
                                                </div>
                                                <span>{item.name}</span>
                                            </div>
                                        </td>

                                        <td className={styles.priceCell}>
                                            ₱{formatPrice(item.price)}
                                        </td>

                                        <td>
                                            <span className={styles.durationBadge}>
                                                {item.duration} days
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    item.is_active
                                                        ? styles.activeBadge
                                                        : styles.inactiveBadge
                                                }
                                            >
                                                {item.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className={styles.actionButtons}>
                                                <button
                                                    type="button"
                                                    className={`${styles.actionButton} ${styles.editButton}`}
                                                    onClick={() => handleEditRecord(item)}
                                                    title="Edit Membership"
                                                >
                                                    <FaPencilAlt />
                                                </button>

                                                <button
                                                    type="button"
                                                    className={`${styles.actionButton} ${styles.deleteButton}`}
                                                    onClick={() => handleDelete(item)}
                                                    title="Delete Membership"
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

                {/* Pagination */}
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

            {/* Membership modal */}
            <CustomModal
                show={showModal}
                title={
                    editingMembership
                        ? "Edit Membership"
                        : "Create Membership Plan"
                }
                handleClose={() => {
                    if (!saving) setShowModal(false);
                }}
                size="lg"
                variant="gold"
                content={
                    <div className={styles.modalContent}>
                        <div className={styles.modalIntro}>
                            <div className={styles.modalIntroIcon}>
                                <FaIdCard />
                            </div>
                            <div>
                                <strong>
                                    {editingMembership
                                        ? "Update membership details"
                                        : "Membership information"}
                                </strong>
                                <p>
                                    Fill in the membership plan details below.
                                    Fields marked with * are required.
                                </p>
                            </div>
                        </div>

                        <div className={styles.formSection}>
                            <h3 className={styles.sectionTitle}>
                                Plan Details
                            </h3>

                            <div className={styles.formGrid}>
                                <div className={styles.formGroup}>
                                    <label>
                                        Membership Name <span>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className={styles.modalInput}
                                        name="name"
                                        placeholder="Ex. Daily Pass, Monthly Pass"
                                        value={form.name}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>
                                        Price (₱) <span>*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        className={styles.modalInput}
                                        name="price"
                                        placeholder="Ex. 100, 500, 1500"
                                        value={form.price}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>
                                        Duration (Days) <span>*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        className={styles.modalInput}
                                        name="duration"
                                        placeholder="Ex. 1, 30, 90, 365"
                                        value={form.duration}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                                    <label>Description</label>
                                    <textarea
                                        className={styles.modalInput}
                                        name="description"
                                        placeholder="Enter membership plan description..."
                                        value={form.description}
                                        rows={4}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Status</label>
                                    <select
                                        className={styles.modalInput}
                                        name="is_active"
                                        value={form.is_active.toString()}
                                        onChange={handleInputChange}
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                }
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingMembership
                            ? "Update Membership"
                            : "Add Membership"
                }
            />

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
