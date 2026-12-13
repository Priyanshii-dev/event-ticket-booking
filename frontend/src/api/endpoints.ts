const API_PREFIX = "/api";

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_PREFIX}/auth/login`,
    REGISTER: `${API_PREFIX}/auth/register`,
    ME: `${API_PREFIX}/auth/me`,
  },
  EVENTS: {
    BASE: `${API_PREFIX}/events`,
    SEARCH: `${API_PREFIX}/events/search`,
    DETAIL: (id: number) => `${API_PREFIX}/events/${id}`,
    BOOK: (id: number) => `${API_PREFIX}/events/${id}/book`,
    ADD_SEATS: (id: number) => `${API_PREFIX}/events/${id}/add-seats`,
  },
  BOOKINGS: {
    MINE: `${API_PREFIX}/bookings/me`,
    CANCEL: (id: number) => `${API_PREFIX}/bookings/${id}/cancel`,
  },
} as const;
