"use client";import {logoutAction} from "@/actions/auth";export function LogoutButton(){return <form action={logoutAction}><button className="nav-link">Logout</button></form>}
