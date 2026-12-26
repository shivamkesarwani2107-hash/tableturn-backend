
import app from "./app";

const PORT = 5000;

app.listen(PORT, () => {
  console.log("================================");
  console.log(" TableTurn Backend Started");
  console.log(` Server: http://localhost:${PORT}`);
  console.log("================================");
});
