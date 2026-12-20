
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getUserFromToken, TokenPayload } from "@/services/auth";

export default function Sidebar({ open }: { open: boolean }) {
    const pathname = usePathname();

    const [managementOpen, setManagementOpen] = useState(
        pathname.startsWith("/management")
    );

    const [user, setUser] = useState<TokenPayload | null>(null);

    const isAdmin = user?.is_admin === true;

    useEffect(() => {
        setUser(getUserFromToken());

        if (pathname.startsWith("/management")) {
            setManagementOpen(true);
        }
    }, [pathname]);

    const isActive = (path: string) => pathname === path;

    const isSubActive = (path: string) => {
        return pathname === path || pathname.startsWith(`${path}/`);
    };

    const isManagementActive = () => {
        return pathname === "/management" ||
            pathname.startsWith("/management/");
    };

    return (
        <aside
            className={`admin-sidebar ${
                open ? "sidebar-open" : "sidebar-closed"
            }`}
        >
            {/* BRAND */}
            <div className="sidebar-brand">
                {!open && (
                    <span className="brand-icon">LJ</span>
                )}

                <span className="sidebar-text">
                    <img
                        src="/logo.png"
                        style={{ width: "180px" }}
                        alt="LJ Gym Logo"
                    />
                </span>
            </div>

            {/* USER */}
            <div className="sidebar-user">
                <div className="user-avatar">
                    <span className="text-capitalize">
                        {user?.first_name?.charAt(0) || "A"}
                        {user?.last_name?.charAt(0) || "A"}
                    </span>
                </div>

                <div className="sidebar-text text-capitalize">
                    <div style={{ fontWeight: 600 }}>
                        {user?.first_name || "Admin"}
                    </div>

                    <small style={{ color: "#adb5bd" }}>
                        {user?.last_name || "Admin"}
                    </small>
                </div>
            </div>

            {/* MENU */}
            <div className="sidebar-menu">

                <div className="menu-title sidebar-text">
                    Main Navigation
                </div>

                {/* DASHBOARD - ALL USERS */}
                <Link
                    href="/dashboard"
                    className={`menu-item ${
                        isActive("/dashboard") ? "active" : ""
                    }`}
                >
                    <span className="menu-icon">📊</span>
                    <span className="sidebar-text">Dashboard</span>
                </Link>

            
                
                {/* MANAGEMENT - ALL USERS */}
                <div>
                    <div
                        className={`menu-item ${
                            isManagementActive() ? "active" : ""
                        }`}
                        onClick={() => {
                            if (!open) return;
                            setManagementOpen(!managementOpen);
                        }}
                    >
                        <span className="menu-icon">🗂️</span>

                        <span className="sidebar-text">
                            Management
                        </span>

                        {open && (
                            <span
                                className={`dropdown-arrow ${
                                    managementOpen ? "rotate" : ""
                                }`}
                            >
                                ▾
                            </span>
                        )}
                    </div>

                    {open && managementOpen && (
                        <div className="submenu">

                            {/* MEMBERS - ALL USERS */}
                            <Link
                                href="/management/members"
                                className={`submenu-item ${
                                    isSubActive("/management/members")
                                        ? "sub-active"
                                        : ""
                                }`}
                            >
                                <span>🏫</span>
                                Members
                            </Link>

                            {/* ADMIN ONLY */}
                            {isAdmin && (
                                <>
                                    <Link
                                        href="/management/users"
                                        className={`submenu-item ${
                                            isSubActive("/management/users")
                                                ? "sub-active"
                                                : ""
                                        }`}
                                    >
                                        <span>👨‍🎓</span>
                                        Users
                                    </Link>

                                    <Link
                                        href="/management/membership"
                                        className={`submenu-item ${
                                            isSubActive("/management/membership")
                                                ? "sub-active"
                                                : ""
                                        }`}
                                    >
                                        <span>🏫</span>
                                        Membership
                                    </Link>

                                    <Link
                                        href="/management/add-ons"
                                        className={`submenu-item ${
                                            isSubActive("/management/add-ons")
                                                ? "sub-active"
                                                : ""
                                        }`}
                                    >
                                        <span>🏫</span>
                                        Add-ons
                                    </Link>

                                    <Link
                                        href="/management/voucher"
                                        className={`submenu-item ${
                                            isSubActive("/management/voucher")
                                                ? "sub-active"
                                                : ""
                                        }`}
                                    >
                                        <span>🏫</span>
                                        Voucher
                                    </Link>

                                    <Link
                                        href="/management/promo"
                                        className={`submenu-item ${
                                            isSubActive("/management/promo")
                                                ? "sub-active"
                                                : ""
                                        }`}
                                    >
                                        <span>🏫</span>
                                        Promo
                                    </Link>
                                </>
                            )}
                        </div>
                    )}
                </div>


                {/* POS - ALL USERS */}
                <Link
                    href="/pos"
                    className={`menu-item ${
                        isActive("/pos") ? "active" : ""
                    }`}
                >
                    <span className="menu-icon">📈</span>
                    <span className="sidebar-text">POS</span>
                </Link>

                {/* REPORTS - ALL USERS */}
                <Link
                    href="/reports"
                    className={`menu-item ${
                        isActive("/reports") ? "active" : ""
                    }`}
                >
                    <span className="menu-icon">📈</span>
                    <span className="sidebar-text">Reports</span>
                </Link>

                {/* SYSTEM - ADMIN ONLY */}
                {isAdmin && (
                    <>
                        <div className="menu-title sidebar-text">
                            System
                        </div>

                        <Link
                            href="/settings"
                            className={`menu-item ${
                                isActive("/settings") ? "active" : ""
                            }`}
                        >
                            <span className="menu-icon">⚙️</span>
                            <span className="sidebar-text">Settings</span>
                        </Link>
                    </>
                )}

            </div>
        </aside>
    );
}
