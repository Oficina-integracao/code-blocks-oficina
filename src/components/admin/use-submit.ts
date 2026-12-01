import { useRef, useState, type MutableRefObject } from "react";

interface Controls {
  busy: MutableRefObject<boolean>;
  setIsBusy: (value: boolean) => void;
  setError: (message: string) => void;
  onSuccess: () => void;
}

async function submitOnce(action: () => Promise<void>, controls: Controls) {
  const { busy, setIsBusy, setError, onSuccess } = controls;
  if (busy.current) return;
  busy.current = true;
  setIsBusy(true);
  setError("");
  try {
    await action();
    onSuccess();
  } catch (failure) {
    setError((failure as Error).message);
  } finally {
    busy.current = false;
    setIsBusy(false);
  }
}

/** Controla uma acao assincrona de dialogo: envio unico, estado e mensagem de erro. */
export function useSubmit(onSuccess: () => void) {
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const busy = useRef(false);

  const run = (action: () => Promise<void>) =>
    submitOnce(action, { busy, setIsBusy, setError, onSuccess });

  const close = () => {
    if (!busy.current) onSuccess();
  };

  return { error, setError, isBusy, run, close };
}
