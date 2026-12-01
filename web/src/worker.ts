import { runNextJob } from "./server/jobs";
import { runSchedules } from "./server/schedules";

const IDLE_MS = 2000;
let stopping = false;
let lastScheduleMinute = -1;

process.on("SIGINT", () => (stopping = true));
process.on("SIGTERM", () => (stopping = true));

async function loop() {
  console.info("worker started");
  while (!stopping) {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== lastScheduleMinute) {
      lastScheduleMinute = minute;
      await runSchedules(new Date()).catch((error) => console.error("schedules failed", error));
    }
    const worked = await runNextJob().catch((error) => {
      console.error("job loop failed", error);
      return false;
    });
    if (!worked) await new Promise((resolve) => setTimeout(resolve, IDLE_MS));
  }
  process.exit(0);
}

loop();
