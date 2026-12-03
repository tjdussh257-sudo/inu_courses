-- courses 테이블 RLS 활성화 및 공용 읽기 정책 부여
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE courses TO anon, authenticated;

DROP POLICY IF EXISTS "Allow public read access to courses" ON courses;

CREATE POLICY "Allow public read access to courses"
ON courses
FOR SELECT
TO anon, authenticated
USING (true);
