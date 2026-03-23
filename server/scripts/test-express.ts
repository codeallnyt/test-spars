import express from "express";
const app = express();

try {
  app.post("/test", undefined as any);
  console.log("Started successfully despite undefined handler");
} catch (e: any) {
  console.log("Threw on startup:", e.message);
}
