import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

export interface TokenPayload {
    user_id: number;
    exp: number;
    iat: number;
    token_type: string;
    is_admin: boolean;
    email: string;
    first_name: string;
    last_name: string;
}

export const getUserFromToken = (): TokenPayload | null => {
    const token = Cookies.get("access_token");

    if (!token) {
        console.log("Access token not found");
        return null;
    }

    try {
        const decoded = jwtDecode<TokenPayload>(token);

        console.log("Decoded JWT:", decoded);

        return decoded;
    } catch (error) {
        console.error("Invalid token:", error);
        return null;
    }
};


export const isLateTimeIn = (value: string | null): boolean => {
    if (!value) return false;

    const date = new Date(value);

    const manilaTime = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).format(date);

    const [hour, minute] = manilaTime.split(":").map(Number);

    // Late kapag lampas ng 5:20 AM
    return hour > 5 || (hour === 5 && minute > 20);
};