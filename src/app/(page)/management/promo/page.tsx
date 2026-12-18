"use client";

import { useEffect, useState } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus
} from "react-icons/fa";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";
import Loading from "../../../../../components/Loading";
import { showConfirmSwal } from "../../../../../components/CustomSwal";
import {Membership} from "../../../../../types/membership";

import {
    createRecord,
    getData,
    updateRecord,
    deleteRecord
} from "@/lib/api/apiEndpoint";

// ==============================
// TYPES
// ==============================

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

// ==============================

export default function Promo() {

    const titleName = "Promo";

    const endpoint = "promo";
    const membershipEndpoint = "membership";

    const [showModal, setShowModal] = useState(false);

    const [data, setData] = useState<Promo[]>([]);
    const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [editingRecord, setEditingRecord] = useState<Promo | null>(null);

    const [search, setSearch] = useState("");

    // Toast
    const [showToast, setShowToast] = useState(false);
    const [toastText, setToastText] = useState("");

    const [toasStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    // Form
    const initialForm: PromoForm = {
        name: "",
        description: "",
        membership_discounts: {},
        start_date: "",
        end_date: "",
        is_active: true
    };

    const [form, setForm] = useState<PromoForm>(initialForm);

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

            setMembershipPlans(result.results);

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

            setData(result.results);
            setTotalUsers(result.count);

        } catch (error) {

            console.error("Error fetching promotions:", error);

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
    // DATE FORMAT
    // ==============================

    const formatDateInput = (date: string) => {

        if (!date) return "";

        const value = new Date(date);

        const offset = value.getTimezoneOffset();

        const localDate = new Date(
            value.getTime() - offset * 60000
        );

        return localDate.toISOString().slice(0, 16);
    };

    const formatDateDisplay = (date: string) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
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

                [membershipId]: discount === ""
                    ? 0
                    : Number(discount)
            }
        }));

    };

    // ==============================
    // VALIDATION
    // ==============================

    const validateForm = () => {

        if (!form.name.trim()) {
            setToastText("Promotion name is required.");
            setToastStatus("error");
            setShowToast(true);
            return false;
        }

        if (!form.start_date || !form.end_date) {
            setToastText("Start date and end date are required.");
            setToastStatus("error");
            setShowToast(true);
            return false;
        }

        if (new Date(form.end_date) <= new Date(form.start_date)) {
            setToastText("End date must be later than start date.");
            setToastStatus("error");
            setShowToast(true);
            return false;
        }

        const hasDiscount = Object.values(
            form.membership_discounts
        ).some(discount => discount > 0);

        if (!hasDiscount) {
            setToastText("Please provide a discount for at least one membership plan.");
            setToastStatus("error");
            setShowToast(true);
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

            confirmButtonText: isEditing
                ? "Yes, Update"
                : "Yes, Save",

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
                name: form.name,
                description: form.description,
                membership_discounts: form.membership_discounts,

                start_date: new Date(form.start_date).toISOString(),
                end_date: new Date(form.end_date).toISOString(),

                is_active: form.is_active
            };

            if (editingRecord) {

                await updateRecord(
                    endpoint,
                    editingRecord.id,
                    payload
                );

                setToastText("Promotion updated successfully.");

            } else {

                await createRecord<Promo, typeof payload>(
                    endpoint,
                    payload
                );

                setToastText("Promotion created successfully.");

            }

            setToastStatus("success");
            setShowModal(false);
            setShowToast(true);

            setEditingRecord(null);
            setForm(initialForm);

            await fetchRecord(page);

        } catch (error) {

            console.error("Error saving promotion:", error);

            setToastText(
                error instanceof Error
                    ? error.message
                    : "Failed to save promotion."
            );

            setToastStatus("error");
            setShowToast(true);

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

                    setToastText("Promotion deleted successfully.");
                    setToastStatus("success");
                    setShowToast(true);

                    await fetchRecord(page);

                } catch (error) {

                    setToastText(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete promotion."
                    );

                    setToastStatus("error");
                    setShowToast(true);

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

    // ==============================
    // RENDER
    // ==============================

    return (
        <>

            <div className="d-flex justify-content-between align-items-center mb-4">

                <div>
                    <h1 className="h3 mb-1">
                        Promotion Management
                    </h1>

                    <p className="text-muted mb-0">
                        Manage seasonal promotions and membership discounts.
                    </p>
                </div>

                <button
                    className="btnSuccess"
                    onClick={showAddModal}
                >
                    <FaPlus className="me-2" />
                    Create Promotion
                </button>

            </div>

            <div className="card border-0 shadow-sm">

                <div className="card-body">

                    <div className="table-responsive">

                        <table className="table table-hover mb-0">

                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Promotion Name</th>
                                    <th>Membership Discounts</th>
                                    <th>Start Date</th>
                                    <th>End Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody style={{ fontSize: "14px" }}>

                                {loading ? (

                                    <tr>
                                        <td colSpan={7} className="text-center py-4">
                                            Loading promotions...
                                        </td>
                                    </tr>

                                ) : data.length === 0 ? (

                                    <tr>
                                        <td colSpan={7} className="text-center py-4">
                                            No promotions found.
                                        </td>
                                    </tr>

                                ) : (

                                    data.map((item, index) => (

                                        <tr key={item.id}>

                                            <td>
                                                {(page - 1) * pageSize + index + 1}
                                            </td>

                                            <td>
                                                <strong>{item.name}</strong>
                                                <div className="text-muted small">
                                                    {item.description || "No description"}
                                                </div>
                                            </td>

                                            <td>
                                                {Object.entries(item.membership_discounts || {}).map(
                                                    ([id, discount]) => {

                                                        const plan = membershipPlans.find(
                                                            p => p.id === Number(id)
                                                        );

                                                        return (
                                                            <div key={id}>
                                                                {plan?.name || `Plan ${id}`}:
                                                                {" "}
                                                                <strong>
                                                                    ₱{Number(discount).toLocaleString()}
                                                                </strong>
                                                            </div>
                                                        );

                                                    }
                                                )}
                                            </td>

                                            <td>
                                                {formatDateDisplay(item.start_date)}
                                            </td>

                                            <td>
                                                {formatDateDisplay(item.end_date)}
                                            </td>

                                            <td>
                                                <span className={`badge ${
                                                    item.is_active
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                }`}>
                                                    {item.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>

                                                <button
                                                    className="btn btn-sm btn-outline-primary me-2"
                                                    onClick={() => handleEditRecord(item)}
                                                    title="Edit Promotion"
                                                >
                                                    <FaPencilAlt />
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() => handleDelete(item)}
                                                    title="Delete Promotion"
                                                >
                                                    <FaRegTrashAlt />
                                                </button>

                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-4">

                        <div className="d-flex align-items-center gap-2 text-muted small">

                            <span>Show</span>

                            <select
                                className="form-select form-select-sm"
                                style={{ width: "80px" }}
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

                        </div>

                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                        />

                    </div>

                </div>

            </div>

            {/* PROMOTION MODAL */}

            <CustomModal
                show={showModal}
                title={editingRecord ? "Edit Promotion" : "Create Promotion"}
                handleClose={() => setShowModal(false)}
                size="lg"

                content={
                    <>

                        {/* PROMOTION DETAILS */}

                        <div className="row">

                            <div className="col-md-12 mb-3">

                                <label className="form-label">
                                    Promotion Name:
                                    <span className="text-danger">*</span>
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    className="form-control txtStandard"
                                    placeholder="Ex. Christmas Promo"
                                    value={form.name}
                                    onChange={handleInputChange}
                                />

                            </div>

                            <div className="col-md-12 mb-3">

                                <label className="form-label">
                                    Description:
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

                        </div>

                        {/* MEMBERSHIP DISCOUNTS */}

                        <div className="mb-3">

                            <label className="form-label fw-semibold">
                                Membership Discounts
                                <span className="text-danger">*</span>
                            </label>

                            <p className="text-muted small mb-2">
                                Set a fixed discount amount for each eligible membership plan.
                            </p>

                            <div className="border rounded p-3">

                                {membershipPlans.length === 0 ? (

                                    <p className="text-muted mb-0">
                                        No membership plans available.
                                    </p>

                                ) : (

                                    membershipPlans.map(plan => (

                                        <div
                                            key={plan.id}
                                            className="row align-items-center mb-3"
                                        >

                                            <div className="col-md-6">

                                                <label className="form-label mb-0">
                                                    {plan.name}
                                                </label>

                                            </div>

                                            <div className="col-md-6">
                                                <div
                                                    className="d-flex align-items-stretch"
                                                    style={{ width: "100%" }}
                                                >
                                                    <span
                                                        className="d-flex align-items-center justify-content-center border rounded-start px-3"
                                                        style={{
                                                            backgroundColor: "#e9ecef",
                                                            borderRight: "0",
                                                            minWidth: "45px"
                                                        }}
                                                    >
                                                        ₱
                                                    </span>

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        className="form-control txtStandard rounded-start-0"
                                                        style={{ minWidth: 0 }}
                                                        placeholder="0"
                                                        value={form.membership_discounts[plan.id] ?? ""}
                                                        onChange={(e) =>
                                                            handleDiscountChange(plan.id, e.target.value)
                                                        }
                                                    />
                                                </div>
                                            </div>

                                        </div>

                                    ))

                                )}

                            </div>

                            <small className="text-muted">
                                Leave the discount as 0 or blank if the plan is not included in the promotion.
                            </small>

                        </div>

                        {/* PROMOTION DATES */}

                        <div className="row">

                            <div className="col-md-6 mb-3">

                                <label className="form-label">
                                    Start Date:
                                    <span className="text-danger">*</span>
                                </label>

                                <input
                                    type="datetime-local"
                                    name="start_date"
                                    className="form-control txtStandard"
                                    value={form.start_date}
                                    onChange={handleInputChange}
                                />

                            </div>

                            <div className="col-md-6 mb-3">

                                <label className="form-label">
                                    End Date:
                                    <span className="text-danger">*</span>
                                </label>

                                <input
                                    type="datetime-local"
                                    name="end_date"
                                    className="form-control txtStandard"
                                    value={form.end_date}
                                    onChange={handleInputChange}
                                />

                            </div>

                        </div>

                        {/* STATUS */}

                        <div className="mb-2">

                            <label className="form-label">
                                Status:
                            </label>

                            <select
                                name="is_active"
                                className="form-select txtStandard"
                                value={String(form.is_active)}
                                onChange={handleInputChange}
                            >
                                <option value="true">Active</option>
                                <option value="false">Inactive</option>
                            </select>

                        </div>

                    </>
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
                type={toasStatus}
                onClose={() => setShowToast(false)}
            />

            <Loading loading={loading} />

        </>
    );

}