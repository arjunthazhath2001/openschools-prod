export default function BoardPage({
  params,
}: {
  params: { board: string };
}) {
  return <div>{params.board}</div>;
}
