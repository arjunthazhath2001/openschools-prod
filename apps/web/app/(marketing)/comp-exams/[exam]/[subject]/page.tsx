export default function ExamSubjectPage({
  params,
}: {
  params: { exam: string; subject: string };
}) {
  return <div>{params.exam} / {params.subject}</div>;
}
