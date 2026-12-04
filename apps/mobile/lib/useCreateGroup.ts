import {
  isMaxCapacityRequired,
  validateCommunitySettings,
} from "@alliance/common/community";
import { R, type Result } from "@alliance/common/result";
import type {
  CommunityDto,
  CreateCommunityDto,
} from "@alliance/shared/client/types.gen";
import { NEW_COMMUNITY_SETTINGS } from "@alliance/shared/lib/constants";
import { thrownRefusalMessage } from "@alliance/shared/lib/hey-api";
import {
  CREATE_GROUP_SESSION_EXPIRED,
  useMyCommunities,
} from "@alliance/shared/lib/useMyCommunities";
import { isEqual } from "es-toolkit";
import { useCallback, useState } from "react";
import { useAuth } from "./AuthContext";
import { useBlockResumeRestart } from "./resumeRestarts";

const INITIAL_COMMUNITY: CreateCommunityDto = {
  name: "",
  description: "",
  ...NEW_COMMUNITY_SETTINGS,
};

/** Draft state and submit for `CreateGroupForm`. A failure also lands in `error`. */
export function useCreateGroup() {
  const { refreshUser } = useAuth();
  const { createCommunity } = useMyCommunities({});
  const [newCommunity, setNewCommunity] =
    useState<CreateCommunityDto>(INITIAL_COMMUNITY);
  useBlockResumeRestart(!isEqual(newCommunity, INITIAL_COMMUNITY));
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const reset = useCallback(() => {
    setNewCommunity(INITIAL_COMMUNITY);
    setError(null);
  }, []);

  const create = useCallback(async (): Promise<
    Result<CommunityDto, string>
  > => {
    const validated = validateCommunitySettings({
      settings: newCommunity,
      memberCount: 0,
    });
    if (!validated.ok) {
      setError(validated.error);
      return R.failure(validated.error);
    }
    const { name, maxCapacity } = validated.value;

    setCreating(true);
    setError(null);
    try {
      const community = await createCommunity({
        name,
        description: newCommunity.description.trim(),
        public: newCommunity.public,
        allowMemberInvites: newCommunity.allowMemberInvites,
        allowStaffAssignments: newCommunity.allowStaffAssignments,
        maxCapacity,
      });
      setNewCommunity(INITIAL_COMMUNITY);
      await refreshUser();
      return R.success(community);
    } catch (err) {
      console.error("Failed to create community", err);
      const message = thrownRefusalMessage({
        error: err,
        fallback: "Unable to create community. Please try again.",
        sessionExpired: CREATE_GROUP_SESSION_EXPIRED,
      });
      setError(message);
      return R.failure(message);
    } finally {
      setCreating(false);
    }
  }, [createCommunity, newCommunity, refreshUser]);

  return {
    newCommunity,
    setNewCommunity,
    requiresMaxCapacity: isMaxCapacityRequired(newCommunity),
    error,
    setError,
    creating,
    create,
    reset,
  };
}
