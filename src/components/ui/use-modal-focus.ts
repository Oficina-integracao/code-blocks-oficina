import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

export function useModalFocus(dialog: RefObject<HTMLDivElement>, isOpen: boolean) {
  useEffect(() => {
    if (!isOpen || !dialog.current) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (
      element.querySelector<HTMLElement>("input") ??
      element.querySelector<HTMLElement>(FOCUSABLE) ??
      element
    ).focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const controls = Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE));
      const target = event.shiftKey ? controls.at(-1) : controls[0];
      if (
        !element.contains(document.activeElement) ||
        document.activeElement === (event.shiftKey ? controls[0] : controls.at(-1))
      ) {
        event.preventDefault();
        (target ?? element).focus();
      }
    }
    window.addEventListener("keydown", trap);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", trap);
      if (previous?.isConnected) previous.focus();
    };
  }, [dialog, isOpen]);
}
