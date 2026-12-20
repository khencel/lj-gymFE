"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaPumpSoap,
    FaPills,
    FaBlender,
    FaUtensils,
    FaLayerGroup,
    FaCheckCircle,
    FaTimesCircle,
    FaSearch,
} from "react-icons/fa";
import { FaShirt } from "react-icons/fa6";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";
import Loading from "../../../../../components/Loading";
import { showConfirmSwal } from "../../../../../components/CustomSwal";

import {
    createRecord,
    getData,
    updateRecord,
    deleteRecord,
} from "@/lib/api/apiEndpoint";

import { AddOns, CreateAddons } from "../../../../../types/addons";
import { Category } from "@/constants/data";

import styles from "./addons.module.css";

const initialForm = {
    name: "",
    price: "",
    category: "",
    is_active: true,
};

export default function UsersPage() {
    const [showModal, setShowModal] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const [data, setData] = useState<AddOns[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [toastText, setToastText] = useState("");
    const [toasStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const [editingRecord, setEditingRecord] = useState<AddOns | null>(null);
    const [search, setSearch] = useState("");

    const [form, setForm] = useState(initialForm);

    const categories = Category();

    const iconMap = {
        FaPumpSoap,
        FaPills,
        FaShirt,
        FaBlender,
        FaUtensils,
        FaLayerGroup,
    };

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    const totalPages = Math.ceil(totalUsers / pageSize);

    // Toast helper
    const showMessage = (
        message: string,
        status: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(message);
        setToastStatus(status);
        setShowToast(true);
    };

    // Fetch records
    const fetchRecord = async (pageNumber: number) => {
        try {
            setLoading(true);

            const response = await getData<AddOns>(
                "addons",
                pageNumber,
                pageSize,
                search
            );

            setData(response.results);
            setTotalUsers(response.count);
        } catch (error) {
            console.error("Error fetching add-ons:", error);
            showMessage("Failed to load add-ons.", "error");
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

    // Open create modal
    const showAddModal = () => {
        setEditingRecord(null);
        setForm(initialForm);
        setShowModal(true);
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

    // Validation
    const validateForm = () => {
        const requiredFields = [
            [form.name, "Add-on Name"],
            [form.price, "Price"],
            [form.category, "Category"],
        ];

        for (const [value, label] of requiredFields) {
            if (!String(value).trim()) {
                showMessage(`${label} is required.`, "error");
                return false;
            }
        }

        if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
            showMessage("Please enter a valid price.", "error");
            return false;
        }

        return true;
    };

    // Save confirmation
    const handleSaveConfirm = async () => {
        if (!validateForm()) return;

        const isEditing = editingRecord !== null;

        await showConfirmSwal({
            title: isEditing ? "Update Add-on?" : "Save Add-on?",
            text: isEditing
                ? "Are you sure you want to update this add-on?"
                : "Are you sure you want to create this add-on?",
            confirmButtonText: isEditing ? "Yes, Update" : "Yes, Save",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                await handleSave();
            },
        });
    };

    // Create / Update
    const handleSave = async () => {
        try {
            setSaving(true);

            if (editingRecord) {
                await updateRecord("addons", editingRecord.id, {
                    name: form.name,
                    price: Number(form.price),
                    category: Number(form.category),
                    is_active: form.is_active,
                });

                showMessage("Add-on updated successfully.", "success");
            } else {
                await createRecord<AddOns, CreateAddons>("addons", {
                    name: form.name,
                    price: Number(form.price),
                    category: Number(form.category),
                    is_active: form.is_active,
                });

                showMessage("Add-on created successfully.", "success");
            }

            setShowModal(false);
            setEditingRecord(null);
            setForm(initialForm);

            await fetchRecord(page);
        } catch (error) {
            console.error("Error saving add-on:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save add-on.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // Edit
    const handleEditRecord = (item: AddOns) => {
        setEditingRecord(item);

        setForm({
            name: item.name,
            price: item.price.toString(),
            category: item.category.toString(),
            is_active: item.is_active,
        });

        setShowModal(true);
    };

    // Delete
    const handleDelete = async (item: AddOns) => {
        await showConfirmSwal({
            title: "Delete Add-on?",
            text: `Are you sure you want to delete ${item.name}?`,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                try {
                    await deleteRecord("addons", item.id);

                    showMessage("Add-on deleted successfully.", "success");

                    // If deleting the last item on a page, go back one page.
                    if (data.length === 1 && page > 1) {
                        setPage((prev) => prev - 1);
                    } else {
                        await fetchRecord(page);
                    }
                } catch (error) {
                    console.error("Delete error:", error);

                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete add-on.",
                        "error"
                    );
                }
            },
        });
    };

    // Pagination handlers
    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
    };

    const activeCount = data.filter((item) => item.is_active).length;
    const inactiveCount = data.filter((item) => !item.is_active).length;

    return (
        <div className={styles.page}>
            {/* HEADER */}
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.headerIcon}>
                        <FaLayerGroup />
                    </div>

                    <div>
                        <h1 className={styles.pageTitle}>
                            Add-ons Management
                        </h1>
                        <p className={styles.pageSubtitle}>
                            Manage gym products, add-ons, and services.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={showAddModal}
                    className={styles.createButton}
                >
                    <FaPlus />
                    <span>Create Add-on</span>
                </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div>
                        <p className={styles.summaryLabel}>Total Add-ons</p>
                        <h3 className={styles.summaryValue}>{totalUsers}</h3>
                        <span className={styles.summaryDescription}>
                            All registered items
                        </span>
                    </div>

                    <div className={`${styles.summaryIcon} ${styles.iconGold}`}>
                        <FaLayerGroup />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <p className={styles.summaryLabel}>Active Items</p>
                        <h3 className={`${styles.summaryValue} ${styles.successText}`}>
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
                        <p className={styles.summaryLabel}>Inactive Items</p>
                        <h3 className={`${styles.summaryValue} ${styles.dangerText}`}>
                            {inactiveCount}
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

            {/* INVENTORY */}
            <div className={styles.inventoryCard}>
                <div className={styles.inventoryHeader}>
                    <div>
                        <h5 className={styles.inventoryTitle}>
                            Add-on Inventory
                        </h5>
                        <p className={styles.inventorySubtitle}>
                            View and manage your available gym products.
                        </p>
                    </div>

                    <div className={styles.searchWrapper}>
                        <FaSearch className={styles.searchIcon} />

                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Search add-ons..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>

                {/* TABLE */}
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.numberColumn}>#</th>
                                <th>Item Details</th>
                                <th>Price</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th className={styles.actionsColumn}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.loadingState}>
                                            <div className={styles.spinner} />
                                            <span>Loading add-ons...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className={styles.emptyState}>
                                            <div className={styles.emptyIcon}>
                                                <FaLayerGroup />
                                            </div>
                                            <h6>No add-ons found</h6>
                                            <p>
                                                Try another search or create a new add-on.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.map((item, index) => {
                                    const category = categories.find(
                                        (cat) => cat.id === Number(item.category)
                                    );

                                    const Icon = category
                                        ? iconMap[category.icon as keyof typeof iconMap]
                                        : null;

                                    return (
                                        <tr key={item.id}>
                                            <td className={styles.numberCell}>
                                                {(page - 1) * pageSize + index + 1}
                                            </td>

                                            <td>
                                                <div className={styles.itemDetails}>
                                                    <div className={styles.itemIcon}>
                                                        {Icon ? <Icon /> : <FaLayerGroup />}
                                                    </div>

                                                    <div>
                                                        <div className={styles.itemName}>
                                                            {item.name}
                                                        </div>
                                                        <small className={styles.itemId}>
                                                            Add-on #{item.id}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className={styles.price}>
                                                    {Number(item.price).toLocaleString(
                                                        "en-PH",
                                                        {
                                                            style: "currency",
                                                            currency: "PHP",
                                                        }
                                                    )}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={styles.categoryName}>
                                                    {category?.name || "Unknown"}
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
                                                    {item.is_active ? (
                                                        <FaCheckCircle />
                                                    ) : (
                                                        <FaTimesCircle />
                                                    )}
                                                    {item.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className={styles.actionButtons}>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditRecord(item)}
                                                        title="Edit Add-on"
                                                        className={`${styles.actionButton} ${styles.editButton}`}
                                                    >
                                                        <FaPencilAlt />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        title="Delete Add-on"
                                                        className={`${styles.actionButton} ${styles.deleteButton}`}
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
                            Total: <strong>{totalUsers}</strong>
                        </span>
                    </div>

                    <div className={styles.paginationControl}>
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                            variant="gold"
                        />
                    </div>
                </div>
            </div>

            {/* ADD / EDIT MODAL */}
            <CustomModal
                show={showModal}
                title={editingRecord ? "Edit Add-on" : "Create New Add-on"}
                handleClose={() => setShowModal(false)}
                size="lg"
                variant="gold"
                content={
                    <>
                        <div className="mb-3">
                            <p className="text-muted small mb-0">
                                Enter the add-on details below.
                            </p>
                        </div>

                        <div className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label fw-semibold">
                                    Add-on Name <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    className={`form-control ${styles.modalInput}`}
                                    name="name"
                                    placeholder="Ex. Towel, Protein Shake"
                                    value={form.name}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="col-md-4">
                                <label className="form-label fw-semibold">
                                    Price <span className="text-danger">*</span>
                                </label>
                                <div className="input-group">
                                    <span className="input-group-text">₱</span>
                                    <input
                                        type="number"
                                        className={`form-control ${styles.modalInput}`}
                                        name="price"
                                        placeholder="0.00"
                                        min="0"
                                        step="0.01"
                                        value={form.price}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>

                            <div className="col-md-4">
                                <label className="form-label fw-semibold">
                                    Category <span className="text-danger">*</span>
                                </label>
                                <select
                                    name="category"
                                    className={`form-select ${styles.modalInput}`}
                                    value={form.category}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select Category</option>
                                    {categories.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-md-4">
                                <label className="form-label fw-semibold">
                                    Status
                                </label>
                                <select
                                    className={`form-select ${styles.modalInput}`}
                                    name="is_active"
                                    value={form.is_active.toString()}
                                    onChange={handleInputChange}
                                >
                                    <option value="true">Active</option>
                                    <option value="false">Inactive</option>
                                </select>
                            </div>
                        </div>
                    </>
                }
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingRecord
                            ? "Update Add-on"
                            : "Create Add-on"
                }
            />

            {/* TOAST */}
            <CustomToast
                show={showToast}
                message={toastText}
                type={toasStatus}
                onClose={() => setShowToast(false)}
            />

            <Loading loading={loading} />
        </div>
    );
}