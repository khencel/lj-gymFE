"use client";

import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { FaRightFromBracket } from "react-icons/fa6";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function LogoutButton() {
    const router = useRouter();

    const handleLogout = async () => {

        await fetch(`${API_URL}/api/logout/`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${Cookies.get("access_token")}`,
            },
        });
        // Remove Django JWT
        Cookies.remove("access_token", {
            path: "/",
        });

        // Remove NextAuth session
        await signOut({
            redirect: false,
        });

        // Redirect to login
        router.replace("/");
    };

    return (
        <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
        >
            <FaRightFromBracket />
            <span>Logout</span>
        </button>
    );
}