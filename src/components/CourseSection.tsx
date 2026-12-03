"use client";

import React from "react";
import { Course } from "@/types/course";
import CourseCard from "./CourseCard";
import { Plus } from "lucide-react";

interface CourseSectionProps {
  title: string;
  badge: string;
  courses: Course[];
  categoryName: string;
  onOpenDetail: (course: Course) => void;
  onViewAll: (categoryName: string) => void;
  onRequireLogin?: () => void;
}

export default function CourseSection({
  title,
  badge,
  courses,
  categoryName,
  onOpenDetail,
  onViewAll,
  onRequireLogin,
}: CourseSectionProps) {
  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-white tracking-tight">{title}</h2>
          
          {/* 각 이수구분을 나타내는 텍스트 오른쪽 '+' 기호 링크 */}
          <button
            type="button"
            onClick={() => onViewAll(categoryName)}
            title={`${categoryName} 전체 목록 보기`}
            className="group inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#131d31] hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 border border-cyan-500/30 transition-all text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5 transition-transform group-hover:rotate-90 duration-200" />
            <span>더보기</span>
          </button>

          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60 font-medium">
            {badge}
          </span>
        </div>
        <span className="text-xs text-slate-400">총 8개 추천 강좌</span>
      </div>

      {courses.length === 0 ? (
        <div className="p-8 text-center bg-[#0c1424]/60 rounded-2xl border border-dashed border-slate-800 text-slate-400 text-xs">
          등록된 강좌가 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {courses.map((course) => (
            <CourseCard
              key={course.순번}
              course={course}
              onOpenDetail={onOpenDetail}
              onRequireLogin={onRequireLogin}
            />
          ))}
        </div>
      )}
    </section>
  );
}
