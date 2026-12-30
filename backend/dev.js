import "dotenv/config";
import app from "./app.js";

const port = process.env.APP_PORT;

app.listen(port, () => console.log(`API jalan di http://localhost:${port}`));
