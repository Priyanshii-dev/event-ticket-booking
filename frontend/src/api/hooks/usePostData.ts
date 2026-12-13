import { useMutationWithInvalidation, type MutationOptions } from "./useMutationWithInvalidation";

export function usePostData<TData, TVariables>(options: MutationOptions<TData, TVariables>) {
  return useMutationWithInvalidation(options);
}
