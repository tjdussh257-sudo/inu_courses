"use client";

import React, { useState } from "react";
import { Course } from "@/types/course";
import CourseCard from "./CourseCard";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowLeft } from "lucide-react";

interface CourseCategoryViewProps {
  title: string;
  subTitle?: string | null;
  courses: Course[];
  onOpenDetail: (course: Course) => void;
  onBackToHome: () => void;
  onRequireLogin?: () => void;
}

export default function CourseCategoryView({
  title,
  subTitle,
  courses,
  onOpenDetail,
  onBackToHome,
  onRequireLogin,
}: CourseCategoryViewProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 4개씩 6줄 = 한 페이지당 24개
  const ITEMS_PER_PAGE = 24;
  const totalPages = Math.ceil(courses.length / ITEMS_PER_PAGE) || 1;

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentCourses = courses.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // 스크롤 상단 이동
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // 페이지 번호 리스트 생성 (최대 5개 노출)
  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="w-full">
      {/* 상단 네비게이션 & 타이틀 바 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#1e293b]">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToHome}
            className="p-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-slate-300 hover:text-white border border-slate-800 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>추천 홈으로</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white tracking-tight">{title}</h2>
              {subTitle && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 font-medium">
                  {subTitle}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              총 <span className="text-cyan-400 font-semibold">{courses.length}</span>개의 교과목이 등록되어 있습니다. (4×6 그리드)
            </p>
          </div>
        </div>

        {/* 현재 페이지 인디케이터 */}
        <div className="text-xs text-slate-400">
          페이지 <span className="text-white font-bold">{currentPage}</span> / {totalPages}
        </div>
      </div>

      {/* 4개씩 6줄 = 24개 그리드 배치 */}
      {currentCourses.length === 0 ? (
        <div className="p-16 text-center bg-[#0c1424]/60 rounded-2xl border border-dashed border-slate-800 text-slate-400 text-sm">
          해당 조건에 해당하는 교과목이 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {currentCourses.map((course) => (
            <CourseCard
              key={course.순번}
              course={course}
              onOpenDetail={onOpenDetail}
              onRequireLogin={onRequireLogin}
            />
          ))}
        </div>
      )}

      {/* 하단 페이지네이션 컨트롤 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 py-6 border-t border-[#1e293b]">
          {/* 처음으로 */}
          <button
            onClick={() => handlePageChange(1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg bg-[#0f172a] text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="첫 페이지"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* 이전 페이지 */}
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg bg-[#0f172a] text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="이전 페이지"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* 페이지 번호 버튼들 */}
          {getPageNumbers().map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => handlePageChange(pageNum)}
              className={`min-w-[36px] h-9 px-3 rounded-lg text-xs font-semibold transition-all ${
                currentPage === pageNum
                  ? "bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20"
                  : "bg-[#0f172a] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800"
              }`}
            >
              {pageNum}
            </button>
          ))}

          {/* 다음 페이지 */}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg bg-[#0f172a] text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="다음 페이지"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* 끝으로 */}
          <button
            onClick={() => handlePageChange(totalPages)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg bg-[#0f172a] text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title="마지막 페이지"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
