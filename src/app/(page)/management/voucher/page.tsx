
"use client";

import { useEffect, useState } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
} from "react-icons/fa";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";

import {
    createRecord,
    getData,
    updateRecord,
    deleteRecord,
} from "@/lib/api/apiEndpoint";

import { showConfirmSwal } from "../../../../../components/CustomSwal";
import Loading from "../../../../../components/Loading";

import { Voucher } from "../../../../../types/voucher";
import { Member } from "../../../../../types/members";
import { Membership } from "../../../../../types/membership";

import styles from "../../pos/POSPage.module.css";
import PlanList from "./planList";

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
    const [toasStatus, setToastStatus] = useState<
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
    const initialForm = {
        member_id: "",
        code: "",
        expire_date: "",
        discount: [] as {
            membership_id: number;
            less: number;
        }[],
    };

    const [form, setForm] = useState(initialForm);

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
    // CREATE MODAL
    // =========================================

    const showAddModal = () => {
        setEditingRecord(null);
        setSelectedMember(null);
        setMemberSearch("");
        setMembers([]);
        setSearchError("");
        setSearchLoading(false);
        setForm({ ...initialForm, discount: [] });
        setShowModal(true);
    };

    // =========================================
    // VALIDATION
    // =========================================

    const validateForm = () => {
        // if (!selectedMember?.id) {
        //     showMessage("Please select a member.", "error");
        //     return false;
        // }

        if (!form.code.trim()) {
            showMessage("Code is required.", "error");
            return false;
        }

        return true;
    };

    // =========================================
    // INPUT CHANGE
    // =========================================

    const handleInputChange = (
        e: React.ChangeEvent<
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
        if (!validateForm()) {
            return;
        }

        const isEditing = editingRecord !== null;

        await showConfirmSwal({
            title: isEditing
                ? `Update ${titleName}?`
                : `Save ${titleName}?`,

            text: isEditing
                ? `Are you sure you want to update this ${titleName}?`
                : `Are you sure you want to create this ${titleName}?`,

            confirmButtonText: isEditing
                ? "Yes, Update"
                : "Yes, Save",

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
        // if (!selectedMember?.id) {
        //     showMessage("Please select a member.", "error");
        //     return;
        // }

        const payload = {
            member_id: selectedMember?.id ?? null,
            code: form.code.trim().toUpperCase(),
            expire_date: form.expire_date || null,
            discount: form.discount,
        };

        console.log("Voucher Payload:", payload);

        try {
            setSaving(true);

            if (editingRecord) {
                await updateRecord(
                    endpoint,
                    editingRecord.id,
                    payload
                );

                showMessage(
                    "Voucher updated successfully.",
                    "success"
                );
            } else {
                await createRecord(endpoint, payload);

                showMessage(
                    "Voucher created successfully.",
                    "success"
                );
            }

            setShowModal(false);

            // Reset form
            setEditingRecord(null);
            setSelectedMember(null);
            setMemberSearch("");
            setMembers([]);
            setForm({ ...initialForm, discount: [] });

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

        // Restore selected member
        const member = item.member as unknown as Member | null;

        setSelectedMember(member);

        // Restore member name
        setMemberSearch(
            `${item.member?.personal_info?.first_name ?? ""} ${
                item.member?.personal_info?.last_name ?? ""
            }`.trim()
        );

        // Restore voucher details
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

                    showMessage(
                        `${titleName} deleted successfully.`,
                        "success"
                    );

                    await fetchRecord(page);

                } catch (error) {
                    console.error("Delete error:", error);

                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete data.",
                        "error"
                    );
                }
            },
        });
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
        } finally {
            setLoading(false);
        }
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
    // FETCH MEMBERSHIPS
    // =========================================

    const fetchMembership = async () => {
        try {
            const response = await getData<Membership>(
                "memberships"
            );

            setMembership(response.results ?? []);

        } catch (error) {
            console.error("Error fetching memberships:", error);
        }
    };

    // =========================================
    // SELECT MEMBER
    // =========================================

    const handleSelectMember = (member: Member) => {
        setSelectedMember(member);

        const { first_name, last_name } = member.personal_info;

        setMemberSearch(`${first_name} ${last_name}`);

        setMembers([]);
        setSearchError("");
    };

    // =========================================
    // PLAN DISCOUNT CHANGE
    // =========================================

    const handlePlanDiscountChange = (
        id: number,
        value: string
    ) => {
        setForm((prev) => {
            const existing = prev.discount.find(
                (item) => item.membership_id === id
            );

            const discount = existing
                ? prev.discount.map((item) =>
                    item.membership_id === id
                        ? {
                            ...item,
                            less: Number(value) || 0,
                        }
                        : item
                )
                : [
                    ...prev.discount,
                    {
                        membership_id: id,
                        less: Number(value) || 0,
                    },
                ];

            return {
                ...prev,
                discount: discount.filter(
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

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
    };

    const totalPages = Math.ceil(totalUsers / pageSize);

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
    // RENDER
    // =========================================

    return (
        <>
            {/* HEADER */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1 className="h3 mb-1">
                        Voucher Management
                    </h1>

                    <p className="text-muted mb-0">
                        Create, manage, and monitor vouchers,
                        including discount codes, promotional
                        offers, and voucher validity.
                    </p>
                </div>

                <button
                    type="button"
                    className="btnSuccess"
                    onClick={showAddModal}
                >
                    <FaPlus />
                    Create {titleName}
                </button>
            </div>

            {/* VOUCHER TABLE */}
            <div className="card border-0 shadow-sm">
                <div className="card-body">

                    <div className="table-responsive">
                        <table
                            style={{ fontSize: "14px" }}
                            className="table table-hover mb-0"
                        >
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Member</th>
                                    <th>Code</th>
                                    <th>Expiration Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody style={{ fontSize: "14px" }}>
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="text-center py-4"
                                        >
                                            Loading vouchers...
                                        </td>
                                    </tr>
                                ) : data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="text-center py-4"
                                        >
                                            No vouchers found.
                                        </td>
                                    </tr>
                                ) : (
                                    data.map((item, index) => {
                                        const isExpired =
                                            item.expire_date &&
                                            new Date(
                                                item.expire_date + "T00:00:00"
                                            ) < new Date(
                                                new Date().toDateString()
                                            );

                                        return (
                                            <tr key={item.id}>
                                                <td>
                                                    {(page - 1) * pageSize +
                                                        index + 1}
                                                </td>

                                                <td className="text-capitalize">
                                                    {item?.member?.personal_info?.first_name ?? ""}
                                                    {" "}
                                                    {item?.member?.personal_info?.last_name ?? ""}
                                                </td>

                                                <td className="text-uppercase">
                                                    {item.code}
                                                </td>

                                                <td>
                                                    {item.expire_date
                                                        ? new Date(
                                                            item.expire_date + "T00:00:00"
                                                        ).toLocaleDateString(
                                                            "en-US",
                                                            {
                                                                month: "short",
                                                                day: "2-digit",
                                                                year: "numeric",
                                                            }
                                                        )
                                                        : "N/A"}
                                                </td>

                                                <td>
                                                    {item.is_used ? (
                                                        <span className="badge bg-success">
                                                            Activated
                                                        </span>
                                                    ) : isExpired ? (
                                                        <span className="badge bg-danger">
                                                            Expired
                                                        </span>
                                                    ) : (
                                                        <span className="badge bg-warning text-dark">
                                                            Not Activated
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-primary me-2"
                                                        onClick={() =>
                                                            handleEditRecord(item)
                                                        }
                                                        title="Edit Voucher"
                                                    >
                                                        <FaPencilAlt />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() =>
                                                            handleDelete(item)
                                                        }
                                                        title="Delete Voucher"
                                                    >
                                                        <FaRegTrashAlt />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* PAGINATION */}
                    <div className="d-flex justify-content-between align-items-center mt-4">
                        <div className="d-flex align-items-center gap-2 text-muted small">
                            <span>Show</span>

                            <select
                                className="form-select form-select-sm"
                                style={{ width: "80px" }}
                                value={pageSize}
                                onChange={(e) =>
                                    handlePageSizeChange(
                                        Number(e.target.value)
                                    )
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
                            onPageChange={handlePageChange}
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
                handleClose={() => setShowModal(false)}
                size="xl"
                content={
                    <>
                        <div className="row">

                            {/* MEMBER */}
                            <div className="col-md-4">
                                <label className="form-label">
                                    Member:
                                    <span className="text-danger"> *</span>
                                </label>

                                <input
                                    type="text"
                                    className="form-control txtStandard"
                                    value={memberSearch}
                                    placeholder="Search member by name or email..."
                                    onChange={(e) => {
                                        setSelectedMember(null);
                                        setForm((prev) => ({
                                            ...prev,
                                            member_id: "",
                                        }));
                                        searchMembers(e.target.value);
                                    }}
                                />

                                <div className={styles.searchWrapper}>
                                    {memberSearch.trim() !== "" &&
                                        !selectedMember && (
                                            <div className={styles.memberSearchResults}>

                                                {searchLoading && (
                                                    <div className={styles.searchState}>
                                                        <span className={styles.spinner} />
                                                        Searching members...
                                                    </div>
                                                )}

                                                {!searchLoading && searchError && (
                                                    <div
                                                        className={`${styles.searchState} ${styles.searchStateError}`}
                                                    >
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
                                                        const {
                                                            first_name,
                                                            last_name,
                                                            contact_number,
                                                        } = member.personal_info;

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
                                                                    {first_name?.[0] ?? ""}
                                                                    {last_name?.[0] ?? ""}
                                                                </div>

                                                                <div className={styles.resultInfo}>
                                                                    <strong>
                                                                        {first_name} {last_name}
                                                                    </strong>

                                                                    <span>
                                                                        {contact_number}
                                                                    </span>
                                                                </div>

                                                                <span
                                                                    className={`${styles.resultBadge} ${
                                                                        member.is_active
                                                                            ? styles.badgeActive
                                                                            : styles.badgeInactive
                                                                    }`}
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

                                {/* {selectedMember && (
                                    <small className="text-success mt-1 d-block">
                                        Selected Member ID: {selectedMember.id}
                                    </small>
                                )} */}
                            </div>

                            {/* VOUCHER CODE */}
                            <div className="col-md-4">
                                <label className="form-label">
                                    Code:
                                    <span className="text-danger"> *</span>

                                    <span
                                        onClick={generateVoucherCode}
                                        style={{
                                            cursor: "pointer",
                                            fontWeight: "600",
                                            color: "blue",
                                            marginLeft: "10px",
                                        }}
                                    >
                                        Generate Code
                                    </span>
                                </label>

                                <input
                                    type="text"
                                    name="code"
                                    className="form-control txtStandard text-uppercase"
                                    placeholder="Ex. XXXXXXXXXX"
                                    value={form.code}
                                    onChange={handleInputChange}
                                    maxLength={10}
                                />
                            </div>

                            {/* EXPIRATION */}
                            <div className="col-md-4">
                                <label className="form-label">
                                    Expiration:
                                </label>

                                <input
                                    type="date"
                                    className="form-control txtStandard"
                                    value={form.expire_date}
                                    name="expire_date"
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        {/* PLAN DISCOUNTS */}
                        <div className="row">
                            <div className="col mt-3">
                                <label className="form-label">
                                    Plan List:
                                </label>

                                <PlanList
                                    data={membership}
                                    discounts={form.discount}
                                    onDiscountChange={handlePlanDiscountChange}
                                />
                            </div>
                        </div>
                    </>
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
                type={toasStatus}
                onClose={() => setShowToast(false)}
            />

            {/* LOADING */}
            <Loading loading={loading} />
        </>
    );
}
