import { TEMPLATES } from "@/lib/templates/render";

export default function TemplatesPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-5xl">Financial templates</h1>
      <p className="mt-3 max-w-2xl leading-7 text-muted">Each file downloads as a real spreadsheet or PDF. Figures inside are samples. The tax invoice is labelled as a sample and uses a fictional TRN.</p>
      <ul className="mt-6 space-y-3">
        {TEMPLATES.map((template) => (
          <li key={template.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{template.title}</p>
              <p className="text-sm text-muted">{template.blurb}</p>
            </div>
            <a className="rounded-full bg-[#6e1d2b] px-4 py-2 text-sm text-[#fbf7f0]" href={`/api/templates/${template.id}`}>
              Download {template.format.toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
