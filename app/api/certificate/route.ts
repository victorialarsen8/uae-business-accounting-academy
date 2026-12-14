import { modules } from "@/lib/content/index";
import { renderCertificate } from "@/lib/templates/render";

export async function POST(request: Request) {
  const body = (await request.json()) as { name?: string; moduleId?: string };
  const course = modules.find((item) => item.id === body.moduleId);
  if (!course) return new Response("Unknown module", { status: 404 });
  const name = (body.name ?? "").slice(0, 80);
  const pdf = await renderCertificate({ name, moduleTitle: course.title });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="academy-${module.id}.pdf"`,
    },
  });
}
