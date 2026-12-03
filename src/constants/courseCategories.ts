export interface CourseCategoryItem {
  id: string;
  name: string;
  subCategories: {
    id: string;
    name: string;
  }[];
}

/**
 * 인천대학교 교육과정 이수구분(상위) 및 이수영역(하위) 고정 메뉴 데이터
 * Supabase courses 테이블에서 추출한 유일값을 기반으로 정적 관리합니다.
 */
export const COURSE_CATEGORIES: CourseCategoryItem[] = [
  {
    id: "core",
    name: "핵심교양",
    subCategories: [
      { id: "core-seminar", name: "(핵심)INU세미나" },
      { id: "core-humanities", name: "(핵심)인문" },
      { id: "core-social", name: "(핵심)사회" },
      { id: "core-science", name: "(핵심)과학기술" },
      { id: "core-arts", name: "(핵심)예술체육" },
      { id: "core-language", name: "(핵심)외국어" },
    ],
  },
  {
    id: "advanced",
    name: "심화교양",
    subCategories: [
      { id: "adv-humanities", name: "인문" },
      { id: "adv-social", name: "사회" },
      { id: "adv-science", name: "과학기술" },
      { id: "adv-arts", name: "예술체육" },
      { id: "adv-language", name: "외국어" },
    ],
  },
  {
    id: "basic",
    name: "기초교양",
    subCategories: [
      { id: "basic-foundation", name: "학문의기초" },
    ],
  },
];
