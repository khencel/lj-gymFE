export interface Voucher{
    id: number,
    member_id:number,
    code:string,
    expire_date:string
    discount:any[]
    member:any
    is_used:boolean
}

export interface CreateVoucher{
    member_id:number,
    code:string,
    expire_date:string
    discount:any[]
}