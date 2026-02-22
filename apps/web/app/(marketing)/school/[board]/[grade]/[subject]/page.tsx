export default function SchoolSubjectPage({
  params,
}: {
  params: { board: string; grade: string; subject: string };
}) {
  return <div>{params.board} / {params.grade} / {params.subject}</div>;
}
