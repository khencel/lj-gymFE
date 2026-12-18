"use client";

import { FaBars, FaBell, FaSun, FaMoon } from "react-icons/fa6";
import { useEffect, useState } from "react";

export default function Navbar({ onMenuClick }) {
    const [darkMode, setDarkMode] = useState(false);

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
                    <FaBars />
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
                    aria-label="Toggle dark mode"
                >
                    {darkMode ? <FaSun /> : <FaMoon />}
                </button>

                <div className="notification">

                    <FaBell />

                    <span className="notification-badge">
                        4
                    </span>

                </div>

                <div>
                    Admin
                </div>

            </div>

        </nav>
    );
}