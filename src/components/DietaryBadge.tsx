interface DietaryBadgeProps {
  isVeg: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function DietaryBadge({
  isVeg,
  size = "md",
  className = "",
}: DietaryBadgeProps) {
  const sizeClasses = {
    sm: "w-3.5 h-3.5 p-[2px]",
    md: "w-4 h-4 p-[2.5px]",
    lg: "w-5 h-5 p-[3px]",
  };

  const label = isVeg ? "Pure Vegetarian" : "Non-Vegetarian";

  return (
    <div
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-[2px] border transition-colors ${
        isVeg ? "border-green-600 bg-white" : "border-red-700 bg-white"
      } ${sizeClasses[size]} ${className}`}
    >
      {isVeg ? (
        <span className="w-full h-full rounded-full bg-green-600 block" />
      ) : (
        <span
          className="w-0 h-0 block"
          style={{
            borderLeft: "4px solid transparent",
            borderRight: "4px solid transparent",
            borderBottom: "7px solid #b91c1c",
          }}
        />
      )}
    </div>
  );
}

