export interface ParsedTimeSlot {
  classroom: string;
  day: string; // "월", "화", "수", "목", "금", "토"
  startMinutes: number; // 09:00 -> 540
  endMinutes: number;   // 09:50 -> 590
  startTimeStr: string; // "09:00"
  endTimeStr: string;   // "09:50"
}

/**
 * 시간 문자열("HH:mm")을 0시 기준 분(minutes) 단위 숫자로 변환
 */
export function timeStringToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * 분(minutes) 단위를 "HH:mm" 문자열로 변환
 */
export function minutesToTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * 시간표 문자열 파싱
 * 형식 예시:
 * "[15-215:금(11:00~11:50)]"
 * "[12-203:수(10:00~10:50)(11:00~11:50)(12:00~12:50)]"
 * 또는 다수 블록 "[12-203:월(...)] [12-203:수(...)]"
 */
export function parseScheduleString(scheduleStr?: string | null): ParsedTimeSlot[] {
  if (!scheduleStr) return [];

  const slots: ParsedTimeSlot[] = [];

  // 대괄호 블록 단위 매칭: [강의실:요일(시작~종료)(시작~종료)...]
  const blockRegex = /\[([^:\]]+):([월화수목금토일])((?:\([^~)]+~[^)]+\))+)/g;
  let blockMatch: RegExpExecArray | null;

  while ((blockMatch = blockRegex.exec(scheduleStr)) !== null) {
    const classroom = blockMatch[1].trim();
    const day = blockMatch[2].trim();
    const timesRaw = blockMatch[3]; // "(10:00~10:50)(11:00~11:50)"

    // (HH:mm~HH:mm) 형태 매칭
    const timeRegex = /\((\d{1,2}:\d{2})~(\d{1,2}:\d{2})\)/g;
    let timeMatch: RegExpExecArray | null;

    while ((timeMatch = timeRegex.exec(timesRaw)) !== null) {
      const startTimeStr = timeMatch[1].padStart(5, "0");
      const endTimeStr = timeMatch[2].padStart(5, "0");

      slots.push({
        classroom,
        day,
        startMinutes: timeStringToMinutes(startTimeStr),
        endMinutes: timeStringToMinutes(endTimeStr),
        startTimeStr,
        endTimeStr,
      });
    }
  }

  // 혹시 대괄호가 없는 간단한 형태 "수(10:00~10:50)" 대응
  if (slots.length === 0) {
    const fallbackRegex = /([월화수목금토일])\s*\((\d{1,2}:\d{2})~(\d{1,2}:\d{2})\)/g;
    let fbMatch: RegExpExecArray | null;
    while ((fbMatch = fallbackRegex.exec(scheduleStr)) !== null) {
      slots.push({
        classroom: "강의실",
        day: fbMatch[1],
        startMinutes: timeStringToMinutes(fbMatch[2]),
        endMinutes: timeStringToMinutes(fbMatch[3]),
        startTimeStr: fbMatch[2].padStart(5, "0"),
        endTimeStr: fbMatch[3].padStart(5, "0"),
      });
    }
  }

  return slots;
}

/**
 * 두 교과목 간 시간표 충돌 여부 검사
 * 충돌하는 경우 상세 설명 반환, 충돌하지 않으면 null 반환
 */
export function checkScheduleConflict(
  slotsA: ParsedTimeSlot[],
  slotsB: ParsedTimeSlot[]
): string | null {
  for (const a of slotsA) {
    for (const b of slotsB) {
      if (a.day === b.day) {
        // 시간이 겹치는지 검사 (시작A < 종료B && 종료A > 시작B)
        if (a.startMinutes < b.endMinutes && a.endMinutes > b.startMinutes) {
          return `${a.day}요일 ${Math.max(a.startMinutes, b.startMinutes) === a.startMinutes ? a.startTimeStr : b.startTimeStr}경 시간대 충돌`;
        }
      }
    }
  }
  return null;
}
