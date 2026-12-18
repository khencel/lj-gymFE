"use client";

import { useEffect, useState } from "react";
import {
    Area,
    AreaChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";
import { MdPeople } from "react-icons/md";
import { BsPersonCheck, BsBoxArrowInRight, BsCashStack } from "react-icons/bs";
import { getDataByIdNoPagination } from "@/lib/api/apiEndpoint";
import { DashboardData } from "../../../../types/Dashboard";



export default function DashboardPage() {
    const [dashboard, setDashboard] = useState<DashboardData>({
        member: 0,
        active_member: 0,
        todays_revenue: 0,
        expiring_soon: []
    });

    const [revenueData, setRevenueData] = useState<
        Partial<Record<"week" | "month" | "year", { name: string; revenue: number; members: number }[]>>
    >({});

    const [expiringList, setExpiringList] = useState([])

    const [chartPeriod, setChartPeriod] = useState<
        "week" | "month" | "year"
    >("week");

    const [activeChart, setActiveChart] = useState<
        "revenue" | "members"
    >("revenue");

    const chartData = revenueData[chartPeriod];

    const dataKey =
        activeChart === "revenue"
            ? "revenue"
            : "members";

    // ===== MEMBERSHIP STATUS (galing sa backend data) =====
    const totalMembers = dashboard.member;
    const activeMembers = dashboard.active_member;
    const expiringCount = dashboard.expiring_soon.length;
    const inactiveMembers = Math.max(0, totalMembers - activeMembers);

    const percentOf = (value: number) =>
        totalMembers > 0 ? Math.round((value / totalMembers) * 100) : 0;

    const recentTransactions = [
        {
            id: "#PAY-001",
            member: "Juan Dela Cruz",
            plan: "Monthly Membership",
            method: "GCash",
            amount: "₱1,500.00",
            status: "Paid",
        },
        {
            id: "#PAY-002",
            member: "Maria Santos",
            plan: "Quarterly Membership",
            method: "Cash",
            amount: "₱4,000.00",
            status: "Paid",
        },
        {
            id: "#PAY-003",
            member: "Carlo Reyes",
            plan: "Monthly Membership",
            method: "Maya",
            amount: "₱1,500.00",
            status: "Pending",
        },
        {
            id: "#PAY-004",
            member: "Angela Cruz",
            plan: "Annual Membership",
            method: "Bank Transfer",
            amount: "₱15,000.00",
            status: "Paid",
        },
    ];

    const getDashboardData = async () => {
        const res = await getDataByIdNoPagination<DashboardData>(
            "get-dashboard"
        )
        setDashboard(res)

        setRevenueData(
            (res as DashboardData & {
                get_revenue_data: typeof revenueData;
            }).get_revenue_data
        )
        
        console.log(res);
        
    }

    useEffect(() => {
        getDashboardData()
    },[])

    return (
        <div className="dashboard-page">

            {/* ================= HEADER ================= */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">
                        Dashboard
                    </h1>

                    <p className="text-muted mb-0">
                        Welcome back! Here's what's happening in your gym today.
                    </p>
                </div>

                <div className="d-flex gap-2 mt-3 mt-md-0">
                    {/* <button className="btn btn-light border">
                        <i className="bi bi-calendar3 me-2"></i>
                        Today
                    </button> */}

                    {/* <button className="btn btn-primary">
                        <i className="bi bi-file-earmark-bar-graph me-2"></i>
                        Generate Report
                    </button> */}
                </div>
            </div>


            {/* ================= STATISTICS ================= */}
            <div className="row g-4 mb-4">

                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card dashboard-stat-card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between">

                                <div>
                                    <p className="text-muted mb-2">
                                        Total Members
                                    </p>

                                    <h2 className="fw-bold mb-2">
                                        {/* 1,250 */}
                                        {dashboard.member}
                                    </h2>

                                    <small className="text-success">
                                        <i className="bi bi-arrow-up me-1"></i>
                                        12.5% this month
                                    </small>
                                </div>

                                <div className="stat-icon primary">
                                    <MdPeople />
                                </div>

                            </div>
                        </div>
                    </div>
                </div>


                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card dashboard-stat-card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between">

                                <div>
                                    <p className="text-muted mb-2">
                                        Active Memberships
                                    </p>

                                    <h2 className="fw-bold mb-2">
                                        {dashboard.active_member}
                                    </h2>

                                    <small className="text-success">
                                        <i className="bi bi-arrow-up me-1"></i>
                                        8.4% this month
                                    </small>
                                </div>

                                <div className="stat-icon success">
                                    <BsPersonCheck  />
                                </div>

                            </div>
                        </div>
                    </div>
                </div>


                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card dashboard-stat-card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between">

                                <div>
                                    <p className="text-muted mb-2">
                                        Today's Check-ins
                                    </p>

                                    <h2 className="fw-bold mb-2">
                                        146
                                    </h2>

                                    <small className="text-success">
                                        <i className="bi bi-arrow-up me-1"></i>
                                        18.2% from yesterday
                                    </small>
                                </div>

                                <div className="stat-icon warning">
                                    <BsBoxArrowInRight  />
                                </div>

                            </div>
                        </div>
                    </div>
                </div>


                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="card dashboard-stat-card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between">

                                <div>
                                    <p className="text-muted mb-2">
                                        Today's Revenue
                                    </p>

                                    <h2 className="fw-bold mb-2">
                                        ₱{dashboard.todays_revenue.toLocaleString("en-PH", {
                                            // minimumFractionDigits: 2,
                                            maximumFractionDigits: 0
                                        })}
                                    </h2>

                                    <small className="text-success">
                                        <i className="bi bi-arrow-up me-1"></i>
                                        15.8% from yesterday
                                    </small>
                                </div>

                                <div className="stat-icon revenue">
                                    <BsCashStack  />
                                </div>

                            </div>
                        </div>
                    </div>
                </div>

            </div>


            {/* ================= INTERACTIVE CHART ================= */}
            <div className="row g-4 mb-4">

                <div className="col-lg-8">
                    <div className="card border-0 shadow-sm chart-card h-100">

                        <div className="card-header bg-white border-0 p-4">

                            <div className="d-flex flex-column flex-md-row justify-content-between gap-3">

                                <div>
                                    <h5 className="fw-bold mb-1">
                                        Performance Overview
                                    </h5>

                                    <p className="text-muted small mb-0">
                                        Track your gym revenue and new memberships.
                                    </p>
                                </div>


                                {/* Chart Type */}
                                <div className="btn-group btn-group-sm">
                                    <button
                                        className={`btn ${
                                            activeChart === "revenue"
                                                ? "btn-primary"
                                                : "btn-outline-secondary"
                                        }`}
                                        onClick={() =>
                                            setActiveChart("revenue")
                                        }
                                    >
                                        Revenue
                                    </button>

                                    <button
                                        className={`btn ${
                                            activeChart === "members"
                                                ? "btn-primary"
                                                : "btn-outline-secondary"
                                        }`}
                                        onClick={() =>
                                            setActiveChart("members")
                                        }
                                    >
                                        Members
                                    </button>
                                </div>

                            </div>


                            {/* Period Filter */}
                            <div className="chart-period mt-4">

                                <button
                                    className={
                                        chartPeriod === "week"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setChartPeriod("week")
                                    }
                                >
                                    Week
                                </button>

                                <button
                                    className={
                                        chartPeriod === "month"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setChartPeriod("month")
                                    }
                                >
                                    Month
                                </button>

                                <button
                                    className={
                                        chartPeriod === "year"
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setChartPeriod("year")
                                    }
                                >
                                    Year
                                </button>

                            </div>

                        </div>


                        <div className="card-body p-4">
                            <div style={{ width: "100%", height: 330 }}>

                                <ResponsiveContainer>
                                    <AreaChart
                                        data={chartData}
                                        margin={{
                                            top: 10,
                                            right: 10,
                                            left: -15,
                                            bottom: 0,
                                        }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="colorValue"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="#201073"
                                                    stopOpacity={0.35}
                                                />

                                                <stop
                                                    offset="95%"
                                                    stopColor="#201073"
                                                    stopOpacity={0}
                                                />
                                            </linearGradient>
                                        </defs>

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                        />

                                        <XAxis
                                            dataKey="name"
                                            axisLine={false}
                                            tickLine={false}
                                        />

                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tickFormatter={(value) =>
                                                activeChart === "revenue"
                                                    ? `₱${value / 1000}k`
                                                    : value
                                            }
                                        />

                                        <Tooltip
                                            formatter={(value) => {
                                                if (
                                                    activeChart ===
                                                    "revenue"
                                                ) {
                                                    return [
                                                        `₱${Number(
                                                            value
                                                        ).toLocaleString()}`,
                                                        "Revenue",
                                                    ];
                                                }

                                                return [
                                                    `${value}`,
                                                    "New Members",
                                                ];
                                            }}
                                        />

                                        <Area
                                            type="monotone"
                                            dataKey={dataKey}
                                            stroke="#201073"
                                            strokeWidth={3}
                                            fill="url(#colorValue)"
                                            animationDuration={800}
                                            animationEasing="ease-out"
                                            activeDot={{
                                                r: 7,
                                            }}
                                        />

                                    </AreaChart>
                                </ResponsiveContainer>

                            </div>
                        </div>

                    </div>
                </div>


                {/* ================= MEMBERSHIP STATUS ================= */}
                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm h-100">

                        <div className="card-header bg-white border-0 p-4">
                            <h5 className="fw-bold mb-1">
                                Membership Status
                            </h5>

                            <p className="text-muted small mb-0">
                                Current member overview
                            </p>
                        </div>


                        <div className="card-body p-4">

                            <div className="status-item">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>
                                        <i className="bi bi-circle-fill text-success me-2"></i>
                                        Active
                                    </span>

                                    <strong>{activeMembers}</strong>
                                </div>

                                <div className="progress">
                                    <div
                                        className="progress-bar bg-success"
                                        style={{ width: `${percentOf(activeMembers)}%` }}
                                    />
                                </div>
                            </div>


                            <div className="status-item">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>
                                        <i className="bi bi-circle-fill text-warning me-2"></i>
                                        Expiring Soon
                                    </span>

                                    <strong>{expiringCount}</strong>
                                </div>

                                <div className="progress">
                                    <div
                                        className="progress-bar bg-warning"
                                        style={{ width: `${percentOf(expiringCount)}%` }}
                                    />
                                </div>
                            </div>


                            <div className="status-item">
                                <div className="d-flex justify-content-between mb-2">
                                    <span>
                                        <i className="bi bi-circle-fill text-danger me-2"></i>
                                        Inactive
                                    </span>

                                    <strong>{inactiveMembers}</strong>
                                </div>

                                <div className="progress">
                                    <div
                                        className="progress-bar bg-danger"
                                        style={{ width: `${percentOf(inactiveMembers)}%` }}
                                    />
                                </div>
                            </div>


                            <div className="membership-total">
                                <i className="bi bi-people"></i>

                                <h2>{totalMembers.toLocaleString("en-PH")}</h2>

                                <span>
                                    Total Registered Members
                                </span>
                            </div>

                        </div>
                    </div>
                </div>

            </div>


            {/* ================= EXPIRING MEMBERSHIPS ================= */}
            <div className="card border-0 shadow-sm mb-4">

                <div className="card-header bg-white border-0 p-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">

                    <div>
                        <h5 className="fw-bold mb-1">
                            <i className="bi bi-exclamation-circle text-warning me-2"></i>
                            Memberships Expiring Soon
                        </h5>

                        <p className="text-muted small mb-0">
                            Members whose memberships are about to expire.
                        </p>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        {dashboard.expiring_soon.length > 0 && (
                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-3 py-2">
                                {dashboard.expiring_soon.length} Member
                                {dashboard.expiring_soon.length === 1 ? "" : "s"} Expiring
                            </span>
                        )}

                        <button className="btn btn-sm btn-outline-primary">
                            View All
                            <i className="bi bi-arrow-right ms-2"></i>
                        </button>
                    </div>

                </div>


                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">

                        <thead className="table-light">
                            <tr>
                                <th className="ps-4">Member</th>
                                <th>Membership Plan</th>
                                <th>Expiration Date</th>
                                <th>Remaining Days</th>
                                <th>Status</th>
                                <th className="text-end pe-4">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {dashboard.expiring_soon.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-5">
                                        <i className="bi bi-check-circle text-success fs-1 d-block mb-2"></i>
                                        <div className="fw-semibold">
                                            No members expiring soon
                                        </div>
                                        <small className="text-muted">
                                            All memberships are in good standing.
                                        </small>
                                    </td>
                                </tr>
                            ) : (
                                dashboard.expiring_soon.map((member) => (
                                    <tr key={member.member_id}>

                                        <td className="ps-4">
                                            <div className="d-flex align-items-center gap-3">

                                                <div className="member-avatar">
                                                    {member.first_name.charAt(0)}
                                                </div>

                                                <div>
                                                    <div className="fw-semibold text-capitalize">
                                                        {member.first_name} {member.last_name}
                                                    </div>

                                                    <small className="text-muted">
                                                        {member.email}
                                                    </small>
                                                </div>

                                            </div>
                                        </td>

                                        <td>
                                            {member.membership}
                                        </td>

                                        <td>
                                            {new Date(member.end_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                        </td>

                                        <td>
                                            <span className={`fw-semibold ${
                                                member.days_left <= 3
                                                    ? "text-danger"
                                                    : member.days_left <= 7
                                                    ? "text-warning"
                                                    : "text-muted"
                                            }`}>
                                                {member.days_left} days left
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`badge ${
                                                member.days_left <= 3
                                                    ? "bg-danger-subtle text-danger"
                                                    : member.days_left <= 7
                                                    ? "bg-warning-subtle text-warning"
                                                    : "bg-secondary-subtle text-secondary"
                                            }`}>
                                                {member.days_left <= 3
                                                    ? "Urgent"
                                                    : member.days_left <= 7
                                                    ? "Expiring Soon"
                                                    : "Upcoming"}
                                            </span>
                                        </td>

                                        <td className="text-end pe-4">
                                            <button
                                                className="btn btn-sm btn-outline-primary"
                                                title="View Member"
                                            >
                                                <i className="bi bi-eye me-1"></i>
                                                View
                                            </button>
                                        </td>

                                    </tr>
                                ))
                            )}
                        </tbody>

                    </table>
                </div>

            </div>


            {/* ================= RECENT TRANSACTIONS ================= */}
            <div className="card border-0 shadow-sm">

                <div className="card-header bg-white border-0 p-4 d-flex justify-content-between align-items-center">

                    <div>
                        <h5 className="fw-bold mb-1">
                            Recent Transactions
                        </h5>

                        <p className="text-muted small mb-0">
                            Latest membership payments
                        </p>
                    </div>

                    <button className="btn btn-sm btn-outline-primary">
                        View All
                    </button>

                </div>


                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">

                        <thead className="table-light">
                            <tr>
                                <th className="ps-4">
                                    Reference
                                </th>
                                <th>Member</th>
                                <th>Membership Plan</th>
                                <th>Payment Method</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>


                        <tbody>
                            {recentTransactions.map(
                                (transaction) => (
                                    <tr key={transaction.id}>

                                        <td className="ps-4 fw-semibold">
                                            {transaction.id}
                                        </td>

                                        <td>
                                            <div className="d-flex align-items-center gap-2">

                                                <div className="member-avatar">
                                                    {transaction.member
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                {transaction.member}

                                            </div>
                                        </td>

                                        <td>
                                            {transaction.plan}
                                        </td>

                                        <td>
                                            {transaction.method}
                                        </td>

                                        <td className="fw-semibold">
                                            {transaction.amount}
                                        </td>

                                        <td>
                                            <span
                                                className={`badge ${
                                                    transaction.status ===
                                                    "Paid"
                                                        ? "bg-success"
                                                        : "bg-warning text-dark"
                                                }`}
                                            >
                                                {transaction.status}
                                            </span>
                                        </td>

                                    </tr>
                                )
                            )}
                        </tbody>

                    </table>
                </div>
            </div>

        </div>
    );
}