"use client";

import React, { useState } from "react";
import { Search, ChevronDown, Filter, RotateCcw } from "lucide-react";
import { COURSE_CATEGORIES } from "@/constants/courseCategories";

export interface SearchFilterState {
  category: string;
  subCategory: string;
  searchType: "courseName" | "professor";
  keyword: string;
}

interface HeaderSearchProps {
  onSearch: (filters: SearchFilterState) => void;
  onResetSearch: () => void;
  isSearchActive: boolean;
}

export default function HeaderSearch({
  onSearch,
  onResetSearch,
  isSearchActive,
}: HeaderSearchProps) {
  const [category, setCategory] = useState<string>("전체");
  const [subCategory, setSubCategory] = useState<string>("전체");
  const [searchType, setSearchType] = useState<"courseName" | "professor">("courseName");
  const [keyword, setKeyword] = useState<string>("");

  // 선택된 이수구분에 해당하는 하위 이수영역 필터링
  const availableSubCategories =
    category === "전체"
      ? COURSE_CATEGORIES.flatMap((c) => c.subCategories)
      : COURSE_CATEGORIES.find((c) => c.name === category)?.subCategories || [];

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    setSubCategory("전체");
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onSearch({
      category,
      subCategory,
      searchType,
      keyword: keyword.trim(),
    });
  };

  const handleReset = () => {
    setCategory("전체");
    setSubCategory("전체");
    setSearchType("courseName");
    setKeyword("");
    onResetSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-[#0c1424] border border-[#1e293b] rounded-2xl p-4 shadow-lg mb-8"
    >
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        {/* 1. 이수구분 선택 */}
        <div className="relative min-w-[140px]">
          <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            이수구분
          </label>
          <div className="relative">
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full appearance-none bg-[#131d31] text-xs text-slate-200 border border-slate-700/80 rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="전체">이수구분 전체</option>
              {COURSE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* 2. 이수영역 선택 */}
        <div className="relative min-w-[160px]">
          <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            이수영역
          </label>
          <div className="relative">
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full appearance-none bg-[#131d31] text-xs text-slate-200 border border-slate-700/80 rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="전체">이수영역 전체</option>
              {availableSubCategories.map((sub) => (
                <option key={sub.id} value={sub.name}>
                  {sub.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* 3. 검색 유형 (교과목명 / 교수명) */}
        <div className="relative min-w-[130px]">
          <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            검색 옵션
          </label>
          <div className="relative">
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value as "courseName" | "professor")}
              className="w-full appearance-none bg-[#131d31] text-xs text-cyan-300 font-semibold border border-cyan-800/80 rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              <option value="courseName">교과목명</option>
              <option value="professor">담당교수명</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-cyan-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* 4. 키워드 검색 인풋창 */}
        <div className="flex-1 relative flex flex-col justify-end">
          <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            {searchType === "courseName" ? "교과목명 입력" : "담당교수명 입력"}
          </label>
          <div className="relative">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={
                searchType === "courseName"
                  ? "교과목명의 일부를 입력하세요 (예: 문학, AI, 세미나)"
                  : "교수명의 일부를 입력하세요 (예: 김, 이, 박)"
              }
              className="w-full bg-[#131d31] text-xs text-slate-100 placeholder-slate-500 border border-slate-700/80 rounded-xl pl-9 pr-4 py-2.5 focus:outline-none focus:border-cyan-500 transition-colors"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* 5. 검색 및 초기화 버튼 */}
        <div className="flex items-end gap-2 pt-5 lg:pt-0">
          <button
            type="submit"
            className="flex-1 lg:flex-none px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5 text-slate-950" />
            검색
          </button>

          {isSearchActive && (
            <button
              type="button"
              onClick={handleReset}
              title="검색 조건 초기화"
              className="px-3 py-2.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-400 hover:text-white border border-slate-700/80 text-xs transition-colors flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">초기화</span>
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
