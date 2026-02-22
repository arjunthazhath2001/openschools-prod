export default function UniversityPage({
  params,
}: {
  params: { university: string };
}) {
  return <div>{params.university}</div>;
}
