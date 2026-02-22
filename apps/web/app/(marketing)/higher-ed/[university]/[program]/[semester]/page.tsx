export default function SemesterPage({
  params,
}: {
  params: { university: string; program: string; semester: string };
}) {
  return <div>{params.university} / {params.program} / {params.semester}</div>;
}
