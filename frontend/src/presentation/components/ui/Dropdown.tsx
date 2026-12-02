"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
  /** A number shown at the end, e.g. how many providers this choice gives. */
  count?: number;
}

/**
 * A styled replacement for <select>: a button showing the current choice and a list that opens
 * under it. Works with the keyboard (arrows, Home/End, Enter, Escape, first letter) and in RTL.
 */
export function Dropdown({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  /** Read out to screen readers (the visible label sits outside). */
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    requestAnimationFrame(() => list.current?.focus());
    return () => document.removeEventListener("mousedown", close);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pick = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    setOpen(false);
    button.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((a) => Math.min(last, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Escape") button.current?.focus();
      return;
    } else if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const at = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(k));
      const from = at >= 0 ? at : options.findIndex((o) => o.label.toLowerCase().startsWith(k));
      if (from >= 0) setActive(from);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div className={className ? `dd ${className}` : "dd"} ref={box}>
      <button
        ref={button}
        type="button"
        className="dd-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          // While open, keys typed before the list takes focus still move through it.
          if (open) return onListKey(e);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="dd-value">{current?.label}</span>
        {current?.count !== undefined && <span className="dd-count">{current.count}</span>}
        <svg className="dd-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          className="dd-list"
          role="listbox"
          aria-label={label}
          tabIndex={-1}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={o.value === value}
              className={i === active ? "dd-option active" : "dd-option"}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(i)}
            >
              <span className="dd-check" aria-hidden="true">
                {o.value === value ? "✓" : ""}
              </span>
              <span className="dd-label">{o.label}</span>
              {o.count !== undefined && <span className="dd-count">{o.count}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
