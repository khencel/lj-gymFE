"use client";

import { useEffect, useState } from "react";

export default function LiveDateTime() {

    const [currentDateTime, setCurrentDateTime] = useState<Date | null>(null);

    useEffect(() => {

        const updateDateTime = () => {
            setCurrentDateTime(new Date());
        };

        updateDateTime();

        const interval = setInterval(updateDateTime, 1000);

        return () => clearInterval(interval);

    }, []);

    return (

        <div style={{ color: "black", fontSize: "14px" }}>

            <span className="me-2">
                {currentDateTime
                    ? currentDateTime.toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                    })
                    : "--"}
            </span>

            <span className="me-2">|</span>

            <span>
                {currentDateTime
                    ? currentDateTime.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: true,
                    })
                    : "--:--:--"}
            </span>

        </div>

    );

}