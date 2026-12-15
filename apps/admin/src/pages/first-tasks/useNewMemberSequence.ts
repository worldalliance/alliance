import {
  newMemberSequenceFindAdmin,
  newMemberSequenceUpdateAdmin,
  type UpdateNewMemberSequenceDto,
} from "@alliance/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const QUERY_KEY = ["newMemberSequenceAdmin"] as const;

/** The two always-on tasks new members do first, and saving new picks. */
export function useNewMemberSequence() {
  const queryClient = useQueryClient();
  const sequence = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () =>
      (await newMemberSequenceFindAdmin({ throwOnError: true })).data,
  });
  const update = useMutation({
    mutationFn: async (body: UpdateNewMemberSequenceDto) =>
      (await newMemberSequenceUpdateAdmin({ body, throwOnError: true })).data,
    onSuccess: (saved) => queryClient.setQueryData(QUERY_KEY, saved),
  });
  return { sequence, update };
}
