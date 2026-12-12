import { getRuntimeValue } from "./runtimeEnv";

export const ENV = {
  get appId() { return getRuntimeValue("VITE_APP_ID"); },
  get cookieSecret() { return getRuntimeValue("JWT_SECRET"); },
  get databaseUrl() { return getRuntimeValue("DATABASE_URL"); },
  get oAuthServerUrl() { return getRuntimeValue("OAUTH_SERVER_URL"); },
  get ownerOpenId() { return getRuntimeValue("OWNER_OPEN_ID"); },
  get isProduction() { return getRuntimeValue("NODE_ENV") === "production"; },
  get forgeApiUrl() { return getRuntimeValue("BUILT_IN_FORGE_API_URL"); },
  get vapidPublicKey() { return getRuntimeValue("VAPID_PUBLIC_KEY"); },
  get vapidPrivateKey() { return getRuntimeValue("VAPID_PRIVATE_KEY"); },
  get vapidSubject() { return getRuntimeValue("VAPID_SUBJECT"); },
  get siteUrl() { return getRuntimeValue("SITE_URL").replace(/\/+$/, ""); },
  get forgeApiKey() { return getRuntimeValue("BUILT_IN_FORGE_API_KEY"); },
};
