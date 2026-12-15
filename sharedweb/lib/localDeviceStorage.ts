import type { FlowPositionStorage } from "@alliance/shared/forms/useFlowPosition";

/** localStorage behind the async interface mobile's AsyncStorage has. */
export const localDeviceStorage: FlowPositionStorage = {
  getItem: async (key) => window.localStorage.getItem(key),
  setItem: async (key, value) => window.localStorage.setItem(key, value),
  removeItem: async (key) => window.localStorage.removeItem(key),
};
