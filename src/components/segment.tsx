type Props<T extends string> = {
  label: string;
  value: T;
  options: readonly { id: T; name: string; title?: string }[];
  onChange: (value: T) => void;
};

/** A row of buttons of which one is pressed. */
export function Segment<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className="segment" role="group" aria-label={label}>
      <span className="segment-label" aria-hidden="true">
        {label}
      </span>
      <div className="segment-row">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === value}
            title={option.title}
            onClick={() => onChange(option.id)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}
