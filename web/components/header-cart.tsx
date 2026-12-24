"use client";import {useSyncExternalStore} from "react";import {useCart} from "@/components/cart-provider";
const subscribe=()=>()=>{};
const getClientSnapshot=()=>true;
const getServerSnapshot=()=>false;
export function CartCount(){const {count}=useCart();const hydrated=useSyncExternalStore(subscribe,getClientSnapshot,getServerSnapshot);return <span className="cart-count">{hydrated?count:0}</span>}
