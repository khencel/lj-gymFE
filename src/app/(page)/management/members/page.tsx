
"use client";

import { useEffect, useState, useRef } from "react";
import {
    FaPencilAlt,
    FaRegTrashAlt,
    FaPlus,
    FaCommentDollar,
    FaCamera,
    FaUserCircle,
    FaVideo,
} from "react-icons/fa";
import Link from "next/link";

import CustomModal from "../../../../../components/Modal";
import CustomToast from "../../../../../components/Toas";
import Pagination from "../../../../../components/Pagination";
import Loading from "../../../../../components/Loading";
import { showConfirmSwal } from "../../../../../components/CustomSwal";

import {
    createRecord,
    getData,
    updateRecord,
    patchRecord,
    deleteRecord,
} from "@/lib/api/apiEndpoint";

import { Member, CreateMemberData } from "../../../../../types/members";
import { compressImage } from "@/services/imageFormat";

import styles from "./members.module.css";

const initialForm = {
    personal_info: {
        first_name: "",
        last_name: "",
        date_of_birth: "",
        gender: "",
        contact_number: "",
        email: "",
        address: "",
    },
    emergency_contact: {
        contact_person: "",
        relationship: "",
        contact_number: "",
        address: "",
    },
    additional_info: {
        medical_note: "",
        special_note: "",
    },
    is_active: true,
};

