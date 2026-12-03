import { createAdminClient } from "@/lib/supabase/admin";
import { Course } from "@/types/course";
import MainContent from "@/components/MainContent";

// 배열을 무작위로 섞고 n개를 가져오는 유틸 함수
function getRandomItems<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

export default async function Home() {
  const supabase = createAdminClient();

  // courses 전체 조회
  const { data } = await supabase.from("courses").select("*");

  const allCourses: Course[] = (data as unknown as Course[]) || [];

  // 1. 기초교양 (학문의 기초 등)
  const basicPool = allCourses.filter(
    (c) =>
      c.이수구분 === "기초교양" ||
      c.이수영역 === "학문의기초" ||
      (c.이수영역 && c.이수영역.includes("기초"))
  );
  const basicCourses = getRandomItems(basicPool, 8);

  // 2. 핵심교양
  const corePool = allCourses.filter((c) => c.이수구분 === "핵심교양");
  const coreCourses = getRandomItems(corePool, 8);

  // 3. 심화교양
  const advPool = allCourses.filter((c) => c.이수구분 === "심화교양");
  const advCourses = getRandomItems(advPool, 8);

  return (
    <MainContent
      allCourses={allCourses}
      initialBasicCourses={basicCourses}
      initialCoreCourses={coreCourses}
      initialAdvCourses={advCourses}
    />
  );
}
