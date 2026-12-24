export type Product = { id:number; category_id:number; name:string; slug:string; sku?:string; description:string; price_minor:number; currency:string; image_url:string; in_stock:boolean; stock_quantity?:number; status?:string; created_at:string; updated_at?:string };
export type Category = { id:number; name:string; slug:string; is_active?:boolean; created_at?:string };
export type Page<T> = { items:T[]; next_cursor?:number };
export type User = { id:number; name:string; email:string; role:"customer"|"admin"; is_active:boolean; created_at?:string|null };
export type Order = { id:number; status:string; payment_method:"cod"|"online"; payment_status:string; currency:string; total_minor:number; shipping_address:{full_name:string;phone:string;address:string;city:string}; items:{product_id:number;product_name:string;unit_price_minor:number;currency:string;quantity:number;line_total_minor:number}[]; created_at:string };
export type AdminOverview = {
  product_count: number;
  order_count: number;
  customer_count: number;
  pending_order_count: number;
  revenue_minor: number;
  low_stock_count: number;
  currency: string;
};
