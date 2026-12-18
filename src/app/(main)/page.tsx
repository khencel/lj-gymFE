"use client";

import { useState } from "react";
import { login } from "@/services/auth.service";
import { signIn } from "next-auth/react";
import styles from "./login.module.css";
import { CiLock, CiMail, CiUser, CiNoWaitingSign } from "react-icons/ci";
import { FaGoogle, FaDumbbell, FaShieldAlt, FaHeart, FaUsers } from "react-icons/fa";
import Link from "next/link";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import {getAPI} from "@/lib/api/apiEndpoint";

const DEFAULT_LOGIN_ERROR = "Invalid email or password.";

/**
 * Kinukuha ang unang readable error message mula sa kahit anong shape ng error:
 * - { detail: "..." }                    (DRF / simplejwt)
 * - { message: "..." } | { error: "..." }
 * - { errors: { field: [..] } }          (Laravel-style)
 * - { field: ["..."] }                   (DRF field errors)
 * - axios (response.data) o wrapper (error.data)
 */
const getErrorMessage = (error: unknown): string => {
    if (!error) return DEFAULT_LOGIN_ERROR;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e = error as any;
    const data = e?.response?.data ?? e?.data ?? e;

    if (typeof data?.detail === "string" && data.detail) return data.detail;
    if (typeof data?.message === "string" && data.message) return data.message;
    if (typeof data?.error === "string" && data.error) return data.error;

    if (data?.errors && typeof data.errors === "object") {
        const first = Object.values(data.errors)[0];
        if (Array.isArray(first) && first[0]) return String(first[0]);
        if (typeof first === "string" && first) return first;
    }

    if (data && typeof data === "object") {
        const first = Object.values(data)[0];
        if (Array.isArray(first) && first[0]) return String(first[0]);
        if (typeof first === "string" && first) return first;
    }

    if (typeof data === "string" && data) return data;
    if (e instanceof Error && e.message) return e.message;

    return DEFAULT_LOGIN_ERROR;
};

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const router = useRouter();

    const handleLoginForm = async (e: React.FormEvent) => {
        e.preventDefault();

        setErrorMessage("");
        setIsLoading(true);

        try {
            const response = await login({
                email,
                password,
            });

            Cookies.set("access_token", response.access, {
                expires: rememberMe ? 7 / 24 : undefined,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                path: "/",
            });

            // console.log("Login successful:", response.user);

            // Tinawag lang kapag successful ang login (may token na)
            getAPI("members/sync-expired-plans");

            router.push("/dashboard");
        } catch (error) {
            // console.error("Login failed:", error);
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        await signIn("google", {
            callbackUrl: "/dashboard",
        });
    };

    return (
        <main className={styles.loginPage}>

            {/* Background Overlay */}
            <div className={styles.overlay}></div>

            <div className={styles.pageContent}>

                {/* ================= HEADER / LOGO ================= */}
                <header className={styles.logo}>
                    <Link href="/" className={styles.logoLink}>

                        <div className={styles.logoMark}>
                            <img src="/Metallic LJ Fitness Gym Logo (1).png" style={{width:"120px"}} alt="" />
                        </div>

                        {/* <div className={styles.logoText}>
                            <div className={styles.logoTitle}>
                                FITNESS GYM
                            </div>
                        </div> */}

                    </Link>
                </header>


                {/* ================= LOGIN CONTENT ================= */}
                <section className={styles.loginSection}>

                    <div className={styles.loginContent}>

                        <div className={styles.welcome}>
                            WELCOME BACK
                        </div>

                        <h1>
                            LOG IN TO YOUR
                            <br />
                            <span>FITNESS JOURNEY</span>
                        </h1>

                        <p className={styles.description}>
                            Track your progress, manage your training,
                            <br />
                            and stay connected with your fitness goals.
                        </p>


                        {/* ================= FORM ================= */}
                        <form onSubmit={handleLoginForm}>

                            {/* ERROR MESSAGE */}
                            {errorMessage && (
                                <div
                                    role="alert"
                                    style={{
                                        background: "rgba(220, 53, 69, 0.15)",
                                        border: "1px solid #dc3545",
                                        color: "#ff6b6b",
                                        padding: "10px 14px",
                                        borderRadius: "6px",
                                        marginBottom: "16px",
                                        fontSize: "14px",
                                    }}
                                >
                                    {errorMessage}
                                </div>
                            )}

                            {/* EMAIL */}
                            <div className={styles.inputBox}>
                                <CiMail className={styles.inputIcon} />

                                <input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (errorMessage) setErrorMessage("");
                                    }}
                                    disabled={isLoading}
                                    required
                                />
                            </div>


                            {/* PASSWORD */}
                            <div className={styles.inputBox}>
                                <CiLock className={styles.inputIcon} />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        if (errorMessage) setErrorMessage("");
                                    }}
                                    disabled={isLoading}
                                    required
                                />

                                <button
                                    type="button"
                                    className={styles.passwordToggle}
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    {showPassword ? (
                                        <CiNoWaitingSign />
                                    ) : (
                                        <CiNoWaitingSign />
                                    )}
                                </button>
                            </div>


                            {/* REMEMBER / FORGOT */}
                            <div className={styles.formOptions}>

                                {/* <label className={styles.remember}>
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) =>
                                            setRememberMe(e.target.checked)
                                        }
                                    />

                                    <span className={styles.checkmark}></span>

                                    <span>
                                        Remember me
                                    </span>
                                </label> */}

                                {/* <Link
                                    href="/forgot-password"
                                    className={styles.forgotPassword}
                                >
                                    Forgot password?
                                </Link> */}

                            </div>


                            {/* LOGIN BUTTON */}
                            <button
                                type="submit"
                                className={styles.loginButton}
                                disabled={isLoading}
                            >
                                <span>
                                    {isLoading ? "LOGGING IN..." : "LOG IN"}
                                </span>

                                {!isLoading && (
                                    <span className={styles.arrow}>
                                        →
                                    </span>
                                )}
                            </button>

                        </form>


                        {/* ================= OR ================= */}
                        {/* <div className={styles.divider}>
                            <span></span>
                            <label>OR</label>
                            <span></span>
                        </div> */}


                        {/* ================= GOOGLE ================= */}
                        {/* <button
                            type="button"
                            className={styles.googleButton}
                            onClick={handleGoogleLogin}
                        >
                            <FaGoogle className={styles.googleIcon} />

                            <span>
                                Continue with Google
                            </span>
                        </button> */}


                        {/* ================= SIGN UP ================= */}
                        {/* <div className={styles.signup}>
                            <span>
                                Don’t have an account?
                            </span>

                            <Link href="/sign-up">
                                Sign up
                            </Link>
                        </div> */}

                    </div>

                </section>


                {/* ================= FEATURES ================= */}
                <section className={styles.features}>

                    <div className={styles.feature}>

                        <FaDumbbell />

                        <div>
                            CERTIFIED
                            <br />
                            TRAINERS
                        </div>

                    </div>


                    <div className={styles.feature}>

                        <FaShieldAlt />

                        <div>
                            SAFE &
                            <br />
                            SUPPORTIVE
                            <br />
                            ENVIRONMENT
                        </div>

                    </div>


                    <div className={styles.feature}>

                        <FaHeart />

                        <div>
                            PERSONALIZED
                            <br />
                            PROGRAMS
                        </div>

                    </div>


                    <div className={styles.feature}>

                        <FaUsers />

                        <div>
                            REAL
                            <br />
                            RESULTS
                        </div>

                    </div>

                </section>


                {/* ================= FOOTER ================= */}
                <footer className={styles.footer}>

                    <div>

                        <div className={styles.footerLogo}>
                            <span>LJ</span>
                            FITNESS GYM
                        </div>

                        <div className={styles.footerTagline}>
                            Train. Sweat. Transform.
                        </div>

                    </div>

                    <div className={styles.copyright}>
                        © 2025 LJ FITNESS GYM. All Rights Reserved.
                    </div>

                </footer>

            </div>

        </main>
    );
}