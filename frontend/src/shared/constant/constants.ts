export const USER_ROLE = 1 as const;
export const ADMIN_ROLE = 2 as const;

export const ROLES = [USER_ROLE, ADMIN_ROLE] as const;

export type Role = (typeof ROLES)[number];

export const PENDING_STATUS = 1 as const;
export const REJECTED_STATUS = 2 as const;
export const CONFIRMED_STATUS = 3 as const;

export const BOOKING_STATUSES = [PENDING_STATUS, REJECTED_STATUS, CONFIRMED_STATUS] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
