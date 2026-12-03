"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User as UserIcon, Mail, ClipboardList } from "lucide-react";

export default function UserProfilePopover() {
  const { user, profile, signOut } = useAuth();
  const [isHovered, setIsHovered] = useState(false);

  if (!user) return null;

  const displayName = profile?.full_name || user.email?.split("@")[0] || "사용자";
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture;

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 사용자 프로필 아바타 버튼 */}
      <button
        type="button"
        className="flex items-center gap-2 p-1 pl-1.5 pr-3 rounded-full bg-[#131d31] hover:bg-[#1e293b] border border-cyan-500/40 hover:border-cyan-400 transition-all shadow-md group"
      >
        <div className="relative w-7 h-7 rounded-full overflow-hidden border border-cyan-400/50 bg-[#0f172a] flex items-center justify-center">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              fill
              className="object-cover"
              sizes="28px"
            />
          ) : (
            <UserIcon className="w-4 h-4 text-cyan-400" />
          )}
        </div>
        <span className="text-xs font-semibold text-slate-200 group-hover:text-white max-w-[100px] truncate">
          {displayName}
        </span>
      </button>

      {/* 호버 시 아래에 나타나는 Popover */}
      <div
        className={`absolute right-0 top-full pt-2 z-50 transition-all duration-200 origin-top-right ${
          isHovered
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="w-56 p-3 bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl backdrop-blur-lg text-slate-100 space-y-2">
          {/* 유저 기본 정보 */}
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-800">
            <div className="relative w-9 h-9 rounded-full overflow-hidden border border-cyan-500/40 bg-[#131d31] shrink-0 flex items-center justify-center">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={displayName}
                  fill
                  className="object-cover"
                  sizes="36px"
                />
              ) : (
                <UserIcon className="w-5 h-5 text-cyan-400" />
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">{displayName}</p>
              <p className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                <Mail className="w-3 h-3 text-slate-500" />
                {user.email}
              </p>
            </div>
          </div>

          {/* 주문내역 메뉴 */}
          <Link
            href="/orders"
            className="w-full flex items-center gap-2 py-2 px-3 text-xs font-medium text-slate-300 hover:text-white hover:bg-[#131d31] rounded-xl transition-colors border border-transparent hover:border-slate-700/60"
          >
            <ClipboardList className="w-4 h-4 text-cyan-400" />
            <span>주문내역</span>
          </Link>

          {/* Sign out 버튼 */}
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-600 rounded-xl transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out (로그아웃)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
