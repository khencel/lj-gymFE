export interface DashboardData{
    member:number,
    active_member:number,
    todays_revenue:number,
    expiring_soon: {
        member_id: number,
        member_membership_id: number,
        first_name: string,
        last_name: string,
        email: string,
        membership: string,
        start_date: string,
        end_date: string,
        days_left: number
    }[]
}