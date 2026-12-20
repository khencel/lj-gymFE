"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
    LayoutDashboard,
    Users,
    UserCog,
    CreditCard,
    Package,
    Ticket,
    Tags,
    ShoppingCart,
    ClipboardList,
    Settings,
    ChevronDown,
    Dumbbell,
    LogOut,
    Menu,
    X,
    UserRound,
    PanelLeftClose,
    PanelLeftOpen
} from "lucide-react";

import { getUserFromToken, TokenPayload } from "@/services/auth";

import styles from "./Sidebar.module.css";

interface SidebarProps {
    open: boolean;
    onToggle?: () => void;
}

interface MenuItem {
    label: string;
    href: string;
    icon: React.ElementType;
    adminOnly?: boolean;
}

export default function Sidebar({ open, onToggle }: SidebarProps) {
    const pathname = usePathname();

    const [user, setUser] = useState<TokenPayload | null>(null);

    const [managementOpen, setManagementOpen] = useState(
        pathname.startsWith("/management")
    );

    const isAdmin = user?.is_admin === true;

    useEffect(() => {
        setUser(getUserFromToken());
    }, []);

    useEffect(() => {
        if (pathname.startsWith("/management")) {
            setManagementOpen(true);
        }
    }, [pathname]);

    // ==============================
    // MENU ITEMS
    // ==============================

    const managementMenus: MenuItem[] = [
        {
            label: "Members",
            href: "/management/members",
            icon: Users
        },
        {
            label: "Users",
            href: "/management/users",
            icon: UserCog,
            adminOnly: true
        },
        {
            label: "Membership",
            href: "/management/membership",
            icon: CreditCard,
            adminOnly: true
        },
        {
            label: "Add-ons",
            href: "/management/add-ons",
            icon: Package,
            adminOnly: true
        },
        {
            label: "Voucher",
            href: "/management/voucher",
            icon: Ticket,
            adminOnly: true
        },
        {
            label: "Promo",
            href: "/management/promo",
            icon: Tags,
            adminOnly: true
        }
    ];

    // ==============================
    // ACTIVE ROUTES
    // ==============================

    const isActive = (path: string) => pathname === path;

    const isSubActive = (path: string) => {
        return pathname === path || pathname.startsWith(`${path}/`);
    };

    const isManagementActive = () => {
        return pathname === "/management" ||
            pathname.startsWith("/management/");
    };

    // ==============================
    // USER INFORMATION
    // ==============================

    const firstName = user?.first_name || "Admin";
    const lastName = user?.last_name || "";
    const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

    // ==============================
    // RENDER MENU ITEM
    // ==============================

    const renderMenuItem = (item: MenuItem) => {
        if (item.adminOnly && !isAdmin) return null;

        const Icon = item.icon;
        const active = isSubActive(item.href);

        return (
            <Link
                key={item.href}
                href={item.href}
                title={!open ? item.label : undefined}
                className={`${styles.menuItem} ${
                    active ? styles.active : ""
                }`}
            >
                <Icon className={styles.menuIcon} size={19} />

                <span className={styles.menuText}>
                    {item.label}
                </span>

                {active && (
                    <span className={styles.activeIndicator} />
                )}
            </Link>
        );
    };

    // ==============================
    // RENDER
    // ==============================

    return (
        <aside
            className={`${styles.sidebar} ${
                open ? styles.sidebarOpen : styles.sidebarClosed
            }`}
        >
            {/* BRAND */}

            <div className={styles.brand}>
                <div className={styles.brandLogo}>
                    <Dumbbell size={23} />
                </div>

                {open && (
                    <div className={styles.brandInfo}>
                        <h5>LJ GYM</h5>
                        <span>Management System</span>
                    </div>
                )}

                {onToggle && (
                    <button
                        type="button"
                        className={styles.collapseButton}
                        onClick={onToggle}
                        title={open ? "Collapse Sidebar" : "Expand Sidebar"}
                    >
                        {open ? (
                            <PanelLeftClose size={18} />
                        ) : (
                            <PanelLeftOpen size={18} />
                        )}
                    </button>
                )}
            </div>

            {/* USER PROFILE */}

            <div className={styles.userProfile}>
                <div className={styles.userAvatar}>
                    {initials || <UserRound size={20} />}
                </div>

                {open && (
                    <div className={styles.userInfo}>
                        <strong>
                            {firstName} {lastName}
                        </strong>

                        <span>
                            {isAdmin ? "Administrator" : "Staff"}
                        </span>
                    </div>
                )}
            </div>

            {/* MENU */}

            <div className={styles.menuContainer}>

                {/* MAIN */}

                <div className={styles.menuSection}>
                    {open && (
                        <div className={styles.sectionTitle}>
                            MAIN MENU
                        </div>
                    )}

                    <Link
                        href="/dashboard"
                        title={!open ? "Dashboard" : undefined}
                        className={`${styles.menuItem} ${
                            isActive("/dashboard") ? styles.active : ""
                        }`}
                    >
                        <LayoutDashboard className={styles.menuIcon} size={19} />
                        <span className={styles.menuText}>Dashboard</span>

                        {isActive("/dashboard") && (
                            <span className={styles.activeIndicator} />
                        )}
                    </Link>
                </div>

                {/* MANAGEMENT */}

                <div className={styles.menuSection}>
                    {open && (
                        <div className={styles.sectionTitle}>
                            MANAGEMENT
                        </div>
                    )}

                    <button
                        type="button"
                        title={!open ? "Management" : undefined}
                        className={`${styles.menuItem} ${
                            isManagementActive() ? styles.active : ""
                        }`}
                        onClick={() => {
                            if (!open) {
                                onToggle?.();
                                setManagementOpen(true);
                                return;
                            }

                            setManagementOpen(prev => !prev);
                        }}
                    >
                        <Users className={styles.menuIcon} size={19} />

                        <span className={styles.menuText}>
                            Management
                        </span>

                        {open && (
                            <ChevronDown
                                size={16}
                                className={`${styles.dropdownIcon} ${
                                    managementOpen ? styles.dropdownOpen : ""
                                }`}
                            />
                        )}

                        {isManagementActive() && (
                            <span className={styles.activeIndicator} />
                        )}
                    </button>

                    {open && managementOpen && (
                        <div className={styles.submenu}>
                            {managementMenus.map(renderMenuItem)}
                        </div>
                    )}
                </div>

                {/* OPERATIONS */}

                <div className={styles.menuSection}>
                    {open && (
                        <div className={styles.sectionTitle}>
                            OPERATIONS
                        </div>
                    )}

                    <Link
                        href="/pos"
                        title={!open ? "POS" : undefined}
                        className={`${styles.menuItem} ${
                            isSubActive("/pos") ? styles.active : ""
                        }`}
                    >
                        <ShoppingCart className={styles.menuIcon} size={19} />
                        <span className={styles.menuText}>POS</span>

                        {isSubActive("/pos") && (
                            <span className={styles.activeIndicator} />
                        )}
                    </Link>

                    <Link
                        href="/reports"
                        title={!open ? "Reports" : undefined}
                        className={`${styles.menuItem} ${
                            isSubActive("/reports") ? styles.active : ""
                        }`}
                    >
                        <ClipboardList className={styles.menuIcon} size={19} />
                        <span className={styles.menuText}>Reports</span>

                        {isSubActive("/reports") && (
                            <span className={styles.activeIndicator} />
                        )}
                    </Link>
                </div>

                {/* SYSTEM - ADMIN ONLY */}

                {isAdmin && (
                    <div className={styles.menuSection}>
                        {open && (
                            <div className={styles.sectionTitle}>
                                SYSTEM
                            </div>
                        )}

                        <Link
                            href="/settings"
                            title={!open ? "Settings" : undefined}
                            className={`${styles.menuItem} ${
                                isSubActive("/settings") ? styles.active : ""
                            }`}
                        >
                            <Settings className={styles.menuIcon} size={19} />
                            <span className={styles.menuText}>Settings</span>

                            {isSubActive("/settings") && (
                                <span className={styles.activeIndicator} />
                            )}
                        </Link>
                    </div>
                )}
            </div>

            {/* FOOTER */}

            <div className={styles.sidebarFooter}>
                {open ? (
                    <>
                        <div className={styles.footerLogo}>
                            <Dumbbell size={16} />
                            <span>LJ Gym System</span>
                        </div>

                        <small>Management Portal</small>
                    </>
                ) : (
                    <Dumbbell size={20} />
                )}
            </div>
        </aside>
    );
}