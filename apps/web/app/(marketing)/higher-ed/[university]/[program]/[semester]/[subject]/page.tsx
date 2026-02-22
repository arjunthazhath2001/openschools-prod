export default function SubjectPage({
  params,
}: {
  params: {
    university: string;
    program: string;
    semester: string;
    subject: string;
  };
}) {
  return (
    <div>
      {params.university} / {params.program} / {params.semester} / {params.subject}
    </div>
  );
}
