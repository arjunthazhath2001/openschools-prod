export default function ProgramPage({
  params,
}: {
  params: { university: string; program: string };
}) {
  return <div>{params.university} / {params.program}</div>;
}
