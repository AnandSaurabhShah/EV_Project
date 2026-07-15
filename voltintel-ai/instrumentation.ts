export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { simulationEngine } = await import("./lib/simulation/engine");
    simulationEngine.start();
  }
}
