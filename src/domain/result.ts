export type Result<TValue, TError = string> =
  | { readonly ok: true; readonly value: TValue }
  | { readonly ok: false; readonly error: TError };

export const succeed = <TValue>(value: TValue): Result<TValue, never> => ({
  ok: true,
  value,
});

export const fail = <TError>(error: TError): Result<never, TError> => ({
  ok: false,
  error,
});

export const unwrapOrThrow = <TValue>(
  result: Result<TValue, string>,
): TValue => {
  if (result.ok) {
    return result.value;
  }

  throw new Error(result.error);
};
