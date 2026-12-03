"use client";

import React, { useState } from "react";
import { COURSE_CATEGORIES } from "@/constants/courseCategories";
import AdminPasswordModal from "@/components/AdminPasswordModal";
import {
  Menu,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Sparkles,
  Layers,
  GraduationCap,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";

interface SidebarMenuProps {
  onSelectCategory?: (category: string, subCategory: string | null) => void;
  selectedCategoryName?: string;
  selectedSubCategoryName?: string | null;
}

export default function SidebarMenu({
  onSelectCategory,
  selectedCategoryName,
  selectedSubCategoryName,
}: SidebarMenuProps) {
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    core: true,
    advanced: true,
    basic: true,
  });

  const toggleCategory = (catId: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const handleSelectParent = (catId: string, catName: string) => {
    toggleCategory(catId);
    if (onSelectCategory) {
      onSelectCategory(catName, null);
    }
  };

  const handleSelectChild = (catId: string, catName: string, subName: string) => {
    if (onSelectCategory) {
      onSelectCategory(catName, subName);
    }
  };

  const handleReset = () => {
    if (onSelectCategory) {
      onSelectCategory("", null);
    }
  };

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case "core":
        return <Sparkles className="w-4 h-4 text-cyan-400" />;
      case "advanced":
        return <Layers className="w-4 h-4 text-blue-400" />;
      case "basic":
        return <GraduationCap className="w-4 h-4 text-indigo-400" />;
      default:
        return <BookOpen className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <aside className="w-72 h-[calc(100vh-2rem)] my-4 ml-4 flex flex-col bg-[#0b1329] text-slate-100 rounded-2xl border border-[#1e293b] shadow-2xl overflow-hidden font-sans select-none">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e293b] bg-[#0f172a]/90 backdrop-blur">
        <div className="flex items-center gap-2">
          <Menu className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-sm tracking-tight text-white">INU Courses</span>
        </div>
        <button
          title="필터 옵션"
          className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 상태 요약 배지 영역 */}
      <div className="px-5 py-3.5 border-b border-[#1e293b] bg-[#0d162e]">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">교과목 필터</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-cyan-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Active
          </span>
        </div>
        <div className="text-xs font-semibold text-white truncate">
          {selectedCategoryName || "전체 추천 교과목"}
          {selectedSubCategoryName && (
            <span className="text-cyan-300 font-normal"> &gt; {selectedSubCategoryName}</span>
          )}
        </div>
      </div>

      {/* 메뉴 리스트 */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5 scrollbar-thin scrollbar-thumb-slate-700">
        <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          이수구분 & 이수영역
        </div>

        {COURSE_CATEGORIES.map((category) => {
          const isOpen = !!openCategories[category.id];
          const isParentSelected = selectedCategoryName === category.name;

          return (
            <div key={category.id} className="rounded-xl overflow-hidden transition-all duration-200">
              {/* 상위 메뉴 아이템 */}
              <div
                onClick={() => handleSelectParent(category.id, category.name)}
                className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-sm font-medium transition-all ${
                  isParentSelected && !selectedSubCategoryName
                    ? "bg-[#1e293b] text-cyan-300 shadow-sm border border-cyan-500/30"
                    : "text-slate-300 hover:bg-[#131f3b] hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {getCategoryIcon(category.id)}
                  <span>{category.name}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[#131f3b] text-slate-400 font-normal">
                    {category.subCategories.length}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCategory(category.id);
                    }}
                    className="p-0.5 text-slate-400 hover:text-white"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 transition-transform" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 transition-transform" />
                    )}
                  </button>
                </div>
              </div>

              {/* 하위 메뉴 리스트 */}
              {isOpen && (
                <div className="mt-1 ml-4 pl-3 border-l border-[#1e293b] space-y-1 py-1">
                  {category.subCategories.map((sub) => {
                    const isChildSelected =
                      selectedCategoryName === category.name &&
                      selectedSubCategoryName === sub.name;

                    return (
                      <div
                        key={sub.id}
                        onClick={() => handleSelectChild(category.id, category.name, sub.name)}
                        className={`group flex items-center justify-between px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                          isChildSelected
                            ? "bg-cyan-500 text-slate-950 font-bold shadow"
                            : "text-slate-400 hover:text-cyan-200 hover:bg-[#131f3b]"
                        }`}
                      >
                        <span className="truncate">{sub.name}</span>
                        {isChildSelected ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                        ) : (
                          <span className="w-1 h-1 rounded-full bg-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 하단 리셋 버튼 및 관리자 버튼 */}
      <div className="p-3.5 border-t border-[#1e293b] bg-[#0d162e] flex flex-col gap-2">
        <button
          onClick={handleReset}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-slate-300 bg-[#131f3b] hover:bg-[#1e293b] hover:text-white rounded-xl border border-slate-700/60 transition-all active:scale-[0.98]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          전체 추천 교과목 보기
        </button>

        {/* 맨 하단 관리자 메뉴 버튼 (작고 흐릿하게 처리) */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setIsAdminModalOpen(true)}
            className="text-[11px] text-slate-500 hover:text-slate-300 opacity-60 hover:opacity-100 transition-opacity py-0.5 px-2 rounded tracking-wider cursor-pointer"
          >
            관리자
          </button>
        </div>
      </div>

      {/* 관리자 비밀번호 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  );
}
