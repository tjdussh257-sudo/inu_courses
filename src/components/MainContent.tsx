"use client";

import React, { useState } from "react";
import { Course } from "@/types/course";
import SidebarMenu from "@/components/SidebarMenu";
import HeaderSearch, { SearchFilterState } from "@/components/HeaderSearch";
import CourseSection from "@/components/CourseSection";
import CourseCategoryView from "@/components/CourseCategoryView";
import CourseDetailModal from "@/components/CourseDetailModal";
import LoginModal from "@/components/LoginModal";
import UserProfilePopover from "@/components/UserProfilePopover";
import AdminPasswordModal from "@/components/AdminPasswordModal";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import Link from "next/link";
import { LogIn, ShoppingCart, ClipboardList, Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";

interface MainContentProps {
  allCourses: Course[];
  initialBasicCourses: Course[];
  initialCoreCourses: Course[];
  initialAdvCourses: Course[];
}

export default function MainContent({
  allCourses,
  initialBasicCourses,
  initialCoreCourses,
  initialAdvCourses,
}: MainContentProps) {
  const { user, isLoading } = useAuth();
  const { totalCount } = useCart();

  // 모달 상태 (과목 상세 & 로그인 & 관리자)
  const [detailModalCourse, setDetailModalCourse] = useState<Course | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const { isAdmin } = useIsAdmin();

  // 현재 뷰 모드 ('home' | 'category' | 'search')
  const [viewMode, setViewMode] = useState<"home" | "category" | "search">("home");

  // 카테고리 필터 상태
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);

  // 검색 필터 상태
  const [searchFilters, setSearchFilters] = useState<SearchFilterState | null>(null);

  // 1. 특정 이수구분 전체 보기 ('+' 버튼 또는 사이드바 클릭 시)
  const handleViewAllCategory = (catName: string, subCatName: string | null = null) => {
    setSelectedCategory(catName);
    setSelectedSubCategory(subCatName);
    setSearchFilters(null);
    setViewMode("category");
  };

  // 2. 홈(추천 목록)으로 복귀
  const handleBackToHome = () => {
    setViewMode("home");
    setSelectedCategory("");
    setSelectedSubCategory(null);
    setSearchFilters(null);
  };

  // 3. 사이드바 메뉴 클릭 핸들러
  const handleSelectFromSidebar = (category: string, subCategory: string | null) => {
    if (!category) {
      handleBackToHome();
    } else {
      handleViewAllCategory(category, subCategory);
    }
  };

  // 4. 검색 실행 핸들러
  const handleSearch = (filters: SearchFilterState) => {
    setSearchFilters(filters);
    setSelectedCategory(filters.category === "전체" ? "" : filters.category);
    setSelectedSubCategory(filters.subCategory === "전체" ? null : filters.subCategory);
    setViewMode("search");
  };

  const [loginModalMessage, setLoginModalMessage] = useState<string | undefined>(undefined);

  // 카테고리 뷰 필터링
  const getCategoryCourses = () => {
    return allCourses.filter((course) => {
      const matchCategory =
        !selectedCategory ||
        course.이수구분 === selectedCategory ||
        (selectedCategory === "기초교양" &&
          (course.이수구분 === "기초교양" || course.이수영역 === "학문의기초"));

      const matchSubCategory =
        !selectedSubCategory || course.이수영역 === selectedSubCategory;

      return matchCategory && matchSubCategory;
    });
  };

  // 검색 결과 필터링
  const getSearchedCourses = () => {
    if (!searchFilters) return [];

    const { category, subCategory, searchType, keyword } = searchFilters;

    return allCourses.filter((course) => {
      // 이수구분 매칭
      if (category !== "전체") {
        const isBasic =
          category === "기초교양" &&
          (course.이수구분 === "기초교양" || course.이수영역 === "학문의기초");
        if (course.이수구분 !== category && !isBasic) return false;
      }

      // 이수영역 매칭
      if (subCategory !== "전체") {
        if (course.이수영역 !== subCategory) return false;
      }

      // 키워드 검색 매칭 (교과목명 또는 담당교수명)
      if (keyword) {
        const cleanKeyword = keyword.toLowerCase().trim();
        if (searchType === "courseName") {
          const courseName = (course.교과목명 || "").toLowerCase();
          const courseNameEng = (course["교과목명(영문)"] || "").toLowerCase();
          if (!courseName.includes(cleanKeyword) && !courseNameEng.includes(cleanKeyword)) {
            return false;
          }
        } else if (searchType === "professor") {
          const professor = (course.담당교수 || "").toLowerCase();
          if (!professor.includes(cleanKeyword)) {
            return false;
          }
        }
      }

      return true;
    });
  };

  return (
    <div className="flex h-screen w-full bg-[#070b14] text-slate-100 overflow-hidden font-sans">
      {/* 왼쪽 사이드바 메뉴 (네이비 다크 테마) */}
      <SidebarMenu
        onSelectCategory={handleSelectFromSidebar}
        selectedCategoryName={selectedCategory}
        selectedSubCategoryName={selectedSubCategory}
      />

      {/* 오른쪽 메인 컨텐츠 영역 */}
      <main className="flex-1 my-4 mr-4 p-6 bg-[#0c1424] rounded-2xl border border-[#1e293b] shadow-2xl overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
        <div className="max-w-7xl mx-auto">
          {/* 최상단 바: 시스템 타이틀 & 오른쪽 상단 장바구니/로그인/프로필 영역 */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1e293b]/80 min-h-[48px]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">인천대학교 수강신청 교과목 안내</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#131d31] text-cyan-400 border border-cyan-800/40">
                2026-1 학기
              </span>
            </div>

            {/* 오른쪽 상단: 관리자, 주문내역, 장바구니 링크 및 로그인/프로필 영역 */}
            <div className="flex items-center gap-2.5">
              {/* 관리자 허용 계정일 때만 노출되는 '관리자' 버튼 */}
              {user && isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-xs font-semibold border border-amber-500/30 hover:border-amber-400/50 transition-all shadow-sm active:scale-95"
                  title="관리자 모드"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>관리자</span>
                </button>
              )}

              {/* 주문내역 링크 버튼 */}
              {user ? (
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                  title="수강신청 주문내역"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>주문내역</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setLoginModalMessage("로그인 후 이용 가능합니다");
                    setIsLoginModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                  title="수강신청 주문내역"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>주문내역</span>
                </button>
              )}

              {/* 장바구니 링크 버튼 & 담긴 개수 배지 */}
              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                title="수강신청 장바구니"
              >
                <div className="relative">
                  <ShoppingCart className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  {totalCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0c1424] animate-in zoom-in">
                      {totalCount}
                    </span>
                  )}
                </div>
                <span>장바구니</span>
                {totalCount > 0 && (
                  <span className="text-[11px] font-bold text-cyan-400 ml-0.5">
                    ({totalCount})
                  </span>
                )}
              </Link>

              {/* 로그인 상태에 따른 전환 (로그인 버튼 vs 사용자 프로필 Popover) */}
              <div>
                {isLoading ? (
                  <div className="w-20 h-7 rounded-full bg-slate-800/60 animate-pulse" />
                ) : user ? (
                  <UserProfilePopover />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-cyan-500 text-slate-200 hover:text-slate-950 text-xs font-semibold border border-slate-700/80 hover:border-cyan-400 transition-all shadow-sm active:scale-95"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>로그인</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 상단 검색 영역 (이수구분, 이수영역, 검색옵션: 교과목명/교수명, 키워드) */}
          <HeaderSearch
            onSearch={handleSearch}
            onResetSearch={handleBackToHome}
            isSearchActive={viewMode === "search"}
          />

          {viewMode === "home" && (
            <>
              {/* 1. 기초교양 (학문의 기초 4개씩 2줄 = 8개) */}
              <CourseSection
                title="학문의 기초 (기초교양)"
                badge="4×2 그리드 (8과목)"
                categoryName="기초교양"
                courses={initialBasicCourses}
                onOpenDetail={(course) => setDetailModalCourse(course)}
                onViewAll={(catName) => handleViewAllCategory(catName)}
                onRequireLogin={() => setIsLoginModalOpen(true)}
              />

              {/* 2. 핵심교양 (4개씩 2줄 = 8개) */}
              <CourseSection
                title="핵심교양"
                badge="4×2 그리드 (8과목)"
                categoryName="핵심교양"
                courses={initialCoreCourses}
                onOpenDetail={(course) => setDetailModalCourse(course)}
                onViewAll={(catName) => handleViewAllCategory(catName)}
                onRequireLogin={() => setIsLoginModalOpen(true)}
              />

              {/* 3. 심화교양 (4개씩 2줄 = 8개) */}
              <CourseSection
                title="심화교양"
                badge="4×2 그리드 (8과목)"
                categoryName="심화교양"
                courses={initialAdvCourses}
                onOpenDetail={(course) => setDetailModalCourse(course)}
                onViewAll={(catName) => handleViewAllCategory(catName)}
                onRequireLogin={() => setIsLoginModalOpen(true)}
              />
            </>
          )}

          {viewMode === "category" && (
            <CourseCategoryView
              title={selectedCategory}
              subTitle={selectedSubCategory}
              courses={getCategoryCourses()}
              onOpenDetail={(course) => setDetailModalCourse(course)}
              onBackToHome={handleBackToHome}
              onRequireLogin={() => setIsLoginModalOpen(true)}
            />
          )}

          {viewMode === "search" && (
            <CourseCategoryView
              title={`검색 결과: "${searchFilters?.keyword || "전체"}"`}
              subTitle={
                searchFilters?.searchType === "professor"
                  ? "담당교수명 검색"
                  : "교과목명 검색"
              }
              courses={getSearchedCourses()}
              onOpenDetail={(course) => setDetailModalCourse(course)}
              onBackToHome={handleBackToHome}
              onRequireLogin={() => setIsLoginModalOpen(true)}
            />
          )}
        </div>
      </main>

      {/* 강좌 상세 명세 모달 팝업 */}
      <CourseDetailModal
        course={detailModalCourse}
        onClose={() => setDetailModalCourse(null)}
        onRequireLogin={() => setIsLoginModalOpen(true)}
      />

      {/* 로그인 모달 팝업 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setLoginModalMessage(undefined);
        }}
        message={loginModalMessage}
      />

      {/* 관리자 비밀번호 확인 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </div>
  );
}
