"use client";

import { useState } from "react";
import styles from "./page.module.css";
import ChangePassword from "./ChangePassword";

type SettingTab = "profile" | "password";

export default function SettingsManagementPage() {
    const [activeTab, setActiveTab] = useState<SettingTab>("password");

    return (
        <div className={styles.menuPage}>
            {/* HEADER */}
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
                <div>
                    <h2 className={styles.pageTitle}>Settings</h2>
                    <p className={styles.pageDescription}>
                        Manage your account information and security settings.
                    </p>
                </div>
            </div>

            <div className="row g-4">

                {/* SETTINGS SIDEBAR */}
                <div className="col-lg-3 mt-0">
                    <div className={styles.categoryPanel}>

                        <div className={styles.categoryHeader}>
                            <strong>Account Settings</strong>
                        </div>

                        <div className="p-2">

                            {/* PROFILE */}
                            {/* <div
                                className={`${styles.categoryItem} ${
                                    activeTab === "profile"
                                        ? styles.selectedCategory
                                        : ""
                                }`}
                                onClick={() => setActiveTab("profile")}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <i className="bi bi-person-circle" />
                                    <div className={styles.categoryName}>
                                        Profile
                                    </div>
                                </div>
                            </div> */}

                            {/* CHANGE PASSWORD */}
                            <div
                                className={`${styles.categoryItem} ${
                                    activeTab === "password"
                                        ? styles.selectedCategory
                                        : ""
                                }`}
                                onClick={() => setActiveTab("password")}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <i className="bi bi-shield-lock" />
                                    <div className={styles.categoryName}>
                                        Change Password
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                {/* SETTINGS CONTENT */}
                <div className="col-lg-9 p-0 mt-0">
                    <div className="row">
                        <div className="col-12">
                            <div className={styles.productCard}>

                                {activeTab === "profile" && (
                                    <ProfileSettings />
                                )}

                                {activeTab === "password" && (
                                    <ChangePassword />
                                )}

                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}


// PROFILE SETTINGS
function ProfileSettings() {
    return (
        <form>
            <div className="p-3">

                <div className="mb-4">
                    <h5 className="mb-1">Profile Information</h5>
                    <small className="text-muted">
                        Update your personal account information.
                    </small>
                </div>

                <div className="row g-3">

                    <div className="col-md-6">
                        <label className="form-label">First Name</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="First name"
                        />
                    </div>

                    <div className="col-md-6">
                        <label className="form-label">Last Name</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Last name"
                        />
                    </div>

                    <div className="col-md-6">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-control"
                            placeholder="Email address"
                        />
                    </div>

                    <div className="col-md-6">
                        <label className="form-label">Username</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Username"
                        />
                    </div>

                </div>

            </div>

            <div className={styles.productFooter}>
                <div></div>

                <button
                    type="submit"
                    className="btn btn-dark btn-sm"
                >
                    Save Changes
                </button>
            </div>
        </form>
    );
}