export default function UsersPage() {
    // ==============================
    // STATES
    // ==============================

    const [showModal, setShowModal] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const [data, setData] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const [editingMember, setEditingMember] = useState<Member | null>(null);
    const [search, setSearch] = useState("");

    const [form, setForm] = useState(initialForm);

    // Avatar
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

    const avatarInputRef = useRef<HTMLInputElement>(null);

    // Camera
    const [showCamera, setShowCamera] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // Pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    // ==============================
    // TOAST
    // ==============================

    const showMessage = (
        message: string,
        status: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(message);
        setToastStatus(status);
        setShowToast(true);
    };

    // ==============================
    // CAMERA
    // ==============================

    const stopCamera = () => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setShowCamera(false);
    };

    const startCamera = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            showMessage(
                "Camera is not supported. HTTPS or localhost is required.",
                "error"
            );
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user" },
                audio: false,
            });

            streamRef.current = stream;
            setShowCamera(true);
        } catch (error) {
            console.error("Camera error:", error);

            showMessage(
                "Cannot access camera. Please allow camera permission.",
                "error"
            );
        }
    };

    const capturePhoto = () => {
        const video = videoRef.current;

        if (!video || !video.videoWidth) {
            showMessage("Camera is not ready yet.", "warning");
            return;
        }

        const canvas = document.createElement("canvas");

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        if (!context) {
            showMessage("Unable to capture photo.", "error");
            return;
        }

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        );

        canvas.toBlob(
            async (blob) => {
                if (!blob) {
                    showMessage("Failed to capture photo.", "error");
                    return;
                }

                try {
                    const rawFile = new File(
                        [blob],
                        `member-photo-${Date.now()}.jpg`,
                        { type: "image/jpeg" }
                    );

                    const finalFile =
                        rawFile.size > 200 * 1024
                            ? await compressImage(rawFile)
                            : rawFile;

                    if (avatarPreview?.startsWith("blob:")) {
                        URL.revokeObjectURL(avatarPreview);
                    }

                    setAvatarFile(finalFile);
                    setAvatarPreview(URL.createObjectURL(finalFile));

                    stopCamera();
                } catch (error) {
                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to process photo.",
                        "error"
                    );
                }
            },
            "image/jpeg",
            0.9
        );
    };

    // Attach camera stream
    useEffect(() => {
        if (showCamera && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => {});
        }
    }, [showCamera]);

    // Stop camera on unmount
    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    // ==============================
    // AVATAR
    // ==============================

    const handleRemoveAvatar = () => {
        if (avatarPreview?.startsWith("blob:")) {
            URL.revokeObjectURL(avatarPreview);
        }

        setAvatarFile(null);
        setAvatarPreview(null);

        if (avatarInputRef.current) {
            avatarInputRef.current.value = "";
        }
    };

    const handleAvatarChange = async (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            showMessage("Please select an image file.", "error");
            e.target.value = "";
            return;
        }

        try {
            const finalFile =
                file.size > 200 * 1024
                    ? await compressImage(file)
                    : file;

            if (avatarPreview?.startsWith("blob:")) {
                URL.revokeObjectURL(avatarPreview);
            }

            setAvatarFile(finalFile);
            setAvatarPreview(URL.createObjectURL(finalFile));
        } catch (error) {
            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to process image.",
                "error"
            );
        }
    };

    // ==============================
    // FETCH MEMBERS
    // ==============================

    const fetchUsers = async (pageNumber: number) => {
        try {
            setLoading(true);

            const response = await getData<Member>(
                "members",
                pageNumber,
                pageSize,
                search
            );

            setData(response.results);
            setTotalUsers(response.count);
        } catch (error) {
            console.error("Error fetching members:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to load members.",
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

    const totalPages = Math.ceil(totalUsers / pageSize);

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
    };

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    // ==============================
    // ADD MEMBER
    // ==============================

    const showAddModal = () => {
        stopCamera();

        handleRemoveAvatar();

        setEditingMember(null);
        setForm(initialForm);
        setShowModal(true);
    };

    // ==============================
    // INPUT CHANGE
    // ==============================

    const handleInputChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
    ) => {
        const { name, value } = e.target;

        setForm((prev) => {
            if (name.includes(".")) {
                const [parent, child] = name.split(".");

                return {
                    ...prev,
                    [parent]: {
                        ...(prev[parent as keyof typeof prev] as Record<
                            string,
                            unknown
                        >),
                        [child]: value,
                    },
                } as typeof initialForm;
            }

            return {
                ...prev,
                [name]:
                    name === "is_active"
                        ? value === "true"
                        : value,
            };
        });
    };

    // ==============================
    // VALIDATION
    // ==============================

    const validateForm = () => {
        const requiredFields = [
            [
                form.personal_info.first_name,
                "First Name",
            ],
            [
                form.personal_info.last_name,
                "Last Name",
            ],
            [
                form.personal_info.date_of_birth,
                "Date of birth",
            ],
            [
                form.personal_info.gender,
                "Gender",
            ],
            [
                form.personal_info.contact_number,
                "Contact number",
            ],
            [
                form.personal_info.email,
                "Email address",
            ],
            [
                form.emergency_contact.contact_person,
                "Contact Person",
            ],
            [
                form.emergency_contact.relationship,
                "Relationship",
            ],
            [
                form.emergency_contact.contact_number,
                "Contact Person Number",
            ],
        ];

        for (const [value, label] of requiredFields) {
            if (!value.trim()) {
                showMessage(`${label} is required.`, "error");
                return false;
            }
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(form.personal_info.email)) {
            showMessage("Please enter a valid email address.", "error");
            return false;
        }

        // Contact number validation
        if (!/^\d{11}$/.test(form.personal_info.contact_number.trim())) {
            showMessage(
                "Contact number must be exactly 11 digits.",
                "error"
            );
            return false;
        }

        // Emergency contact number validation
        if (!/^\d{11}$/.test(form.emergency_contact.contact_number.trim())) {
            showMessage(
                "Emergency contact number must be exactly 11 digits.",
                "error"
            );
            return false;
        }

        // Date of birth validation
        const birthDate = new Date(
            `${form.personal_info.date_of_birth}T00:00:00`
        );

        if (
            Number.isNaN(birthDate.getTime()) ||
            birthDate.getFullYear() >= new Date().getFullYear()
        ) {
            showMessage(
                "Date of birth must be before the current year.",
                "error"
            );
            return false;
        }

        return true;
    };

    // ==============================
    // SAVE MEMBER
    // ==============================

    const handleSave = async () => {
        try {
            setSaving(true);
            setLoading(true);

            let memberId: number;

            if (editingMember) {
                await updateRecord(
                    "members",
                    editingMember.id,
                    form
                );

                memberId = editingMember.id;
            } else {
                const created = await createRecord<
                    Member,
                    CreateMemberData
                >("members", {
                    ...form,
                });

                memberId = created.id;
            }

            // Upload profile picture
            if (avatarFile) {
                const fd = new FormData();

                fd.append("profile_picture", avatarFile);

                await patchRecord("members", memberId, fd);
            }

            setShowModal(false);

            showMessage(
                editingMember
                    ? "Member updated successfully."
                    : "Member created successfully.",
                "success"
            );

            handleRemoveAvatar();

            await fetchUsers(page);
        } catch (error) {
            console.error("Error saving member:", error);

            showMessage(
                error instanceof Error
                    ? error.message
                    : "Failed to save member.",
                "error"
            );
        } finally {
            setSaving(false);
            setLoading(false);
        }
    };

    const handleSaveConfirm = async () => {
        if (saving || !validateForm()) return;

        const isEditing = editingMember !== null;

        await showConfirmSwal({
            title: isEditing ? "Update Member?" : "Save Member?",

            text: isEditing
                ? "Are you sure you want to update this member?"
                : "Are you sure you want to create this member?",

            confirmButtonText: isEditing
                ? "Yes, Update"
                : "Yes, Save",

            cancelButtonText: "Cancel",

            onConfirm: async () => {
                stopCamera();
                await handleSave();
            },
        });
    };

    // ==============================
    // EDIT MEMBER
    // ==============================

    const handleEditMember = (member: Member) => {
        stopCamera();
        handleRemoveAvatar();

        setEditingMember(member);

        setAvatarFile(null);
        setAvatarPreview(member.profile_picture || null);

        setForm({
            personal_info: {
                first_name: member.personal_info.first_name,
                last_name: member.personal_info.last_name,
                date_of_birth: member.personal_info.date_of_birth,
                gender: member.personal_info.gender,
                contact_number: member.personal_info.contact_number,
                email: member.personal_info.email,
                address: member.personal_info.address || "",
            },

            emergency_contact: {
                contact_person: member.emergency_contact.contact_person,
                relationship: member.emergency_contact.relationship,
                contact_number: member.emergency_contact.contact_number,
                address: member.emergency_contact.address || "",
            },

            additional_info: {
                medical_note: member.additional_info.medical_note || "",
                special_note: member.additional_info.special_note || "",
            },

            is_active: member.is_active,
        });

        setShowModal(true);
    };

    // ==============================
    // DELETE MEMBER
    // ==============================

    const handleDelete = async (member: Member) => {
        await showConfirmSwal({
            title: "Delete Member?",

            text: `Are you sure you want to delete ${member.personal_info.first_name} ${member.personal_info.last_name}?`,

            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",

            onConfirm: async () => {
                try {
                    await deleteRecord("members", member.id);

                    showMessage(
                        "Member deleted successfully.",
                        "success"
                    );

                    // Return to previous page if current page becomes empty
                    if (data.length === 1 && page > 1) {
                        setPage((prev) => prev - 1);
                    } else {
                        await fetchUsers(page);
                    }
                } catch (error) {
                    console.error("Delete error:", error);

                    showMessage(
                        error instanceof Error
                            ? error.message
                            : "Failed to delete member.",
                        "error"
                    );
                }
            },
        });
    };

    // ==============================
    // MODAL FORM CONTENT
    // ==============================

    const modalContent = (
        <div className={styles.memberForm}>

            {/* PROFILE PICTURE */}
            <div className={styles.profileSection}>
                <div
                    className={styles.avatarUpload}
                    onClick={() => avatarInputRef.current?.click()}
                    title="Click to upload photo"
                >
                    {avatarPreview ? (
                        <img
                            src={avatarPreview}
                            alt="Avatar preview"
                        />
                    ) : (
                        <FaUserCircle
                            size={85}
                            color="#d0d0d0"
                        />
                    )}

                    <div className={styles.avatarCameraBadge}>
                        <FaCamera />
                    </div>
                </div>

                <div className={styles.profileControls}>
                    <label className={styles.profileLabel}>
                        Profile Picture
                    </label>

                    <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png, image/jpeg, image/webp"
                        className="d-none"
                        onChange={handleAvatarChange}
                    />

                    <div className={styles.profileButtons}>
                        <button
                            type="button"
                            className={styles.uploadButton}
                            onClick={() => avatarInputRef.current?.click()}
                        >
                            <FaCamera />
                            {avatarPreview ? "Change Photo" : "Upload Photo"}
                        </button>

                        <button
                            type="button"
                            className={styles.cameraButton}
                            onClick={startCamera}
                            disabled={showCamera}
                        >
                            <FaVideo />
                            Take Photo
                        </button>

                        {avatarPreview && (
                            <button
                                type="button"
                                className={styles.removeButton}
                                onClick={handleRemoveAvatar}
                            >
                                <FaRegTrashAlt />
                                Remove
                            </button>
                        )}
                    </div>

                    <p className={styles.imageHint}>
                        JPG, PNG or WEBP. Recommended maximum size: 200KB.
                    </p>

                    {showCamera && (
                        <div className={styles.cameraContainer}>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className={styles.cameraVideo}
                            />

                            <div className={styles.cameraActions}>
                                <button
                                    type="button"
                                    className={styles.captureButton}
                                    onClick={capturePhoto}
                                >
                                    <FaCamera />
                                    Capture
                                </button>

                                <button
                                    type="button"
                                    className={styles.cancelCameraButton}
                                    onClick={stopCamera}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* PERSONAL INFORMATION */}
            <div className={styles.formSection}>
                <div className={styles.sectionHeading}>
                    <span className={styles.sectionIcon}>
                        <FaUserCircle />
                    </span>
                    <div>
                        <h6>Personal Information</h6>
                        <p>Basic information about the member.</p>
                    </div>
                </div>

                <div className="row g-3">
                    <div className="col-md-3">
                        <label className={styles.formLabel}>
                            First Name <span>*</span>
                        </label>

                        <input
                            type="text"
                            name="personal_info.first_name"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.first_name}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-3">
                        <label className={styles.formLabel}>
                            Last Name <span>*</span>
                        </label>

                        <input
                            type="text"
                            name="personal_info.last_name"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.last_name}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-3">
                        <label className={styles.formLabel}>
                            Date of Birth <span>*</span>
                        </label>

                        <input
                            type="date"
                            name="personal_info.date_of_birth"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.date_of_birth}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-3">
                        <label className={styles.formLabel}>
                            Gender <span>*</span>
                        </label>

                        <select
                            name="personal_info.gender"
                            className={`form-select txtStandard ${styles.formInput}`}
                            value={form.personal_info.gender}
                            onChange={handleInputChange}
                        >
                            <option value="">Select Gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Contact Number <span>*</span>
                        </label>

                        <input
                            type="tel"
                            name="personal_info.contact_number"
                            maxLength={11}
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.contact_number}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Email Address <span>*</span>
                        </label>

                        <input
                            type="email"
                            name="personal_info.email"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.email}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Address
                        </label>

                        <input
                            type="text"
                            name="personal_info.address"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.personal_info.address}
                            onChange={handleInputChange}
                        />
                    </div>
                </div>
            </div>

            {/* EMERGENCY CONTACT */}
            <div className={styles.formSection}>
                <div className={styles.sectionHeading}>
                    <span className={styles.sectionIcon}>
                        <FaCommentDollar />
                    </span>
                    <div>
                        <h6>Emergency Contact</h6>
                        <p>Contact information in case of emergency.</p>
                    </div>
                </div>

                <div className="row g-3">
                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Contact Person <span>*</span>
                        </label>

                        <input
                            type="text"
                            name="emergency_contact.contact_person"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.emergency_contact.contact_person}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Relationship <span>*</span>
                        </label>

                        <input
                            type="text"
                            name="emergency_contact.relationship"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.emergency_contact.relationship}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Contact Number <span>*</span>
                        </label>

                        <input
                            type="tel"
                            name="emergency_contact.contact_number"
                            maxLength={11}
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.emergency_contact.contact_number}
                            onChange={handleInputChange}
                        />
                    </div>

                    <div className="col-md-12">
                        <label className={styles.formLabel}>
                            Address
                        </label>

                        <input
                            type="text"
                            name="emergency_contact.address"
                            className={`form-control txtStandard ${styles.formInput}`}
                            value={form.emergency_contact.address}
                            onChange={handleInputChange}
                        />
                    </div>
                </div>
            </div>

            {/* ADDITIONAL INFORMATION */}
            <div className={styles.formSection}>
                <div className={styles.sectionHeading}>
                    <span className={styles.sectionIcon}>
                        <FaCommentDollar />
                    </span>
                    <div>
                        <h6>Additional Information</h6>
                        <p>Medical notes and other important information.</p>
                    </div>
                </div>

                <div className="row g-3">
                    <div className="col-md-6">
                        <label className={styles.formLabel}>
                            Medical Notes
                        </label>

                        <textarea
                            name="additional_info.medical_note"
                            className={`form-control ${styles.formInput}`}
                            rows={4}
                            value={form.additional_info.medical_note}
                            onChange={handleInputChange}
                            placeholder="Enter medical information..."
                        />
                    </div>

                    <div className="col-md-6">
                        <label className={styles.formLabel}>
                            Special Notes
                        </label>

                        <textarea
                            name="additional_info.special_note"
                            className={`form-control ${styles.formInput}`}
                            rows={4}
                            value={form.additional_info.special_note}
                            onChange={handleInputChange}
                            placeholder="Enter additional notes..."
                        />
                    </div>

                    <div className="col-md-4">
                        <label className={styles.formLabel}>
                            Member Status
                        </label>

                        <select
                            name="is_active"
                            className={`form-select txtStandard ${styles.formInput}`}
                            value={form.is_active ? "true" : "false"}
                            onChange={handleInputChange}
                        >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );

    // ==============================
    // RENDER
    // ==============================

    return (
        <div className={styles.page}>

            {/* PAGE HEADER */}
            <div className={styles.header}>
                <div>
                    <h1 className={styles.pageTitle}>
                        Members
                    </h1>

                    <p className={styles.pageSubtitle}>
                        Manage your members, profiles, and membership status.
                    </p>
                </div>

                <button
                    className={styles.createButton}
                    onClick={showAddModal}
                >
                    <FaPlus />
                    Create Member
                </button>
            </div>

            {/* MEMBERS TABLE */}
            <div className={styles.inventoryCard}>

                <div className={styles.inventoryHeader}>
                    <div>
                        <h5 className={styles.inventoryTitle}>
                            Member Directory
                        </h5>

                        <p className={styles.inventorySubtitle}>
                            View and manage registered gym members.
                        </p>
                    </div>

                    <div className={styles.searchWrapper}>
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
                                <th>#</th>
                                <th>Avatar</th>
                                <th>First Name</th>
                                <th>Last Name</th>
                                <th>Email Address</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className={styles.emptyState}>
                                        Loading members...
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={styles.emptyState}>
                                        No members found.
                                    </td>
                                </tr>
                            ) : (
                                data.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>
                                            {(page - 1) * pageSize + index + 1}
                                        </td>

                                        <td>
                                            <img
                                                src={
                                                    item.profile_picture ||
                                                    "/default-avatar.jpg"
                                                }
                                                alt="Member avatar"
                                                className={styles.avatar}
                                            />
                                        </td>

                                        <td className={styles.nameCell}>
                                            {item.personal_info.first_name}
                                        </td>

                                        <td className={styles.nameCell}>
                                            {item.personal_info.last_name}
                                        </td>

                                        <td>
                                            {item.personal_info.email}
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    item.is_active
                                                        ? styles.activeBadge
                                                        : styles.inactiveBadge
                                                }
                                            >
                                                {item.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className={styles.actionButtons}>
                                                <button
                                                    className={`${styles.actionButton} ${styles.editButton}`}
                                                    onClick={() =>
                                                        handleEditMember(item)
                                                    }
                                                    title="Edit Member"
                                                >
                                                    <FaPencilAlt />
                                                </button>

                                                <button
                                                    className={`${styles.actionButton} ${styles.deleteButton}`}
                                                    onClick={() =>
                                                        handleDelete(item)
                                                    }
                                                    title="Delete Member"
                                                >
                                                    <FaRegTrashAlt />
                                                </button>

                                                <Link
                                                    href={`members/${item.id}`}
                                                    className={`${styles.actionButton} ${styles.profileButton}`}
                                                    title="Member Profile"
                                                >
                                                    <FaCommentDollar />
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))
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

                        <span className={styles.totalCount}>
                            Total: {totalUsers}
                        </span>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        variant="gold"
                    />
                </div>
            </div>

            {/* MEMBER MODAL */}
            <CustomModal
                show={showModal}
                title={editingMember ? "Edit Member" : "Create Member"}
                handleClose={() => {
                    stopCamera();
                    setShowModal(false);
                }}
                size="xl"
                variant="gold"
                content={modalContent}
                onSave={handleSaveConfirm}
                saveText={
                    saving
                        ? "Saving..."
                        : editingMember
                            ? "Update Member"
                            : "Add Member"
                }
                showSave={!saving}
            />

            {/* TOAST */}
            <CustomToast
                show={showToast}
                message={toastText}
                type={toastStatus}
                onClose={() => setShowToast(false)}
            />

            {/* LOADING */}
            <Loading loading={loading} />
        </div>
    );
}
