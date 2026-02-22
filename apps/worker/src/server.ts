import express from "express";

const app = express();
const PORT = 5001;

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "worker" });
});

app.listen(PORT, () => {
  console.log(`Worker running on port ${PORT}`);
});
