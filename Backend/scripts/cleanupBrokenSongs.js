// scripts/cleanupBrokenSongs.js
//
// Usage: node scripts/cleanupBrokenSongs.js
//
// What it does:
// 1. Connects to MongoDB
// 2. Loops through every Song document
// 3. Sends a HEAD request to its `url` (audio file)
// 4. If the response is not OK (404, network error, etc.), deletes that song document
//
// This removes all the broken "Lady Singham"-style entries whose mp3 file
// no longer exists on ImageKit, so the recommender only ever picks working songs.

require("dotenv").config();

const mongoose = require("mongoose");
const songModel = require("../src/models/song.model");

async function checkUrl(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok; // true if status 200-299
  } catch (err) {
    return false;
  }
}

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected.");

  const songs = await songModel.find({});
  console.log(`Found ${songs.length} songs in DB. Checking each one...`);

  let deleted = 0;
  let kept = 0;

  for (const song of songs) {
    const isValid = await checkUrl(song.url);

    if (!isValid) {
      await songModel.deleteOne({ _id: song._id });
      deleted++;
      console.log(`❌ Deleted broken song: "${song.title}" (${song.url})`);
    } else {
      kept++;
    }
  }

  console.log(`\nDone. Kept: ${kept}, Deleted: ${deleted}`);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});