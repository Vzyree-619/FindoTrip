import { useEffect, useRef } from "react";

export function useFeedbackFocus<Element extends HTMLElement>(
  response: unknown,
) {
  const feedback = useRef<Element>(null);
  useEffect(() => {
    if (response) feedback.current?.focus();
  }, [response]);
  return feedback;
}
