"use client";

type AutoSubmitSelectProps = {
  name: string;
  defaultValue: string;
  options: Array<{ value: string; label: string }>;
};

export function AutoSubmitSelect({ name, defaultValue, options }: AutoSubmitSelectProps) {
  return (
    <select
      aria-label="Sort confessions"
      name={name}
      defaultValue={defaultValue}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
