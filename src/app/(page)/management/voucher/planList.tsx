
"use client";

import { FaTag } from "react-icons/fa";
import styles from "./planList.module.css";

interface PlanProps {
    data?: {
        id: number;
        name: string;
        duration: number;
        price: number;
    }[];
    discounts: {
        membership_id: number;
        less: number;
    }[];
    onDiscountChange: (id: number, value: string) => void;
}

export default function PlanList({
    data = [],
    discounts,
    onDiscountChange,
}: PlanProps) {
    const formatPrice = (value: number) =>
        value.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    if (data.length === 0) {
        return (
            <div className={styles.emptyPlans}>
                <FaTag />
                <strong>No membership plans available.</strong>
                <span>Please create a membership plan first.</span>
            </div>
        );
    }

    return (
        <div className={styles.tableWrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Membership Plan</th>
                        <th>Days</th>
                        <th>Price</th>
                        <th>Discount Amount</th>
                        <th>Discount Price</th>
                    </tr>
                </thead>

                <tbody>
                    {data.map((item) => {
                        const price = Number(item.price) || 0;

                        const discount =
                            discounts.find(
                                (d) => d.membership_id === item.id
                            )?.less || 0;

                        const discountedPrice = Math.max(
                            0,
                            price - discount
                        );

                        return (
                            <tr key={item.id}>
                                <td>
                                    <div className={styles.planName}>
                                        <div className={styles.planIcon}>
                                            <FaTag />
                                        </div>
                                        <strong>{item.name}</strong>
                                    </div>
                                </td>

                                <td>
                                    <span className={styles.daysBadge}>
                                        {item.duration} days
                                    </span>
                                </td>

                                <td className={styles.originalPrice}>
                                    ₱{formatPrice(price)}
                                </td>

                                <td>
                                    <div className={styles.discountInputWrapper}>
                                        <span>₱</span>
                                        <input
                                            type="number"
                                            min="0"
                                            max={price}
                                            step="0.01"
                                            className={styles.discountInput}
                                            placeholder="0.00"
                                            value={discount || ""}
                                            onChange={(e) =>
                                                onDiscountChange(
                                                    item.id,
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>
                                </td>

                                <td>
                                    <span className={styles.discountedPrice}>
                                        ₱{formatPrice(discountedPrice)}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
