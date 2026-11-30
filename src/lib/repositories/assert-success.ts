/** Converte falhas do banco em erro generico, registrando o detalhe apenas no servidor. */
export function assertSuccess(error: { message: string } | null, publicMessage: string): void {
  if (!error) return;
  console.error(publicMessage, error.message);
  throw new Error(publicMessage);
}
