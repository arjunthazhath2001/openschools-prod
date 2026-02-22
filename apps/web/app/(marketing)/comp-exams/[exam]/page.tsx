export default function ExamPage({
  params,
}: {
  params: { exam: string };
}) {
  return <div>{params.exam}</div>;
}
