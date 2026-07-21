// scripts/bulkUploadSongs.js
//
// Usage: node scripts/bulkUploadSongs.js

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const ImageKit = require("@imagekit/nodejs").default;

const songModel = require("../src/models/song.model");

// ---- CONFIG ----
const SONGS_FOLDER = path.resolve(__dirname, "..", "..", "songs");
const IMAGEKIT_SONGS_FOLDER = "/modify/songs";
const IMAGEKIT_POSTERS_FOLDER = "/modify/posters";
const MOODS = ["sad", "happy", "surprised", "neutral"];
// ----------------

const client = new ImageKit({
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
});

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function titleFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  if (/^[a-f0-9]{16,}$/i.test(base)) {
    return null;
  }
  return base.replace(/[_-]+/g, " ").trim();
}

async function getExistingPosters() {
  const result = await client.assets.list({
    path: IMAGEKIT_POSTERS_FOLDER,
    limit: 200,
  });

  const rawList = Array.isArray(result)
    ? result
    : result?.items || result?.data || [];

  const posterUrls = rawList.filter((f) => f.url).map((f) => f.url);

  if (posterUrls.length === 0) {
    console.log("Raw ImageKit response for debugging:", JSON.stringify(result, null, 2).slice(0, 1000));
    throw new Error("No posters found on ImageKit. Check IMAGEKIT_POSTERS_FOLDER path.");
  }

  return posterUrls;
}

async function uploadFile({ buffer, filename, folder }) {
  const file = await client.files.upload({
    file: await ImageKit.toFile(Buffer.from(buffer)),
    fileName: filename,
    folder,
  });
  return file;
}

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected.");

  console.log("Fetching existing posters from ImageKit...");
  const posterUrls = await getExistingPosters();
  console.log(`Found ${posterUrls.length} posters.`);

  const files = fs
    .readdirSync(SONGS_FOLDER)
    .filter((f) => f.toLowerCase().endsWith(".mp3"));

  if (files.length === 0) {
    console.log("No mp3 files found in", SONGS_FOLDER);
    process.exit(0);
  }

  console.log(`Found ${files.length} mp3 files. Starting upload...`);

  let count = 0;
  for (const filename of files) {
    count++;
    const fullPath = path.join(SONGS_FOLDER, filename);
    const buffer = fs.readFileSync(fullPath);

    try {
      const uploaded = await uploadFile({
        buffer,
        filename,
        folder: IMAGEKIT_SONGS_FOLDER,
      });

      const title = titleFromFilename(filename) || `Untitled Track ${count}`;
      const mood = randomItem(MOODS);
      const posterUrl = randomItem(posterUrls);

      await songModel.create({
        url: uploaded.url,
        posterUrl,
        title,
        mood,
      });

      console.log(`[${count}/${files.length}] Uploaded + saved: "${title}" (${mood})`);
    } catch (err) {
      console.error(`[${count}/${files.length}] Failed for ${filename}:`, err.message);
    }
  }

  console.log("Done.");
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});