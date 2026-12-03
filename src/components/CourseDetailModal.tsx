"use client";

import React, { useEffect } from "react";
import { Course } from "@/types/course";
import { X, BookOpen, ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";

interface CourseDetailModalProps {
  course: Course | null;
  onClose: () => void;
  onRequireLogin?: () => void;
  hideCartButton?: boolean;
}

export default function CourseDetailModal({
  course,
  onClose,
  onRequireLogin,
  hideCartButton = false,
}: CourseDetailModalProps) {
  const { user } = useAuth();
  const { isCourseInCart, addToCart } = useCart();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (course) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [course, onClose]);

  if (!course) return null;

  const inCart = isCourseInCart(course.순번);

  const handleCartClick = async () => {
    if (!user) {
      onClose();
      if (onRequireLogin) onRequireLogin();
      return;
    }
    if (inCart) return;
    await addToCart(course);
  };

  // 필드 목록 정의 (이수구분 ~ 원어강의)
  const detailFields = [
    { label: "이수구분", value: course.이수구분 },
    { label: "이수영역", value: course.이수영역 },
    { label: "학수번호", value: course.학수번호 },
    { label: "교과목명", value: course.교과목명 },
    { label: "교과목명(영문)", value: course["교과목명(영문)"] },
    { label: "담당교수", value: course.담당교수 },
    { label: "강의실", value: course.강의실 },
    { label: "시간표(교시)", value: course["시간표(교시)"] },
    { label: "시간표(시간)", value: course["시간표(시간)"] },
    { label: "교시유형", value: course.교시유형 },
    {
      label: "수강가격",
      value:
        course.수강가격 !== undefined && course.수강가격 !== null
          ? `${course.수강가격.toLocaleString()}원`
          : "-",
    },
    {
      label: "단가",
      value:
        course.단가 !== undefined && course.단가 !== null
          ? `${course.단가.toLocaleString()}원`
          : "-",
    },
    { label: "학점", value: course.학점 !== undefined ? `${course.학점}학점` : "-" },
    { label: "시수", value: course.시수 !== undefined ? `${course.시수}시간` : "-" },
    { label: "이론", value: course.이론 !== undefined ? `${course.이론}시간` : "-" },
    { label: "실습", value: course.실습 !== undefined ? `${course.실습}시간` : "-" },
    { label: "정원", value: course.정원 !== undefined ? `${course.정원}명` : "-" },
    { label: "수업구분", value: course.수업구분 },
    { label: "수업유형", value: course.수업유형 },
    { label: "성적평가", value: course.성적평가 },
    { label: "원어강의", value: course.원어강의 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더: 네이비 그라데이션 */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f2445] border-b border-[#1e3a5f] flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1e3a5f] text-cyan-300 border border-cyan-500/30">
                {course.이수구분 || "교양과목"}
              </span>
              {course.이수영역 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300">
                  {course.이수영역}
                </span>
              )}
              {course.학수번호 && (
                <span className="text-[11px] text-slate-400 font-mono">
                  [{course.학수번호}]
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {course.교과목명}
            </h2>
            {course["교과목명(영문)"] && (
              <p className="text-xs text-slate-400 mt-0.5 font-sans">
                {course["교과목명(영문)"]}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 본문 그리드: 이수구분부터 원어강의까지 상세 정보 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-700">
          {/* 핵심 요약 카드 바 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#131d31] p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-1">담당교수</span>
              <span className="text-sm font-semibold text-white">
                {course.담당교수 || "미정"}
              </span>
            </div>
            <div className="bg-[#131d31] p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-1">학점 / 시수</span>
              <span className="text-sm font-semibold text-cyan-400">
                {course.학점 || 0}학점 ({course.시수 || 0}시수)
              </span>
            </div>
            <div className="bg-[#131d31] p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-1">정원</span>
              <span className="text-sm font-semibold text-white">
                {course.정원 ? `${course.정원}명` : "-"}
              </span>
            </div>
            <div className="bg-[#131d31] p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block mb-1">수강가격</span>
              <span className="text-sm font-bold text-emerald-400">
                {course.수강가격 !== undefined && course.수강가격 !== null
                  ? `${course.수강가격.toLocaleString()}원`
                  : "-"}
              </span>
            </div>
          </div>

          {/* 전체 필드 상세 테이블 */}
          <div>
            <h4 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              강좌 상세 명세 (전체 필드)
            </h4>
            <div className="bg-[#0f172a] rounded-xl border border-slate-800 divide-y divide-slate-800/80 overflow-hidden">
              {detailFields.map((field) => (
                <div
                  key={field.label}
                  className="grid grid-cols-3 sm:grid-cols-4 px-4 py-2.5 text-xs hover:bg-[#152033] transition-colors"
                >
                  <span className="font-medium text-slate-400 col-span-1">
                    {field.label}
                  </span>
                  <span className="text-slate-200 col-span-2 sm:col-span-3 font-medium">
                    {field.value || "-"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 풋터: 장바구니 담기 버튼 및 닫기 */}
        <div className={`px-6 py-4 bg-[#0a101d] border-t border-slate-800 flex items-center ${hideCartButton ? "justify-end" : "justify-between"}`}>
          {!hideCartButton && (
            <button
              type="button"
              disabled={inCart}
              onClick={handleCartClick}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                inCart
                  ? "bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700"
                  : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-md active:scale-95"
              }`}
            >
              {inCart ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>담기 완료</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>장바구니 담기</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
