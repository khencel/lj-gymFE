"use client";

interface PlanProps {
    data?: any[];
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
    return (
        <div className="table-responsive">
            <table className="table table-hover" style={{ fontSize: "14px" }}>
                <thead>
                    <tr>
                        <th>Plan</th>
                        <th>Days</th>
                        <th>Price</th>
                        <th>Discount Amount</th>
                        <th>Discount Price</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((item) => {
                        const price = Number(item.price);

                        const discount =
                            discounts.find(
                                (d) => d.membership_id === item.id
                            )?.less || 0;

                        const discountedPrice = Math.max(0, price - discount);

                        return (
                            <tr key={item.id}>
                                <td>{item.name}</td>
                                <td>{item.duration}</td>
                                <td>₱{price.toLocaleString("en-PH")}</td>
                                <td>
                                    <input
                                        type="number"
                                        min="0"
                                        max={price}
                                        className="form-control txtStandard"
                                        placeholder="Ex. 100"
                                        value={discount || ""}
                                        onChange={(e) =>
                                            onDiscountChange(
                                                item.id,
                                                e.target.value
                                            )
                                        }
                                    />
                                </td>
                                <td className="fw-semibold text-success">
                                    ₱{discountedPrice.toLocaleString("en-PH")}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}