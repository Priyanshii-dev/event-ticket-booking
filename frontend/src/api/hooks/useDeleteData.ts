import { useMutationWithInvalidation, type MutationOptions } from "./useMutationWithInvalidation";

export function useDeleteData<TData, TVariables>(options: MutationOptions<TData, TVariables>) {
  return useMutationWithInvalidation(options);
}
