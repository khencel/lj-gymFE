"use client";

import { useState } from "react";
import styles from "./page.module.css";
import { createRecord } from "@/lib/api/apiEndpoint";
import CustomToast from "../../../../components/Toas"

interface PasswordForm {
    current_password: string;
    new_password: string;
    confirm_password: string;
}

interface PasswordResponse {
    message?: string;
    success?: boolean;
    status?: boolean | string | number;
    errors?: Record<string, string | string[]>;
}

const initialForm: PasswordForm = {
    current_password: "",
    new_password: "",
    confirm_password: "",
};

const DEFAULT_ERROR = "Failed to change password.";

/**
 * Kinukuha ang unang readable error message mula sa kahit anong shape ng error:
 * - axios: error.response.data
 * - fetch wrapper: error.data
 * - Laravel: { message, errors: { field: [..] } }
 * - DRF / plain: { field: [..] } | { message } | { error } | { detail }
 */
const getErrorMessage = (error: unknown): string => {
    if (!error) return DEFAULT_ERROR;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e = error as any;
    const data = e?.response?.data ?? e?.data ?? e;

    // Laravel-style: { message, errors: { field: [..] } }
    if (data?.errors && typeof data.errors === "object") {
        const first = Object.values(data.errors)[0];
        if (Array.isArray(first) && first[0]) return String(first[0]);
        if (typeof first === "string" && first) return first;
    }

    // { message } | { error } | { detail }
    if (typeof data?.message === "string" && data.message) return data.message;
    if (typeof data?.error === "string" && data.error) return data.error;
    if (typeof data?.detail === "string" && data.detail) return data.detail;

    // DRF-style: { field: [..] }
    if (data && typeof data === "object") {
        const first = Object.values(data)[0];
        if (Array.isArray(first) && first[0]) return String(first[0]);
        if (typeof first === "string" && first) return first;
    }

    if (typeof data === "string" && data) return data;
    if (e instanceof Error && e.message) return e.message;

    return DEFAULT_ERROR;
};

export default function ChangePassword() {
    const [form, setForm] = useState<PasswordForm>(initialForm);
    const [loading, setLoading] = useState(false);

    const [showToast, setShowToast] = useState(false);
    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

    const showMessage = (
        text: string,
        type: "success" | "error" | "warning" | "info"
    ) => {
        setToastText(text);
        setToastStatus(type);
        setShowToast(true);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!form.current_password || !form.new_password || !form.confirm_password) {
            showMessage("Please fill in all fields.", "warning");
            return;
        }

        if (form.new_password !== form.confirm_password) {
            showMessage("New password and confirm password do not match.", "warning");
            return;
        }

        if (form.current_password === form.new_password) {
            showMessage("New password must be different from current password.", "warning");
            return;
        }

        try {
            setLoading(true);

            const res = await createRecord<PasswordResponse, PasswordForm>(
                "change-password",
                form
            );

            // Minsan hindi nag-throw ang API wrapper kahit may error (hal. 200 / 422 na may flag).
            // Halimbawa: { "current_password": ["Current password is incorrect."] }
            const hasFieldErrors =
                !!res &&
                typeof res === "object" &&
                ["current_password", "new_password", "confirm_password"].some(
                    (key) => key in (res as object)
                );

            const isFailed =
                hasFieldErrors ||
                res?.success === false ||
                res?.status === false ||
                res?.status === "error" ||
                res?.status === "failed" ||
                (res?.errors && Object.keys(res.errors).length > 0);

            if (isFailed) {
                showMessage(getErrorMessage(res), "error");
                return;
            }

            showMessage(res?.message || "Password changed successfully.", "success");
            setForm(initialForm);
        } catch (error: unknown) {
            console.log("change-password error:", error); // pang-debug, pwede mo nang tanggalin pag okay na
            showMessage(getErrorMessage(error), "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <form onSubmit={handleSubmit}>
                <div className="p-3">

                    <div className="mb-4">
                        <h5 className="mb-1">Change Password</h5>
                        <small className="text-muted">
                            Update your password to keep your account secure.
                        </small>
                    </div>

                    <div className="row g-3">

                        <div className="col-md-8">
                            <label className="form-label">
                                Current Password
                            </label>
                            <input
                                type="password"
                                name="current_password"
                                className="form-control txtStandard"
                                placeholder="Enter current password"
                                value={form.current_password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                disabled={loading}
                            />
                        </div>

                        <div className="col-md-8">
                            <label className="form-label">
                                New Password
                            </label>
                            <input
                                type="password"
                                name="new_password"
                                className="form-control txtStandard"
                                placeholder="Enter new password"
                                value={form.new_password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                disabled={loading}
                            />
                        </div>

                        <div className="col-md-8">
                            <label className="form-label">
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                name="confirm_password"
                                className="form-control txtStandard"
                                placeholder="Confirm new password"
                                value={form.confirm_password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                disabled={loading}
                            />
                        </div>

                    </div>
                </div>

                <div className={styles.productFooter}>
                    <div></div>

                    <button
                        type="submit"
                        className="btn btnSuccess"
                        style={{ backgroundColor: "#795b40", color: "#fff" }}
                        disabled={loading}
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>
                </div>
            </form>

            <CustomToast
                show={showToast}
                message={toastText}
                type={toastStatus}
                onClose={() => setShowToast(false)}
            />
        </>
    );
}