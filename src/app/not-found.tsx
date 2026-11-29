import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>This page isn&apos;t in the khata</h1>
      <p>
        The link may be old or mistyped. <Link href="/">Go back to all topics</Link>.
      </p>
    </>
  );
}
