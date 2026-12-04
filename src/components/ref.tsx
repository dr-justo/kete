import { type SourceKey, sourceNumber } from "@/content/sources";

/** A numbered pointer to one or more entries in the list of sources. */
export function Ref({ to }: { to: SourceKey | readonly SourceKey[] }) {
  const keys = typeof to === "string" ? [to] : to;
  return (
    <>
      {keys.map((key) => {
        const number = sourceNumber(key);
        return (
          <a key={key} className="ref" href={`#source-${number}`} aria-label={`Source ${number}`}>
            [{number}]
          </a>
        );
      })}
    </>
  );
}
