"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ className, disabled, ...input }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Masquer le mot de passe" : "Afficher le mot de passe";
  const Icon = visible ? EyeOff : Eye;
  return <span className="relative block w-full">
    <input {...input} disabled={disabled} type={visible ? "text" : "password"} className={`pr-10 ${className ?? ""}`} />
    <button type="button" disabled={disabled} aria-label={label} aria-pressed={visible}
      onMouseDown={event => event.preventDefault()} onClick={() => setVisible(value => !value)}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-ikbs-muted hover:text-ikbs-primary focus-visible:outline-ikbs-primary">
      <Icon size={18} aria-hidden="true" />
    </button>
  </span>;
}
