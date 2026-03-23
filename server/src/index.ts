import { createApp } from "./app.js";
import { env } from "./utils/env.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`SPARS API listening on http://localhost:${env.PORT}`);
});

