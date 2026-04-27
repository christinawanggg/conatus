import fs from "fs";
import path from "path";
import FormData from "form-data";
import axios from "axios";

export async function transcribe(audioPath: string): Promise<string> {
  const form = new FormData();
  form.append("file", fs.createReadStream(audioPath), {
    filename: path.basename(audioPath),
    contentType: "audio/m4a",
  });
  form.append("model", "whisper-1");
  form.append("prompt", "Blockit, SF, San Francisco, padel, padel court");

  const res = await axios.post<{ text: string }>(
    "https://api.openai.com/v1/audio/transcriptions",
    form,
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        ...form.getHeaders(),
      },
    }
  );

  return res.data.text;
}
