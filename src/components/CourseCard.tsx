"use client";

import React from "react";
import { Course } from "@/types/course";
import { ShoppingCart, ArrowUpRight, Clock, Users, Award, BookCheck, DollarSign, Check } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";

interface CourseCardProps {
  course: Course;
  onOpenDetail?: (course: Course) => void;
  onRequireLogin?: () => void;
}

export default function CourseCard({ course, onOpenDetail, onRequireLogin }: CourseCardProps) {
  const { user } = useAuth();
  const { isCourseInCart, addToCart } = useCart();

  const inCart = isCourseInCart(course.순번);

  const handleCartClick = async () => {
    if (!user) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    if (inCart) return;
    await addToCart(course);
  };

  const schedule =
    course["시간표(시간)"] || course["시간표(교시)"] || "시간표 미지정";

  const priceText =
    course.수강가격 !== undefined && course.수강가격 !== null
      ? `${course.수강가격.toLocaleString()}원`
      : "무료 / 포함";

  return (
    <div className="bg-white text-zinc-900 rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-lg hover:border-blue-300/80 transition-all duration-200">
      <div>
        {/* 상단 라벨 & '자세히' 버튼 */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-[12px] font-semibold text-slate-500 tracking-tight">
            {course.이수영역 || course.이수구분 || "교양과목"}
          </span>
          <button
            type="button"
            onClick={() => onOpenDetail && onOpenDetail(course)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 px-2 py-1 rounded-md border border-slate-200/60 transition-colors"
          >
            자세히
            <ArrowUpRight className="w-3.5 h-3.5 text-blue-600" />
          </button>
        </div>

        {/* 볼드 헤드라인: 교과목명 */}
        <h3
          className="text-xl font-bold tracking-tight text-slate-900 line-clamp-1 mb-2.5"
          title={course.교과목명}
        >
          {course.교과목명}
        </h3>

        {/* 상태 배지: 담당교수 (네이비/블루 액센트) */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-blue-200 bg-blue-50/70 text-[11px] font-medium text-blue-900 mb-3.5">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
          <span>{course.담당교수 || "담당교수 미정"}</span>
        </div>

        {/* 상세 정보 박스 */}
        <div className="bg-[#f8fafc] rounded-lg p-3.5 border border-slate-100 space-y-2 mb-4">
          {/* 수강가격 */}
          <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200/60">
            <span className="text-slate-500 flex items-center gap-1.5 font-medium">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              수강가격
            </span>
            <span className="font-bold text-emerald-700 text-xs">
              {priceText}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              시간표
            </span>
            <span
              className="font-medium text-slate-800 text-right truncate max-w-[140px]"
              title={schedule}
            >
              {schedule}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-slate-400" />
              학점
            </span>
            <span className="font-semibold text-slate-900">
              {course.학점 !== undefined ? `${course.학점}학점` : "-"}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              정원
            </span>
            <span className="font-medium text-slate-800">
              {course.정원 !== undefined ? `${course.정원}명` : "-"}
            </span>
          </div>

          <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <BookCheck className="w-3.5 h-3.5 text-slate-400" />
              성적평가
            </span>
            <span className="font-bold text-slate-950">
              {course.성적평가 || "상대평가"}
            </span>
          </div>
        </div>
      </div>

      {/* 하단: 장바구니 담기 버튼 */}
      <div>
        <button
          type="button"
          disabled={inCart}
          onClick={handleCartClick}
          className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center gap-2 transition-all ${
            inCart
              ? "bg-slate-200 text-slate-500 cursor-not-allowed border border-slate-300"
              : "bg-[#0f172a] hover:bg-[#1e293b] active:scale-[0.99] text-white"
          }`}
        >
          {inCart ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>담기 완료</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5 text-slate-300" />
              <span>장바구니 담기</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
