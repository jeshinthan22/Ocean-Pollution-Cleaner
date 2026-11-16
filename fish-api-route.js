
"use strict";

module.exports = function (app) {

  app.get("/api/fish-puzzle", async (req, res) => {

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      8000
    );

    try {
      const response = await fetch(
        "https://marcconrad.com/uob/fish/api.php?out=json",
        {
          signal: controller.signal,
          headers: {
            Accept: "application/json"
          }
        }
      );

      if (!response.ok) {
        throw new Error(
          `Fish API HTTP ${response.status}`
        );
      }

      const data = await response.json();

      const question = data.question;
      const fish = Number(data.fish);

      if (
        typeof question !== "string" ||
        !question.startsWith("https://") ||
        !Number.isInteger(fish) ||
        fish < 0
      ) {
        throw new Error("Invalid Fish API data");
      }

      res.set("Cache-Control", "no-store");

      res.json({
        question,
        fish
      });

    } catch (error) {

      console.error("Fish API Error:", error.message);

      res.status(502).json({
        error: "Fish API temporarily unavailable"
      });

    } finally {
      clearTimeout(timeout);
    }
  });
};
