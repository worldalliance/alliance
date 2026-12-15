import type { ProjectPageHeaderDto } from "@alliance/shared/client";

export default function ProjectHeader({
  header,
}: {
  header: ProjectPageHeaderDto;
}) {
  return (
    <header className="flex flex-col gap-y-3 w-full mb-8">
      {header.image && (
        <img
          src={header.image}
          alt=""
          className="w-full h-auto rounded-md border border-zinc-300 max-h-[200px] object-cover mb-2"
        />
      )}
      <h1 className="text-title">{header.name}</h1>
      {/* With no project, the summary is the open task's, which it shows itself. */}
      {header.id !== null && header.summary && (
        <p className="text-base md:text-lg">{header.summary}</p>
      )}
    </header>
  );
}
