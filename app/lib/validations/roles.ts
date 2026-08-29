import { z } from "zod/v3";
import {
  ALL_USER_ROLE_VALUES,
  SIGN_UP_ROLE_VALUES,
} from "~/lib/constants/roles";

export const userRoleSchema = z.enum(ALL_USER_ROLE_VALUES);
export const signUpRoleSchema = z.enum(SIGN_UP_ROLE_VALUES);
