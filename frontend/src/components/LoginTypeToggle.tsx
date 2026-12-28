import { Link } from "react-router-dom";

export function LoginTypeToggle({ active }: { active: "shop" | "customer" }) {
  const options = [
    { id: "shop", label: "Shop", to: "/shop/login" },
    { id: "customer", label: "Customer", to: "/customer/login" },
  ] as const;

  return (
    <nav
      className="mb-6 grid w-full grid-cols-2 rounded-[5px] border border-[#ead8ef] bg-[#fbf5fc] p-1"
      aria-label="Choose login type"
    >
      {options.map((option) => {
        const selected = option.id === active;

        return (
          <Link
            key={option.id}
            to={option.to}
            aria-current={selected ? "page" : undefined}
            className={`flex min-h-10 items-center justify-center rounded-[4px] px-4 text-sm font-bold transition ${
              selected
                ? "bg-white text-[#7c2497] shadow-sm ring-1 ring-[#efdff3]"
                : "text-[#7c6b82] hover:bg-white/70 hover:text-[#7c2497]"
            }`}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
