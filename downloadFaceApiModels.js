// const fs = require("fs");
// const https = require("https");

// const modelDir = path.join(__dirname, "public/models");
// const files = [
//   "https://github.com/justadudewhohacks/face-api.js/raw/master/weights/face_landmark_68_model-shard1.bin",
//   "https://github.com/justadudewhohacks/face-api.js/raw/master/weights/face_recognition_model-shard1.bin",
// ];

// for (const url of files) {
//   const fileName = url.split("/").pop();
//   const filePath = path.join(modelDir, fileName);
//   const file = fs.createWriteStream(filePath);
//   // const fileName = url.split("/").pop();
//   // const file = fs.createWriteStream(fileName);
//   https.get(url, (res) => {
//     res.pipe(file);
//     file.on("finish", () => {
//       file.close();
//       console.log(`✅ Đã tải xong: ${fileName}`);
//     });
//   });
// }
const axios = require("axios");

async function listModels() {
  const res = await axios.get(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
  );
  console.log(res.data);
}

listModels();
