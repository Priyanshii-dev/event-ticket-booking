import { useMutationWithInvalidation, type MutationOptions } from "./useMutationWithInvalidation";

export function usePutData<TData, TVariables>(options: MutationOptions<TData, TVariables>) {
  return useMutationWithInvalidation(options);
}
