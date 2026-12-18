"use client";

import { useEffect, useState } from "react";
import { FaMoon, FaSun } from "react-icons/fa6";
import LogoutButton from "../Logout";

interface NavbarProps {
    onMenuClick: () => void;
}

export default function Navbar({ onMenuClick }: NavbarProps) {
    const [darkMode, setDarkMode] = useState(false);

    // Load saved theme when the page opens
    useEffect(() => {
        const savedTheme = localStorage.getItem("theme");

        if (savedTheme === "dark") {
            setDarkMode(true);
            document.documentElement.classList.add("dark-mode");
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = !darkMode;

        setDarkMode(newTheme);

        if (newTheme) {
            document.documentElement.classList.add("dark-mode");
            localStorage.setItem("theme", "dark");
        } else {
            document.documentElement.classList.remove("dark-mode");
            localStorage.setItem("theme", "light");
        }
    };

    return (
        <nav className="admin-navbar">

            <div className="navbar-left">

                <button
                    type="button"
                    className="menu-button"
                    onClick={onMenuClick}
                >
                    ☰
                </button>

                <span>
                    Admin Panel
                </span>

            </div>

            <div className="navbar-right">

                {/* DARK / LIGHT MODE */}
                <button
                    type="button"
                    className="theme-toggle"
                    onClick={toggleTheme}
                    aria-label="Toggle theme"
                    title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                    {darkMode ? <FaSun /> : <FaMoon />}
                </button>

                {/* <div className="notification">
                    🔔
                    <span className="notification-badge">
                        4
                    </span>
                </div> */}

                <div>
                    <LogoutButton />
                </div>

            </div>

        </nav>
    );
}