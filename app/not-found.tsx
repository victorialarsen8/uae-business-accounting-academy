import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="font-display text-4xl">That page is not in the academy.</h1>
      <Link className="mt-4 inline-block text-gold underline" href="/">Back to the dashboard</Link>
    </div>
  );
}
