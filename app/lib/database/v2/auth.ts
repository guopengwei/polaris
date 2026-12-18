import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey();
const time = (name: string) => integer(name, { mode: "timestamp" }).notNull();
const timestamps = () => ({
  createdAt: time("createdAt"),
  updatedAt: time("updatedAt"),
});
export const user = sqliteTable("user", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull(),
  image: text("image"),
  ...timestamps(),
});
const userId = () =>
  text("userId")
    .notNull()
    .references(() => user.id);
export const session = sqliteTable(
  "session",
  {
    id: id(),
    userId: userId(),
    token: text("token").unique().notNull(),
    expiresAt: time("expiresAt"),
    ipAddress: text("ipAddress"),
    userAgent: text("userAgent"),
    ...timestamps(),
  },
  (t) => [index("session_user").on(t.userId)],
);
export const account = sqliteTable(
  "account",
  {
    id: id(),
    userId: userId(),
    providerId: text("providerId").notNull(),
    accountId: text("accountId").notNull(),
    password: text("password"),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: integer("accessTokenExpiresAt", {
      mode: "timestamp",
    }),
    refreshTokenExpiresAt: integer("refreshTokenExpiresAt", {
      mode: "timestamp",
    }),
    scope: text("scope"),
    ...timestamps(),
  },
  (t) => [uniqueIndex("account_identity").on(t.providerId, t.accountId)],
);
export const verification = sqliteTable("verification", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: time("expiresAt"),
  ...timestamps(),
});
export const rateLimit = sqliteTable("rateLimit", {
  id: id(),
  key: text("key").unique().notNull(),
  count: integer("count").notNull(),
  lastRequest: integer("lastRequest").notNull(),
});
