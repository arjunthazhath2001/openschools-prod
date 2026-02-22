export default function GradePage({
  params,
}: {
  params: { board: string; grade: string };
}) {
  return <div>{params.board} / {params.grade}</div>;
}
