"use client";

import styles from "./Pagination.module.css";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    variant?: "default" | "gold";
}

export default function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    variant = "default",
}: PaginationProps) {

    if (totalPages <= 1) {
        return null;
    }

    const pages = Array.from(
        { length: totalPages },
        (_, index) => index + 1
    );

    return (
        <nav
            className={`${styles.paginationNav} ${
                variant === "gold" ? styles.gold : styles.default
            }`}
            aria-label="Pagination"
        >
            <ul className={styles.paginationList}>
                {/* Previous */}
                <li>
                    <button
                        type="button"
                        className={styles.pageButton}
                        onClick={() => onPageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                    >
                        Previous
                    </button>
                </li>

                {/* Page Numbers */}
                {pages.map((page) => (
                    <li key={page}>
                        <button
                            type="button"
                            className={`${styles.pageButton} ${
                                currentPage === page ? styles.active : ""
                            }`}
                            onClick={() => onPageChange(page)}
                            aria-current={
                                currentPage === page ? "page" : undefined
                            }
                        >
                            {page}
                        </button>
                    </li>
                ))}

                {/* Next */}
                <li>
                    <button
                        type="button"
                        className={styles.pageButton}
                        onClick={() => onPageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                    >
                        Next
                    </button>
                </li>
            </ul>
        </nav>
    );
}