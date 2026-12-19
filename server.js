
const express = require("express");
const Parser = require("rss-parser");
const config = require("./config.json");

const app = express();
const parser = new Parser({
  timeout: 20000
});

let results = [];
let lastCheck = null;
let error = null;
let checking = false;

async function checkForum() {
  if (checking) return;
  checking = true;

  try {
    const url = config.forum + config.section + "index.rss";
    const feed = await parser.parseURL(url);

    results = feed.items.map(item => {
      const title = item.title || "Без названия";
      const organization = config.organizations.find(org =>
        title.toLowerCase().includes(org.toLowerCase())
      ) || "Не определена";

      const date = item.isoDate || item.pubDate || null;

      return {
        title,
        link: item.link || "",
        date,
        organization,
        expired: false,
        status: "Требуется проверка срока"
      };
    });

    lastCheck = new Date().toISOString();
    error = null;

  } catch (e) {
    error = e.message;
    console.error("Ошибка проверки:", error);
  } finally {
    checking = false;
  }
}

app.get("/api/status", (req, res) => {
  res.json({
    results,
    lastCheck,
    error,
    checking
  });
});

app.get("/api/check", async (req, res) => {
  await checkForum();
  res.json({ lastCheck, error });
});

app.get("/health", (req, res) => {
  res.send("Arizona Forum Checker OK");
});

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log("Arizona Forum Checker started");
  await checkForum();
  setInterval(checkForum, config.checkInterval);
});
