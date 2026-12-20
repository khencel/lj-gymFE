
"use client";

import { useEffect, useState } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaUsers,
    FaSearch,
    FaUserShield,
    FaUserCheck,
    FaUserTimes,
} from "react-icons/fa";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";

import { User } from "../../../../../types/user";
import {
    getUsers,
    createUser,
    updateUser,
    deleteUser,
} from "@/lib/api/users";
import { showConfirmSwal } from "../../../../../components/CustomSwal";

import styles from "./users.module.css";

const initialForm = {
    first_name: "",
    last_name: "",
    gender: "",
    date_of_birth: "",
    email: "",
    is_active: false,
    is_admin: false,
};

export default function UsersPage() {
    const [showModal, setShowModal] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [search, setSearch] = useState("");

    const [form, setForm] = useState(initialForm);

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

    // Fetch users
    const fetchUsers = async (pageNumber: number) => {
        try {
            setLoading(true);

            const response = await getUsers(
                pageNumber,
                pageSize,
                search
            );

            setUsers(response.results);
            setTotalUsers(response.count);
        } catch (error) {
            console.error("Error fetching users:", error);
            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to fetch users.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchUsers(page);
        }, 400);

        return () => clearTimeout(timeout);
    }, [page, pageSize, search]);

    // Create user
    const showAddModal = () => {
        setEditingUser(null);
        setForm({ ...initialForm });
        setShowModal(true);
    };

    // Input changes
    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]:
                name === "is_active" || name === "is_admin"
                    ? value === "true"
                    : value,
        }));
    };

    // Validation
    const validateForm = () => {
        if (!form.email.trim()) {
            showMessage("Email is required.", "error");
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(form.email)) {
            showMessage("Please enter a valid email address.", "error");
            return false;
        }

        if (!form.first_name.trim()) {
            showMessage("First name is required.", "error");
            return false;
        }

        if (!form.last_name.trim()) {
            showMessage("Last name is required.", "error");
            return false;
        }

        return true;
    };

    // Confirm save
    const handleSaveConfirm = async () => {
        if (!validateForm()) return;

        const isEditing = editingUser !== null;

        await showConfirmSwal({
            title: isEditing ? "Update User?" : "Save User?",
            text: isEditing
                ? "Are you sure you want to update this user?"
                : "Are you sure you want to create this user?",
            confirmButtonText: isEditing ? "Yes, Update" : "Yes, Save",
            cancelButtonText: "Cancel",
            onConfirm: async () => {
                await handleSave();
            },
        });
    };

    // Save user
    const handleSave = async () => {
        try {
            setSaving(true);

            if (editingUser) {
                await updateUser(editingUser.id, form);
                showMessage("User updated successfully.", "success");
            } else {
                await createUser(form);
                showMessage("User created successfully.", "success");
            }

            setShowModal(false);
            setForm({ ...initialForm });

            await fetchUsers(page);
        } catch (error) {
            console.error("Error saving user:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save user.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    // Edit user
    const handleEditUser = (user: User) => {
        setEditingUser(user);

        setForm({
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            gender: user.gender ?? "",
            date_of_birth: user.date_of_birth ?? "",
            is_active: user.is_active,
            is_admin: user.is_admin,
        });

        setShowModal(true);
    };

    // Delete user
    const handleDelete = async (user: User) => {
        await showConfirmSwal({
            title: "Delete User?",
            text: `Are you sure you want to delete ${user.first_name} ${user.last_name}?`,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",

            onConfirm: async () => {
                try {
                    await deleteUser(user.id);

                    showMessage("User deleted successfully.", "success");

                    // If last item on page was deleted, go back one page.
                    if (users.length === 1 && page > 1) {
                        setPage((prev) => prev - 1);
                    } else {
                        await fetchUsers(page);
                    }
                } catch (error) {
                    console.error("Delete error:", error);

                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete user.",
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

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
    };

    // Current page summary
    const activeUsers = users.filter((user) => user.is_active).length;
    const inactiveUsers = users.filter((user) => !user.is_active).length;
    const adminUsers = users.filter((user) => user.is_admin).length;

    return (
        <div className={styles.page}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.headerIcon}>
                        <FaUsers />
                    </div>

                    <div>
                        <h1 className={styles.pageTitle}>Users</h1>
                        <p className={styles.pageSubtitle}>
                            Manage system users, administrators, and account status.
                        </p>
                    </div>
                </div>

                <button
                    className={styles.createButton}
                    onClick={showAddModal}
                >
                    <FaPlus />
                    <span>Create User</span>
                </button>
            </div>

            {/* Summary Cards */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>Total Users</span>
                        <h2 className={styles.summaryValue}>{totalUsers}</h2>
                        <span className={styles.summaryDescription}>
                            Registered accounts
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconGold}`}>
                        <FaUsers />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>Active Users</span>
                        <h2 className={`${styles.summaryValue} ${styles.successText}`}>
                            {activeUsers}
                        </h2>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconSuccess}`}>
                        <FaUserCheck />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>Inactive Users</span>
                        <h2 className={`${styles.summaryValue} ${styles.dangerText}`}>
                            {inactiveUsers}
                        </h2>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconDanger}`}>
                        <FaUserTimes />
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div>
                        <span className={styles.summaryLabel}>Administrators</span>
                        <h2 className={styles.summaryValue}>{adminUsers}</h2>
                        <span className={styles.summaryDescription}>
                            On this page
                        </span>
                    </div>
                    <div className={`${styles.summaryIcon} ${styles.iconGold}`}>
                        <FaUserShield />
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <div className={styles.inventoryCard}>
                <div className={styles.inventoryHeader}>
                    <div>
                        <h5 className={styles.inventoryTitle}>User Management</h5>
                        <p className={styles.inventorySubtitle}>
                            View and manage all registered system accounts.
                        </p>
                    </div>

                    <div className={styles.searchWrapper}>
                        <FaSearch className={styles.searchIcon} />
                        <input
                            type="text"
                            className={styles.searchInput}
                            placeholder="Search name or email..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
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
                                <th>First Name</th>
                                <th>Last Name</th>
                                <th>Email Address</th>
                                <th>Admin</th>
                                <th>Status</th>
                                <th className={styles.actionsColumn}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7}>
                                        <div className={styles.loadingState}>
                                            <div className={styles.spinner} />
                                            <span>Loading users...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={7}>
                                        <div className={styles.emptyState}>
                                            <div className={styles.emptyIcon}>
                                                <FaUsers />
                                            </div>
                                            <strong>No users found</strong>
                                            <span>
                                                Try changing your search or create a new user.
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                users.map((user, index) => (
                                    <tr key={user.id}>
                                        <td className={styles.numberCell}>
                                            {(page - 1) * pageSize + index + 1}
                                        </td>

                                        <td className={styles.nameCell}>
                                            {user.first_name}
                                        </td>

                                        <td className={styles.nameCell}>
                                            {user.last_name}
                                        </td>

                                        <td>{user.email}</td>

                                        <td>
                                            <span
                                                className={
                                                    user.is_admin
                                                        ? styles.adminBadge
                                                        : styles.userBadge
                                                }
                                            >
                                                {user.is_admin ? "Admin" : "User"}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    user.is_active
                                                        ? styles.activeBadge
                                                        : styles.inactiveBadge
                                                }
                                            >
                                                {user.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className={styles.actionButtons}>
                                                <button
                                                    className={`${styles.actionButton} ${styles.editButton}`}
                                                    onClick={() => handleEditUser(user)}
                                                    title="Edit User"
                                                >
                                                    <FaPencilAlt />
                                                </button>

                                                <button
                                                    className={`${styles.actionButton} ${styles.deleteButton}`}
                                                    onClick={() => handleDelete(user)}
                                                    title="Delete User"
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
                            onPageChange={handlePageChange}
                            variant="gold"
                        />
                    </div>
                </div>
            </div>

            {/* Create / Edit Modal */}
            <CustomModal
                show={showModal}
                title={editingUser ? "Edit User" : "Create User"}
                handleClose={() => setShowModal(false)}
                size="lg"
                variant="gold"
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingUser
                            ? "Update User"
                            : "Add User"
                }
                showSave={true}
                content={
                    <div className={styles.modalContent}>
                        <div className={styles.modalIntro}>
                            <div className={styles.modalIntroIcon}>
                                <FaUserShield />
                            </div>
                            <div>
                                <h6>
                                    {editingUser ? "Update Account Details" : "New User Account"}
                                </h6>
                                <p>
                                    Enter the user's information and account permissions.
                                </p>
                            </div>
                        </div>

                        <div className={styles.formSection}>
                            <h6 className={styles.sectionTitle}>
                                Account Information
                            </h6>

                            <div className={styles.formGrid}>
                                <div className={styles.formGroup}>
                                    <label>
                                        Email Address <span>*</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        className={styles.modalInput}
                                        placeholder="Enter email address"
                                        value={form.email}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>
                                        First Name <span>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="first_name"
                                        className={styles.modalInput}
                                        placeholder="Enter first name"
                                        value={form.first_name}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>
                                        Last Name <span>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="last_name"
                                        className={styles.modalInput}
                                        placeholder="Enter last name"
                                        value={form.last_name}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <div className={styles.formSection}>
                            <h6 className={styles.sectionTitle}>
                                Account Permissions
                            </h6>

                            <div className={styles.formGrid}>
                                <div className={styles.formGroup}>
                                    <label>Administrator Access</label>
                                    <select
                                        name="is_admin"
                                        className={styles.modalInput}
                                        value={String(form.is_admin)}
                                        onChange={handleInputChange}
                                    >
                                        <option value="true">Yes - Administrator</option>
                                        <option value="false">No - Standard User</option>
                                    </select>
                                    <small>
                                        Administrators have access to administrative features.
                                    </small>
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Account Status</label>
                                    <select
                                        name="is_active"
                                        className={styles.modalInput}
                                        value={String(form.is_active)}
                                        onChange={handleInputChange}
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                    <small>
                                        Inactive users may not be able to access the system.
                                    </small>
                                </div>
                            </div>
                        </div>

                        {!editingUser && (
                            <div className={styles.passwordNote}>
                                <strong>Default Password</strong>
                                <p>
                                    The default password for newly created user accounts
                                    and password resets is <strong>ljgym@123</strong>.
                                    Users are encouraged to change their password upon
                                    their first login.
                                </p>
                            </div>
                        )}
                    </div>
                }
            />

            <CustomToast
                show={showToast}
                message={toastText}
                type={toastStatus}
                onClose={() => setShowToast(false)}
            />
        </div>
    );
}
