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
    message: string;
}

const initialForm: PasswordForm = {
    current_password: "",
    new_password: "",
    confirm_password: "",
};

export default function ChangePassword() {
    const [form, setForm] = useState<PasswordForm>(initialForm);
    const [loading, setLoading] = useState(false);

    const [showToast, setShowToast] = useState(false);
    const [toastText, setToastText] = useState("");
    const [toastStatus, setToastStatus] = useState<
        "success" | "error" | "warning" | "info"
    >("info");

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
            setToastText("Please fill in all fields.");
            setToastStatus("warning");
            setShowToast(true);
            return;
        }

        if (form.new_password !== form.confirm_password) {
            setToastText("New password and confirm password do not match.");
            setToastStatus("warning");
            setShowToast(true);
            return;
        }

        if (form.current_password === form.new_password) {
            setToastText("New password must be different from current password.");
            setToastStatus("warning");
            setShowToast(true);
            return;
        }

        try {
            setLoading(true);

            const res = await createRecord<PasswordResponse, PasswordForm>(
                "change-password",
                form
            );

            setToastText(res.message || "Password changed successfully.");
            setToastStatus("success");
            setShowToast(true);

            setForm(initialForm);

        } catch (error: unknown) {
            const errors = error as Record<string, string | string[]>;

            let errorMessage = "Failed to change password.";

            if (errors && typeof errors === "object") {

                const firstError = Object.values(errors)[0];

                if (Array.isArray(firstError)) {
                    errorMessage = firstError[0] || errorMessage;
                } else if (typeof firstError === "string") {
                    errorMessage = firstError;
                }
            }

            setToastText(errorMessage);
            setToastStatus("error");
            setShowToast(true);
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
                        style={{ backgroundColor: "#795b40",color: "#fff" }}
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