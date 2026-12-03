"use client";

import React, { useMemo } from "react";
import { Course } from "@/types/course";
import { parseScheduleString, minutesToTimeString } from "@/lib/scheduleParser";
import { Calendar, Clock } from "lucide-react";

interface WeeklyTimetableProps {
  courses: Course[];
}

const DAYS = ["월", "화", "수", "목", "금"] as const;

// 09:00(540분) 부터 21:00(1260분)까지 1시간 단위
const START_HOUR = 9;
const END_HOUR = 21;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60; // 720분

// 과목별 고유 파스텔/네이비 톤 컬러 매핑
const COURSE_COLORS = [
  "bg-blue-600/80 border-blue-400 text-white",
  "bg-indigo-600/80 border-indigo-400 text-white",
  "bg-cyan-600/80 border-cyan-300 text-white",
  "bg-emerald-600/80 border-emerald-400 text-white",
  "bg-violet-600/80 border-violet-400 text-white",
  "bg-amber-600/80 border-amber-300 text-white",
  "bg-rose-600/80 border-rose-400 text-white",
  "bg-teal-600/80 border-teal-300 text-white",
];

export default function WeeklyTimetable({ courses }: WeeklyTimetableProps) {
  // 각 과목별 시간표 블록 추출 및 평탄화
  const timetableBlocks = useMemo(() => {
    const blocks: {
      courseId: number;
      courseName: string;
      professor: string;
      classroom: string;
      day: string;
      startTimeStr: string;
      endTimeStr: string;
      startMinutes: number;
      endMinutes: number;
      colorClass: string;
    }[] = [];

    courses.forEach((c, idx) => {
      const color = COURSE_COLORS[idx % COURSE_COLORS.length];
      const slots = parseScheduleString(
        c["시간표(시간)"] || c["시간표(교시)"]
      );

      slots.forEach((slot) => {
        if (slot.day && slot.startMinutes < slot.endMinutes) {
          blocks.push({
            courseId: c.순번,
            courseName: c.교과목명,
            professor: c.담당교수 || "",
            classroom: slot.classroom || c.강의실 || "",
            day: slot.day,
            startTimeStr: slot.startTimeStr,
            endTimeStr: slot.endTimeStr,
            startMinutes: slot.startMinutes,
            endMinutes: slot.endMinutes,
            colorClass: color,
          });
        }
      });
    });

    return blocks;
  }, [courses]);

  const hours = Array.from(
    { length: END_HOUR - START_HOUR + 1 },
    (_, i) => START_HOUR + i
  );

  return (
    <div className="w-full bg-[#0c1424] border border-[#1e293b] rounded-2xl p-5 shadow-xl mt-8">
      {/* 헤더 */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1e293b]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              주간 시간표 (Weekly Timetable)
            </h3>
            <p className="text-[11px] text-slate-400">
              장바구니에 담긴 교과목의 요일 및 시간별 배치 현황입니다.
            </p>
          </div>
        </div>
        <span className="text-xs text-cyan-400 font-semibold bg-cyan-950/80 px-2.5 py-1 rounded-full border border-cyan-800/60">
          총 {timetableBlocks.length}개 수업 블록
        </span>
      </div>

      {/* 시간표 그리드 테이블 */}
      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-700">
        <div className="min-w-[640px] select-none">
          {/* 요일 헤더 */}
          <div className="grid grid-cols-6 border-b border-[#1e293b] pb-2 text-center text-xs font-bold text-slate-300">
            <div className="flex items-center justify-center text-slate-500 text-[11px]">
              <Clock className="w-3.5 h-3.5 mr-1" />
              교시
            </div>
            {DAYS.map((day) => (
              <div key={day} className="py-1">
                <span className="px-3 py-1 rounded-lg bg-[#131d31] border border-slate-800 text-slate-200">
                  {day}요일
                </span>
              </div>
            ))}
          </div>

          {/* 타임라인 바디 */}
          <div className="relative grid grid-cols-6 mt-2">
            {/* 시간 라벨 열 */}
            <div className="flex flex-col text-[11px] text-slate-400 divide-y divide-[#1e293b]/40 pr-2">
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="h-12 flex items-start justify-end pr-2 font-mono text-slate-500"
                >
                  {String(hour).padStart(2, "0")}:00
                </div>
              ))}
            </div>

            {/* 월, 화, 수, 목, 금 요일별 컬럼 */}
            {DAYS.map((day) => {
              const dayBlocks = timetableBlocks.filter((b) => b.day === day);

              return (
                <div
                  key={day}
                  className="relative border-l border-[#1e293b]/60 h-[576px] bg-[#0a101d]/40 hover:bg-[#0a101d]/80 transition-colors"
                >
                  {/* 시간 가로 가이드라인 (1시간 = 48px) */}
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="h-12 border-b border-[#1e293b]/30 w-full"
                    />
                  ))}

                  {/* 해당 요일에 배치된 수업 블록들 */}
                  {dayBlocks.map((b, idx) => {
                    // 시작 및 끝 위치를 % 로 계산
                    // 09:00 = 540분, 총 720분
                    const topPx = Math.max(
                      0,
                      ((b.startMinutes - 540) / 60) * 48
                    );
                    const heightPx = Math.max(
                      24,
                      ((b.endMinutes - b.startMinutes) / 60) * 48
                    );

                    return (
                      <div
                        key={`${b.courseId}-${idx}`}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx}px`,
                        }}
                        className={`absolute left-1 right-1 rounded-lg p-1.5 border shadow-md text-left overflow-hidden z-10 transition-transform hover:scale-[1.02] hover:z-20 ${b.colorClass}`}
                        title={`${b.courseName} (${b.professor}) / ${b.startTimeStr}~${b.endTimeStr} / ${b.classroom}`}
                      >
                        <p className="text-[11px] font-bold truncate leading-tight">
                          {b.courseName}
                        </p>
                        <p className="text-[9px] opacity-90 truncate font-sans">
                          {b.startTimeStr}~{b.endTimeStr}
                        </p>
                        {b.classroom && heightPx > 40 && (
                          <p className="text-[9px] opacity-75 truncate">
                            {b.classroom}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
