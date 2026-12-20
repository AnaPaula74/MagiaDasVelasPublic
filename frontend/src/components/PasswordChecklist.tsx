import { getPasswordRules } from "../utils/validation";

interface PasswordChecklistProps {
  password: string;
}

export function PasswordChecklist({ password }: PasswordChecklistProps) {
  const rules = getPasswordRules(password);

  const items = [
    {
      label: "Pelo menos 8 caracteres",
      valid: rules.minLength,
    },
    {
      label: "Uma letra maiúscula",
      valid: rules.uppercase,
    },
    {
      label: "Uma letra minúscula",
      valid: rules.lowercase,
    },
    {
      label: "Um número",
      valid: rules.number,
    },
    {
      label: "Um símbolo",
      valid: rules.symbol,
    },
  ];

  return (
    <div className="mt-3 rounded-lg bg-zinc-50 p-3">
      <p className="mb-2 text-xs font-semibold text-[#070914]">
        Sua senha precisa ter:
      </p>

      <ul className="space-y-1">
        {items.map((item) => (
          <li
            key={item.label}
            className={
              item.valid
                ? "flex items-center gap-2 text-xs text-green-700"
                : "flex items-center gap-2 text-xs text-zinc-600"
            }
          >
            <span
              className={
                item.valid
                  ? "flex h-4 w-4 items-center justify-center rounded-full bg-green-600 text-[10px] text-white"
                  : "flex h-4 w-4 items-center justify-center rounded-full bg-zinc-200 text-[10px] text-zinc-700"
              }
            >
              {item.valid ? "✓" : "•"}
            </span>

            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}